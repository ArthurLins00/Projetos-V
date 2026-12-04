import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app } from '../../app';
import { JWT_SECRET } from '../../config/env';

jest.mock('../../config/prisma', () => require('../../config/__mocks__/prisma'));
jest.mock('../../config/redis', () => ({ getRedisClient: jest.fn(() => null), isRedisAvailable: jest.fn() }));
jest.mock('../../config/neon', () => ({ getNeonReader: jest.fn() }));
import { prisma } from '../../config/__mocks__/prisma';
import { getNeonReader } from '../../config/neon';
import { resetEnvironmentCache } from '../../services/environmentService';
import { resetEnvironmentRefresh } from '../../services/environmentRefreshService';

const users = {
  Gestor: { id: 'uuid-gestor', nome: 'Gestor', email: 'gestor@teste.com', perfil: 'Gestor', status: 'Ativo' },
  Cidadao: { id: 'uuid-cidadao', nome: 'Cidadão', email: 'cidadao@teste.com', perfil: 'Cidadao', status: 'Ativo' },
  Admin: { id: 'uuid-admin', nome: 'Admin', email: 'admin@teste.com', perfil: 'Admin', status: 'Ativo' },
};
const authAs = (perfil: keyof typeof users) => {
  const u = users[perfil];
  return { Authorization: `Bearer ${jwt.sign({ id: u.id, email: u.email, perfil: u.perfil }, JWT_SECRET, { expiresIn: '1h' })}` };
};

// Linhas como o driver pg as devolve: os bigint chegam como texto
const linhasClima = [
  { cidade: 'olinda', coletado_em: '2026-11-23T20:35:46+00:00', temperatura_c: 26.9, umidade_relativa_pct: '78', precipitacao_mm: 0, vento_kmh: 12.4, codigo_tempo: '3' },
  { cidade: 'recife', coletado_em: '2026-11-23T20:35:46+00:00', temperatura_c: 27.4, umidade_relativa_pct: '80', precipitacao_mm: 0.2, vento_kmh: 15, codigo_tempo: '61' },
];
const linhasAr = [
  { cidade: 'olinda', coletado_em: '2026-11-23T20:35:52+00:00', pm10: 20, pm2_5: 9.5, ozonio: 40, indice_us_aqi: '45' },
  { cidade: 'recife', coletado_em: '2026-11-23T20:35:52+00:00', pm10: 90, pm2_5: 60, ozonio: 55, indice_us_aqi: '130' },
];
const linhasHistorico = [
  { cidade: 'olinda', data: '2026-11-21', temperatura_max_c: 30, temperatura_min_c: 24, precipitacao_total_mm: 5 },
  { cidade: 'olinda', data: '2026-11-22', temperatura_max_c: 31, temperatura_min_c: 25, precipitacao_total_mm: 6.5 },
  { cidade: 'recife', data: '2026-11-21', temperatura_max_c: 30, temperatura_min_c: 24, precipitacao_total_mm: 12 },
  { cidade: 'recife', data: '2026-11-22', temperatura_max_c: 29, temperatura_min_c: 23, precipitacao_total_mm: 10.5 },
];

const query = jest.fn();
const mockedGetNeonReader = getNeonReader as jest.Mock;

function respostasDoNeon() {
  query.mockImplementation(async (sql: string) => {
    if (sql.includes('FROM clima_atual')) return { rows: linhasClima };
    if (sql.includes('FROM qualidade_ar')) return { rows: linhasAr };
    if (sql.includes('FROM historico_clima')) return { rows: linhasHistorico };
    throw new Error(`consulta inesperada: ${sql}`);
  });
}

beforeEach(() => {
  // O errorHandler registra os 502/503 que os testes provocam de propósito
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  resetEnvironmentCache();
  mockedGetNeonReader.mockReturnValue({ query });
  respostasDoNeon();
  prisma.usuario.findUnique.mockImplementation((async ({ where }: any) =>
    Object.values(users).find((u) => u.id === where.id) ?? null) as any);
});

describe('Painel ambiental (/environment/summary)', () => {
  it('[TC-78] devolve o resumo por cidade, convertendo os bigint em número', async () => {
    const response = await request(app).get('/environment/summary').set(authAs('Gestor'));

    expect(response.status).toBe(200);
    expect(response.body.cidades.map((c: any) => c.cidade)).toEqual(['olinda', 'recife']);

    const olinda = response.body.cidades[0];
    expect(olinda.clima).toEqual({
      coletadoEm: '2026-11-23T20:35:46+00:00', temperaturaC: 26.9, umidadePct: 78, precipitacaoMm: 0, ventoKmh: 12.4, codigoTempo: 3,
    });
    expect(olinda.qualidadeAr).toMatchObject({ pm25: 9.5, usAqi: 45 });
    expect(olinda.historico).toHaveLength(2);
    expect(typeof response.body.geradoEm).toBe('string');
  });

  it('[TC-78] soma a chuva dos 7 dias e sinaliza só o que passou dos limites', async () => {
    const response = await request(app).get('/environment/summary').set(authAs('Gestor'));

    const [olinda, recife] = response.body.cidades;
    expect(olinda.precipitacaoAcumulada7d).toBe(11.5);
    expect(olinda.alertas).toEqual([]);
    expect(recife.precipitacaoAcumulada7d).toBe(22.5);
    expect(recife.alertas).toEqual(['chuva_acumulada_alta', 'qualidade_ar_ruim']);
  });

  it('[TC-78] o Admin também acessa (herda as permissões do Gestor)', async () => {
    const response = await request(app).get('/environment/summary').set(authAs('Admin'));

    expect(response.status).toBe(200);
  });

  it('[TC-78] bloqueia o Cidadão com 403 e não consulta o Neon', async () => {
    const response = await request(app).get('/environment/summary').set(authAs('Cidadao'));

    expect(response.status).toBe(403);
    expect(query).not.toHaveBeenCalled();
  });

  it('[TC-78] exige autenticação (401 sem token)', async () => {
    const response = await request(app).get('/environment/summary');

    expect(response.status).toBe(401);
    expect(query).not.toHaveBeenCalled();
  });

  it('[TC-78] reaproveita o cache: a segunda chamada não volta ao Neon', async () => {
    await request(app).get('/environment/summary').set(authAs('Gestor'));
    expect(query).toHaveBeenCalledTimes(3);

    const segunda = await request(app).get('/environment/summary').set(authAs('Gestor'));

    expect(segunda.status).toBe(200);
    expect(query).toHaveBeenCalledTimes(3);
  });

  it('[TC-78] só consulta o Neon em modo leitura (apenas SELECT)', async () => {
    await request(app).get('/environment/summary').set(authAs('Gestor'));

    for (const [sql] of query.mock.calls) {
      expect(String(sql).trim().toUpperCase()).toMatch(/^SELECT/);
    }
  });

  it('[TC-78] responde 503 com mensagem para o usuário e registra a causa no log quando NEON_DATABASE_URL não está configurada', async () => {
    const aviso = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    mockedGetNeonReader.mockReturnValue(null);

    const response = await request(app).get('/environment/summary').set(authAs('Gestor'));

    expect(response.status).toBe(503);
    expect(response.body.error).toBe('O painel ambiental está indisponível no momento.');
    expect(aviso).toHaveBeenCalledWith(expect.stringContaining('NEON_DATABASE_URL'));
  });

  it('[TC-78] responde 502 quando o Neon falha e não há dado em cache', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    query.mockRejectedValue(new Error('connection refused'));

    const response = await request(app).get('/environment/summary').set(authAs('Gestor'));

    expect(response.status).toBe(502);
  });

  it('[TC-78] devolve o último dado conhecido quando o Neon falha depois de já ter respondido', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate', 'setTimeout', 'queueMicrotask'] });
    try {
      const primeira = await request(app).get('/environment/summary').set(authAs('Gestor'));
      expect(primeira.status).toBe(200);

      jest.setSystemTime(Date.now() + 10 * 60_000); // cache vencido
      query.mockRejectedValue(new Error('timeout'));

      const segunda = await request(app).get('/environment/summary').set(authAs('Gestor'));

      expect(segunda.status).toBe(200);
      expect(segunda.body.cidades).toHaveLength(2);
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('Chuva × Chamados (/environment/crossing)', () => {
  const chamado = (cidade: string, status: string, criadoem: string, categoria = 'Infraestrutura') => ({
    cidade,
    status,
    criadoem: new Date(criadoem),
    categoria: { nome: categoria },
  });
  const crossing = (perfil: keyof typeof users = 'Gestor') => request(app).get('/environment/crossing').set(authAs(perfil));

  it('[TC-78] une chuva e chamados por cidade e ordena pela prioridade', async () => {
    prisma.chamado.findMany.mockResolvedValue([
      chamado('Olinda', 'Aberto', '2026-11-22T12:00:00Z'),
      chamado('RECIFE', 'Aberto', '2026-11-21T12:00:00Z'),
      chamado('Recife', 'Resolvido', '2026-11-22T12:00:00Z', 'Água e Esgoto'),
    ] as any);

    const response = await crossing();

    expect(response.status).toBe(200);
    const [recife, olinda] = response.body.cidades;
    expect(recife).toMatchObject({ cidade: 'recife', prioridade: 'alta', chamadosAbertos: 2, chamadosPendentes: 1 });
    expect(olinda).toMatchObject({ cidade: 'olinda', prioridade: 'media', chamadosAbertos: 1, chamadosPendentes: 1 });
  });

  it('[TC-78] conta o chamado no dia do Recife, não no dia em UTC', async () => {
    prisma.chamado.findMany.mockResolvedValue([chamado('Recife', 'Aberto', '2026-11-22T01:30:00Z')] as any);

    const response = await crossing();

    const recife = response.body.cidades.find((c: any) => c.cidade === 'recife');
    expect(recife.dias.find((d: any) => d.data === '2026-11-21').chamados).toBe(1);
    expect(recife.dias.find((d: any) => d.data === '2026-11-22').chamados).toBe(0);
  });

  it('[TC-78] sem chamados, todas as cidades ficam com prioridade baixa', async () => {
    prisma.chamado.findMany.mockResolvedValue([]);

    const response = await crossing();

    expect(response.body.cidades.map((c: any) => c.prioridade)).toEqual(['baixa', 'baixa']);
  });

  it('[TC-78] bloqueia o Cidadão com 403 e não consulta os chamados', async () => {
    const response = await crossing('Cidadao');

    expect(response.status).toBe(403);
    expect(prisma.chamado.findMany).not.toHaveBeenCalled();
  });
});

describe('Atualização sob demanda (POST /environment/refresh)', () => {
  const resposta = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status });
  let fetchSpy: jest.SpyInstance;

  function prefectCom(estadoDe: (execucao: string) => string) {
    fetchSpy.mockImplementation(async (url: any) => {
      const caminho = String(url);
      if (caminho.includes('/deployments/name/')) return resposta({ id: caminho.split('/').pop() });
      if (caminho.endsWith('/create_flow_run')) return resposta({ id: `run-${caminho.split('/').slice(-2)[0]}` }, 201);
      return resposta({ state_type: estadoDe(caminho.split('/').pop() as string) });
    });
  }

  beforeEach(() => {
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    resetEnvironmentRefresh();
    fetchSpy = jest.spyOn(global, 'fetch');
    prefectCom(() => 'COMPLETED');
  });

  afterEach(() => fetchSpy.mockRestore());

  it('[TC-78] dispara o pipeline das quatro cidades e informa o intervalo de espera', async () => {
    const response = await request(app).post('/environment/refresh').set(authAs('Gestor'));

    expect(response.status).toBe(200);
    expect(response.body.cidadesAtualizadas).toEqual(['recife', 'olinda', 'jaboatao_dos_guararapes', 'paulista']);
    expect(response.body.cidadesComFalha).toEqual([]);
    expect(response.body.aguardeSegundos).toBeGreaterThan(0);
    expect(fetchSpy.mock.calls.filter(([url]) => String(url).endsWith('/create_flow_run'))).toHaveLength(4);
  });

  it('[TC-78] invalida o cache: o resumo seguinte volta ao Neon', async () => {
    await request(app).get('/environment/summary').set(authAs('Gestor'));
    await request(app).post('/environment/refresh').set(authAs('Gestor'));
    await request(app).get('/environment/summary').set(authAs('Gestor'));

    expect(query).toHaveBeenCalledTimes(6);
  });

  it('[TC-78] recusa a segunda atualização dentro de um minuto, sem acionar o Prefect', async () => {
    await request(app).post('/environment/refresh').set(authAs('Gestor'));
    fetchSpy.mockClear();

    const response = await request(app).post('/environment/refresh').set(authAs('Admin'));

    expect(response.status).toBe(429);
    expect(response.body.details.aguardeSegundos).toBeGreaterThan(0);
    expect(response.body.details.aguardeSegundos).toBeLessThanOrEqual(60);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('[TC-78] informa as cidades que falharam quando só parte da coleta termina bem', async () => {
    prefectCom((execucao) => (execucao === 'run-olinda-cron' ? 'FAILED' : 'COMPLETED'));

    const response = await request(app).post('/environment/refresh').set(authAs('Gestor'));

    expect(response.status).toBe(200);
    expect(response.body.cidadesComFalha).toEqual(['olinda']);
  });

  it('[TC-78] tenta de novo quando o Prefect recusa a criação da execução por um instante', async () => {
    let recusas = 1;
    const normal = fetchSpy.getMockImplementation() as (url: any) => Promise<Response>;
    fetchSpy.mockImplementation(async (url: any) =>
      String(url).endsWith('/create_flow_run') && recusas-- > 0 ? resposta({}, 503) : normal(url));

    const response = await request(app).post('/environment/refresh').set(authAs('Gestor'));

    expect(response.status).toBe(200);
    expect(response.body.cidadesComFalha).toEqual([]);
  });

  it('[TC-78] responde 502 quando a coleta falha em todas as cidades', async () => {
    prefectCom(() => 'FAILED');

    const response = await request(app).post('/environment/refresh').set(authAs('Gestor'));

    expect(response.status).toBe(502);
  });

  it('[TC-78] responde 503 com o Prefect fora do ar e permite tentar de novo', async () => {
    fetchSpy.mockRejectedValue(new Error('ECONNREFUSED'));

    const primeira = await request(app).post('/environment/refresh').set(authAs('Gestor'));
    prefectCom(() => 'COMPLETED');
    const segunda = await request(app).post('/environment/refresh').set(authAs('Gestor'));

    expect(primeira.status).toBe(503);
    expect(segunda.status).toBe(200);
  });

  it('[TC-78] bloqueia o Cidadão com 403 e não aciona o Prefect', async () => {
    const response = await request(app).post('/environment/refresh').set(authAs('Cidadao'));

    expect(response.status).toBe(403);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe('Perguntas via MCP (POST /environment/ask)', () => {
  const fetchMock = jest.fn();
  const fetchOriginal = global.fetch;
  const LLM_ENV = [
    'ENVIRONMENT_LLM_API_KEY',
    'ENVIRONMENT_LLM_MODEL',
    'ENVIRONMENT_LLM_BASE_URL',
    'ENVIRONMENT_LLM_REASONING_EFFORT',
  ] as const;

  const pergunta = 'Qual cidade teve mais chuva nos últimos 7 dias?';
  const ask = (perfil: keyof typeof users, body: unknown = { pergunta }) =>
    request(app).post('/environment/ask').set(authAs(perfil)).send(body as object);

  const respostaModelo = (message: unknown) => ({ ok: true, status: 200, json: async () => ({ choices: [{ message }] }) });
  const chamadaDeTool = (name: string, args: Record<string, unknown>) =>
    respostaModelo({
      content: null,
      tool_calls: [{ id: `call-${name}`, type: 'function', function: { name, arguments: JSON.stringify(args) } }],
    });
  const textoFinal = (content: string) => respostaModelo({ content });
  const corpoDaChamada = (indice: number) => JSON.parse(fetchMock.mock.calls[indice]![1].body);

  beforeEach(() => {
    process.env.ENVIRONMENT_LLM_API_KEY = 'chave-de-teste';
    process.env.ENVIRONMENT_LLM_MODEL = 'modelo-teste';
    process.env.ENVIRONMENT_LLM_BASE_URL = 'https://llm.exemplo/v1/';
    fetchMock.mockReset();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  afterEach(() => {
    for (const nome of LLM_ENV) delete process.env[nome];
    global.fetch = fetchOriginal;
  });

  it('[TC-79] o modelo chama uma tool MCP e responde com o resultado dela', async () => {
    fetchMock
      .mockResolvedValueOnce(chamadaDeTool('ranking_cidades', { metrica: 'chuva_7d' }))
      .mockResolvedValueOnce(textoFinal('  Recife teve mais chuva, com 22,5 mm.  '));

    const response = await ask('Gestor');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      resposta: 'Recife teve mais chuva, com 22,5 mm.',
      ferramentas: [{ nome: 'ranking_cidades', argumentos: { metrica: 'chuva_7d' } }],
    });

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('https://llm.exemplo/v1/chat/completions');
    expect(init.headers.Authorization).toBe('Bearer chave-de-teste');

    const primeira = corpoDaChamada(0);
    expect(primeira.model).toBe('modelo-teste');
    expect(primeira.reasoning_effort).toBe('none');
    expect(primeira.tools.map((t: any) => t.function.name).sort()).toEqual(
      ['alertas_ativos', 'chamados_x_chuva', 'condicoes_atuais', 'historico_cidade', 'listar_cidades', 'ranking_cidades'].sort()
    );

    const resultadoDaTool = corpoDaChamada(1).messages.find((m: any) => m.role === 'tool');
    expect(resultadoDaTool.tool_call_id).toBe('call-ranking_cidades');
    const ranking = JSON.parse(resultadoDaTool.content).ranking;
    expect(ranking.map((r: any) => [r.cidade, r.valor])).toEqual([
      ['recife', 22.5],
      ['olinda', 11.5],
    ]);
  });

  it('[TC-79] responde direto quando o modelo não precisa de tool', async () => {
    fetchMock.mockResolvedValueOnce(textoFinal('Só respondo sobre clima e qualidade do ar da RMR.'));

    const response = await ask('Admin', { pergunta: 'Qual é a capital da França?' });

    expect(response.status).toBe(200);
    expect(response.body.ferramentas).toEqual([]);
  });

  it('[TC-79] devolve ao modelo o erro de uma tool, sem derrubar a pergunta', async () => {
    fetchMock
      .mockResolvedValueOnce(chamadaDeTool('historico_cidade', { cidade: 'Caruaru' }))
      .mockResolvedValueOnce(textoFinal('Não há dados de Caruaru.'));

    const response = await ask('Gestor');

    expect(response.status).toBe(200);
    const resultadoDaTool = corpoDaChamada(1).messages.find((m: any) => m.role === 'tool');
    expect(resultadoDaTool.content).toMatch(/Caruaru/);
  });

  it('[TC-79] não envia reasoning_effort quando a variável está vazia', async () => {
    process.env.ENVIRONMENT_LLM_REASONING_EFFORT = '';
    fetchMock.mockResolvedValueOnce(textoFinal('ok'));

    await ask('Gestor');

    expect(corpoDaChamada(0)).not.toHaveProperty('reasoning_effort');
  });

  it('[TC-79] bloqueia o Cidadão com 403 e não chama o modelo', async () => {
    const response = await ask('Cidadao');

    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('[TC-79] exige autenticação (401 sem token)', async () => {
    const response = await request(app).post('/environment/ask').send({ pergunta });

    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ['sem o campo pergunta', {}],
    ['com pergunta vazia', { pergunta: '   ' }],
    ['com pergunta que não é texto', { pergunta: 42 }],
    ['com mais de 500 caracteres', { pergunta: 'a'.repeat(501) }],
  ])('[TC-79] responde 400 %s', async (_nome, body) => {
    const response = await ask('Gestor', body);

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('[TC-79] responde 503 sem chamar o Neon nem o modelo quando a chave não está configurada', async () => {
    const aviso = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    process.env.ENVIRONMENT_LLM_API_KEY = '';

    const response = await ask('Gestor');

    expect(response.status).toBe(503);
    expect(response.body.error).toBe('O assistente está indisponível no momento.');
    expect(aviso).toHaveBeenCalledWith(expect.stringContaining('ENVIRONMENT_LLM_API_KEY'));
    expect(query).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('[TC-79] responde 503 quando o Neon não está configurado', async () => {
    mockedGetNeonReader.mockReturnValue(null);

    const response = await ask('Gestor');

    expect(response.status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('[TC-79] responde 502 quando o modelo devolve erro', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500, json: async () => ({ error: { message: 'falhou' } }) });

    const response = await ask('Gestor');

    expect(response.status).toBe(502);
  });

  it('[TC-79] responde 503 quando o modelo está inacessível', async () => {
    fetchMock.mockRejectedValueOnce(new Error('network down'));

    const response = await ask('Gestor');

    expect(response.status).toBe(503);
  });

  it('[TC-79] desiste com 502 se o modelo só pedir tools e nunca responder', async () => {
    fetchMock.mockImplementation(async () => chamadaDeTool('listar_cidades', {}));

    const response = await ask('Gestor');

    expect(response.status).toBe(502);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it('[TC-79] limita a 10 perguntas por minuto (429 na 11ª)', async () => {
    fetchMock.mockImplementation(async () => textoFinal('ok'));

    for (let i = 0; i < 10; i++) {
      expect((await ask('Gestor')).status).toBe(200);
    }
    const excedida = await ask('Gestor');

    expect(excedida.status).toBe(429);
    expect(fetchMock).toHaveBeenCalledTimes(10);
  });
});

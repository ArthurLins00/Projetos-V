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
  it('devolve o resumo por cidade, convertendo os bigint em número', async () => {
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

  it('soma a chuva dos 7 dias e sinaliza só o que passou dos limites', async () => {
    const response = await request(app).get('/environment/summary').set(authAs('Gestor'));

    const [olinda, recife] = response.body.cidades;
    expect(olinda.precipitacaoAcumulada7d).toBe(11.5);
    expect(olinda.alertas).toEqual([]);
    expect(recife.precipitacaoAcumulada7d).toBe(22.5);
    expect(recife.alertas).toEqual(['chuva_acumulada_alta', 'qualidade_ar_ruim']);
  });

  it('o Admin também acessa (herda as permissões do Gestor)', async () => {
    const response = await request(app).get('/environment/summary').set(authAs('Admin'));

    expect(response.status).toBe(200);
  });

  it('bloqueia o Cidadão com 403 e não consulta o Neon', async () => {
    const response = await request(app).get('/environment/summary').set(authAs('Cidadao'));

    expect(response.status).toBe(403);
    expect(query).not.toHaveBeenCalled();
  });

  it('exige autenticação (401 sem token)', async () => {
    const response = await request(app).get('/environment/summary');

    expect(response.status).toBe(401);
    expect(query).not.toHaveBeenCalled();
  });

  it('reaproveita o cache: a segunda chamada não volta ao Neon', async () => {
    await request(app).get('/environment/summary').set(authAs('Gestor'));
    expect(query).toHaveBeenCalledTimes(3);

    const segunda = await request(app).get('/environment/summary').set(authAs('Gestor'));

    expect(segunda.status).toBe(200);
    expect(query).toHaveBeenCalledTimes(3);
  });

  it('só consulta o Neon em modo leitura (apenas SELECT)', async () => {
    await request(app).get('/environment/summary').set(authAs('Gestor'));

    for (const [sql] of query.mock.calls) {
      expect(String(sql).trim().toUpperCase()).toMatch(/^SELECT/);
    }
  });

  it('responde 503 quando NEON_DATABASE_URL não está configurada', async () => {
    mockedGetNeonReader.mockReturnValue(null);

    const response = await request(app).get('/environment/summary').set(authAs('Gestor'));

    expect(response.status).toBe(503);
    expect(response.body.error).toMatch(/NEON_DATABASE_URL/);
  });

  it('responde 502 quando o Neon falha e não há dado em cache', async () => {
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    query.mockRejectedValue(new Error('connection refused'));

    const response = await request(app).get('/environment/summary').set(authAs('Gestor'));

    expect(response.status).toBe(502);
  });

  it('devolve o último dado conhecido quando o Neon falha depois de já ter respondido', async () => {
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

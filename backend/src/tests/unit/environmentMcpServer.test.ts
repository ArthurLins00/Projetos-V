import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';

jest.mock('../../config/prisma', () => require('../../config/__mocks__/prisma'));
jest.mock('../../services/environmentService', () => ({
  ...jest.requireActual('../../services/environmentService'),
  environmentService: { summary: jest.fn() },
}));

import { prisma } from '../../config/__mocks__/prisma';
import { environmentService } from '../../services/environmentService';
import { createEnvironmentMcpServer } from '../../mcp/environmentMcpServer';

const clima = (temperaturaC: number) => ({
  coletadoEm: '2026-11-24T12:10:00+00:00',
  temperaturaC,
  umidadePct: 70,
  precipitacaoMm: 0,
  ventoKmh: 12,
  codigoTempo: 3,
});

const ar = (usAqi: number) => ({ coletadoEm: '2026-11-24T12:10:00+00:00', pm10: 20, pm25: 10, ozonio: 40, usAqi });

const resumo = {
  geradoEm: '2026-11-29T12:00:00.000Z',
  cidades: [
    {
      cidade: 'jaboatao_dos_guararapes',
      clima: clima(30.7),
      qualidadeAr: null,
      historico: [{ data: '2026-11-23', temperaturaMaxC: 31, temperaturaMinC: 24, precipitacaoMm: 4.1 }],
      precipitacaoAcumulada7d: 4.1,
      alertas: [],
    },
    {
      cidade: 'olinda',
      clima: clima(28),
      qualidadeAr: ar(45),
      historico: [],
      precipitacaoAcumulada7d: 11.5,
      alertas: [],
    },
    {
      cidade: 'recife',
      clima: clima(29.1),
      qualidadeAr: ar(130),
      historico: [
        { data: '2026-11-22', temperaturaMaxC: 30, temperaturaMinC: 24, precipitacaoMm: 12 },
        { data: '2026-11-23', temperaturaMaxC: 29, temperaturaMinC: 23, precipitacaoMm: 10.5 },
      ],
      precipitacaoAcumulada7d: 22.5,
      alertas: ['chuva_acumulada_alta', 'qualidade_ar_ruim'],
    },
  ],
};

let cliente: Client;

async function chamar(name: string, args: Record<string, unknown> = {}) {
  const resultado: any = await cliente
    .callTool({ name, arguments: args })
    .catch((error: Error) => ({ isError: true, content: [{ type: 'text', text: error.message }] }));
  const texto: string = resultado.content[0].text;
  return { erro: !!resultado.isError, texto, dados: resultado.isError ? null : JSON.parse(texto) };
}

beforeEach(async () => {
  (environmentService.summary as jest.Mock).mockResolvedValue(resumo);
  const [transporteCliente, transporteServidor] = InMemoryTransport.createLinkedPair();
  await createEnvironmentMcpServer().connect(transporteServidor);
  cliente = new Client({ name: 'teste', version: '1.0.0' });
  await cliente.connect(transporteCliente);
});

afterEach(async () => {
  await cliente.close();
});

describe('Servidor MCP do painel ambiental', () => {
  it('[TC-80] expõe as seis tools, todas somente leitura', async () => {
    const { tools } = await cliente.listTools();

    expect(tools.map((t) => t.name).sort()).toEqual(
      ['alertas_ativos', 'chamados_x_chuva', 'condicoes_atuais', 'historico_cidade', 'listar_cidades', 'ranking_cidades'].sort()
    );
    for (const tool of tools) {
      expect(tool.annotations?.readOnlyHint).toBe(true);
      expect(tool.description).toBeTruthy();
    }
  });

  it('[TC-80] listar_cidades devolve identificador e nome de cada cidade', async () => {
    const { dados } = await chamar('listar_cidades');

    expect(dados.cidades).toEqual([
      { cidade: 'jaboatao_dos_guararapes', nome: 'Jaboatão dos Guararapes' },
      { cidade: 'olinda', nome: 'Olinda' },
      { cidade: 'recife', nome: 'Recife' },
    ]);
  });

  it('[TC-80] ranking_cidades ordena pela chuva de 7 dias, da maior para a menor', async () => {
    const { dados } = await chamar('ranking_cidades', { metrica: 'chuva_7d' });

    expect(dados.unidade).toBe('mm');
    expect(dados.ranking.map((r: any) => [r.posicao, r.cidade, r.valor])).toEqual([
      [1, 'recife', 22.5],
      [2, 'olinda', 11.5],
      [3, 'jaboatao_dos_guararapes', 4.1],
    ]);
  });

  it('[TC-80] ranking_cidades em ordem crescente ignora cidades sem o dado', async () => {
    const { dados } = await chamar('ranking_cidades', { metrica: 'qualidade_ar', ordem: 'asc' });

    expect(dados.ranking.map((r: any) => [r.cidade, r.valor])).toEqual([
      ['olinda', 45],
      ['recife', 130],
    ]);
  });

  it('[TC-80] condicoes_atuais aceita o nome da cidade com acento e espaços', async () => {
    const { dados } = await chamar('condicoes_atuais', { cidade: 'Jaboatão dos Guararapes' });

    expect(dados.cidade).toBe('jaboatao_dos_guararapes');
    expect(dados.clima.temperaturaC).toBe(30.7);
    expect(dados.qualidadeAr).toBeNull();
  });

  it('[TC-80] condicoes_atuais sem cidade devolve todas', async () => {
    const { dados } = await chamar('condicoes_atuais');

    expect(dados.cidades).toHaveLength(3);
  });

  it('[TC-80] historico_cidade devolve os dias e a chuva acumulada', async () => {
    const { dados } = await chamar('historico_cidade', { cidade: 'recife' });

    expect(dados.dias).toHaveLength(2);
    expect(dados.precipitacaoAcumulada7d).toBe(22.5);
  });

  it('[TC-80] cidade desconhecida vira erro da tool com as cidades disponíveis', async () => {
    const { erro, texto } = await chamar('historico_cidade', { cidade: 'Caruaru' });

    expect(erro).toBe(true);
    expect(texto).toMatch(/Caruaru/);
    expect(texto).toMatch(/recife/);
  });

  it('[TC-80] alertas_ativos lista só as cidades com alerta, com o significado', async () => {
    const { dados } = await chamar('alertas_ativos');

    expect(dados.cidades).toHaveLength(1);
    expect(dados.cidades[0].cidade).toBe('recife');
    expect(dados.cidades[0].alertas.map((a: any) => a.alerta)).toEqual(['chuva_acumulada_alta', 'qualidade_ar_ruim']);
    expect(dados.cidades[0].alertas[0].descricao).toMatch(/20 mm/);
  });

  it('[TC-80] chamados_x_chuva devolve a prioridade por cidade, a mais urgente primeiro', async () => {
    prisma.chamado.findMany.mockResolvedValue([
      { cidade: 'Recife', status: 'Aberto', criadoem: new Date('2026-11-23T15:00:00Z'), categoria: { nome: 'Infraestrutura' } },
    ] as any);

    const { dados } = await chamar('chamados_x_chuva');

    expect(dados.cidades[0]).toMatchObject({ nome: 'Recife', prioridade: 'alta', chamadosPendentes: 1 });
  });

  it('[TC-80] recusa uma métrica que não existe', async () => {
    const { erro } = await chamar('ranking_cidades', { metrica: 'pressao' });

    expect(erro).toBe(true);
  });
});

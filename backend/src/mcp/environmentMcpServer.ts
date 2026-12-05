import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { environmentCrossingService } from '../services/environmentCrossingService';
import { CidadeAmbiental, LIMITE_CHUVA_7D_MM, LIMITE_US_AQI, environmentService } from '../services/environmentService';
import { normalizarCidade } from '../utils/cidade';

const NOMES_CIDADES: Record<string, string> = {
  recife: 'Recife',
  olinda: 'Olinda',
  jaboatao_dos_guararapes: 'Jaboatão dos Guararapes',
  paulista: 'Paulista',
};

const METRICAS = ['chuva_7d', 'temperatura', 'umidade', 'vento', 'qualidade_ar'] as const;
type Metrica = (typeof METRICAS)[number];

const UNIDADES: Record<Metrica, string> = {
  chuva_7d: 'mm',
  temperatura: '°C',
  umidade: '%',
  vento: 'km/h',
  qualidade_ar: 'US AQI',
};

const DESCRICAO_ALERTAS = {
  chuva_acumulada_alta: `Chuva acumulada acima de ${LIMITE_CHUVA_7D_MM} mm em 7 dias: risco de alagamentos e buracos`,
  qualidade_ar_ruim: `US AQI acima de ${LIMITE_US_AQI}: qualidade do ar ruim`,
};

const SOMENTE_LEITURA = { readOnlyHint: true, openWorldHint: false };

const nomeCidade = (cidade: string) => NOMES_CIDADES[cidade] ?? cidade;

const json = (dados: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(dados) }] });

const erro = (mensagem: string) => ({ content: [{ type: 'text' as const, text: mensagem }], isError: true });

function valorMetrica(cidade: CidadeAmbiental, metrica: Metrica): number | null {
  switch (metrica) {
    case 'chuva_7d':
      return cidade.precipitacaoAcumulada7d;
    case 'temperatura':
      return cidade.clima?.temperaturaC ?? null;
    case 'umidade':
      return cidade.clima?.umidadePct ?? null;
    case 'vento':
      return cidade.clima?.ventoKmh ?? null;
    case 'qualidade_ar':
      return cidade.qualidadeAr?.usAqi ?? null;
  }
}

function resumoCidade(cidade: CidadeAmbiental) {
  return {
    cidade: cidade.cidade,
    nome: nomeCidade(cidade.cidade),
    clima: cidade.clima,
    qualidadeAr: cidade.qualidadeAr,
    precipitacaoAcumulada7d: cidade.precipitacaoAcumulada7d,
    alertas: cidade.alertas,
  };
}

async function buscarCidade(entrada: string) {
  const { cidades } = await environmentService.summary();
  const alvo = normalizarCidade(entrada);
  const cidade =
    cidades.find((c) => c.cidade === alvo || normalizarCidade(nomeCidade(c.cidade)) === alvo) ??
    cidades.find((c) => c.cidade.startsWith(alvo)) ??
    null;
  return { cidade, disponiveis: cidades.map((c) => c.cidade) };
}

const cidadeNaoEncontrada = (entrada: string, disponiveis: string[]) =>
  erro(`Cidade "${entrada}" não encontrada. Cidades disponíveis: ${disponiveis.join(', ')}.`);

export function createEnvironmentMcpServer() {
  const server = new McpServer({ name: 'fiscalize-ambiental', version: '1.0.0' });

  server.registerTool(
    'listar_cidades',
    {
      description: 'Lista as cidades da Região Metropolitana do Recife que têm dados ambientais disponíveis.',
      annotations: SOMENTE_LEITURA,
    },
    async () => {
      const { cidades, geradoEm } = await environmentService.summary();
      return json({ geradoEm, cidades: cidades.map((c) => ({ cidade: c.cidade, nome: nomeCidade(c.cidade) })) });
    }
  );

  server.registerTool(
    'condicoes_atuais',
    {
      description:
        'Clima atual (temperatura, umidade, chuva, vento, código de tempo WMO), qualidade do ar (PM2.5, PM10, ozônio, US AQI) e alertas de uma cidade, ou de todas quando a cidade não é informada.',
      inputSchema: {
        cidade: z.string().optional().describe('Nome ou identificador da cidade, ex.: "Recife" ou "jaboatao_dos_guararapes"'),
      },
      annotations: SOMENTE_LEITURA,
    },
    async ({ cidade }) => {
      if (!cidade) {
        const { cidades, geradoEm } = await environmentService.summary();
        return json({ geradoEm, cidades: cidades.map(resumoCidade) });
      }
      const { cidade: encontrada, disponiveis } = await buscarCidade(cidade);
      return encontrada ? json(resumoCidade(encontrada)) : cidadeNaoEncontrada(cidade, disponiveis);
    }
  );

  server.registerTool(
    'historico_cidade',
    {
      description: 'Histórico dos últimos 7 dias de uma cidade: chuva por dia (mm), temperatura mínima e máxima (°C) e a chuva acumulada.',
      inputSchema: {
        cidade: z.string().describe('Nome ou identificador da cidade'),
      },
      annotations: SOMENTE_LEITURA,
    },
    async ({ cidade }) => {
      const { cidade: encontrada, disponiveis } = await buscarCidade(cidade);
      if (!encontrada) return cidadeNaoEncontrada(cidade, disponiveis);
      return json({
        cidade: encontrada.cidade,
        nome: nomeCidade(encontrada.cidade),
        dias: encontrada.historico,
        precipitacaoAcumulada7d: encontrada.precipitacaoAcumulada7d,
      });
    }
  );

  server.registerTool(
    'ranking_cidades',
    {
      description:
        'Ordena as cidades por uma métrica: chuva_7d (chuva acumulada em 7 dias), temperatura, umidade, vento ou qualidade_ar (US AQI, quanto maior pior).',
      inputSchema: {
        metrica: z.enum(METRICAS).describe('Métrica usada na ordenação'),
        ordem: z.enum(['desc', 'asc']).optional().describe('desc (maior primeiro, padrão) ou asc (menor primeiro)'),
      },
      annotations: SOMENTE_LEITURA,
    },
    async ({ metrica, ordem }) => {
      const { cidades, geradoEm } = await environmentService.summary();
      const sinal = ordem === 'asc' ? 1 : -1;
      const ranking = cidades
        .map((c) => ({ cidade: c.cidade, nome: nomeCidade(c.cidade), valor: valorMetrica(c, metrica) }))
        .filter((c): c is { cidade: string; nome: string; valor: number } => c.valor !== null)
        .sort((a, b) => sinal * (a.valor - b.valor))
        .map((c, indice) => ({ posicao: indice + 1, ...c }));
      return json({ geradoEm, metrica, unidade: UNIDADES[metrica], ordem: ordem ?? 'desc', ranking });
    }
  );

  server.registerTool(
    'alertas_ativos',
    {
      description: 'Lista as cidades com alerta ativo (chuva acumulada alta ou qualidade do ar ruim) e o significado de cada alerta.',
      annotations: SOMENTE_LEITURA,
    },
    async () => {
      const { cidades, geradoEm } = await environmentService.summary();
      const comAlerta = cidades
        .filter((c) => c.alertas.length > 0)
        .map((c) => ({
          cidade: c.cidade,
          nome: nomeCidade(c.cidade),
          alertas: c.alertas.map((alerta) => ({ alerta, descricao: DESCRICAO_ALERTAS[alerta] })),
        }));
      return json({ geradoEm, cidades: comAlerta });
    }
  );

  server.registerTool(
    'chamados_x_chuva',
    {
      description:
        'Cruza a chuva dos últimos 7 dias com os chamados do Fiscalize sensíveis à chuva (Infraestrutura, Saneamento Básico, Água e Esgoto) e devolve, por cidade, chamados abertos no período, pendentes e a prioridade de atendimento, da mais urgente para a menos urgente. Use para perguntas sobre onde priorizar equipes.',
      annotations: SOMENTE_LEITURA,
    },
    async () => {
      const { cidades, ...resto } = await environmentCrossingService.crossing();
      return json({ ...resto, cidades: cidades.map((c) => ({ nome: nomeCidade(c.cidade), ...c })) });
    }
  );

  return server;
}

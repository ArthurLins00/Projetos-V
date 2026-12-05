import { prisma } from '../config/prisma';
import { normalizarCidade } from '../utils/cidade';
import { CidadeAmbiental, LIMITE_CHUVA_7D_MM, environmentService } from './environmentService';

export const CATEGORIAS_SENSIVEIS_A_CHUVA = ['Infraestrutura', 'Saneamento Básico', 'Água e Esgoto'];
const STATUS_CONCLUIDOS = ['Resolvido', 'Fechado'];
const FUSO = 'America/Recife';
const FOLGA_APOS_HISTORICO_DIAS = 2;

export type Prioridade = 'alta' | 'media' | 'baixa';

export interface CruzamentoDia {
  data: string;
  precipitacaoMm: number | null;
  chamados: number;
}

export interface CruzamentoCidade {
  cidade: string;
  periodo: { inicio: string; fim: string } | null;
  precipitacaoAcumulada7d: number;
  chamadosAbertos: number;
  chamadosPendentes: number;
  porCategoria: { categoria: string; total: number }[];
  prioridade: Prioridade;
  dias: CruzamentoDia[];
}

export interface EnvironmentCrossing {
  geradoEm: string;
  categorias: string[];
  limiteChuvaMm: number;
  cidades: CruzamentoCidade[];
}

interface ChamadoResumido {
  cidade: string;
  data: string;
  categoria: string;
  pendente: boolean;
}

const diaNoRecife = (momento: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(momento);

function somarDias(data: string, dias: number) {
  const momento = new Date(`${data}T00:00:00Z`);
  momento.setUTCDate(momento.getUTCDate() + dias);
  return momento.toISOString().slice(0, 10);
}

function periodoDaCidade(cidade: CidadeAmbiental, hoje: string) {
  const datas = cidade.historico.map((dia) => String(dia.data).slice(0, 10)).sort();
  if (!datas.length) return null;
  const inicio = datas[0]!;
  const ultima = datas[datas.length - 1]!;
  const limite = somarDias(ultima, FOLGA_APOS_HISTORICO_DIAS);
  const fim = hoje < ultima ? ultima : hoje < limite ? hoje : limite;
  return { inicio, fim };
}

function datasDoPeriodo({ inicio, fim }: { inicio: string; fim: string }) {
  const datas: string[] = [];
  for (let data = inicio; data <= fim; data = somarDias(data, 1)) datas.push(data);
  return datas;
}

async function buscarChamados(inicio: string, fim: string): Promise<ChamadoResumido[]> {
  const linhas = await prisma.chamado.findMany({
    where: {
      criadoem: {
        gte: new Date(`${inicio}T00:00:00-03:00`),
        lt: new Date(`${somarDias(fim, 1)}T00:00:00-03:00`),
      },
      cidade: { not: null },
      OR: [{ uf: 'PE' }, { uf: null }],
      categoria: { nome: { in: CATEGORIAS_SENSIVEIS_A_CHUVA } },
    },
    select: { cidade: true, status: true, criadoem: true, categoria: { select: { nome: true } } },
  });

  return (linhas as unknown as { cidade: string; status: string; criadoem: Date; categoria: { nome: string } }[]).map(
    (linha) => ({
      cidade: normalizarCidade(linha.cidade),
      data: diaNoRecife(linha.criadoem),
      categoria: linha.categoria.nome,
      pendente: !STATUS_CONCLUIDOS.includes(linha.status),
    })
  );
}

function definirPrioridade(chuva: number, pendentes: number): Prioridade {
  if (pendentes === 0) return 'baixa';
  return chuva > LIMITE_CHUVA_7D_MM ? 'alta' : 'media';
}

function cruzarCidade(
  cidade: CidadeAmbiental,
  periodo: { inicio: string; fim: string } | null,
  chamados: ChamadoResumido[]
): CruzamentoCidade {
  const daCidade = periodo
    ? chamados.filter((c) => c.cidade === cidade.cidade && c.data >= periodo.inicio && c.data <= periodo.fim)
    : [];
  const pendentes = daCidade.filter((c) => c.pendente).length;

  return {
    cidade: cidade.cidade,
    periodo,
    precipitacaoAcumulada7d: cidade.precipitacaoAcumulada7d,
    chamadosAbertos: daCidade.length,
    chamadosPendentes: pendentes,
    porCategoria: CATEGORIAS_SENSIVEIS_A_CHUVA.map((categoria) => ({
      categoria,
      total: daCidade.filter((c) => c.categoria === categoria).length,
    })),
    prioridade: definirPrioridade(cidade.precipitacaoAcumulada7d, pendentes),
    dias: periodo
      ? datasDoPeriodo(periodo).map((data) => ({
          data,
          precipitacaoMm: cidade.historico.find((dia) => String(dia.data).slice(0, 10) === data)?.precipitacaoMm ?? null,
          chamados: daCidade.filter((c) => c.data === data).length,
        }))
      : [],
  };
}

const PESO: Record<Prioridade, number> = { alta: 0, media: 1, baixa: 2 };

export const environmentCrossingService = {
  async crossing(): Promise<EnvironmentCrossing> {
    const { cidades } = await environmentService.summary();
    const hoje = diaNoRecife(new Date());
    const periodos = cidades.map((cidade) => periodoDaCidade(cidade, hoje));
    const validos = periodos.filter((p): p is { inicio: string; fim: string } => p !== null);

    const chamados = validos.length
      ? await buscarChamados(
          validos.map((p) => p.inicio).sort()[0]!,
          validos.map((p) => p.fim).sort()[validos.length - 1]!
        )
      : [];

    return {
      geradoEm: new Date().toISOString(),
      categorias: CATEGORIAS_SENSIVEIS_A_CHUVA,
      limiteChuvaMm: LIMITE_CHUVA_7D_MM,
      cidades: cidades
        .map((cidade, indice) => cruzarCidade(cidade, periodos[indice]!, chamados))
        .sort(
          (a, b) =>
            PESO[a.prioridade] - PESO[b.prioridade] ||
            b.chamadosPendentes - a.chamadosPendentes ||
            b.precipitacaoAcumulada7d - a.precipitacaoAcumulada7d
        ),
    };
  },
};

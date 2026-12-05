import { ENVIRONMENT_CACHE_TTL_SECONDS } from '../config/env';
import { getNeonReader } from '../config/neon';
import { AppError } from '../middlewares/errorMiddleware';

// O painel ambiental lê o banco do pipeline de dados (Neon, camada prata) e não recalcula nada.
// A consulta é só de leitura, em conexão própria, e o resultado fica em cache por alguns minutos:
// os dados mudam a cada 5 a 15 minutos, então abrir a tela não gera uma consulta ao Neon a cada vez.

// Limites usados para sinalizar risco (mesmos do dashboard do pipeline)
export const LIMITE_CHUVA_7D_MM = 20;
export const LIMITE_US_AQI = 100;

export type AlertaAmbiental = 'chuva_acumulada_alta' | 'qualidade_ar_ruim';

export interface ClimaAtual {
  coletadoEm: string;
  temperaturaC: number | null;
  umidadePct: number | null;
  precipitacaoMm: number | null;
  ventoKmh: number | null;
  codigoTempo: number | null;
}

export interface QualidadeAr {
  coletadoEm: string;
  pm10: number | null;
  pm25: number | null;
  ozonio: number | null;
  usAqi: number | null;
}

export interface HistoricoDia {
  data: string;
  temperaturaMaxC: number | null;
  temperaturaMinC: number | null;
  precipitacaoMm: number | null;
}

export interface CidadeAmbiental {
  cidade: string;
  clima: ClimaAtual | null;
  qualidadeAr: QualidadeAr | null;
  historico: HistoricoDia[];
  precipitacaoAcumulada7d: number;
  alertas: AlertaAmbiental[];
}

export interface EnvironmentSummary {
  geradoEm: string;
  cidades: CidadeAmbiental[];
}

const SQL_CLIMA = `
  SELECT DISTINCT ON (cidade) cidade, coletado_em, temperatura_c, umidade_relativa_pct,
         precipitacao_mm, vento_kmh, codigo_tempo
  FROM clima_atual
  ORDER BY cidade, coletado_em DESC`;

const SQL_AR = `
  SELECT DISTINCT ON (cidade) cidade, coletado_em, pm10, pm2_5, ozonio, indice_us_aqi
  FROM qualidade_ar
  ORDER BY cidade, coletado_em DESC`;

// Os 7 dias mais recentes de cada cidade (o pipeline acumula datas a cada execução)
const SQL_HISTORICO = `
  SELECT cidade, data, temperatura_max_c, temperatura_min_c, precipitacao_total_mm
  FROM (
    SELECT h.*, MAX(data) OVER (PARTITION BY cidade) AS ultima
    FROM historico_clima h
  ) t
  WHERE data::date >= ultima::date - 6
  ORDER BY cidade, data`;

// O driver devolve bigint como texto: converte para número e preserva null
const num = (valor: unknown): number | null => (valor === null || valor === undefined ? null : Number(valor));

function montarCidades(clima: any[], ar: any[], historico: any[]): CidadeAmbiental[] {
  const nomes = new Set<string>([...clima, ...ar, ...historico].map((linha) => linha.cidade));

  return [...nomes].sort().map((cidade) => {
    const c = clima.find((linha) => linha.cidade === cidade);
    const a = ar.find((linha) => linha.cidade === cidade);
    const dias: HistoricoDia[] = historico
      .filter((linha) => linha.cidade === cidade)
      .map((linha) => ({
        data: linha.data,
        temperaturaMaxC: num(linha.temperatura_max_c),
        temperaturaMinC: num(linha.temperatura_min_c),
        precipitacaoMm: num(linha.precipitacao_total_mm),
      }));

    const precipitacaoAcumulada7d = Number(dias.reduce((soma, dia) => soma + (dia.precipitacaoMm ?? 0), 0).toFixed(1));
    const usAqi = a ? num(a.indice_us_aqi) : null;

    const alertas: AlertaAmbiental[] = [];
    if (precipitacaoAcumulada7d > LIMITE_CHUVA_7D_MM) alertas.push('chuva_acumulada_alta');
    if (usAqi !== null && usAqi > LIMITE_US_AQI) alertas.push('qualidade_ar_ruim');

    return {
      cidade,
      clima: c
        ? {
            coletadoEm: c.coletado_em,
            temperaturaC: num(c.temperatura_c),
            umidadePct: num(c.umidade_relativa_pct),
            precipitacaoMm: num(c.precipitacao_mm),
            ventoKmh: num(c.vento_kmh),
            codigoTempo: num(c.codigo_tempo),
          }
        : null,
      qualidadeAr: a
        ? {
            coletadoEm: a.coletado_em,
            pm10: num(a.pm10),
            pm25: num(a.pm2_5),
            ozonio: num(a.ozonio),
            usAqi,
          }
        : null,
      historico: dias,
      precipitacaoAcumulada7d,
      alertas,
    };
  });
}

async function consultarNeon(): Promise<EnvironmentSummary> {
  const neon = getNeonReader();
  if (!neon) {
    console.warn('[Environment] NEON_DATABASE_URL não configurada no servidor.');
    throw new AppError(503, 'O painel ambiental está indisponível no momento.');
  }

  const [clima, ar, historico] = await Promise.all([
    neon.query(SQL_CLIMA),
    neon.query(SQL_AR),
    neon.query(SQL_HISTORICO),
  ]);

  return {
    geradoEm: new Date().toISOString(),
    cidades: montarCidades(clima.rows, ar.rows, historico.rows),
  };
}

let cache: { valor: EnvironmentSummary; expiraEm: number } | null = null;
let emAndamento: Promise<EnvironmentSummary> | null = null;

export function resetEnvironmentCache() {
  cache = null;
  emAndamento = null;
}

export function expireEnvironmentCache() {
  if (cache) cache.expiraEm = 0;
  emAndamento = null;
}

async function atualizar(): Promise<EnvironmentSummary> {
  try {
    const valor = await consultarNeon();
    cache = { valor, expiraEm: Date.now() + ENVIRONMENT_CACHE_TTL_SECONDS * 1000 };
    return valor;
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.warn('[Environment] Falha ao consultar o Neon:', (error as Error).message);
    // Melhor mostrar o último dado conhecido do que derrubar a tela
    if (cache) return cache.valor;
    throw new AppError(502, 'Não foi possível consultar os dados ambientais no momento.');
  }
}

export const environmentService = {
  async summary(): Promise<EnvironmentSummary> {
    if (cache && cache.expiraEm > Date.now()) return cache.valor;

    // Várias aberturas simultâneas da tela compartilham uma única consulta
    emAndamento ??= atualizar().finally(() => {
      emAndamento = null;
    });
    return emAndamento;
  },
};

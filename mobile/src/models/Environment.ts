// Painel ambiental da RMR: clima e qualidade do ar vindos do banco do pipeline de dados (via GET /environment/summary)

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

const CITY_NAMES: Record<string, string> = {
  recife: 'Recife',
  olinda: 'Olinda',
  jaboatao_dos_guararapes: 'Jaboatão dos Guararapes',
  paulista: 'Paulista',
};

export function cityName(cidade: string) {
  return CITY_NAMES[cidade] ?? cidade;
}

export const ALERT_TEXT: Record<AlertaAmbiental, { title: string; description: string }> = {
  chuva_acumulada_alta: {
    title: 'Chuva acumulada alta',
    description: 'Risco maior de chamados de alagamento e buracos. Vale priorizar EMLURB e SEMC nesta região.',
  },
  qualidade_ar_ruim: {
    title: 'Qualidade do ar ruim',
    description: 'Atenção da saúde pública e possível ação de fiscalização ambiental.',
  },
};

export type AqiTone = 'success' | 'warning' | 'danger' | 'muted';

// Mesmos limites do dashboard do pipeline: até 50 bom, até 100 moderado, acima disso ruim
export function aqiLevel(aqi: number | null): { label: string; tone: AqiTone } {
  if (aqi === null) return { label: 'sem dado', tone: 'muted' };
  if (aqi <= 50) return { label: 'Bom', tone: 'success' };
  if (aqi <= 100) return { label: 'Moderado', tone: 'warning' };
  return { label: 'Ruim', tone: 'danger' };
}

export function formatNumber(value: number | null, unit: string, digits = 1) {
  if (value === null) return '–';
  return `${value.toLocaleString('pt-BR', { maximumFractionDigits: digits })} ${unit}`;
}

// '2026-11-22' -> '22/11'
export function formatDay(isoDate: string) {
  const [, month, day] = isoDate.split('-');
  return month && day ? `${day.slice(0, 2)}/${month}` : isoDate;
}

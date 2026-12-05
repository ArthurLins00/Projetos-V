import type { Ionicons } from '@expo/vector-icons';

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

export const PRIORIDADES: Record<Prioridade, { label: string; tone: AqiTone }> = {
  alta: { label: 'Alta', tone: 'danger' },
  media: { label: 'Média', tone: 'warning' },
  baixa: { label: 'Baixa', tone: 'success' },
};

export function plural(total: number, singular: string, pluralizado: string) {
  return `${total} ${total === 1 ? singular : pluralizado}`;
}

export interface FerramentaMcp {
  nome: string;
  argumentos: Record<string, unknown>;
}

export interface EnvironmentAnswer {
  resposta: string;
  ferramentas: FerramentaMcp[];
}

const FONTES_DA_RESPOSTA: Record<string, string> = {
  listar_cidades: 'cidades monitoradas',
  condicoes_atuais: 'condições atuais',
  historico_cidade: 'histórico de 7 dias',
  ranking_cidades: 'comparação entre cidades',
  alertas_ativos: 'alertas',
  chamados_x_chuva: 'chuva e chamados',
};

export function answerSources(ferramentas: FerramentaMcp[]): string | null {
  const fontes = [...new Set(ferramentas.map((f) => FONTES_DA_RESPOSTA[f.nome] ?? f.nome))];
  return fontes.length ? fontes.join(', ') : null;
}

export function latestCollection(summary: EnvironmentSummary | null): string | null {
  const momentos = (summary?.cidades ?? [])
    .flatMap((c) => [c.clima?.coletadoEm, c.qualidadeAr?.coletadoEm])
    .filter((valor): valor is string => !!valor && !Number.isNaN(Date.parse(valor)));
  if (!momentos.length) return null;
  return momentos.reduce((maisRecente, valor) => (Date.parse(valor) > Date.parse(maisRecente) ? valor : maisRecente));
}

export const PERGUNTA_MAX_LENGTH = 500;

export const PERGUNTAS_SUGERIDAS = [
  'Qual cidade teve mais chuva nos últimos 7 dias?',
  'Tem alguma cidade em alerta?',
  'Compare a temperatura de Recife e Olinda.',
  'Onde devo priorizar equipes?',
];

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

export function aqiLevel(aqi: number | null): { label: string; tone: AqiTone } {
  if (aqi === null) return { label: 'sem dado', tone: 'muted' };
  if (aqi <= 50) return { label: 'Bom', tone: 'success' };
  if (aqi <= 100) return { label: 'Moderado', tone: 'warning' };
  return { label: 'Ruim', tone: 'danger' };
}

type IconName = keyof typeof Ionicons.glyphMap;

const WEATHER_CODES: { codes: number[]; label: string; icon: IconName }[] = [
  { codes: [0], label: 'Céu limpo', icon: 'sunny-outline' },
  { codes: [1], label: 'Predominantemente limpo', icon: 'partly-sunny-outline' },
  { codes: [2], label: 'Parcialmente nublado', icon: 'partly-sunny-outline' },
  { codes: [3], label: 'Nublado', icon: 'cloudy-outline' },
  { codes: [45, 48], label: 'Neblina', icon: 'cloud-outline' },
  { codes: [51, 53, 55, 56, 57], label: 'Garoa', icon: 'rainy-outline' },
  { codes: [61], label: 'Chuva fraca', icon: 'rainy-outline' },
  { codes: [63], label: 'Chuva moderada', icon: 'rainy-outline' },
  { codes: [65, 66, 67], label: 'Chuva forte', icon: 'rainy-outline' },
  { codes: [71, 73, 75, 77, 85, 86], label: 'Neve', icon: 'snow-outline' },
  { codes: [80], label: 'Pancadas de chuva fracas', icon: 'rainy-outline' },
  { codes: [81], label: 'Pancadas de chuva', icon: 'rainy-outline' },
  { codes: [82], label: 'Pancadas de chuva fortes', icon: 'thunderstorm-outline' },
  { codes: [95], label: 'Trovoada', icon: 'thunderstorm-outline' },
  { codes: [96, 99], label: 'Trovoada com granizo', icon: 'thunderstorm-outline' },
];

export function weatherCondition(code: number | null): { label: string; icon: IconName } | null {
  if (code === null) return null;
  const match = WEATHER_CODES.find((entry) => entry.codes.includes(code));
  return match ? { label: match.label, icon: match.icon } : null;
}

export function formatNumber(value: number | null, unit: string, digits = 1) {
  if (value === null) return '–';
  return `${value.toLocaleString('pt-BR', { maximumFractionDigits: digits })} ${unit}`;
}

export function formatDay(isoDate: string) {
  const [, month, day] = isoDate.split('-');
  return month && day ? `${day.slice(0, 2)}/${month}` : isoDate;
}

export interface EnvironmentRefresh {
  atualizadoEm: string;
  cidadesAtualizadas: string[];
  cidadesComFalha: string[];
  aguardeSegundos: number;
}

export function refreshMessage(result: EnvironmentRefresh): string {
  if (result.cidadesComFalha.length === 0) return 'Informações atualizadas.';
  return `Atualização parcial. Sem dados novos de: ${result.cidadesComFalha.map(cityName).join(', ')}.`;
}

export function refreshLabel(updating: boolean, waitSeconds: number): string {
  if (updating) return 'Atualizando…';
  return waitSeconds > 0 ? `Atualizar informações (${waitSeconds} s)` : 'Atualizar informações';
}

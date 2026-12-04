import { ENVIRONMENT_PREFECT_API_URL, ENVIRONMENT_REFRESH_TIMEOUT_SECONDS } from '../config/env';
import { AppError } from '../middlewares/errorMiddleware';
import { expireEnvironmentCache } from './environmentService';

export const INTERVALO_ATUALIZACAO_SEGUNDOS = 60;

const FLUXO = 'pipeline-fiscalize-smartcity';
const CIDADES = ['recife', 'olinda', 'jaboatao_dos_guararapes', 'paulista'];
const ESTADOS_FINAIS = ['COMPLETED', 'FAILED', 'CRASHED', 'CANCELLED'];
const INTERVALO_CONSULTA_MS = 2_000;
const TIMEOUT_REQUISICAO_MS = 8_000;
const TENTATIVAS_DISPARO = 5;
const PAUSA_ENTRE_TENTATIVAS_MS = 500;

export interface EnvironmentRefresh {
  atualizadoEm: string;
  cidadesAtualizadas: string[];
  cidadesComFalha: string[];
  aguardeSegundos: number;
}

let liberadoEm = 0;
let emAndamento = false;

export function resetEnvironmentRefresh() {
  liberadoEm = 0;
  emAndamento = false;
}

const segundosRestantes = () => Math.max(0, Math.ceil((liberadoEm - Date.now()) / 1000));

const esperar = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

class RespostaPrefect extends Error {
  constructor(public status: number, caminho: string) {
    super(`Prefect respondeu ${status} em ${caminho}`);
  }
}

async function prefect<T>(caminho: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${ENVIRONMENT_PREFECT_API_URL}${caminho}`, {
    ...init,
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(TIMEOUT_REQUISICAO_MS),
  });
  if (!response.ok) throw new RespostaPrefect(response.status, caminho);
  return (await response.json()) as T;
}

async function disparar(cidade: string): Promise<string> {
  const deployment = await prefect<{ id: string }>(`/deployments/name/${FLUXO}/${cidade}-cron`);
  for (let tentativa = 1; ; tentativa++) {
    try {
      const execucao = await prefect<{ id: string }>(`/deployments/${deployment.id}/create_flow_run`, {
        method: 'POST',
        body: '{}',
      });
      return execucao.id;
    } catch (error) {
      const temporario = error instanceof RespostaPrefect && error.status >= 500;
      if (!temporario || tentativa === TENTATIVAS_DISPARO) throw error;
      await esperar(PAUSA_ENTRE_TENTATIVAS_MS * tentativa);
    }
  }
}

async function dispararEmSequencia(): Promise<PromiseSettledResult<string>[]> {
  const disparos: PromiseSettledResult<string>[] = [];
  for (const cidade of CIDADES) {
    disparos.push(...(await Promise.allSettled([disparar(cidade)])));
  }
  return disparos;
}

async function acompanhar(id: string, limite: number): Promise<string> {
  for (;;) {
    const estado = await prefect<{ state_type: string }>(`/flow_runs/${id}`)
      .then((execucao) => execucao.state_type)
      .catch(() => null);
    if (estado && ESTADOS_FINAIS.includes(estado)) return estado;
    if (Date.now() >= limite) return 'TIMEOUT';
    await esperar(INTERVALO_CONSULTA_MS);
  }
}

async function executar(): Promise<EnvironmentRefresh> {
  const disparos = await dispararEmSequencia();

  if (disparos.every((disparo) => disparo.status === 'rejected')) {
    const primeiro = disparos[0] as PromiseRejectedResult;
    console.warn('[Environment] Falha ao acionar o Prefect:', (primeiro.reason as Error).message);
    liberadoEm = 0;
    throw new AppError(503, 'A atualização dos dados está indisponível no momento.');
  }

  const limite = Date.now() + ENVIRONMENT_REFRESH_TIMEOUT_SECONDS * 1000;
  const estados = await Promise.all(
    disparos.map((disparo) => (disparo.status === 'fulfilled' ? acompanhar(disparo.value, limite) : 'FAILED'))
  );

  const cidadesAtualizadas = CIDADES.filter((_, i) => estados[i] === 'COMPLETED');
  const cidadesComFalha = CIDADES.filter((_, i) => estados[i] !== 'COMPLETED');
  if (cidadesComFalha.length > 0) {
    console.warn('[Environment] Coleta sem sucesso:', CIDADES.map((cidade, i) => `${cidade}=${estados[i]}`).join(', '));
  }

  if (cidadesAtualizadas.length === 0) {
    if (estados.includes('TIMEOUT')) {
      throw new AppError(504, 'A coleta dos dados está demorando mais que o normal. Tente novamente em instantes.');
    }
    throw new AppError(502, 'Não foi possível coletar os dados agora.');
  }

  expireEnvironmentCache();

  return {
    atualizadoEm: new Date().toISOString(),
    cidadesAtualizadas,
    cidadesComFalha,
    aguardeSegundos: segundosRestantes(),
  };
}

export const environmentRefreshService = {
  async refresh(): Promise<EnvironmentRefresh> {
    if (emAndamento) {
      throw new AppError(429, 'Já existe uma atualização em andamento.', {
        aguardeSegundos: Math.max(segundosRestantes(), 5),
      });
    }
    const aguardeSegundos = segundosRestantes();
    if (aguardeSegundos > 0) {
      throw new AppError(429, `Aguarde ${aguardeSegundos} s para atualizar novamente.`, { aguardeSegundos });
    }

    emAndamento = true;
    liberadoEm = Date.now() + INTERVALO_ATUALIZACAO_SEGUNDOS * 1000;
    try {
      return await executar();
    } finally {
      emAndamento = false;
    }
  },
};

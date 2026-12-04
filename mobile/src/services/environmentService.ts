import { api } from './api';
import { EnvironmentAnswer, EnvironmentCrossing, EnvironmentRefresh, EnvironmentSummary } from '../models/Environment';

const ASK_TIMEOUT_MS = 60_000;
const REFRESH_TIMEOUT_MS = 200_000;

export const environmentService = {
  async summary(): Promise<EnvironmentSummary> {
    const response = await api.get<EnvironmentSummary>('/environment/summary');
    return response.data;
  },

  async crossing(): Promise<EnvironmentCrossing> {
    const response = await api.get<EnvironmentCrossing>('/environment/crossing');
    return response.data;
  },

  async update(): Promise<EnvironmentRefresh> {
    const response = await api.post<EnvironmentRefresh>('/environment/refresh', undefined, { timeout: REFRESH_TIMEOUT_MS });
    return response.data;
  },

  async ask(pergunta: string): Promise<EnvironmentAnswer> {
    const response = await api.post<EnvironmentAnswer>('/environment/ask', { pergunta }, { timeout: ASK_TIMEOUT_MS });
    return response.data;
  },
};

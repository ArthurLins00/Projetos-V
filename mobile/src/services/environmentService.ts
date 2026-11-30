import { api } from './api';
import { EnvironmentAnswer, EnvironmentSummary } from '../models/Environment';

const ASK_TIMEOUT_MS = 60_000;

export const environmentService = {
  async summary(): Promise<EnvironmentSummary> {
    const response = await api.get<EnvironmentSummary>('/environment/summary');
    return response.data;
  },

  async ask(pergunta: string): Promise<EnvironmentAnswer> {
    const response = await api.post<EnvironmentAnswer>('/environment/ask', { pergunta }, { timeout: ASK_TIMEOUT_MS });
    return response.data;
  },
};

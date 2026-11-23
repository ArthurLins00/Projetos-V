import { api } from './api';
import { EnvironmentSummary } from '../models/Environment';

export const environmentService = {
  async summary(): Promise<EnvironmentSummary> {
    const response = await api.get<EnvironmentSummary>('/environment/summary');
    return response.data;
  },
};

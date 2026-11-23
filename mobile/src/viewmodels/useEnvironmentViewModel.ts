import { useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { environmentService } from '../services/environmentService';
import { getApiErrorMessage } from '../services/api';
import { CidadeAmbiental, EnvironmentSummary } from '../models/Environment';

export function useEnvironmentViewModel() {
  const [summary, setSummary] = useState<EnvironmentSummary | null>(null);
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const result = await environmentService.summary();
      setSummary(result);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Não foi possível carregar o painel ambiental.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const refresh = () => {
    setRefreshing(true);
    load();
  };

  const retry = () => {
    setLoading(true);
    load();
  };

  const cities = summary?.cidades ?? [];
  // Sem escolha (ou se a cidade escolhida sumiu da resposta), mostra a primeira
  const current: CidadeAmbiental | null = cities.find((c) => c.cidade === selectedCity) ?? cities[0] ?? null;
  const maxRain = Math.max(1, ...cities.map((c) => c.precipitacaoAcumulada7d));

  return {
    summary,
    cities,
    current,
    maxRain,
    selectCity: setSelectedCity,
    loading,
    refreshing,
    error,
    refresh,
    retry,
  };
}

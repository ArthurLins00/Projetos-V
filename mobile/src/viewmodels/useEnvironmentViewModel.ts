import { useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { environmentService } from '../services/environmentService';
import { getApiErrorMessage } from '../services/api';
import { isNetworkError, offlineCache } from '../services/offlineCache';
import { CidadeAmbiental, EnvironmentAnswer, EnvironmentSummary } from '../models/Environment';

const CACHE_KEY = 'environment:summary';

export function useEnvironmentViewModel() {
  const [summary, setSummary] = useState<EnvironmentSummary | null>(null);
  const [cachedAt, setCachedAt] = useState<string | null>(null);
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [answer, setAnswer] = useState<EnvironmentAnswer | null>(null);
  const [askError, setAskError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const result = await environmentService.summary();
      setSummary(result);
      setCachedAt(null);
      setError(null);
      offlineCache.write(CACHE_KEY, result);
    } catch (err) {
      const cached = isNetworkError(err) ? await offlineCache.read<EnvironmentSummary>(CACHE_KEY) : null;
      if (cached) {
        setSummary(cached.data);
        setCachedAt(cached.savedAt);
        setError(null);
      } else {
        setError(getApiErrorMessage(err, 'Não foi possível carregar o painel ambiental.'));
      }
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

  const ask = async (text?: string) => {
    const content = (text ?? question).trim();
    if (!content || asking) return;

    if (text !== undefined) setQuestion(text);
    setAsking(true);
    setAskError(null);
    setAnswer(null);
    try {
      setAnswer(await environmentService.ask(content));
    } catch (err) {
      setAskError(getApiErrorMessage(err, 'Não foi possível obter a resposta agora.'));
    } finally {
      setAsking(false);
    }
  };

  const cities = summary?.cidades ?? [];
  const current: CidadeAmbiental | null = cities.find((c) => c.cidade === selectedCity) ?? cities[0] ?? null;
  const maxRain = Math.max(1, ...cities.map((c) => c.precipitacaoAcumulada7d));

  return {
    summary,
    cachedAt,
    cities,
    current,
    maxRain,
    selectCity: setSelectedCity,
    loading,
    refreshing,
    error,
    refresh,
    retry,
    question,
    setQuestion,
    asking,
    answer,
    askError,
    ask,
  };
}

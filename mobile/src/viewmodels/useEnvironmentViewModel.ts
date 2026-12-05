import { useState, useCallback, useEffect } from 'react';
import { useFocusEffect } from 'expo-router';
import { environmentService } from '../services/environmentService';
import { getApiErrorMessage } from '../services/api';
import { isNetworkError, offlineCache } from '../services/offlineCache';
import { CidadeAmbiental, EnvironmentAnswer, EnvironmentCrossing, EnvironmentSummary, refreshMessage } from '../models/Environment';

const CACHE_KEY = 'environment:summary';
const CROSSING_CACHE_KEY = 'environment:crossing';
const REFRESH_INTERVAL_SECONDS = 60;

export function useEnvironmentViewModel() {
  const [summary, setSummary] = useState<EnvironmentSummary | null>(null);
  const [crossing, setCrossing] = useState<EnvironmentCrossing | null>(null);
  const [crossingError, setCrossingError] = useState<string | null>(null);
  const [cachedAt, setCachedAt] = useState<string | null>(null);
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [answer, setAnswer] = useState<EnvironmentAnswer | null>(null);
  const [askError, setAskError] = useState<string | null>(null);

  const [updating, setUpdating] = useState(false);
  const [availableAt, setAvailableAt] = useState(0);
  const [waitSeconds, setWaitSeconds] = useState(0);
  const [updateResult, setUpdateResult] = useState<string | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);

  useEffect(() => {
    const remaining = () => Math.max(0, Math.ceil((availableAt - Date.now()) / 1000));
    setWaitSeconds(remaining());
    if (remaining() === 0) return;
    const timer = setInterval(() => {
      setWaitSeconds(remaining());
      if (remaining() === 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [availableAt]);

  const loadCrossing = useCallback(async () => {
    try {
      const result = await environmentService.crossing();
      setCrossing(result);
      setCrossingError(null);
      offlineCache.write(CROSSING_CACHE_KEY, result);
    } catch (err) {
      const cached = isNetworkError(err) ? await offlineCache.read<EnvironmentCrossing>(CROSSING_CACHE_KEY) : null;
      if (cached) {
        setCrossing(cached.data);
        setCrossingError(null);
      } else {
        setCrossingError(getApiErrorMessage(err, 'Não foi possível cruzar a chuva com os chamados.'));
      }
    }
  }, []);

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
      loadCrossing();
    }, [load, loadCrossing])
  );

  const refresh = () => {
    setRefreshing(true);
    load();
    loadCrossing();
  };

  const retry = () => {
    setLoading(true);
    load();
    loadCrossing();
  };

  const update = async () => {
    if (updating || waitSeconds > 0) return;

    const startedAt = Date.now();
    setUpdating(true);
    setUpdateResult(null);
    setUpdateError(null);
    setAvailableAt(startedAt + REFRESH_INTERVAL_SECONDS * 1000);
    try {
      const result = await environmentService.update();
      await Promise.all([load(), loadCrossing()]);
      setUpdateResult(refreshMessage(result));
    } catch (err: any) {
      const status = err?.response?.status;
      const wait = err?.response?.data?.details?.aguardeSegundos;
      if (typeof wait === 'number') setAvailableAt(Date.now() + wait * 1000);
      else if (!status || status === 503) setAvailableAt(0);
      setUpdateError(getApiErrorMessage(err, 'Não foi possível atualizar as informações.'));
    } finally {
      setUpdating(false);
    }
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
    crossing,
    crossingError,
    currentCrossing: crossing?.cidades.find((c) => c.cidade === current?.cidade) ?? null,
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
    update,
    updating,
    waitSeconds,
    updateResult,
    updateError,
    question,
    setQuestion,
    asking,
    answer,
    askError,
    ask,
  };
}

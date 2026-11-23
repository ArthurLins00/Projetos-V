import React from 'react';
import { View, Text, ScrollView, RefreshControl, ActivityIndicator, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEnvironmentViewModel } from '../viewmodels/useEnvironmentViewModel';
import { Chip, EmptyState, ScrollableRow } from '../components/ui';
import { formatSnapshotTime } from '../models/Management';
import { ALERT_TEXT, AqiTone, aqiLevel, cityName, formatDay, formatNumber } from '../models/Environment';
import { makeStyles, radius, shadow, useTheme } from '../theme';

interface TileProps {
  label: string;
  value: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  testID?: string;
}

function Tile({ label, value, icon, color, testID }: TileProps) {
  const styles = useStyles();
  return (
    <View testID={testID} style={styles.tile} accessible accessibilityLabel={`${label}: ${value}`}>
      <Ionicons name={icon} size={18} color={color} />
      <Text style={styles.tileValue} numberOfLines={1}>{value}</Text>
      <Text style={styles.tileLabel} numberOfLines={1}>{label}</Text>
    </View>
  );
}

export function EnvironmentView() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const vm = useEnvironmentViewModel();

  const toneColor: Record<AqiTone, string> = {
    success: colors.success,
    warning: colors.warning,
    danger: colors.danger,
    muted: colors.textSubtle,
  };

  if (vm.loading) {
    return <ActivityIndicator testID="environment-loading" style={styles.loader} size="large" color={colors.primary} />;
  }

  if (!vm.current) {
    return (
      <View testID="environment-error" style={styles.container}>
        <EmptyState
          icon="cloud-offline-outline"
          title={vm.error ?? 'Ainda não há dados ambientais.'}
          description={vm.error ? 'Verifique a conexão e tente novamente.' : 'Rode a coleta para popular o painel.'}
        />
        <Pressable accessibilityRole="button" onPress={vm.retry} style={styles.retry}>
          <Text style={styles.retryText}>Tentar novamente</Text>
        </Pressable>
      </View>
    );
  }

  const { current } = vm;
  const clima = current.clima;
  const ar = current.qualidadeAr;
  const nivel = aqiLevel(ar?.usAqi ?? null);
  const maiorChuvaDia = Math.max(1, ...current.historico.map((d) => d.precipitacaoMm ?? 0));
  const coleta = formatSnapshotTime(clima?.coletadoEm ?? ar?.coletadoEm ?? null);

  return (
    <ScrollView
      testID="environment-view"
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingBottom: 32 + insets.bottom }]}
      refreshControl={<RefreshControl refreshing={vm.refreshing} onRefresh={vm.refresh} tintColor={colors.primary} colors={[colors.primary]} />}
    >
      <Text style={styles.intro}>
        Clima e qualidade do ar da Região Metropolitana do Recife, usados para apoiar a priorização de chamados.
      </Text>

      <ScrollableRow testID="environment-cities" contentContainerStyle={styles.chips}>
        {vm.cities.map((c) => (
          <Chip
            key={c.cidade}
            testID={`environment-city-${c.cidade}`}
            label={cityName(c.cidade)}
            selected={c.cidade === current.cidade}
            onPress={() => vm.selectCity(c.cidade)}
          />
        ))}
      </ScrollableRow>

      {current.alertas.map((alerta) => (
        <View key={alerta} testID={`environment-alert-${alerta}`} style={styles.alert} accessibilityRole="alert">
          <Ionicons name="warning" size={20} color={colors.danger} />
          <View style={styles.alertText}>
            <Text style={styles.alertTitle}>{ALERT_TEXT[alerta].title}</Text>
            <Text style={styles.alertDescription}>{ALERT_TEXT[alerta].description}</Text>
          </View>
        </View>
      ))}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Condições atuais</Text>
        <View style={styles.tiles}>
          <Tile testID="environment-temp" label="Temperatura" value={formatNumber(clima?.temperaturaC ?? null, '°C')} icon="thermometer-outline" color={colors.danger} />
          <Tile label="Umidade" value={formatNumber(clima?.umidadePct ?? null, '%', 0)} icon="water-outline" color={colors.primary} />
        </View>
        <View style={styles.tiles}>
          <Tile label="Precipitação" value={formatNumber(clima?.precipitacaoMm ?? null, 'mm')} icon="rainy-outline" color={colors.primary} />
          <Tile label="Vento" value={formatNumber(clima?.ventoKmh ?? null, 'km/h')} icon="flag-outline" color={colors.textMuted} />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Qualidade do ar</Text>
        {ar ? (
          <>
            <View style={styles.aqiRow} testID="environment-aqi">
              <Text style={[styles.aqiValue, { color: toneColor[nivel.tone] }]}>{ar.usAqi ?? '–'}</Text>
              <View style={styles.aqiText}>
                <Text style={[styles.aqiLevel, { color: toneColor[nivel.tone] }]}>{nivel.label}</Text>
                <Text style={styles.muted}>Índice US AQI</Text>
              </View>
            </View>
            <View style={styles.tiles}>
              <Tile label="PM2.5" value={formatNumber(ar.pm25, 'µg/m³')} icon="cloud-outline" color={colors.textMuted} />
              <Tile label="PM10" value={formatNumber(ar.pm10, 'µg/m³')} icon="cloud-outline" color={colors.textMuted} />
            </View>
          </>
        ) : (
          <Text style={styles.muted}>Sem dado de qualidade do ar para esta cidade.</Text>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Últimos 7 dias</Text>
        {current.historico.length === 0 ? (
          <Text style={styles.muted}>Sem histórico para esta cidade.</Text>
        ) : (
          <>
            <Text style={styles.sectionLabel}>Chuva por dia · temperatura mín/máx</Text>
            {current.historico.map((dia) => (
              <View
                key={dia.data}
                style={styles.dayRow}
                accessible
                accessibilityLabel={`${formatDay(dia.data)}: ${formatNumber(dia.precipitacaoMm, 'mm')} de chuva, ${formatNumber(dia.temperaturaMinC, '°C', 0)} a ${formatNumber(dia.temperaturaMaxC, '°C', 0)}`}
              >
                <Text style={styles.dayLabel}>{formatDay(dia.data)}</Text>
                <View style={styles.dayTrack}>
                  <View style={[styles.fill, { width: `${((dia.precipitacaoMm ?? 0) / maiorChuvaDia) * 100}%` }]} />
                </View>
                <Text style={styles.dayRain}>{formatNumber(dia.precipitacaoMm, 'mm')}</Text>
                <Text style={styles.dayTemp}>
                  {dia.temperaturaMinC === null ? '–' : Math.round(dia.temperaturaMinC)}° / {dia.temperaturaMaxC === null ? '–' : Math.round(dia.temperaturaMaxC)}°
                </Text>
              </View>
            ))}
            <Text style={styles.total}>Acumulado: {formatNumber(current.precipitacaoAcumulada7d, 'mm')}</Text>
          </>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Chuva acumulada nas cidades (7 dias)</Text>
        {vm.cities.map((c) => (
          <View key={c.cidade} style={styles.barRow} accessible accessibilityLabel={`${cityName(c.cidade)}: ${formatNumber(c.precipitacaoAcumulada7d, 'mm')}`}>
            <View style={styles.barLabelRow}>
              <Text style={styles.barLabel} numberOfLines={1}>{cityName(c.cidade)}</Text>
              <Text style={styles.barValue}>{formatNumber(c.precipitacaoAcumulada7d, 'mm')}</Text>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, c.alertas.includes('chuva_acumulada_alta') && styles.fillAlert, { width: `${(c.precipitacaoAcumulada7d / vm.maxRain) * 100}%` }]} />
            </View>
          </View>
        ))}
      </View>

      {coleta && (
        <Text testID="environment-collected-at" style={styles.footer}>
          Última coleta {coleta}. Dados da Open-Meteo, tratados pelo pipeline do projeto.
        </Text>
      )}
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16 },
  loader: { flex: 1, backgroundColor: colors.background },
  intro: { fontSize: 13, color: colors.textMuted, marginBottom: 12 },
  chips: { gap: 8, paddingBottom: 12 },
  retry: { alignSelf: 'center', paddingVertical: 10, paddingHorizontal: 18, borderRadius: radius.md, backgroundColor: colors.primarySoft },
  retryText: { fontSize: 14, fontWeight: '700', color: colors.primary },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 16, marginBottom: 16, ...shadow(1) },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 12 },
  tiles: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  tile: { flex: 1, padding: 12, borderRadius: radius.md, backgroundColor: colors.surfaceMuted, gap: 2 },
  tileValue: { fontSize: 18, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] },
  tileLabel: { fontSize: 11, fontWeight: '600', color: colors.textMuted },
  alert: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', padding: 14, borderRadius: radius.lg, backgroundColor: colors.dangerSoft, marginBottom: 12 },
  alertText: { flex: 1, gap: 2 },
  alertTitle: { fontSize: 14, fontWeight: '700', color: colors.danger },
  alertDescription: { fontSize: 13, color: colors.text },
  aqiRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 12 },
  aqiValue: { fontSize: 40, fontWeight: '800', fontVariant: ['tabular-nums'] },
  aqiText: { gap: 2 },
  aqiLevel: { fontSize: 16, fontWeight: '700' },
  muted: { fontSize: 13, color: colors.textMuted },
  sectionLabel: { fontSize: 12, fontWeight: '700', color: colors.textSubtle, textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 8 },
  dayRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  dayLabel: { width: 42, fontSize: 12, fontWeight: '600', color: colors.textMuted, fontVariant: ['tabular-nums'] },
  dayRain: { width: 58, fontSize: 12, fontWeight: '600', color: colors.text, textAlign: 'right', fontVariant: ['tabular-nums'] },
  dayTemp: { width: 62, fontSize: 12, color: colors.textMuted, textAlign: 'right', fontVariant: ['tabular-nums'] },
  total: { fontSize: 12, fontWeight: '700', color: colors.text, marginTop: 4 },
  track: { height: 8, borderRadius: radius.pill, backgroundColor: colors.surfaceMuted, overflow: 'hidden' },
  dayTrack: { flex: 1, height: 8, borderRadius: radius.pill, backgroundColor: colors.surfaceMuted, overflow: 'hidden' },
  fill: { height: 8, borderRadius: radius.pill, backgroundColor: colors.primary },
  fillAlert: { backgroundColor: colors.danger },
  barRow: { marginBottom: 10 },
  barLabelRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginBottom: 4 },
  barLabel: { flex: 1, fontSize: 13, color: colors.text },
  barValue: { fontSize: 12, fontWeight: '600', color: colors.textMuted, fontVariant: ['tabular-nums'] },
  footer: { fontSize: 11, color: colors.textSubtle, textAlign: 'center' },
}));

import React from 'react';
import { View, Text, TextInput, ScrollView, RefreshControl, ActivityIndicator, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEnvironmentViewModel } from '../viewmodels/useEnvironmentViewModel';
import { Button, Chip, EmptyState, Notice, ScrollableRow } from '../components/ui';
import { formatSnapshotTime } from '../models/Management';
import {
  ALERT_TEXT,
  AqiTone,
  PERGUNTAS_SUGERIDAS,
  PERGUNTA_MAX_LENGTH,
  PRIORIDADES,
  answerSources,
  aqiLevel,
  cityName,
  latestCollection,
  formatDay,
  formatNumber,
  plural,
  refreshLabel,
  weatherCondition,
} from '../models/Environment';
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
          description={vm.error ? 'Verifique a conexão e tente novamente.' : 'Os dados ainda não foram coletados. Tente novamente mais tarde.'}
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
  const condicao = weatherCondition(clima?.codigoTempo ?? null);
  const maiorChuvaDia = Math.max(1, ...current.historico.map((d) => d.precipitacaoMm ?? 0));
  const atualizadoEm = formatSnapshotTime(latestCollection(vm.summary));
  const fontesDaResposta = vm.answer ? answerSources(vm.answer.ferramentas) : null;

  return (
    <ScrollView
      testID="environment-view"
      style={styles.container}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.content, { paddingBottom: 32 + insets.bottom }]}
      refreshControl={<RefreshControl refreshing={vm.refreshing} onRefresh={vm.refresh} tintColor={colors.primary} colors={[colors.primary]} />}
    >
      <Text style={styles.intro}>
        Clima e qualidade do ar da Região Metropolitana do Recife, usados para apoiar a priorização de chamados.
      </Text>

      {atualizadoEm && (
        <View testID="environment-updated-at" style={styles.updated}>
          <Ionicons name="time-outline" size={14} color={colors.textMuted} />
          <Text style={styles.updatedText}>Dados atualizados {atualizadoEm}</Text>
        </View>
      )}

      <Button
        testID="environment-update"
        icon="refresh"
        variant="secondary"
        title={refreshLabel(vm.updating, vm.waitSeconds)}
        onPress={vm.update}
        disabled={vm.updating || vm.waitSeconds > 0 || !!vm.cachedAt}
        style={styles.update}
      />
      {vm.updateResult && (
        <Text testID="environment-update-result" style={styles.updateResult}>{vm.updateResult}</Text>
      )}
      {vm.updateError && (
        <Text testID="environment-update-error" style={styles.updateError} accessibilityRole="alert">{vm.updateError}</Text>
      )}

      {vm.cachedAt && (
        <Notice
          testID="environment-cache-notice"
          icon="cloud-offline-outline"
          message={`Sem conexão: dados salvos ${formatSnapshotTime(vm.cachedAt) ?? 'anteriormente'}. Puxe para atualizar quando a internet voltar.`}
          style={styles.notice}
        />
      )}

      <View style={styles.card}>
        <View style={styles.askHeader}>
          <Ionicons name="sparkles" size={16} color={colors.primary} />
          <Text style={styles.askTitle}>Pergunte sobre os dados</Text>
        </View>
        <TextInput
          testID="environment-question"
          style={styles.askInput}
          placeholder="Ex.: qual cidade teve mais chuva?"
          placeholderTextColor={colors.textSubtle}
          value={vm.question}
          onChangeText={vm.setQuestion}
          onSubmitEditing={() => vm.ask()}
          returnKeyType="send"
          maxLength={PERGUNTA_MAX_LENGTH}
          editable={!vm.asking && !vm.cachedAt}
        />
        <ScrollableRow testID="environment-suggestions" contentContainerStyle={styles.chips}>
          {PERGUNTAS_SUGERIDAS.map((sugestao) => (
            <Chip key={sugestao} label={sugestao} selected={false} onPress={() => vm.ask(sugestao)} />
          ))}
        </ScrollableRow>
        <Button
          testID="environment-ask"
          icon="send"
          title={vm.asking ? 'Consultando…' : 'Perguntar'}
          onPress={() => vm.ask()}
          loading={vm.asking}
          disabled={!vm.question.trim() || !!vm.cachedAt}
        />
        {vm.askError && (
          <Text testID="environment-ask-error" style={styles.askError} accessibilityRole="alert">
            {vm.askError}
          </Text>
        )}
        {vm.answer && (
          <View testID="environment-answer" style={styles.answer}>
            <Text style={styles.answerText} selectable>{vm.answer.resposta}</Text>
            {fontesDaResposta && (
              <View style={styles.toolsRow}>
                <Ionicons name="information-circle-outline" size={13} color={colors.textSubtle} />
                <Text testID="environment-answer-sources" style={styles.toolsText}>
                  Baseado em: {fontesDaResposta}
                </Text>
              </View>
            )}
          </View>
        )}
      </View>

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

      <View style={styles.card} testID="environment-crossing">
        <Text style={styles.cardTitle}>Chuva × Chamados</Text>
        {vm.crossingError && <Text style={styles.muted}>{vm.crossingError}</Text>}
        {vm.crossing && (
          <>
            <Text style={styles.sectionLabel}>Prioridade de atendimento por cidade</Text>
            {vm.crossing.cidades.map((c) => (
              <View
                key={c.cidade}
                testID={`environment-crossing-${c.cidade}`}
                style={styles.priorityRow}
                accessible
                accessibilityLabel={`${cityName(c.cidade)}: prioridade ${PRIORIDADES[c.prioridade].label}, ${formatNumber(c.precipitacaoAcumulada7d, 'mm')} de chuva, ${plural(c.chamadosPendentes, 'chamado pendente', 'chamados pendentes')}`}
              >
                <View style={styles.priorityInfo}>
                  <Text style={styles.barLabelText}>{cityName(c.cidade)}</Text>
                  <Text style={styles.priorityDetail}>
                    {formatNumber(c.precipitacaoAcumulada7d, 'mm')} · {plural(c.chamadosAbertos, 'chamado', 'chamados')} · {plural(c.chamadosPendentes, 'pendente', 'pendentes')}
                  </Text>
                </View>
                <Text style={[styles.priorityBadge, { color: toneColor[PRIORIDADES[c.prioridade].tone], borderColor: toneColor[PRIORIDADES[c.prioridade].tone] }]}>
                  {PRIORIDADES[c.prioridade].label}
                </Text>
              </View>
            ))}
            {vm.currentCrossing && vm.currentCrossing.dias.length > 0 && (
              <View testID="environment-crossing-days">
                <Text style={[styles.sectionLabel, styles.daysTitle]}>Dia a dia em {cityName(vm.currentCrossing.cidade)}</Text>
                {vm.currentCrossing.dias.map((dia) => (
                  <View key={dia.data} style={styles.dayRow}>
                    <Text style={styles.dayLabel}>{formatDay(dia.data)}</Text>
                    <Text style={styles.crossingRain}>
                      {dia.precipitacaoMm === null ? 'chuva sem dado' : `${formatNumber(dia.precipitacaoMm, 'mm')} de chuva`}
                    </Text>
                    <Text style={styles.crossingCount}>{plural(dia.chamados, 'chamado', 'chamados')}</Text>
                  </View>
                ))}
              </View>
            )}
            <Text style={styles.crossingNote}>
              Chamados de {vm.crossing.categorias.join(', ')}. Prioridade alta: mais de {vm.crossing.limiteChuvaMm} mm em 7 dias e chamados pendentes.
            </Text>
          </>
        )}
      </View>

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitleInline}>Condições atuais</Text>
          {condicao && (
            <View testID="environment-condition" style={styles.condition} accessible accessibilityLabel={`Tempo: ${condicao.label}`}>
              <Ionicons name={condicao.icon} size={16} color={colors.primary} />
              <Text style={styles.conditionText}>{condicao.label}</Text>
            </View>
          )}
        </View>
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
                <Text style={styles.muted}>Índice de qualidade do ar</Text>
              </View>
            </View>
            <View style={styles.tiles}>
              <Tile label="Partículas finas" value={formatNumber(ar.pm25, 'µg/m³')} icon="cloud-outline" color={colors.textMuted} />
              <Tile label="Partículas inaláveis" value={formatNumber(ar.pm10, 'µg/m³')} icon="cloud-outline" color={colors.textMuted} />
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

      <Text testID="environment-source" style={styles.footer}>
        Fonte dos dados: Open-Meteo.
      </Text>
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => ({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16 },
  loader: { flex: 1, backgroundColor: colors.background },
  intro: { fontSize: 13, color: colors.textMuted, marginBottom: 12 },
  notice: { marginBottom: 12 },
  chips: { gap: 8, paddingBottom: 12 },
  retry: { alignSelf: 'center', paddingVertical: 10, paddingHorizontal: 18, borderRadius: radius.md, backgroundColor: colors.primarySoft },
  retryText: { fontSize: 14, fontWeight: '700', color: colors.primary },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 16, marginBottom: 16, ...shadow(1) },
  cardTitle: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 12 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 12 },
  cardTitleInline: { fontSize: 15, fontWeight: '700', color: colors.text },
  condition: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4, paddingHorizontal: 10, borderRadius: radius.pill, backgroundColor: colors.primarySoft, flexShrink: 1 },
  conditionText: { fontSize: 12, fontWeight: '600', color: colors.primary, flexShrink: 1 },
  tiles: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  tile: { flex: 1, padding: 12, borderRadius: radius.md, backgroundColor: colors.surfaceMuted, gap: 2 },
  tileValue: { fontSize: 18, fontWeight: '800', color: colors.text, fontVariant: ['tabular-nums'] },
  tileLabel: { fontSize: 11, fontWeight: '600', color: colors.textMuted },
  askHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  askTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  updated: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
  updatedText: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  update: { marginBottom: 12 },
  updateResult: { fontSize: 13, color: colors.textMuted, marginBottom: 12 },
  updateError: { fontSize: 13, color: colors.danger, marginBottom: 12 },
  askInput: {
    minHeight: 44,
    paddingHorizontal: 14,
    marginBottom: 10,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    fontSize: 14,
    color: colors.text,
  },
  askError: { marginTop: 12, fontSize: 13, color: colors.danger },
  answer: { marginTop: 14, padding: 14, borderRadius: radius.md, backgroundColor: colors.primarySoft, gap: 8 },
  answerText: { fontSize: 14, lineHeight: 20, color: colors.text },
  toolsRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  toolsText: { flex: 1, fontSize: 11, color: colors.textSubtle },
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
  priorityRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  priorityInfo: { flex: 1, gap: 2 },
  barLabelText: { fontSize: 13, fontWeight: '600', color: colors.text },
  priorityDetail: { fontSize: 12, color: colors.textMuted },
  priorityBadge: { fontSize: 12, fontWeight: '700', paddingVertical: 3, paddingHorizontal: 10, borderRadius: radius.pill, borderWidth: 1 },
  daysTitle: { marginTop: 8 },
  crossingRain: { flex: 1, fontSize: 12, color: colors.textMuted },
  crossingCount: { fontSize: 12, fontWeight: '600', color: colors.text },
  crossingNote: { fontSize: 11, color: colors.textSubtle, marginTop: 4 },
  footer: { fontSize: 11, color: colors.textSubtle, textAlign: 'center' },
}));

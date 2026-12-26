import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { exerciseHistory, HistoryMetric, knownExercises } from '../gym';
import { exerciseName } from '../exercises';
import { t } from '../i18n';
import { themedStyles } from '../themeContext';
import { GymSession } from '../types';
import { fmt, signed } from '../utils';
import { MosaicTile, TileHint, TileLabel } from './ui';
import WeightChart from './WeightChart';

const METRICS: HistoryMetric[] = ['weight', 'volume', 'reps'];

/** Hareket bazında gelişim: seans seans en ağır kilo, toplam hacim ya da en çok tekrar. */
export default function ExerciseProgressCard({ sessions }: { sessions: GymSession[] }) {
  /** En az iki seansta sayısı olan hareketler; en çok yapılan başta. */
  const names = useMemo(
    () =>
      knownExercises(sessions).filter((n) => METRICS.some((m) => exerciseHistory(sessions, n, m).length >= 2)),
    [sessions]
  );
  const [picked, setPicked] = useState<string | null>(null);
  const [metric, setMetric] = useState<HistoryMetric>('weight');

  const name = picked && names.includes(picked) ? picked : names[0];
  const available = METRICS.filter((m) => name && exerciseHistory(sessions, name, m).length >= 2);
  const active = available.includes(metric) ? metric : available[0];
  const points = name && active ? exerciseHistory(sessions, name, active) : [];

  if (!name) {
    return (
      <MosaicTile span="full" tone="quiet">
        <TileLabel>{t('rev.progress.title')}</TileLabel>
        <TileHint>{t('rev.progress.empty')}</TileHint>
      </MosaicTile>
    );
  }

  const chip = (key: string, label: string, on: boolean, onPress: () => void) => (
    <Pressable
      key={key}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={[s.chip, on && s.chipOn]}
    >
      <Text style={[s.chipText, on && s.chipTextOn]}>{label}</Text>
    </Pressable>
  );

  const digits = active === 'weight' ? 1 : 0;
  const unit = active === 'reps' ? t('rev.progress.repsUnit') : 'kg';
  const first = points[0].value;
  const last = points[points.length - 1].value;

  return (
    <MosaicTile span="full">
      <TileLabel>{t('rev.progress.title')}</TileLabel>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.row}>
        {names.map((n) => chip(n, exerciseName(n), n === name, () => setPicked(n)))}
      </ScrollView>
      <View style={[s.row, { flexWrap: 'wrap' }]}>
        {available.map((m) => chip(m, t(`rev.progress.${m}`), m === active, () => setMetric(m)))}
      </View>
      <WeightChart data={points.map((p) => ({ date: p.date, kg: p.value }))} height={190} />
      <TileHint>
        {t('rev.progress.summary', {
          n: points.length,
          last: `${fmt(last, digits)} ${unit}`,
          diff: `${signed(last - first, digits)} ${unit}`,
        })}
      </TileHint>
    </MosaicTile>
  );
}

const s = themedStyles((colors) => ({
  row: { flexDirection: 'row', gap: 8, marginTop: 8 },
  chip: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cardAlt,
  },
  chipOn: { backgroundColor: colors.accentDeep, borderColor: colors.accentDeep },
  chipText: { color: colors.textDim, fontSize: 13, fontWeight: '700' },
  chipTextOn: { color: colors.onAccent },
}));

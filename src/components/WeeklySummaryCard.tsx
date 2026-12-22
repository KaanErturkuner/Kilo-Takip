import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import { t } from '../i18n';
import { useStore } from '../store';
import { themedStyles } from '../themeContext';
import { formatShort, signed, todayKey } from '../utils';
import { weekSummary } from '../weekSummary';
import { MosaicTile, TileHint, TileLabel } from './ui';

/**
 * Geçen haftanın özeti. Dil yargılamaz: kırmızı uyarı, "başarısız" gibi
 * ifadeler yok; yalnızca sayılar ve kaç günün kaydı olduğu.
 */
export default function WeeklySummaryCard() {
  const { weights, dietLogs, workouts } = useStore();
  const today = todayKey();
  const w = useMemo(() => weekSummary(today, weights, dietLogs, workouts), [today, weights, dietLogs, workouts]);

  const empty = w.trendDelta == null && w.loggedDays === 0 && w.workoutsDone === 0;

  const cells: { label: string; value: string }[] = [
    { label: t('rev.week.trend'), value: w.trendDelta != null ? `${signed(w.trendDelta)} kg` : '—' },
    { label: t('rev.week.kcal'), value: w.avgKcal != null ? `${w.avgKcal}` : '—' },
    { label: t('rev.week.protein'), value: w.avgProtein != null ? `${w.avgProtein} g` : '—' },
    { label: t('rev.week.workouts'), value: String(w.workoutsDone) },
  ];

  return (
    <MosaicTile span="full">
      <TileLabel>
        {t('rev.week.title')} · {formatShort(w.start)}–{formatShort(w.end)}
      </TileLabel>
      {empty ? (
        <TileHint style={{ marginTop: 6 }}>{t('rev.week.noData')}</TileHint>
      ) : (
        <>
          <View style={s.grid}>
            {cells.map((c) => (
              <View key={c.label} style={s.cell}>
                <Text style={s.value}>{c.value}</Text>
                <Text style={s.label}>{c.label}</Text>
              </View>
            ))}
          </View>
          <TileHint>{t('rev.week.loggedDays', { n: w.loggedDays })}</TileHint>
        </>
      )}
    </MosaicTile>
  );
}

const s = themedStyles((colors) => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10, marginBottom: 6 },
  cell: { width: '50%', paddingVertical: 6 },
  value: { color: colors.text, fontSize: 18, fontWeight: '800' },
  label: { color: colors.textDim, fontSize: 12, marginTop: 2 },
}));

import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { formatNumber, t } from '../i18n';
import { useStore } from '../store';
import { goalEta, trendAt, trendSeries, weeklyRate } from '../trend';
import { themedStyles } from '../themeContext';
import { fmt, formatLong, parseNum, signed, todayKey } from '../utils';
import { Button, Field, MosaicTile, TileHint, TileLabel } from './ui';

/** Kilo alana yerel ondalık ayırıcıyla yazılır: "78,4" / "78.4". */
function decimalText(kg: number): string {
  const sep = formatNumber(1.5).includes(',') ? ',' : '.';
  return (Math.round(kg * 10) / 10).toFixed(1).replace('.', sep);
}

/**
 * Ana ekranın en üstündeki kilo kartı. Alan son değerle dolu gelir; ±0,1 kg
 * düğmeleriyle düzeltip tek dokunuşla kaydedilir — ayrı bir ekrana gitmeden.
 * Altında trend (trend.ts), haftalık hız ve hedefe tahmini tarih.
 */
export default function QuickWeightCard({ onOpenRecords }: { onOpenRecords: () => void }) {
  const { weights, settings, setWeight } = useStore();
  const today = todayKey();
  const todayEntry = weights.find((w) => w.date === today);
  const last = weights[weights.length - 1];
  const startKg = todayEntry?.kg ?? last?.kg;

  const [input, setInput] = useState(startKg != null ? decimalText(startKg) : '');
  const [justSaved, setJustSaved] = useState(false);

  const parsed = parseNum(input);
  const valid = parsed != null && parsed > 20 && parsed <= 400 ? Math.round(parsed * 10) / 10 : undefined;

  const bump = (d: number) => {
    const base = valid ?? startKg;
    if (base == null) return;
    setInput(decimalText(base + d));
    setJustSaved(false);
  };

  const save = () => {
    if (valid == null) return;
    setWeight({ date: today, kg: valid, note: todayEntry?.note });
    setInput(decimalText(valid));
    setJustSaved(true);
  };

  const info = useMemo(() => {
    const series = trendSeries(weights);
    const trend = trendAt(series, today);
    const rate = weeklyRate(series, today);
    const eta = trend != null ? goalEta(trend, settings.targetWeight, rate, today) : null;
    return { trend, rate, eta };
  }, [weights, settings.targetWeight, today]);

  const unchanged = todayEntry != null && valid === todayEntry.kg;
  const title = justSaved || unchanged ? t('rev.weight.saved') : todayEntry ? t('rev.weight.update') : t('rev.weight.save');

  return (
    <MosaicTile span="full">
      <View style={s.head}>
        <TileLabel style={{ flex: 1 }}>{t('rev.weight.title')}</TileLabel>
        <Pressable onPress={onOpenRecords} hitSlop={10} accessibilityRole="button">
          <Text style={s.link}>{t('rev.weight.more')}</Text>
        </Pressable>
      </View>

      <View style={s.entry}>
        <Pressable
          onPress={() => bump(-0.1)}
          style={({ pressed }) => [s.step, pressed && { opacity: 0.6 }]}
          accessibilityRole="button"
          accessibilityLabel={t('rev.weight.minus')}
          hitSlop={6}
        >
          <Text style={s.stepText}>−</Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Field
            value={input}
            onChangeText={(v) => {
              setInput(v);
              setJustSaved(false);
            }}
            keyboardType="decimal-pad"
            suffix="kg"
            placeholder="0,0"
            style={s.input}
            accessibilityLabel={t('rev.weight.title')}
          />
        </View>
        <Pressable
          onPress={() => bump(0.1)}
          style={({ pressed }) => [s.step, pressed && { opacity: 0.6 }]}
          accessibilityRole="button"
          accessibilityLabel={t('rev.weight.plus')}
          hitSlop={6}
        >
          <Text style={s.stepText}>+</Text>
        </Pressable>
      </View>

      <Button
        title={title}
        onPress={save}
        variant={justSaved || unchanged ? 'soft' : 'primary'}
        style={{ marginTop: 10 }}
      />

      {info.trend != null ? (
        <TileHint style={{ marginTop: 10 }}>
          {t('rev.weight.trend', { kg: fmt(info.trend) })}
          {info.rate != null ? ` · ${t('rev.weight.rate', { d: signed(info.rate, 2) })}` : ''}
        </TileHint>
      ) : null}
      {settings.showGoalRemaining && info.trend != null && settings.targetWeight ? (
        <TileHint>
          {Math.abs(info.trend - settings.targetWeight) > 0.05
            ? t('home.target.left', {
                left: fmt(Math.abs(info.trend - settings.targetWeight)),
                goal: fmt(settings.targetWeight),
              })
            : t('home.target.reached', { goal: fmt(settings.targetWeight) })}
        </TileHint>
      ) : null}
      {settings.showGoalRemaining && info.eta ? (
        <TileHint>{t('rev.weight.eta', { date: formatLong(info.eta) })}</TileHint>
      ) : null}
    </MosaicTile>
  );
}

const s = themedStyles((colors) => ({
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  link: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  entry: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  step: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  stepText: { color: colors.text, fontSize: 24, fontWeight: '700' },
  input: { fontSize: 24, fontWeight: '800', textAlign: 'center' },
}));

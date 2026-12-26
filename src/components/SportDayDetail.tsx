/**
 * Antrenman günü ayrıntısı: program gününün hareketleri, sayılar ve tek ana eylem.
 * Sayılar programdan okunur; burada yeni bir antrenman kuralı üretilmez.
 */

import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { exerciseByName, ExerciseDef, exerciseName } from '../exercises';
import { dayTitle } from '../gym';
import { t } from '../i18n';
import { TrainingDay } from '../types';
import { alternativesFor, SwapFilter } from '../swap';
import SwapSheet from './SwapSheet';
import { Button, Muted } from './ui';
import { themedStyles } from '../themeContext';

/** Havuzda karşılığı olmayan (elle yazılmış) ve kardiyo satırları değiştirilemez. */
const canSwap = (name: string) => {
  const def = exerciseByName(name);
  return !!def && def.muscle !== 'cardio';
};

/** "3 x 8-12" gibi metinden ilk tam sayıyı alır; yoksa 0. */
function firstInt(text: string): number {
  const m = text.match(/\d+/);
  return m ? parseInt(m[0], 10) : 0;
}

export default function SportDayDetail({
  day,
  onClose,
  onStart,
  startTitle,
  swapFilter,
  onSwap,
}: {
  day: TrainingDay;
  onClose: () => void;
  onStart: () => void;
  startTitle: string;
  swapFilter: SwapFilter;
  /** Programdaki hareketi kalıcı olarak değiştirir. */
  onSwap: (index: number, def: ExerciseDef) => void;
}) {
  const [swap, setSwap] = useState<number | null>(null);
  const row = swap === null ? undefined : day.exercises[swap];
  const insets = useSafeAreaInsets();
  const sets = useMemo(() => day.exercises.reduce((n, ex) => n + firstInt(ex.sets), 0), [day]);

  return (
    <View style={[s.root, { paddingTop: insets.top + 10 }]}>
      <View style={s.top}>
        <Pressable onPress={onClose} hitSlop={10}>
          <Text style={s.close}>{t('common.close')}</Text>
        </Pressable>
        <Text style={s.title}>{t('sport.a2.detail')}</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={[s.body, { paddingBottom: insets.bottom + 120 }]}>
        <Text style={s.bigTitle}>{dayTitle(day.day)}</Text>
        <View style={s.meta}>
          <Meta value={String(day.exercises.length)} label={t('sport.a2.metaMoves')} />
          <Meta value={String(sets)} label={t('sport.a2.metaSets')} />
          <Meta value={day.cardio ? t('sport.a2.metaYes') : '—'} label={t('sport.a2.metaCardio')} />
        </View>

        {day.exercises.length === 0 ? (
          <Muted style={s.empty}>{t('sport.a2.dayEmpty')}</Muted>
        ) : (
          <View style={s.list}>
            {day.exercises.map((ex, i) => (
              <View key={`${ex.name}-${i}`} style={s.row}>
                <Text style={s.index}>{i + 1}</Text>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={s.name}>{exerciseName(ex.name)}</Text>
                  {ex.sets ? <Muted>{ex.sets}</Muted> : null}
                </View>
                {canSwap(ex.name) ? (
                  <Pressable
                    onPress={() => setSwap(i)}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={t('rev.sport.swapA11y', { name: exerciseName(ex.name) })}
                  >
                    <Text style={s.swap}>{t('rev.sport.swap')}</Text>
                  </Pressable>
                ) : null}
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <View style={[s.footer, { paddingBottom: insets.bottom + 14 }]}>
        <Button title={startTitle} onPress={onStart} />
      </View>

      <SwapSheet
        name={row?.name ?? null}
        options={row ? alternativesFor(row.name, day.exercises.map((e) => e.name), swapFilter) : []}
        hint={t('rev.sport.swapHintProgram')}
        onClose={() => setSwap(null)}
        onPick={(def) => {
          if (swap !== null) onSwap(swap, def);
          setSwap(null);
        }}
      />
    </View>
  );
}

function Meta({ value, label }: { value: string; label: string }) {
  return (
    <View style={s.metaCell}>
      <Text style={s.metaValue}>{value}</Text>
      <Text style={s.metaLabel}>{label}</Text>
    </View>
  );
}

const s = themedStyles((colors) => ({
  root: { flex: 1, backgroundColor: colors.bg },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  close: { color: colors.accent, fontSize: 16, fontWeight: '600' },
  title: { color: colors.text, fontSize: 17, fontWeight: '800', flex: 1, textAlign: 'center' },
  body: { paddingHorizontal: 16, paddingTop: 8 },
  bigTitle: { color: colors.text, fontSize: 30, fontWeight: '800', lineHeight: 36, marginBottom: 14 },
  meta: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
    marginBottom: 16,
  },
  metaCell: { flex: 1, alignItems: 'center', gap: 2 },
  metaValue: { color: colors.text, fontSize: 20, fontWeight: '800' },
  metaLabel: { color: colors.textDim, fontSize: 12, fontWeight: '600' },
  empty: { textAlign: 'center', marginTop: 20 },
  list: { gap: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  index: { color: colors.textFaint, fontSize: 14, fontWeight: '800', width: 22, textAlign: 'center' },
  swap: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  name: { color: colors.text, fontSize: 15, fontWeight: '700' },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
}));

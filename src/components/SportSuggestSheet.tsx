/**
 * "Bana program öner": yer, gün, süre ve seviye sorulur; hedef ve sakatlık bilgisi
 * profilden gelir. Bölünme türü sorulmaz, gün sayısına göre seçilir
 * (knowledge/antrenman.md §3). Program her seçimde yeniden kurulur ve önizlenir;
 * hareketler kaydetmeden değiştirilebilir.
 */

import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Caution, exerciseName, muscleLabel, PLACES } from '../exercises';
import { dayTitle } from '../gym';
import { t } from '../i18n';
import { GoalKey } from '../onboarding';
import { DIFFICULTIES, generateProgram, missingMuscles, ProgramOptions, SESSION_LENGTHS } from '../programGen';
import { alternativesFor, swapExercise } from '../swap';
import { themedStyles } from '../themeContext';
import { SportSetup, TrainingDay } from '../types';
import SwapSheet from './SwapSheet';
import { Button, Chip, Muted } from './ui';

const DAYS: ProgramOptions['daysPerWeek'][] = [2, 3, 4, 5, 6];
/** Aletsiz havuz bölünmüş programa yetmez; tüm vücut en çok 4 gündür (§3). */
const daysFor = (place: SportSetup['place']) => (place === 'bodyweight' ? DAYS.slice(0, 3) : DAYS);

export default function SportSuggestSheet({
  initial,
  goal,
  cautions,
  onClose,
  onApply,
}: {
  initial: SportSetup;
  goal: GoalKey;
  cautions: Caution[];
  onClose: () => void;
  onApply: (program: TrainingDay[], setup: SportSetup) => void;
}) {
  const insets = useSafeAreaInsets();
  const [setup, setSetup] = useState<SportSetup>(() =>
    daysFor(initial.place).includes(initial.days) ? initial : { ...initial, days: 4 }
  );
  const [open, setOpen] = useState(0);
  /** Elle değiştirilen günler; seçimler değişince program baştan kurulur. */
  const [edited, setEdited] = useState<TrainingDay[] | null>(null);
  const [swap, setSwap] = useState<{ day: number; row: number } | null>(null);

  const base = useMemo(
    () =>
      generateProgram({
        daysPerWeek: setup.days,
        place: setup.place,
        level: setup.level,
        minutes: setup.minutes,
        goal,
        cautions,
      }).filter((d) => d.exercises.length),
    [setup, goal, cautions]
  );
  const program = edited ?? base;
  const missing = missingMuscles(program);
  const change = (p: Partial<SportSetup>) => {
    setSetup((cur) => {
      const next = { ...cur, ...p };
      return daysFor(next.place).includes(next.days) ? next : { ...next, days: 4 };
    });
    setEdited(null);
    setOpen(0);
  };

  const row = swap ? program[swap.day]?.exercises[swap.row] : undefined;
  const options =
    swap && row
      ? alternativesFor(
          row.name,
          program[swap.day].exercises.map((e) => e.name),
          { place: setup.place, level: setup.level, cautions }
        )
      : [];

  return (
    <View style={[s.root, { paddingTop: insets.top + 10 }]}>
      <View style={s.top}>
        <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button">
          <Text style={s.close}>{t('common.close')}</Text>
        </Pressable>
        <Text style={s.title}>{t('rev.sport.suggest')}</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={[s.body, { paddingBottom: insets.bottom + 120 }]}>
        <Text style={s.section}>{t('rev.sport.placeQ')}</Text>
        <View style={s.chips}>
          {PLACES.map((p) => (
            <Chip key={p.key} label={p.label} active={setup.place === p.key} onPress={() => change({ place: p.key })} />
          ))}
        </View>

        <Text style={s.section}>{t('sport.setup.daysQ')}</Text>
        <View style={s.chips}>
          {daysFor(setup.place).map((n) => (
            <Chip key={n} label={String(n)} active={setup.days === n} onPress={() => change({ days: n })} />
          ))}
        </View>

        <Text style={s.section}>{t('rev.sport.minutesQ')}</Text>
        <View style={s.chips}>
          {SESSION_LENGTHS.map((m) => (
            <Chip key={m.key} label={m.label} active={setup.minutes === m.key} onPress={() => change({ minutes: m.key })} />
          ))}
        </View>

        <Text style={s.section}>{t('rev.sport.levelQ')}</Text>
        <View style={s.chips}>
          {DIFFICULTIES.map((d) => (
            <Chip key={d.key} label={d.label} active={setup.level === d.key} onPress={() => change({ level: d.key })} />
          ))}
        </View>
        <Muted style={s.hint}>{DIFFICULTIES.find((d) => d.key === setup.level)?.hint}</Muted>

        <Text style={s.section}>{t('rev.sport.yourProgram')}</Text>
        <Muted style={s.hintTop}>
          {t(cautions.length ? 'rev.sport.previewHintCaution' : 'rev.sport.previewHint')}
        </Muted>
        <View style={s.list}>
          {program.map((d, i) => (
            <View key={d.day} style={s.card}>
              <Pressable
                onPress={() => setOpen(open === i ? -1 : i)}
                style={s.dayHead}
                accessibilityRole="button"
                accessibilityState={{ expanded: open === i }}
              >
                <Text style={s.index}>{i + 1}</Text>
                <View style={s.dayBody}>
                  <Text style={s.dayName}>{dayTitle(d.day)}</Text>
                  <Muted>{t('sport.a2.dayMoves', { n: d.exercises.length })}</Muted>
                </View>
                <Text style={s.arrow}>{open === i ? '⌄' : '›'}</Text>
              </Pressable>
              {open === i
                ? d.exercises.map((e, j) => (
                    <View key={e.name} style={s.move}>
                      <View style={s.dayBody}>
                        <Text style={s.moveName}>{exerciseName(e.name)}</Text>
                        <Muted>{e.sets}</Muted>
                      </View>
                      <Pressable
                        onPress={() => setSwap({ day: i, row: j })}
                        hitSlop={10}
                        accessibilityRole="button"
                        accessibilityLabel={t('rev.sport.swapA11y', { name: exerciseName(e.name) })}
                      >
                        <Text style={s.swap}>{t('rev.sport.swap')}</Text>
                      </Pressable>
                    </View>
                  ))
                : null}
            </View>
          ))}
        </View>
        {program.length && missing.length ? (
          <Muted style={s.hint}>{t('rev.sport.missing', { list: missing.map(muscleLabel).join(', ') })}</Muted>
        ) : null}
        {program.length ? null : <Muted style={s.hint}>{t('rev.sport.suggestEmpty')}</Muted>}
      </ScrollView>

      <View style={[s.footer, { paddingBottom: insets.bottom + 14 }]}>
        <Button title={t('rev.sport.use')} onPress={() => onApply(program, setup)} disabled={!program.length} />
      </View>

      <SwapSheet
        name={row?.name ?? null}
        options={options}
        hint={t('rev.sport.swapHintProgram')}
        onClose={() => setSwap(null)}
        onPick={(def) => {
          if (!swap) return;
          setEdited(
            program.map((d, i) =>
              i === swap.day
                ? {
                    ...d,
                    exercises: d.exercises.map((e, j) => (j === swap.row ? swapExercise(e, def, goal, setup.level) : e)),
                  }
                : d
            )
          );
          setSwap(null);
        }}
      />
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
  body: { paddingHorizontal: 16 },
  section: { color: colors.text, fontSize: 16, fontWeight: '800', marginTop: 20, marginBottom: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hint: { marginTop: 8, lineHeight: 18 },
  hintTop: { marginBottom: 10, lineHeight: 18 },
  list: { gap: 8 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
  },
  dayHead: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  dayBody: { flex: 1, minWidth: 0 },
  index: { color: colors.textFaint, fontSize: 14, fontWeight: '800', width: 18, textAlign: 'center' },
  dayName: { color: colors.text, fontSize: 15, fontWeight: '800' },
  arrow: { color: colors.textDim, fontSize: 18, fontWeight: '700' },
  move: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  moveName: { color: colors.text, fontSize: 14, fontWeight: '700' },
  swap: { color: colors.accent, fontSize: 13, fontWeight: '700' },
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

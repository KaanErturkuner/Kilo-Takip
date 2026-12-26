/**
 * Vücut odağı sayfası: silüet, konum ve zorluk; odağın hareketleri listelenir.
 * Seçilen hareketler bugünkü ya da başka bir program gününe, ya da yeni bir gün
 * olarak eklenir. Sakatlık kısıtına aykırı hareketler gizlenir; sayısı yazılır.
 */

import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Alert } from '../alert';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Caution,
  cautionAllowed,
  EQUIPMENT_LABELS,
  EXERCISES,
  equipmentAllowed,
  exerciseName,
  exerciseNote,
  Level,
  levelAllowed,
  Place,
  PLACES,
} from '../exercises';
import { FocusKey, FOCUS_MUSCLES, focusLabel, focusMuscleLine } from '../focusAreas';
import { dayTitle } from '../gym';
import { t } from '../i18n';
import { GoalKey } from '../onboarding';
import { DIFFICULTIES, toExercise } from '../programGen';
import { useStore } from '../store';
import { themedStyles } from '../themeContext';
import { TrainingDay } from '../types';
import BodyFigure from './BodyFigure';
import { Button, Chip, Muted } from './ui';

export default function SportFocusSheet({
  area,
  cautions,
  onClose,
}: {
  area: FocusKey;
  cautions: Caution[];
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { settings, plan, setPlan } = useStore();
  const goal: GoalKey = settings.goal ?? 'maintain';
  const [place, setPlace] = useState<Place>('gym');
  const [level, setLevel] = useState<Level>('beginner');
  const [picked, setPicked] = useState<string[]>([]);
  const [choosing, setChoosing] = useState(false);

  const { moves, hidden } = useMemo(() => {
    const muscles = FOCUS_MUSCLES[area];
    const pool = EXERCISES.filter(
      (e) => muscles.includes(e.muscle) && equipmentAllowed(e, place) && levelAllowed(e, level)
    );
    const ok = pool
      .filter((e) => cautionAllowed(e, cautions))
      .sort((a, b) => Number(b.compound) - Number(a.compound));
    return { moves: ok, hidden: pool.length - ok.length };
  }, [area, place, level, cautions]);

  const chosen = moves.filter((e) => picked.includes(e.id));
  const allOn = moves.length > 0 && chosen.length === moves.length;

  const toggle = (id: string) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const toggleAll = () => setPicked(allOn ? [] : moves.map((e) => e.id));

  /** Seçilenleri bir güne ya da yeni güne yazar. Gün adı programdaki günden okunur. */
  const addTo = (target: number | 'new') => {
    if (!plan) {
      Alert.alert(t('sport.setup.needProfileTitle'), t('sport.setup.needProfileMsg'));
      return;
    }
    const rows = chosen.map((e) => toExercise(e, goal, level));
    let program: TrainingDay[];
    let name: string;
    if (target === 'new') {
      name = t('sport.focus.newDayName', { area: focusLabel(area) });
      program = [...plan.program, { day: `${plan.program.length + 1}. ${name}`, exercises: rows, cardio: null }];
    } else {
      name = dayTitle(plan.program[target].day);
      program = plan.program.map((d, i) =>
        i !== target
          ? d
          : {
              ...d,
              exercises: [...d.exercises, ...rows.filter((r) => !d.exercises.some((e) => e.name === r.name))],
            }
      );
    }
    setPlan({ ...plan, program });
    setPicked([]);
    setChoosing(false);
    Alert.alert(t('sport.focus.addedTitle'), t('sport.focus.addedMsg', { n: rows.length, day: name }));
  };

  return (
    <View style={[s.root, { paddingTop: insets.top + 10 }]}>
      <View style={s.top}>
        <Pressable onPress={onClose} hitSlop={10}>
          <Text style={s.close}>{t('common.close')}</Text>
        </Pressable>
        <Text style={s.title}>{focusLabel(area)}</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={[s.body, { paddingBottom: insets.bottom + 120 }]}>
        <View style={s.hero}>
          <BodyFigure area={area} width={84} />
          <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
            <Text style={s.heroName}>{focusLabel(area)}</Text>
            <Muted>{focusMuscleLine(area)}</Muted>
          </View>
        </View>

        <Text style={s.section}>{t('sport.focus.place')}</Text>
        <View style={s.chips}>
          {PLACES.map((p) => (
            <Chip key={p.key} label={p.label} active={place === p.key} onPress={() => setPlace(p.key)} />
          ))}
        </View>

        <Text style={s.section}>{t('sport.plans.level')}</Text>
        <View style={s.chips}>
          {DIFFICULTIES.map((d) => (
            <Chip key={d.key} label={d.label} active={level === d.key} onPress={() => setLevel(d.key)} />
          ))}
        </View>

        <View style={s.listHead}>
          <Text style={s.section}>{t('sport.a2.dayMoves', { n: moves.length })}</Text>
          {moves.length ? (
            <Pressable onPress={toggleAll} hitSlop={8} accessibilityRole="button">
              <Text style={s.link}>{allOn ? t('sport.focus.none') : t('sport.focus.all')}</Text>
            </Pressable>
          ) : null}
        </View>

        {moves.length ? (
          <View style={s.list}>
            {moves.map((ex) => {
              const on = picked.includes(ex.id);
              return (
                <Pressable
                  key={ex.id}
                  onPress={() => toggle(ex.id)}
                  style={[s.row, on && s.rowOn]}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                >
                  <View style={[s.check, on && s.checkOn]}>{on ? <Text style={s.checkMark}>✓</Text> : null}</View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={s.name}>{exerciseName(ex.name)}</Text>
                    <Muted>
                      {EQUIPMENT_LABELS[ex.equipment]}
                      {exerciseNote(ex) ? ` · ${exerciseNote(ex)}` : ''}
                    </Muted>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <Muted style={s.hint}>{t('sport.a2.emptyArea')}</Muted>
        )}

        {hidden > 0 ? <Muted style={s.hint}>{t('sport.a2.cautionHidden', { n: hidden })}</Muted> : null}
      </ScrollView>

      <View style={[s.footer, { paddingBottom: insets.bottom + 14 }]}>
        <Button
          title={t('sport.focus.addBtn', { n: chosen.length })}
          onPress={() => setChoosing(true)}
          disabled={!chosen.length}
        />
      </View>

      {choosing ? (
        <View style={s.overlay}>
          <Pressable style={s.backdrop} onPress={() => setChoosing(false)} />
          <View style={[s.sheet, { paddingBottom: insets.bottom + 16 }]}>
            <Text style={s.sheetTitle}>{t('sport.focus.chooseTitle')}</Text>
            <ScrollView style={{ maxHeight: 360 }}>
              {(plan?.program ?? []).map((d, i) => (
                <Pressable key={`${d.day}-${i}`} onPress={() => addTo(i)} style={s.dayRow} accessibilityRole="button">
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={s.name}>{dayTitle(d.day)}</Text>
                    <Muted>{t('sport.a2.dayMoves', { n: d.exercises.length })}</Muted>
                  </View>
                </Pressable>
              ))}
              <Pressable onPress={() => addTo('new')} style={s.dayRow} accessibilityRole="button">
                <Text style={s.linkBig}>{t('sport.focus.newDay')}</Text>
              </Pressable>
            </ScrollView>
            <Button title={t('common.cancel')} variant="soft" onPress={() => setChoosing(false)} />
          </View>
        </View>
      ) : null}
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
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  heroName: { color: colors.text, fontSize: 20, fontWeight: '800' },
  section: { color: colors.text, fontSize: 16, fontWeight: '800', marginTop: 20, marginBottom: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  listHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  link: { color: colors.accent, fontSize: 14, fontWeight: '700' },
  linkBig: { color: colors.accent, fontSize: 15, fontWeight: '800' },
  hint: { marginTop: 8, lineHeight: 18 },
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
  rowOn: { borderColor: colors.accent },
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  checkMark: { color: colors.onAccent, fontSize: 13, fontWeight: '800' },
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
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    gap: 10,
  },
  sheetTitle: { color: colors.text, fontSize: 16, fontWeight: '800', marginBottom: 4 },
  dayRow: {
    backgroundColor: colors.bg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 8,
  },
}));

/**
 * Spor ekranı, yukarıdan aşağı karar sırasıyla:
 * 1. Bugün: sıradaki antrenman ve tek ana eylem; altında haftanın yedi günü.
 * 2. Program önerisi ve hazır programlar (pilates, kalistenik).
 * 3. Diğer sporlar: dokununca süre sorulur.
 * 4. Vücut odakları: hareketleri gör, programa ekle.
 * 5. Son yapılanlar.
 *
 * Bölümler sırayla belirir; kartlar basınca hafifçe küçülür. Seri yok, nötr dil.
 */

import React, { useMemo, useState } from 'react';
import { Modal, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { Alert } from '../alert';
import BodyFigure from '../components/BodyFigure';
import HScroll from '../components/HScroll';
import PressScale from '../components/PressScale';
import Reveal from '../components/Reveal';
import Screen from '../components/Screen';
import SportArt from '../components/SportArt';
import SportDayDetail from '../components/SportDayDetail';
import SportFocusSheet from '../components/SportFocusSheet';
import SportSuggestSheet from '../components/SportSuggestSheet';
import SportPlanSheet, { PresetArt, placeLabel } from '../components/SportPlanSheet';
import WorkoutSheet from '../components/WorkoutSheet';
import { Button, Chip, Field, KeyboardDoneBar, Muted, Row } from '../components/ui';
import { Caution, exerciseName, Level } from '../exercises';
import { FOCUS_KEYS, FocusKey, focusLabel, focusMoveCount, focusMuscleLine } from '../focusAreas';
import { dayTitle, exercisesOf, isOpenDraft, prescribedSetCount, setLabel, totalVolume } from '../gym';
import { t } from '../i18n';
import { GoalKey } from '../onboarding';
import { DisciplineKey } from '../programGen';
import { buildPreset, Discipline, Preset, PRESETS, presetsFor } from '../programPresets';
import { useStore } from '../store';
import { placeOf, swapExercise } from '../swap';
import { useTourTarget } from '../tour';
import { themedStyles } from '../themeContext';
import { SportSetup, TrainingDay, Workout } from '../types';
import { addDays, todayKey, uid, weekStart, WEEKDAYS_SHORT } from '../utils';
import { typeOf, WORKOUT_TYPES, WorkoutTypeDef } from '../workouts';
import GymModeScreen from './GymModeScreen';
import ProgramEditorScreen, { hasProgramData } from './ProgramEditorScreen';

/** Tek kayıtta kabul edilen en uzun süre (dk) ve mesafe (km). */
const MAX_MIN = 600;
const MAX_KM = 500;

/** Ekran kenar boşluğu (Screen ile aynı); yatay sıralar bu boşlukla hizalanır. */
const GUTTER = 18;

/** Serbest spor kartları: programa bağlı olmayan türler, bu sırayla. */
const FREE_KEYS = ['walk', 'run', 'bike', 'swim', 'tennis', 'pilates', 'calisthenics', 'cardio', 'other'];

/** Mesafe alanı olan türler. */
const DISTANCE_KEYS = ['walk', 'run', 'bike', 'swim'];

/** Tür seçimi olan türler: tür anahtarı → seçenekler. */
const VARIANTS: Record<string, string[]> = {
  tennis: ['match', 'practice'],
  pilates: ['mat', 'reformer'],
};

/** İlk açılışta önerinin seçili gelen yanıtları; kişi hepsini değiştirebilir. */
const DEFAULT_SETUP: SportSetup = { place: 'gym', days: 3, minutes: 60, level: 'beginner' };

/** Günün toplam set sayısı. */
const setsOf = (d: TrainingDay) => d.exercises.reduce((n, e) => n + prescribedSetCount(e.sets), 0);

/** Kaydın adı: program günü varsa o, yoksa tür adı. */
const recordName = (w: Workout) => (w.programDay ? dayTitle(w.programDay) : typeOf(w.type).label);

/** Kayıt satırının alt metni: süre, mesafe ve tür (varsa). */
function detailText(w: Workout): string {
  if (!w.done) return t('sport.a1.notDone');
  const parts: string[] = [];
  if (w.duration) parts.push(`${w.duration} ${t('sport.unitMin')}`);
  if (w.distanceKm) parts.push(`${w.distanceKm} ${t('sport.extra.unitKm')}`);
  if (w.variant) parts.push(t(`sport.var.${w.variant}`));
  return parts.length ? parts.join(' · ') : t('sport.a1.done');
}

/** Bu türün en son kaydedilmiş süresi; hızlı kayıtta ön dolum için. */
function lastMinutes(workouts: Workout[], key: string): string {
  let best: Workout | undefined;
  for (const w of workouts) {
    if (w.type === key && w.duration && (!best || w.date > best.date)) best = w;
  }
  return best?.duration ? String(best.duration) : '';
}

/** Seçili öneri: disiplin ve (varsa) hangi öneriyle açılacağı. */
type Pick = { discipline: Discipline; key?: DisciplineKey };

export default function SportScreen() {
  const programTarget = useTourTarget('sport.program');
  const { gymSessions, workouts, toggleWorkoutDone, removeWorkout, removeGymSession, upsertWorkouts, settings, updateSettings, plan, setPlan, gymDraft } =
    useStore();
  const { width: winW } = useWindowDimensions();
  const avail = winW - GUTTER * 2;
  const popularW = Math.round(avail * 0.62);
  const cardW = Math.round(avail * 0.46);
  const smallW = Math.round(avail * 0.34);

  const today = todayKey();
  const program = useMemo(() => plan?.program ?? [], [plan]);
  const cautions: Caution[] = settings.cautions ?? [];
  /** Öneriler, kişinin hedefine göre kurulur; hedef onboarding'den gelir. */
  const planGoal: GoalKey = settings.goal ?? 'maintain';

  const [dayKey, setDayKey] = useState<string | null>(null);
  const [gymOpen, setGymOpen] = useState(false);
  /** Antrenman ekranının açılacağı program günü (Gün detayındaki Başlangıç). */
  const [gymStart, setGymStart] = useState<string | undefined>(undefined);
  /** Son kayıt için geri al satırı; gym: seans kaydıysa true. */
  const [undo, setUndo] = useState<{ id: string; gym: boolean; text: string } | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [pick, setPick] = useState<Pick | null>(null);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [focusArea, setFocusArea] = useState<FocusKey | null>(null);
  const [quick, setQuick] = useState<WorkoutTypeDef | null>(null);
  const [quickMin, setQuickMin] = useState('');
  const [quickErr, setQuickErr] = useState(false);
  const [quickDist, setQuickDist] = useState('');
  const [quickDistErr, setQuickDistErr] = useState(false);
  const [quickVariant, setQuickVariant] = useState<string | undefined>(undefined);
  const [sheet, setSheet] = useState<{ open: boolean; editing?: Workout }>({ open: false });
  /** Ayrıntısı açık olan salon seansı. */
  const [openSession, setOpenSession] = useState<string | null>(null);

  const ws = weekStart(today);
  const weekEnd = addDays(ws, 6);
  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(ws, i)), [ws]);
  const weekDone = workouts.filter((w) => w.done && w.date >= ws && w.date <= weekEnd).length;
  const weekGoal = settings.weeklySportGoal;
  const openDraft = isOpenDraft(gymDraft);
  const doneToday = workouts.some((w) => w.date === today && w.done && w.programDay);

  const freeTypes = useMemo(() => WORKOUT_TYPES.filter((wt) => FREE_KEYS.includes(wt.key)), []);

  /** Son kayıtlar: en yeni tarih önce, en fazla altı. */
  const recent = useMemo(
    () => [...workouts].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)).slice(0, 6),
    [workouts]
  );

  /** Sıradaki program günü: en son yapılmış programlı antrenmanın bir sonrakisi. */
  const nextDay = useMemo(() => {
    if (!program.length) return null;
    let last: Workout | undefined;
    for (const w of workouts) {
      if (w.done && w.programDay && (!last || w.date > last.date)) last = w;
    }
    const lastKey = last?.programDay;
    const idx = lastKey ? program.findIndex((d) => d.day === lastKey) : -1;
    return program[(idx + 1) % program.length];
  }, [program, workouts]);

  const activeDay = dayKey ? program.find((d) => d.day === dayKey) : undefined;

  const openQuick = (wt: WorkoutTypeDef) => {
    setQuick(wt);
    setQuickMin(lastMinutes(workouts, wt.key));
    setQuickErr(false);
    setQuickDist('');
    setQuickDistErr(false);
    setQuickVariant(undefined);
  };

  /** Yarım kalan seans varsa o açılır; `day` yalnızca yeni seansta kullanılır. */
  const openGym = (day?: string) => {
    setGymStart(day);
    setGymOpen(true);
  };

  const saveQuick = () => {
    const n = Math.round(Number(quickMin.replace(',', '.')));
    const dist = quickDist.trim() ? Number(quickDist.replace(',', '.')) : undefined;
    const badMin = !Number.isFinite(n) || n < 1 || n > MAX_MIN;
    const badDist = dist !== undefined && (!Number.isFinite(dist) || dist <= 0 || dist > MAX_KM);
    if (!quick || badMin || badDist) {
      setQuickErr(badMin);
      setQuickDistErr(badDist);
      return;
    }
    const id = uid();
    upsertWorkouts([
      { id, date: today, type: quick.key, duration: n, done: true, distanceKm: dist, variant: quickVariant },
    ]);
    setUndo({ id, gym: false, text: t('sport.a2.savedQuick', { name: quick.label }) });
    setQuick(null);
  };

  /** Öneri programı programa yazılır. Kayıtlı bir program varsa önce onay sorulur. */
  const applyPreset = (p: Preset, level: Level) => {
    if (!plan) {
      Alert.alert(t('sport.setup.needProfileTitle'), t('sport.setup.needProfileMsg'));
      return;
    }
    const { program: next, notes } = buildPreset(p, level, planGoal, cautions);
    if (!next.length) {
      Alert.alert(t('sport.plans.emptyTitle'), t('sport.plans.empty'));
      return;
    }
    saveProgram(next, notes, { ...(settings.sportSetup ?? DEFAULT_SETUP), place: p.place, level });
  };

  /** Hazır ya da önerilen programı yazar; kayıtlı program varsa önce sorar. */
  const saveProgram = (next: TrainingDay[], notes: string[], setup: SportSetup) => {
    if (!plan) {
      Alert.alert(t('sport.setup.needProfileTitle'), t('sport.setup.needProfileMsg'));
      return;
    }
    const write = () => {
      setPlan({ ...plan, program: next, cardio: [], notes });
      updateSettings({ sportSetup: setup });
      setPick(null);
      setSuggestOpen(false);
    };
    if (hasProgramData(plan.program)) {
      Alert.alert(t('sport.plans.replaceTitle'), t('sport.plans.replaceMsg'), [
        { text: t('common.cancel'), style: 'cancel' },
        { text: t('sport.plans.replace'), onPress: write },
      ]);
    } else {
      write();
    }
  };

  const confirmDelete = (w: Workout) =>
    Alert.alert(t('sport.a1.deleteTitle'), t('sport.a1.deleteMsg', { name: recordName(w) }), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete'), style: 'destructive', onPress: () => removeWorkout(w.id) },
    ]);

  const variants = quick ? VARIANTS[quick.key] : undefined;
  const hasDistance = !!quick && DISTANCE_KEYS.includes(quick.key);

  return (
    <>
      <Screen title={t('sport.title')}>
        {/* Kayıt sonrası nötr onay ve geri al; kendi başına bir uyarı değil */}
        {undo ? (
          <View style={s.toast} accessibilityRole="alert">
            <Text style={s.toastText}>{undo.text}</Text>
            <Pressable
              onPress={() => {
                if (undo.gym) removeGymSession(undo.id);
                else removeWorkout(undo.id);
                setUndo(null);
              }}
              hitSlop={10}
              accessibilityRole="button"
            >
              <Text style={s.toastAction}>{t('sport.a2.undo')}</Text>
            </Pressable>
          </View>
        ) : null}

        {/* 1. Bugün: sıradaki antrenman ve hafta */}
        <Reveal delay={0}>
          <View style={s.card} {...programTarget}>
            {program.length > 0 && nextDay ? (
              <>
                <View style={s.cardHead}>
                  <Text style={s.kicker}>{t(doneToday ? 'rev.sport.todayDone' : 'sport.a1.today')}</Text>
                  <Pressable onPress={() => setEditorOpen(true)} hitSlop={8} accessibilityRole="button">
                    <Text style={s.link}>{t('sport.a2.edit')}</Text>
                  </Pressable>
                </View>
                <Text style={s.heroTitle}>
                  {doneToday ? t('sport.a1.next', { name: dayTitle(nextDay.day) }) : dayTitle(nextDay.day)}
                </Text>
                <Muted style={s.heroSub}>
                  {t('rev.sport.summary', { n: nextDay.exercises.length, sets: setsOf(nextDay) })}
                </Muted>
                <Button
                  title={t(openDraft ? 'rev.sport.resume' : 'rev.sport.startToday')}
                  variant={doneToday && !openDraft ? 'soft' : 'primary'}
                  onPress={() => openGym(nextDay.day)}
                  style={s.mt}
                />
                <Pressable
                  onPress={() => setDayKey(nextDay.day)}
                  hitSlop={6}
                  style={s.movesLink}
                  accessibilityRole="button"
                >
                  <Text style={s.link}>{t('rev.sport.moves')}</Text>
                </Pressable>
                {program.length > 1 ? (
                  <View style={[s.chips, s.mt]}>
                    {program.map((d) => (
                      <Chip
                        key={d.day}
                        label={dayTitle(d.day)}
                        active={d.day === nextDay.day}
                        onPress={() => setDayKey(d.day)}
                      />
                    ))}
                  </View>
                ) : null}
              </>
            ) : (
              <>
                <Text style={s.heroTitle}>{t('rev.sport.suggest')}</Text>
                <Muted style={s.heroSub}>{t('sport.plans.none')}</Muted>
                <Button title={t('rev.sport.suggest')} onPress={() => setSuggestOpen(true)} style={s.mt} />
                <Pressable
                  onPress={() => setEditorOpen(true)}
                  hitSlop={6}
                  style={s.movesLink}
                  accessibilityRole="button"
                >
                  <Text style={s.link}>{t('sport.plans.custom')}</Text>
                </Pressable>
              </>
            )}
            <View style={s.divider} />
            <View style={s.weekHead}>
              <Text style={s.weekTitle}>{t('sport.a1.week')}</Text>
              <Text style={s.weekTitle}>{t('sport.a1.weekCount', { done: weekDone, goal: weekGoal })}</Text>
            </View>
            <View style={s.weekRow}>
              {weekDays.map((d, i) => {
                const done = workouts.find((w) => w.date === d && w.done);
                const isToday = d === today;
                return (
                  <View
                    key={d}
                    style={s.dayCell}
                    accessible
                    accessibilityLabel={`${WEEKDAYS_SHORT[i]}, ${done ? t('sport.a1.done') : t('sport.a1.notDone')}`}
                  >
                    <View
                      style={[
                        s.dayDot,
                        done ? { backgroundColor: typeOf(done.type).color, borderColor: typeOf(done.type).color } : null,
                        isToday && !done ? s.dayDotToday : null,
                      ]}
                    />
                    <Text style={[s.dayLabel, isToday && s.dayLabelToday]}>{WEEKDAYS_SHORT[i]}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        </Reveal>

        {/* 2. Program önerisi ve hazır programlar */}
        <Reveal delay={60}>
          {program.length ? (
            <PressScale
              onPress={() => setSuggestOpen(true)}
              style={[s.card, s.suggest]}
              accessibilityLabel={t('rev.sport.suggestAgain')}
            >
              <View style={s.rowBody}>
                <Text style={s.tileTitle}>{t('rev.sport.suggestAgain')}</Text>
                <Muted>{t('rev.sport.suggestHint')}</Muted>
              </View>
              <Text style={s.arrow}>›</Text>
            </PressScale>
          ) : null}
          <Text style={s.section}>{t('rev.sport.ready')}</Text>
          <View style={s.gap} />
          <HScroll itemWidth={popularW}>
            {PRESETS.map((p) => (
              <PressScale
                key={p.key}
                onPress={() => setPick({ discipline: p.discipline, key: p.key })}
                style={[s.popCard, { width: popularW }]}
                accessibilityLabel={t(`sport.preset.${p.key}`)}
              >
                <View style={s.popArt}>
                  <PresetArt preset={p} size={84} />
                </View>
                <Text style={s.popName}>{t(`sport.preset.${p.key}`)}</Text>
                <Muted>{t('sport.plans.meta', { n: p.days, place: placeLabel(p.place) })}</Muted>
              </PressScale>
            ))}
          </HScroll>
        </Reveal>

        {/* 3. Diğer sporlar: dokununca süre sorulur */}
        <Reveal delay={120}>
          <Text style={s.section}>{t('rev.sport.others')}</Text>
          <Muted style={s.hint}>{t('rev.sport.othersHint')}</Muted>
          <HScroll itemWidth={smallW}>
            {freeTypes.map((wt) => (
              <PressScale
                key={wt.key}
                onPress={() => openQuick(wt)}
                style={[s.card2, { width: smallW }]}
                accessibilityLabel={t('sport.a1.quickA11y', { name: wt.label })}
              >
                <View style={[s.keyStage, { backgroundColor: `${wt.color}22` }]}>
                  <SportArt kind={wt.key} size={64} />
                </View>
                <Text style={s.tileTitle} numberOfLines={1}>
                  {wt.label}
                </Text>
              </PressScale>
            ))}
          </HScroll>
        </Reveal>

        {/* 4. Vücut odakları: yatay sıra, silüetli kartlar */}
        <Reveal delay={180}>
          <Text style={s.section}>{t('sport.sec.focus')}</Text>
          <Muted style={s.hint}>{t('sport.sec.focusHint')}</Muted>
          <HScroll itemWidth={cardW}>
            {FOCUS_KEYS.map((k) => (
              <PressScale
                key={k}
                onPress={() => setFocusArea(k)}
                style={[s.card2, { width: cardW }]}
                accessibilityLabel={focusLabel(k)}
              >
                <View style={s.focusStage}>
                  <BodyFigure area={k} width={88} />
                </View>
                <Text style={s.tileTitle}>{focusLabel(k)}</Text>
                <Text style={s.focusMuscles} numberOfLines={2}>
                  {focusMuscleLine(k)}
                </Text>
                <Text style={s.focusCount}>{t('sport.a2.dayMoves', { n: focusMoveCount(k) })}</Text>
              </PressScale>
            ))}
          </HScroll>
        </Reveal>

        {/* 5. Son yapılanlar */}
        {recent.length ? (
          <Reveal delay={300}>
            <Text style={s.section}>{t('sport.a1.recent')}</Text>
            <View style={s.list}>
              {recent.map((w) => {
                const session = gymSessions.find((g) => g.id === w.id);
                const open = session != null && openSession === w.id;
                return (
                <View key={w.id}>
                <View style={s.row}>
                  <Pressable
                    onPress={() => toggleWorkoutDone(w.id)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: w.done }}
                    accessibilityLabel={recordName(w)}
                    style={[s.check, w.done && s.checkOn]}
                  >
                    {w.done ? <Text style={s.checkMark}>✓</Text> : null}
                  </Pressable>
                  <Pressable
                    style={s.rowBody}
                    accessibilityState={session ? { expanded: open } : undefined}
                    onPress={() =>
                      session ? setOpenSession(open ? null : w.id) : setSheet({ open: true, editing: w })
                    }
                  >
                    <Text style={s.name}>
                      {recordName(w)}
                      {session ? (open ? ' ⌄' : ' ›') : ''}
                    </Text>
                    <Muted>{detailText(w)}</Muted>
                  </Pressable>
                  <Pressable onPress={() => confirmDelete(w)} hitSlop={8}>
                    <Text style={s.delete}>{t('common.delete')}</Text>
                  </Pressable>
                </View>
                {open && (
                  <View style={s.detail}>
                    {exercisesOf(session).map((name) => (
                      <Muted key={name}>
                        {`${exerciseName(name)}: ${session.sets
                          .filter((x) => x.exercise === name)
                          .map(setLabel)
                          .join(', ')}`}
                      </Muted>
                    ))}
                    {totalVolume(session) > 0 && (
                      <Text style={s.name}>
                        {t('rev.gym.volume', { kg: Math.round(totalVolume(session)) })}
                      </Text>
                    )}
                    <Pressable onPress={() => setSheet({ open: true, editing: w })} hitSlop={8}>
                      <Text style={s.detailEdit}>{t('rev.gym.edit')}</Text>
                    </Pressable>
                  </View>
                )}
                </View>
                );
              })}
            </View>
          </Reveal>
        ) : null}

        <Muted style={[s.hint, s.mtBig]}>{t('sport.a1.miniHint')}</Muted>
      </Screen>

      {/* Antrenman günü ayrıntısı */}
      <Modal visible={activeDay !== undefined} animationType="slide">
        {activeDay ? (
          <SportDayDetail
            day={activeDay}
            onClose={() => setDayKey(null)}
            onStart={() => {
              setDayKey(null);
              openGym(activeDay.day);
            }}
            startTitle={t(openDraft ? 'rev.sport.resume' : 'rev.sport.startToday')}
            swapFilter={{ place: settings.sportSetup?.place ?? placeOf(program), level: settings.sportSetup?.level, cautions }}
            onSwap={(index, def) => {
              if (!plan) return;
              setPlan({
                ...plan,
                program: program.map((d) =>
                  d === activeDay
                    ? {
                        ...d,
                        exercises: d.exercises.map((e, i) =>
                          i === index ? swapExercise(e, def, planGoal, settings.sportSetup?.level) : e
                        ),
                      }
                    : d
                ),
              });
            }}
          />
        ) : null}
      </Modal>

      {/* Bana program öner */}
      <Modal visible={suggestOpen} animationType="slide" onRequestClose={() => setSuggestOpen(false)}>
        {suggestOpen ? (
          <SportSuggestSheet
            initial={settings.sportSetup ?? DEFAULT_SETUP}
            goal={planGoal}
            cautions={cautions}
            onClose={() => setSuggestOpen(false)}
            onApply={(next, setup) => saveProgram(next, [], setup)}
          />
        ) : null}
      </Modal>

      {/* Öneri programlar: seçili öneriyle açılır */}
      <Modal visible={pick !== null} animationType="slide">
        {pick ? (
          <SportPlanSheet
            key={`${pick.discipline}-${pick.key ?? ''}`}
            title={typeOf(pick.discipline).label}
            presets={presetsFor(pick.discipline)}
            initialKey={pick.key}
            goal={planGoal}
            cautions={cautions}
            onClose={() => setPick(null)}
            onApply={(p, level) => applyPreset(p, level)}
            onLogOnly={() => {
              const wt = typeOf(pick.discipline);
              setPick(null);
              openQuick(wt);
            }}
          />
        ) : null}
      </Modal>

      {/* Vücut odağı: hareketler seçilir, programa eklenir */}
      <Modal visible={focusArea !== null} animationType="slide">
        {focusArea ? (
          <SportFocusSheet key={focusArea} area={focusArea} cautions={cautions} onClose={() => setFocusArea(null)} />
        ) : null}
      </Modal>

      {/* Serbest spor: süre, varsa mesafe ve tür sorar */}
      <Modal visible={quick !== null} animationType="fade" transparent onRequestClose={() => setQuick(null)}>
        <View style={s.backdropFill}>
          <View style={s.modal}>
            <Text style={s.big}>{t('sport.a1.quickTitle', { name: quick?.label ?? '' })}</Text>
            <Row>
              <Field
                label={t('sport.duration')}
                value={quickMin}
                onChangeText={(v: string) => {
                  setQuickMin(v);
                  setQuickErr(false);
                }}
                keyboardType="number-pad"
                suffix={t('sport.unitMin')}
                error={quickErr ? t('sport.a1.minErr') : undefined}
              />
              {hasDistance ? (
                <Field
                  label={t('sport.extra.distance')}
                  value={quickDist}
                  onChangeText={(v: string) => {
                    setQuickDist(v);
                    setQuickDistErr(false);
                  }}
                  keyboardType="decimal-pad"
                  suffix={t('sport.extra.unitKm')}
                  error={quickDistErr ? t('sport.extra.distErr') : undefined}
                />
              ) : null}
            </Row>
            {variants ? (
              <View style={{ gap: 8 }}>
                <Text style={s.kicker}>{t('sport.extra.variant')}</Text>
                <View style={s.chips}>
                  {variants.map((v) => (
                    <Chip
                      key={v}
                      label={t(`sport.var.${v}`)}
                      active={quickVariant === v}
                      onPress={() => setQuickVariant(quickVariant === v ? undefined : v)}
                    />
                  ))}
                </View>
              </View>
            ) : null}
            <Row>
              <Button title={t('common.cancel')} variant="soft" onPress={() => setQuick(null)} style={{ flex: 1 }} />
              <Button title={t('common.save')} onPress={saveQuick} style={{ flex: 1 }} />
            </Row>
            <KeyboardDoneBar />
          </View>
        </View>
      </Modal>

      <WorkoutSheet
        visible={sheet.open}
        date={sheet.editing?.date ?? today}
        editing={sheet.editing}
        onClose={() => setSheet({ open: false })}
      />

      <Modal visible={editorOpen} animationType="slide">
        <ProgramEditorScreen
          initial={plan?.program ?? []}
          onSave={(next) => {
            if (plan) setPlan({ ...plan, program: next });
            setEditorOpen(false);
          }}
          onClose={() => setEditorOpen(false)}
        />
      </Modal>

      <Modal visible={gymOpen} animationType="slide">
        <GymModeScreen
          startDay={gymStart}
          onClose={() => setGymOpen(false)}
          onSaved={(id) => setUndo({ id, gym: true, text: t('sport.a2.savedGym') })}
        />
      </Modal>
    </>
  );
}

const s = themedStyles((colors) => ({
  card: {
    backgroundColor: colors.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  kicker: {
    color: colors.textDim,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  big: { color: colors.text, fontSize: 19, fontWeight: '800', lineHeight: 25 },
  heroTitle: { color: colors.text, fontSize: 22, fontWeight: '800', lineHeight: 28 },
  heroSub: { marginTop: 4, lineHeight: 19 },
  movesLink: { alignSelf: 'center', paddingTop: 12 },
  divider: { height: 1, backgroundColor: colors.border, marginTop: 16, marginBottom: 14 },
  weekHead: { flexDirection: 'row', justifyContent: 'space-between' },
  weekTitle: { color: colors.textDim, fontSize: 13, fontWeight: '700' },
  suggest: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 },
  arrow: { color: colors.accent, fontSize: 24, fontWeight: '700' },
  gap: { height: 8 },
  mt: { marginTop: 12 },
  mtBig: { marginTop: 18 },
  section: { color: colors.text, fontSize: 16, fontWeight: '800', marginTop: 24, marginBottom: 4 },
  hint: { marginTop: 2, marginBottom: 10, lineHeight: 18 },
  link: { color: colors.accent, fontSize: 14, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  popCard: {
    gap: 10,
    backgroundColor: colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  popArt: {
    height: 104,
    borderRadius: 16,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  popName: { color: colors.text, fontSize: 17, fontWeight: '800', lineHeight: 22 },
  card2: {
    gap: 8,
    backgroundColor: colors.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  tileTitle: { color: colors.text, fontSize: 15, fontWeight: '800', lineHeight: 20 },
  focusStage: {
    height: 200,
    borderRadius: 14,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  focusMuscles: { color: colors.textDim, fontSize: 13, lineHeight: 18 },
  focusCount: { color: colors.accent, fontSize: 13, fontWeight: '800' },
  keyStage: { height: 84, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 },
  dayCell: { alignItems: 'center', gap: 6, flex: 1 },
  dayDot: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.border },
  dayDotToday: { borderColor: colors.accent },
  dayLabel: { color: colors.textFaint, fontSize: 12, fontWeight: '600' },
  dayLabelToday: { color: colors.accent, fontWeight: '800' },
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
  rowBody: { flex: 1, minWidth: 0 },
  name: { color: colors.text, fontSize: 15, fontWeight: '700' },
  check: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  checkMark: { color: colors.onAccent, fontSize: 14, fontWeight: '800' },
  detail: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 12, gap: 4 },
  detailEdit: { color: colors.accent, fontSize: 13, fontWeight: '700', marginTop: 4 },
  delete: { color: colors.textFaint, fontSize: 13, fontWeight: '600' },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  toastText: { color: colors.text, fontSize: 14, fontWeight: '600', flex: 1, minWidth: 0 },
  toastAction: { color: colors.accent, fontSize: 14, fontWeight: '800' },
  backdropFill: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center', padding: 20 },
  modal: {
    backgroundColor: colors.card,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    gap: 14,
  },
}));

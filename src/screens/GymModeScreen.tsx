import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Keyboard, Pressable, ScrollView, Text, TextInput, Vibration, View } from 'react-native';
import { Alert } from '../alert';
import { ExerciseInfo } from '../components/ExerciseAnim';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import KeyboardScroll from '../components/KeyboardScroll';
import SwapSheet from '../components/SwapSheet';
import { Button, Card, Chip, KeyboardDoneBar, Muted, Row } from '../components/ui';
import { cancelRestEnd, scheduleRestEnd } from '../notifications';
import { hideRestActivity, showRestActivity } from '../restActivity';
import {
  adjustRest,
  createRestTimer,
  finishRest,
  formatRestClock,
  pauseRest,
  REST_STEPS,
  remainingSeconds,
  resetRest,
  RestTimer,
  restSecondsFrom,
  startRest,
} from '../restTimer';
import {
  bestWeightOf,
  dayExercises,
  dayTitle,
  GYM_TYPES,
  gymType,
  isOpenDraft,
  knownExercises,
  lastSetsOf,
  prescribedSetCount,
  prescriptionLine,
  setLabel,
  swapInSession,
  swappedName,
  typeFromDayName,
} from '../gym';
import { isCardioName, parseMinutes, resolveKcal } from '../calories';
import { lastWeightKg } from '../trend';
import { exerciseByName, exerciseName } from '../exercises';
import { getLocale, t } from '../i18n';
import { useStore } from '../store';
import { alternativesFor, placeOf, swapExercise } from '../swap';
import { radius } from '../theme';
import { colors, themedStyles } from '../themeContext';
import { Exercise, GymSession, SetEntry } from '../types';
import { parseNum, todayKey, uid } from '../utils';

function nowHm(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function elapsedLabel(startedAt: string): string {
  const [h, m] = startedAt.split(':').map(Number);
  const start = new Date();
  start.setHours(h, m, 0, 0);
  let mins = Math.round((Date.now() - start.getTime()) / 60000);
  if (mins < 0) mins = 0;
  const hh = Math.floor(mins / 60);
  const mm = mins % 60;
  return hh > 0 ? t('sport.gym.elapsedH', { h: hh, m: mm }) : t('sport.minutes', { n: mm });
}

/** Listede görünen tek bir hareket: programdan gelmiş olabilir ya da elle eklenmiş. */
type ListItem = { name: string; presc?: Exercise; added: boolean };

/**
 * Kardiyo satırları kilo/tekrar/zorluk ile ölçülmez; süre ve tahmini kalori
 * ister. Havuzda karşılığı olmayan (elle yazılmış) hareket ağırlık sayılır.
 */
const isCardio = (name: string) => isCardioName(name);

/** Girilen süreye göre tahmini kalori — kullanıcı elle yazmadıysa kullanılır. */
function autoKcal(name: string, minutes: number | undefined, bodyKg: number | null): number | null {
  if (minutes == null) return null;
  return resolveKcal({ name, minutes: String(minutes) }, bodyKg);
}

/** Hareketleri giriş sırasını koruyarak gruplar. */
function groupSets(sets: SetEntry[]): { exercise: string; sets: SetEntry[] }[] {
  const order: string[] = [];
  const map = new Map<string, SetEntry[]>();
  for (const s of sets) {
    if (!map.has(s.exercise)) {
      map.set(s.exercise, []);
      order.push(s.exercise);
    }
    map.get(s.exercise)!.push(s);
  }
  return order.map((exercise) => ({ exercise, sets: map.get(exercise)! }));
}

/** Süre bitince kısa, sert olmayan titreşim. */
const REST_VIBRATE = [0, 350, 150, 350];

/**
 * Dinlenme şeridi. Kendi zamanlayıcısını taşır: her saniye yeniden çizer,
 * süre dolunca durdurur ve titretir. Kırmızı ya da "geç kaldın" durumu yoktur.
 */
function RestStrip({
  timer,
  onChange,
  onClose,
}: {
  timer: RestTimer;
  onChange: (next: RestTimer) => void;
  onClose: () => void;
}) {
  const running = timer.endsAt != null;
  /** Ekranda gösterilen kalan saniye; değişimlerde ve her saniye yenilenir. */
  const [left, setLeft] = useState(() => remainingSeconds(timer));
  const timerRef = useRef(timer);

  useEffect(() => {
    timerRef.current = timer;
  }, [timer]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const now = Date.now();
      const cur = timerRef.current;
      if (cur.endsAt != null && now >= cur.endsAt) {
        onChange(finishRest(cur, now));
        Vibration.vibrate(REST_VIBRATE);
      }
      setLeft(remainingSeconds(cur, now));
    }, 1000);
    return () => clearInterval(id);
  }, [running, onChange]);

  /** Her değişim hem sayacı hem gösterilen saniyeyi aynı anda günceller. */
  const change = (next: RestTimer) => {
    setLeft(remainingSeconds(next));
    onChange(next);
  };

  const pct = timer.setting > 0 ? Math.min(100, (left / timer.setting) * 100) : 0;
  const status = running
    ? t('rest.running')
    : left === 0
      ? t('rest.ready')
      : t('rest.idle');

  return (
    <Card style={{ marginTop: 12, padding: 14 }}>
      <View style={s.restHead}>
        <Text style={s.sectionLabel}>{t('rest.title')}</Text>
        <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('rest.close')}>
          <Text style={s.removeX}>✕</Text>
        </Pressable>
      </View>
      <Text style={s.restClock}>{formatRestClock(left)}</Text>
      <Text style={s.restStatus}>{status}</Text>
      <View style={s.restBar}>
        <View style={[s.restFill, { width: `${pct}%` }]} />
      </View>

      <Row style={{ marginTop: 12, gap: 8 }}>
        {REST_STEPS.map((d) => {
          const label = `${d > 0 ? '+' : '−'}${Math.abs(d)}`;
          return (
            <Pressable
              key={d}
              onPress={() => change(adjustRest(timer, d))}
              style={({ pressed }) => [s.restStep, pressed && { opacity: 0.7 }]}
              accessibilityRole="button"
              accessibilityLabel={t('rest.stepA11y', { s: label })}
            >
              <Text style={s.restStepText}>{label}</Text>
            </Pressable>
          );
        })}
      </Row>

      <Button
        title={running ? t('rest.stop') : t('rest.start')}
        variant={running ? 'soft' : 'primary'}
        onPress={() => change(running ? pauseRest(timer) : startRest(timer))}
        style={{ marginTop: 12 }}
      />
      <Muted style={{ marginTop: 8, textAlign: 'center' }}>{t('rest.setting', { s: timer.setting })}</Muted>
    </Card>
  );
}

export default function GymModeScreen({
  onClose,
  startDay,
  onSaved,
}: {
  onClose: () => void;
  startDay?: string;
  /** Seans kaydedildiğinde, kapanmadan önce çağrılır (ana ekranda geri al için). */
  onSaved?: (id: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const { gymDraft, setGymDraft, finishGymSession, gymSessions, plan, settings, weights } = useStore();
  /** Kalori tahmini kullanıcının son kilosuyla yapılır (yoksa 70 kg varsayılanı). */
  const bodyKg = lastWeightKg(weights);

  const programDays = useMemo(() => plan?.program ?? [], [plan]);
  const [session, setSession] = useState<GymSession>(() => {
    // Yarım kalan seans varsa kaldığı yerden; eski taslaklarda mod yok, detaylı say
    if (isOpenDraft(gymDraft)) return { ...gymDraft, mode: gymDraft.mode ?? 'detail' };
    // Seçilen gün varsa onunla, yoksa programın ilk günüyle başla; kullanıcı şeritten değiştirir
    const first = programDays.find((d) => d.day === startDay) ?? programDays[0];
    return {
      id: uid(),
      // Yerel tarih: UTC'ye göre gece 00–03 arası kayıt önceki güne düşmesin
      date: todayKey(),
      type: first ? typeFromDayName(first.day) : 'push',
      programDay: first?.day,
      startedAt: nowHm(),
      sets: [],
      // Mod seçilene kadar boş — ilk ekranda soruluyor
      mode: undefined,
    };
  });
  const quick = session.mode === 'quick';
  /** Yazılmakta olan ham metinler — "62," gibi yarım girişleri bozmamak için. */
  const [raw, setRaw] = useState<Record<string, string>>({});
  const [newExercise, setNewExercise] = useState('');
  const [tick, setTick] = useState(0);

  const suggestions = useMemo(() => knownExercises(gymSessions).slice(0, 8), [gymSessions]);
  const groups = useMemo(() => groupSets(session.sets), [session.sets]);
  /** Seçilen türün program hareketleri — tek tek eklenir. */
  const program = useMemo(
    () =>
      dayExercises(programDays, session.programDay).map((e) => {
        const to = swappedName(session, e.name);
        const def = to === e.name ? undefined : exerciseByName(to);
        return def ? swapExercise(e, def, settings.goal ?? 'maintain', settings.sportSetup?.level) : e;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- yalnızca gün ve değişiklikler etkiler
    [programDays, session.programDay, session.swaps, settings.goal, settings.sportSetup]
  );
  const addedNames = useMemo(() => new Set(session.sets.map((x) => x.exercise)), [session.sets]);

  /** Programdakiler önce, elle eklenenler sonra; hepsi aynı listede. */
  const items = useMemo<ListItem[]>(() => {
    const out: ListItem[] = program.map((e) => ({
      name: e.name,
      presc: e,
      added: addedNames.has(e.name),
    }));
    for (const g of groups) {
      if (!out.some((o) => o.name === g.exercise)) out.push({ name: g.exercise, added: true });
    }
    return out;
  }, [program, groups, addedNames]);

  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  /** Değiştirilmek istenen hareketin ekrandaki adı. */
  const [swapFrom, setSwapFrom] = useState<string | null>(null);
  const alternatives = useMemo(
    () =>
      swapFrom
        ? alternativesFor(swapFrom, items.map((i) => i.name), {
            place: settings.sportSetup?.place ?? placeOf(programDays),
            level: settings.sportSetup?.level,
            cautions: settings.cautions ?? [],
          })
        : [],
    [swapFrom, items, programDays, settings.sportSetup, settings.cautions]
  );
  /** Yalnızca bu seansı değiştirir; program aynı kalır. */
  const applySwap = (to: string) => {
    const from = swapFrom;
    setSwapFrom(null);
    if (!from) return;
    setSession((cur) =>
      swapInSession(cur, dayExercises(programDays, cur.programDay).map((e) => e.name), from, to)
    );
    setExpanded((prev) => {
      if (!prev.has(from)) return prev;
      const next = new Set(prev).add(to);
      next.delete(from);
      return next;
    });
  };

  const open = (name: string) => setExpanded((prev) => new Set(prev).add(name));

  // Dinlenme: süre seçimi oturum boyunca korunur; set kaydına dokunmaz
  const [rest, setRest] = useState<RestTimer>(() => createRestTimer(restSecondsFrom(settings)));
  const [restOpen, setRestOpen] = useState(false);
  /** Her set tamamlamada şerit yeniden kurulur; gösterilen süre sıfırdan başlar. */
  const [restKey, setRestKey] = useState(0);
  /** Tamamlandı işaretli setler. Yalnızca görsel; kaydedilen veriye yazılmaz. */
  const [doneSets, setDoneSets] = useState<Set<string>>(() => new Set());

  // Çalışan sayaç bitişini bildirim olarak kurar; durunca, değişince ya da ekran kapanınca iptal eder
  useEffect(() => {
    if (rest.endsAt == null) return;
    scheduleRestEnd(rest.endsAt);
    showRestActivity(rest.endsAt, t('rest.title'), t('rest.notifTitle'));
    return () => {
      cancelRestEnd();
      hideRestActivity();
    };
  }, [rest.endsAt]);

  /** Tik atılınca ipucundan doldurulan alanlar — tik kalkarsa geri alınır. */
  const autoFilled = useRef(new Map<string, { weight?: number; reps?: number }>());

  /** Sete dokununca tamamlanır ve dinlenme şeridi süre seçili, durmuş halde açılır. */
  const toggleSetDone = (id: string, hint?: SetEntry) => {
    Keyboard.dismiss();
    const was = doneSets.has(id);
    setDoneSets((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    const cur = session.sets.find((x) => x.id === id);
    if (was) {
      // Tik kalkınca kendiliğinden doldurulan değerler geri alınır; elle değiştirilen kalır
      const auto = autoFilled.current.get(id);
      if (auto && cur) {
        autoFilled.current.delete(id);
        const undo = {
          weight: auto.weight != null && cur.weight === auto.weight ? undefined : cur.weight,
          reps: auto.reps != null && cur.reps === auto.reps ? undefined : cur.reps,
        };
        setSession((prev) => ({ ...prev, sets: prev.sets.map((x) => (x.id === id ? { ...x, ...undo } : x)) }));
      }
    } else {
      // Boş bırakılan alan, ipucu olarak görünen geçen seferki değerle kaydedilir
      if (hint && cur) {
        const fill = { weight: cur.weight ?? hint.weight, reps: cur.reps ?? hint.reps };
        autoFilled.current.set(id, {
          weight: cur.weight == null ? hint.weight : undefined,
          reps: cur.reps == null ? hint.reps : undefined,
        });
        setSession((prev) => ({ ...prev, sets: prev.sets.map((x) => (x.id === id ? { ...x, ...fill } : x)) }));
        setRaw((r) => {
          const next = { ...r };
          if (cur.weight == null) delete next[`${id}:weight`];
          if (cur.reps == null) delete next[`${id}:reps`];
          return next;
        });
      }
      setRest((r) => resetRest(r));
      setRestKey((k) => k + 1);
      setRestOpen(true);
    }
  };

  const closeRest = () => {
    setRestOpen(false);
    setRest((r) => createRestTimer(r.setting));
  };

  /** Hızlı modda: hareketi "yaptım"/"yapmadım" diye işaretler. */
  const toggleDone = (name: string) => {
    Keyboard.dismiss();
    setSession((s) =>
      s.sets.some((x) => x.exercise === name)
        ? { ...s, sets: s.sets.filter((x) => x.exercise !== name) }
        : { ...s, sets: [...s.sets, { id: uid(), exercise: name, done: true }] }
    );
  };

  /** Hızlı modda: programdaki tüm hareketleri tek dokunuşta işaretler. */
  const markAllDone = () => {
    Keyboard.dismiss();
    setSession((s) => {
      const have = new Set(s.sets.map((x) => x.exercise));
      const add = program
        .filter((e) => !have.has(e.name))
        .map((e) => ({ id: uid(), exercise: e.name, done: true }));
      return { ...s, sets: [...s.sets, ...add] };
    });
  };

  /** Eklenmemişse ekleyip açar, eklenmişse açar/küçültür. */
  const toggleItem = (item: ListItem) => {
    Keyboard.dismiss();
    if (quick) {
      toggleDone(item.name);
      return;
    }
    if (!item.added) {
      if (item.presc) addFromProgram(item.presc);
      else addExercise(item.name);
      open(item.name);
      return;
    }
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(item.name)) next.delete(item.name);
      else next.add(item.name);
      return next;
    });
  };

  // Süre göstergesi
  useEffect(() => {
    const timer = setInterval(() => setTick((x) => x + 1), 30_000);
    return () => clearInterval(timer);
  }, []);

  // Taslağı sürekli kaydet: yazarken gecikmeli, arka plana geçerken anında
  const sessionRef = useRef(session);
  sessionRef.current = session;

  useEffect(() => {
    const timer = setTimeout(() => setGymDraft(sessionRef.current), 400);
    return () => clearTimeout(timer);
  }, [session, setGymDraft]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') setGymDraft(sessionRef.current);
    });
    return () => sub.remove();
  }, [setGymDraft]);

  const patch = (p: Partial<GymSession>) => setSession((s) => ({ ...s, ...p }));

  const addExercise = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setSession((s) => ({
      ...s,
      sets: [...s.sets, { id: uid(), exercise: trimmed }],
    }));
    setNewExercise('');
    setExpanded((prev) => new Set(prev).add(trimmed));
    Keyboard.dismiss();
  };

  /** Programdan bir hareketi, önerdiği set sayısı kadar boş satırla ekler. */
  const addFromProgram = (e: Exercise) => {
    Keyboard.dismiss();
    setSession((s) => {
      if (s.sets.some((x) => x.exercise === e.name)) return s;
      // Kardiyoda set kavramı yok: programdaki süreyle tek satır açılır.
      const rows: SetEntry[] = isCardio(e.name)
        ? [{ id: uid(), exercise: e.name, minutes: parseMinutes(e.minutes) ?? undefined }]
        : Array.from({ length: prescribedSetCount(e.sets) }, () => ({
            id: uid(),
            exercise: e.name,
          }));
      return { ...s, sets: [...s.sets, ...rows] };
    });
  };

  const addSet = (exercise: string) => {
    setSession((s) => {
      const mine = s.sets.filter((x) => x.exercise === exercise);
      const last = mine[mine.length - 1];
      const fresh: SetEntry = {
        id: uid(),
        exercise,
        weight: last?.weight,
        reps: last?.reps,
        rpe: last?.rpe,
      };
      const lastIdx = s.sets.map((x) => x.exercise).lastIndexOf(exercise);
      const next = [...s.sets];
      next.splice(lastIdx + 1, 0, fresh);
      return { ...s, sets: next };
    });
  };

  const updateSet = (
    id: string,
    field: 'weight' | 'reps' | 'rpe' | 'minutes' | 'kcal',
    text: string
  ) => {
    setRaw((r) => ({ ...r, [`${id}:${field}`]: text }));
    // Elle yazılan değer artık kullanıcınındır; tik kalkınca silinmez
    if (field === 'weight' || field === 'reps') delete autoFilled.current.get(id)?.[field];
    const n = parseNum(text);
    setSession((s) => ({
      ...s,
      sets: s.sets.map((x) =>
        x.id === id
          ? { ...x, [field]: field === 'rpe' && n != null ? Math.min(10, Math.max(1, n)) : n }
          : x
      ),
    }));
  };

  const removeSet = (id: string) =>
    setSession((s) => ({ ...s, sets: s.sets.filter((x) => x.id !== id) }));

  const removeExercise = (exercise: string) =>
    Alert.alert(t('sport.gym.removeExercise'), t('sport.gym.removeExerciseMsg', { name: exerciseName(exercise) }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () =>
          setSession((s) => ({ ...s, sets: s.sets.filter((x) => x.exercise !== exercise) })),
      },
    ]);

  const finish = () => {
    // Hızlı modda sayı yok; "yaptım" işareti tek başına kayda değer
    const filled = session.sets
      .filter((x) => x.reps != null || x.weight != null || x.minutes != null || x.done)
      // Kardiyoda kalori boş bırakıldıysa süreden hesaplanıp kaydedilir;
      // kullanıcı bu hesabı görmüyor, yalnızca sonucunu.
      .map((x) =>
        x.kcal == null && x.minutes != null
          ? { ...x, kcal: autoKcal(x.exercise, x.minutes, bodyKg) ?? undefined }
          : x
      );
    if (filled.length === 0) {
      Alert.alert(t('sport.gym.emptyTitle'), t('sport.gym.emptyMsg'), [
        { text: t('sport.gym.keepGoing'), style: 'cancel' },
        {
          text: t('sport.gym.deleteAndExit'),
          style: 'destructive',
          onPress: () => {
            setGymDraft(null);
            onClose();
          },
        },
      ]);
      return;
    }
    const summary = quick
      ? t('sport.gym.summaryQuick', { n: filled.length })
      : t('sport.gym.summaryDetail', { n: filled.length, type: gymType(session.type).label });
    Alert.alert(
      t('sport.gym.exit'),
      summary,
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('sport.gym.saveAndExit'),
          onPress: () => {
            // Seans sonunda ağrı sorusu: eşiksiz, yalnızca evet/hayır. Evetse ağrı notu gösterilir.
            const complete = (pain: boolean) => {
              finishGymSession({ ...session, sets: filled, endedAt: nowHm(), pain });
              onSaved?.(session.id);
              onClose();
            };
            Alert.alert(t('sport.gym.painTitle'), t('sport.gym.painBody'), [
              { text: t('sport.gym.painNo'), onPress: () => complete(false) },
              {
                text: t('sport.gym.painYes'),
                onPress: () => {
                  Alert.alert(t('sport.gym.painNoteTitle'), t('sport.gym.painNote'));
                  complete(true);
                },
              },
            ]);
          },
        },
      ]
    );
  };

  const discard = () =>
    Alert.alert(t('sport.gym.discard'), t('sport.gym.discardMsg'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('sport.gym.discardConfirm'),
        style: 'destructive',
        onPress: () => {
          setGymDraft(null);
          onClose();
        },
      },
    ]);

  const totalSets = session.sets.length;
  const volume = session.sets.reduce((t, x) => t + (x.weight ?? 0) * (x.reps ?? 0), 0);

  // Mod seçilmeden seans başlamaz: kilo/tekrar girecek misin, yoksa
  // sadece "yaptım" mı diyeceksin?
  if (!session.mode) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <View style={[s.topBar, { paddingTop: insets.top + 10 }]}>
          <View style={{ flex: 1 }}>
            <Text style={s.topTitle}>{t('sport.gymMode')}</Text>
            <Text style={s.topSub}>{t('sport.gym.howToLog')}</Text>
          </View>
          <Pressable onPress={onClose} hitSlop={10}>
            <Text style={s.chooseCancel}>{t('common.cancel')}</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 30 }}>
          <Pressable
            onPress={() => patch({ mode: 'detail' })}
            style={({ pressed }) => [s.choice, pressed && { opacity: 0.8 }]}
          >
            <Text style={s.choiceTitle}>{t('sport.gym.detail')}</Text>
            <Text style={s.choiceText}>{t('sport.gym.detailBody')}</Text>
          </Pressable>

          <Pressable
            onPress={() => patch({ mode: 'quick' })}
            style={({ pressed }) => [s.choice, { marginTop: 12 }, pressed && { opacity: 0.8 }]}
          >
            <Text style={s.choiceTitle}>{t('sport.gym.quick')}</Text>
            <Text style={s.choiceText}>{t('sport.gym.quickBody')}</Text>
          </Pressable>

          <Muted style={{ marginTop: 16, textAlign: 'center', lineHeight: 18 }}>
            {t('sport.gym.changeLater')}
          </Muted>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={[s.topBar, { paddingTop: insets.top + 10 }]}>
        <View style={{ flex: 1 }}>
          <View style={s.liveRow}>
            <View style={s.dot} />
            <Text style={s.topTitle}>{t('sport.gym.inGym')}</Text>
          </View>
          <Text style={s.topSub}>
            {t('sport.gym.since', { time: session.startedAt, elapsed: elapsedLabel(session.startedAt) })}
            {tick ? '' : ''}
          </Text>
        </View>
        <Pressable
          onPress={finish}
          style={({ pressed }) => [s.exitBtn, pressed && { opacity: 0.8 }]}
          accessibilityRole="button"
          accessibilityLabel={t('sport.gym.exit')}
          hitSlop={8}
        >
          <Text style={s.exitText}>{t('sport.gym.exit')}</Text>
        </Pressable>
      </View>

      <KeyboardScroll
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Bugün hangi program günü çalışılıyor */}
        <Text style={s.sectionLabel}>
          {programDays.length > 0 ? t('sport.gym.whichDay') : t('sport.gym.workoutType')}
        </Text>
        <View style={s.chips}>
          {programDays.length > 0 ? (
            <>
              {programDays.map((d) => (
                <Chip
                  key={d.day}
                  label={dayTitle(d.day)}
                  active={session.programDay === d.day}
                  onPress={() => {
                    Keyboard.dismiss();
                    patch({ programDay: d.day, type: typeFromDayName(d.day) });
                  }}
                />
              ))}
              <Chip
                label={t('sport.gym.offProgram')}
                active={!session.programDay}
                onPress={() => {
                  Keyboard.dismiss();
                  patch({ programDay: undefined, type: 'other' });
                }}
              />
            </>
          ) : (
            GYM_TYPES.map((gt) => (
              <Chip
                key={gt.key}
                label={gt.label}
                active={session.type === gt.key}
                onPress={() => {
                  Keyboard.dismiss();
                  patch({ type: gt.key });
                }}
              />
            ))
          )}
        </View>

        {/* Özet — hızlı modda hacim yok, yapılan hareket sayısı var */}
        <Row style={{ marginTop: 14 }}>
          {quick ? (
            <>
              <View style={s.stat}>
                <Text style={s.statLabel}>{t('sport.gym.statDone')}</Text>
                <Text style={s.statValue}>{groups.length}</Text>
              </View>
              <View style={s.stat}>
                <Text style={s.statLabel}>{t('sport.gym.statLeft')}</Text>
                <Text style={s.statValue}>{Math.max(0, items.length - groups.length)}</Text>
              </View>
            </>
          ) : (
            <>
              <View style={s.stat}>
                <Text style={s.statLabel}>{t('sport.gym.statSets')}</Text>
                <Text style={s.statValue}>{totalSets}</Text>
              </View>
              <View style={s.stat}>
                <Text style={s.statLabel}>{t('sport.gym.statExercises')}</Text>
                <Text style={s.statValue}>{groups.length}</Text>
              </View>
              <View style={s.stat}>
                <Text style={s.statLabel}>{t('sport.gym.statVolume')}</Text>
                <Text style={s.statValue}>{Math.round(volume)} kg</Text>
              </View>
            </>
          )}
        </Row>

        {/* Kayıt şekli seansın ortasında da değişebilir */}
        <Row style={{ marginTop: 12, alignItems: 'center' }}>
          <Chip
            label={t('sport.gym.detail')}
            active={!quick}
            onPress={() => patch({ mode: 'detail' })}
          />
          <Chip label={t('sport.gym.quick')} active={quick} onPress={() => patch({ mode: 'quick' })} />
        </Row>

        {/* Set bitince açılır; hareket listesinin üstünde kalır */}
        {restOpen && !quick && (
          <RestStrip key={restKey} timer={rest} onChange={setRest} onClose={closeRest} />
        )}

        {/* Hareket listesi — programdakiler + elle eklenenler.
            Bir harekete dokununca girişi hemen altında açılır, tekrar dokununca küçülür. */}
        <View style={s.listHead}>
          <Text style={s.sectionLabel}>
            {program.length > 0 && session.programDay
              ? t('sport.gym.dayProgram', {
                  day: dayTitle(session.programDay).toLocaleUpperCase(getLocale()),
                })
              : t('sport.gym.exercises')}
          </Text>
          {program.length > 0 && (
            <Text style={s.progCount}>
              {program.filter((e) => addedNames.has(e.name)).length}/{program.length}
            </Text>
          )}
        </View>

        {quick && items.length > 0 && (
          <Button
            title={
              items.every((i) => i.added) ? t('sport.gym.allMarked') : t('sport.gym.markAll')
            }
            variant={items.every((i) => i.added) ? 'soft' : 'primary'}
            onPress={markAllDone}
            style={{ marginTop: 10 }}
          />
        )}

        {items.map((item) => {
          const open = expanded.has(item.name);
          const sets = item.added ? session.sets.filter((x) => x.exercise === item.name) : [];
          const cardio = isCardio(item.name);
          const filled = sets.filter(
            (x) => x.reps != null || x.weight != null || x.minutes != null
          ).length;
          const prev = cardio ? [] : lastSetsOf(gymSessions, item.name, session.id);
          const best = cardio ? null : bestWeightOf(gymSessions, item.name, session.id);
          const top = Math.max(0, ...sets.filter((x) => (x.reps ?? 0) > 0).map((x) => x.weight ?? 0));
          const record = best != null && top > best;
          return (
            <Card key={item.name} style={{ marginTop: 10, padding: 0 }}>
              <Pressable
                onPress={() => toggleItem(item)}
                style={({ pressed }) => [s.itemRow, pressed && { opacity: 0.65 }]}
              >
                {quick && (
                  <View
                    style={[
                      s.tick,
                      item.added
                        ? { backgroundColor: colors.accent, borderColor: colors.accent }
                        : { borderColor: colors.border },
                    ]}
                  >
                    {item.added ? <Text style={s.tickMark}>✓</Text> : null}
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <View style={s.progNameRow}>
                    <Text style={[s.progName, item.added && !open && { color: colors.textDim }]}>
                      {exerciseName(item.name)}
                    </Text>
                    <ExerciseInfo name={item.name} />
                  </View>
                  {item.presc ? (
                    <Text style={s.progHint}>{prescriptionLine(item.presc, bodyKg)}</Text>
                  ) : null}
                  {prev.length > 0 && !quick && (
                    <Text style={s.progHint}>
                      {t('rev.gym.last', { sets: prev.map(setLabel).join(', ') })}
                    </Text>
                  )}
                  {record && <Text style={s.record}>{t('rev.gym.record', { kg: top })}</Text>}
                  {quick ? null : item.added ? (
                    <Text style={s.itemStatus}>
                      {cardio
                        ? filled > 0
                          ? t('sport.gym.durationEntered')
                          : t('sport.gym.durationPending')
                        : t('sport.gym.setsFilled', { filled, total: sets.length })}
                    </Text>
                  ) : item.presc?.note ? (
                    <Text style={s.progNote}>{item.presc.note}</Text>
                  ) : null}
                  {/* Değer girilmiş ya da yapılmış hareket değiştirilmez */}
                  {!cardio && !filled && !sets.some((x) => x.done || doneSets.has(x.id)) && exerciseByName(item.name) ? (
                    <Pressable
                      onPress={() => setSwapFrom(item.name)}
                      hitSlop={8}
                      style={s.swapBtn}
                      accessibilityRole="button"
                      accessibilityLabel={t('rev.sport.swapA11y', { name: exerciseName(item.name) })}
                    >
                      <Text style={s.swapText}>{t('rev.sport.swap')}</Text>
                    </Pressable>
                  ) : null}
                </View>
                {!quick && (
                  <Text style={[s.progAdd, item.added && { color: colors.textDim }]}>
                    {!item.added ? '+' : open ? '⌄' : '›'}
                  </Text>
                )}
              </Pressable>

              {!quick && item.added && open && (
                <View style={s.panel}>
                  <Row style={s.colHead}>
                    <Text style={[s.colLabel, { width: 30 }]}>#</Text>
                    {cardio ? (
                      <>
                        <Text style={s.colLabel}>{t('sport.editor.durationLabel')}</Text>
                        <Text style={[s.colLabel, { flex: 2 }]}>{t('sport.gym.colKcal')}</Text>
                      </>
                    ) : (
                      <>
                        <Text style={s.colLabel}>KG</Text>
                        <Text style={s.colLabel}>{t('sport.editor.repsLabel')}</Text>
                        <Text style={s.colLabel}>{t('sport.gym.colRpe')}</Text>
                      </>
                    )}
                    <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} />
                  </Row>

                  {sets.map((set, i) => (
                    <Row key={set.id} style={{ alignItems: 'center', marginTop: 8 }}>
                      <Text style={s.setNo}>{i + 1}</Text>
                      {cardio ? (
                        <>
                          <TextInput
                            value={
                              raw[`${set.id}:minutes`] ??
                              (set.minutes != null ? String(set.minutes) : '')
                            }
                            onChangeText={(t) => updateSet(set.id, 'minutes', t)}
                            keyboardType="number-pad"
                            placeholder="—"
                            placeholderTextColor={colors.textFaint}
                            accessibilityLabel={t('sport.gym.minutesA11y', { name: exerciseName(item.name) })}
                            style={s.cellInput}
                          />
                          {/* Boş bırakılırsa süreden hesaplanan değer kaydedilir. */}
                          <TextInput
                            value={
                              raw[`${set.id}:kcal`] ??
                              (set.kcal != null
                                ? String(set.kcal)
                                : String(autoKcal(item.name, set.minutes, bodyKg) ?? ''))
                            }
                            onChangeText={(t) => updateSet(set.id, 'kcal', t)}
                            keyboardType="number-pad"
                            placeholder={t('sport.gym.optional')}
                            placeholderTextColor={colors.textFaint}
                            accessibilityLabel={t('sport.gym.kcalA11y', { name: exerciseName(item.name) })}
                            style={[s.cellInput, { flex: 2 }]}
                          />
                        </>
                      ) : (
                        <>
                          <TextInput
                            value={
                              raw[`${set.id}:weight`] ?? (set.weight != null ? String(set.weight) : '')
                            }
                            onChangeText={(t) => updateSet(set.id, 'weight', t)}
                            keyboardType="decimal-pad"
                            placeholder={String((prev[i] ?? prev[prev.length - 1])?.weight ?? '—')}
                            placeholderTextColor={colors.textFaint}
                            accessibilityLabel={t('sport.gym.weightA11y', { name: exerciseName(item.name), n: i + 1 })}
                            style={s.cellInput}
                          />
                          <TextInput
                            value={raw[`${set.id}:reps`] ?? (set.reps != null ? String(set.reps) : '')}
                            onChangeText={(t) => updateSet(set.id, 'reps', t)}
                            keyboardType="number-pad"
                            placeholder={String((prev[i] ?? prev[prev.length - 1])?.reps ?? '—')}
                            placeholderTextColor={colors.textFaint}
                            accessibilityLabel={t('sport.gym.repsA11y', { name: exerciseName(item.name), n: i + 1 })}
                            style={s.cellInput}
                          />
                          <TextInput
                            value={raw[`${set.id}:rpe`] ?? (set.rpe != null ? String(set.rpe) : '')}
                            onChangeText={(t) => updateSet(set.id, 'rpe', t)}
                            keyboardType="number-pad"
                            maxLength={2}
                            placeholder="1-10"
                            placeholderTextColor={colors.textFaint}
                            accessibilityLabel={t('sport.gym.rpeA11y', { name: exerciseName(item.name), n: i + 1 })}
                            style={s.cellInput}
                          />
                        </>
                      )}
                      {!cardio && (
                        <Pressable
                          onPress={() => toggleSetDone(set.id, prev[i] ?? prev[prev.length - 1])}
                          hitSlop={6}
                          style={[
                            s.doneBox,
                            doneSets.has(set.id) && { backgroundColor: colors.accent, borderColor: colors.accent },
                          ]}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: doneSets.has(set.id) }}
                          accessibilityLabel={t('rest.doneSetA11y', { name: exerciseName(item.name), n: i + 1 })}
                        >
                          <Text style={s.doneMark}>{doneSets.has(set.id) ? '✓' : ''}</Text>
                        </Pressable>
                      )}
                      <Pressable
                        onPress={() => removeSet(set.id)}
                        hitSlop={8}
                        style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
                        accessibilityRole="button"
                        accessibilityLabel={
                          cardio ? t('sport.gym.removeRowA11y') : t('sport.gym.removeSetA11y', { n: i + 1 })
                        }
                      >
                        <Text style={s.removeX}>✕</Text>
                      </Pressable>
                    </Row>
                  ))}

                  <Row style={{ marginTop: 12 }}>
                    {cardio ? (
                      <View style={{ flex: 1 }} />
                    ) : (
                      <Pressable
                        onPress={() => addSet(item.name)}
                        style={({ pressed }) => [s.addSet, { flex: 1 }, pressed && { opacity: 0.7 }]}
                        accessibilityRole="button"
                        accessibilityLabel={t('sport.gym.addSetA11y', { name: exerciseName(item.name) })}
                      >
                        <Text style={s.addSetText}>{t('sport.gym.addSet')}</Text>
                      </Pressable>
                    )}
                    <Pressable
                      onPress={() => removeExercise(item.name)}
                      style={({ pressed }) => [
                        s.addSet,
                        { borderColor: colors.bad },
                        pressed && { opacity: 0.7 },
                      ]}
                    >
                      <Text style={[s.addSetText, { color: colors.bad }]}>{t('sport.gym.removeExercise')}</Text>
                    </Pressable>
                  </Row>
                </View>
              )}
            </Card>
          );
        })}

        {/* Hareket ekleme */}
        <Card style={{ marginTop: 16, padding: 12 }}>
          <Text style={s.sectionLabel}>{t('sport.gym.addExerciseTitle')}</Text>
          <Row style={{ marginTop: 8 }}>
            <TextInput
              value={newExercise}
              onChangeText={setNewExercise}
              placeholder="Bench Press"
              placeholderTextColor={colors.textFaint}
              returnKeyType="done"
              onSubmitEditing={() => addExercise(newExercise)}
              style={s.exInput}
            />
            <Button title={t('sport.gym.add')} onPress={() => addExercise(newExercise)} />
          </Row>
          {suggestions.length > 0 && (
            <>
              <Muted style={{ marginTop: 12, marginBottom: 8 }}>{t('sport.gym.usedBefore')}</Muted>
              <View style={s.chips}>
                {suggestions.map((name) => (
                  <Chip key={name} label={exerciseName(name)} onPress={() => addExercise(name)} />
                ))}
              </View>
            </>
          )}
        </Card>

        <Button
          title={t('sport.gym.discard')}
          variant="danger"
          onPress={discard}
          style={{ marginTop: 22 }}
        />
        <Muted style={{ marginTop: 12, textAlign: 'center' }}>{t('sport.gym.autosaveHint')}</Muted>
      </KeyboardScroll>
      <SwapSheet
        name={swapFrom}
        options={alternatives}
        hint={t('rev.sport.swapHintToday')}
        onClose={() => setSwapFrom(null)}
        onPick={(def) => applySwap(def.name)}
      />
      <KeyboardDoneBar />
    </View>
  );
}

const s = themedStyles((colors) => ({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: colors.bgElevated,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  swapBtn: { alignSelf: 'flex-start', marginTop: 6 },
  swapText: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  liveRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.good },
  topTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
  topSub: { color: colors.textDim, fontSize: 12, marginTop: 3 },
  exitBtn: {
    backgroundColor: colors.bad,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.sm,
  },
  exitText: { color: '#2A0A0A', fontSize: 13.5, fontWeight: '800' },
  sectionLabel: {
    color: colors.textDim,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  stat: {
    flex: 1,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: 11,
  },
  statLabel: { color: colors.textDim, fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  statValue: { color: colors.text, fontSize: 18, fontWeight: '800', marginTop: 3 },
  exHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  exName: { color: colors.text, fontSize: 15.5, fontWeight: '800' },
  exPresc: { color: colors.accent, fontSize: 11.5, fontWeight: '600', marginTop: 3 },
  progCount: { color: colors.textDim, fontSize: 11.5, fontWeight: '800' },
  listHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 22,
  },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13 },
  tick: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tickMark: { color: colors.onAccent, fontSize: 15, fontWeight: '900' },
  chooseCancel: { color: colors.textDim, fontSize: 14, fontWeight: '700' },
  choice: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 16,
  },
  choiceTitle: { color: colors.text, fontSize: 18, fontWeight: '800' },
  choiceText: { color: colors.textDim, fontSize: 13, lineHeight: 19, marginTop: 6 },
  itemStatus: { color: colors.textDim, fontSize: 11, fontWeight: '700', marginTop: 4 },
  panel: {
    paddingHorizontal: 13,
    paddingBottom: 13,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 10,
  },
  progRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 },
  progName: { color: colors.text, fontSize: 14.5, fontWeight: '700' },
  progHint: { color: colors.accent, fontSize: 11.5, fontWeight: '600', marginTop: 3 },
  progNote: { color: colors.textFaint, fontSize: 11, marginTop: 3 },
  progAdd: { color: colors.accent, fontSize: 20, fontWeight: '800', width: 22, textAlign: 'center' },
  removeLink: { color: colors.bad, fontSize: 12, fontWeight: '700' },
  colHead: { borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 6 },
  colLabel: {
    flex: 1,
    color: colors.textFaint,
    fontSize: 9.5,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 0.4,
  },
  setNo: { width: 30, color: colors.textDim, fontSize: 13, fontWeight: '800', textAlign: 'center' },
  cellInput: {
    flex: 1,
    // RN Web'de <input> kendi doğal genişliğinin altına inmiyor; satırın taşmasını bu engelliyor
    minWidth: 0,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    paddingVertical: 10,
    textAlign: 'center',
  },
  removeX: { color: colors.textFaint, fontSize: 15, textAlign: 'center' },
  addSet: {
    marginTop: 12,
    paddingVertical: 10,
    borderRadius: 9,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    alignItems: 'center',
  },
  addSetText: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  exInput: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.bgElevated,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    color: colors.text,
    fontSize: 15,
    paddingHorizontal: 13,
    paddingVertical: 12,
  },
  progNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  doneBox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  doneMark: { color: colors.onAccent, fontSize: 13, fontWeight: '900' },
  record: { color: colors.good, fontSize: 12.5, fontWeight: '800', marginTop: 2 },
  restHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  restClock: {
    color: colors.text,
    fontSize: 40,
    fontWeight: '300',
    fontVariant: ['tabular-nums'],
    marginTop: 6,
  },
  restStatus: { color: colors.textDim, fontSize: 12.5, fontWeight: '700', marginTop: 2 },
  restBar: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.bgElevated,
    marginTop: 10,
    overflow: 'hidden',
  },
  restFill: { height: 6, borderRadius: 3, backgroundColor: colors.accent },
  restStep: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgElevated,
    alignItems: 'center',
  },
  restStepText: { color: colors.text, fontSize: 13.5, fontWeight: '800', fontVariant: ['tabular-nums'] },
}));

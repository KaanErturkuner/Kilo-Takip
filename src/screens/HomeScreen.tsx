import React, { useMemo, useState } from 'react';
import StepsCard from '../components/StepsCard';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';
import { ArtScale, ArtTrend } from '../components/Art';
import { GradientBar } from '../components/Gradient';
import {
  IconCalendar,
  IconChart,
  IconCheck,
  IconDelta,
  IconPending,
  IconSkip,
  IconToday,
  WorkoutDayIcon,
} from '../components/Icons';
import Screen from '../components/Screen';
import WeightChart from '../components/WeightChart';
import WorkoutSheet from '../components/WorkoutSheet';
import {
  AnimatedBar,
  Mosaic,
  MosaicTile,
  Muted,
  Row,
  TileAction,
  TileHint,
  TileLabel,
  TileValue,
} from '../components/ui';
import { dayMeals, dayTotalsOf, hhmm, mealLabel, MealView } from '../dietLog';
import { dayLabel } from '../gym';
import { requestPhotoSource } from '../foodPhoto';
import { useStore } from '../store';
import { colors, themedStyles } from '../themeContext';
import { useTourTarget } from '../tour';
import { Workout } from '../types';
import { tCount } from '../achievements';
import { weekdayLabels } from '../components/Calendar';
import { formatNumber, getLang, getLocale, t } from '../i18n';
import {
  addDays,
  bmiLabel,
  bmiOf,
  dayName,
  daysBetween,
  fmt as fmtTr,
  formatLong,
  fromKey,
  signed as signedTr,
  todayKey,
  weekStart,
} from '../utils';
import { totalFor } from '../water';
import { typeOf } from '../workouts';

/** Sabit ondalıklı sayı. Türkçede utils çıktısı birebir; diğer dillerde Intl. */
function fmt(n: number | undefined, digits = 1): string {
  if (getLang() === 'tr' || n == null || !Number.isFinite(n)) return fmtTr(n, digits);
  try {
    return new Intl.NumberFormat(getLocale(), {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      useGrouping: false,
    }).format(n);
  } catch {
    return fmtTr(n, digits);
  }
}

function signed(n: number | undefined, digits = 1): string {
  if (getLang() === 'tr' || n == null || !Number.isFinite(n)) return signedTr(n, digits);
  const s = fmt(n, digits);
  return n > 0 ? `+${s}` : s;
}

/** Tarih biçimleri: Türkçede utils çıktısı aynen, diğer dillerde Intl. */
function dateFmt(key: string, opts: Intl.DateTimeFormatOptions, tr: (k: string) => string): string {
  if (getLang() === 'tr') return tr(key);
  try {
    return new Intl.DateTimeFormat(getLocale(), opts).format(fromKey(key));
  } catch {
    return tr(key);
  }
}
const longDate = (key: string) =>
  dateFmt(key, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, formatLong);
const weekdayName = (key: string) => dateFmt(key, { weekday: 'long' }, dayName);

/**
 * ISO hafta anahtarı ('YYYY-Www'). Kilo daveti "bu hafta" ölçütü için kullanılır.
 * Haftanın perşembesi hangi yılda ise hafta o yıla aittir (yıl başı/sonu kayması).
 */
function isoWeekKey(key: string): string {
  const d = fromKey(key);
  const thu = new Date(d);
  thu.setDate(thu.getDate() + 3 - ((d.getDay() + 6) % 7));
  const firstThu = new Date(thu.getFullYear(), 0, 4);
  firstThu.setDate(firstThu.getDate() + 3 - ((firstThu.getDay() + 6) % 7));
  const week = 1 + Math.round((thu.getTime() - firstThu.getTime()) / (7 * 86400000));
  return `${thu.getFullYear()}-W${String(week).padStart(2, '0')}`;
}

/**
 * Bölüm başlığı — ekranın ritmi buradan geliyor. Üstünde geniş bir boşluk,
 * solunda küçük bir simge, sağında o bölüme ait **tek** bir eylem.
 */
function Section({
  icon,
  title,
  right,
  first,
}: {
  icon: React.ReactNode;
  title: string;
  right?: React.ReactNode;
  /** Sayfanın ilk bölümü: başlığın hemen altında, geniş boşluk olmadan */
  first?: boolean;
}) {
  return (
    <View style={[s.section, first && s.sectionFirst]}>
      {icon}
      <Text style={s.sectionTitle} accessibilityRole="header" numberOfLines={1}>
        {title}
      </Text>
      {right}
    </View>
  );
}

/**
 * Düne göre fark: sayının yanında yön oku. Renk tek başına bilgi taşımasın
 * diye hem okun biçimi değişiyor hem de erişilebilirlik etiketi farkı sözle söylüyor.
 */
function DeltaChip({ delta }: { delta: number }) {
  const flat = Math.abs(delta) < 0.05;
  const up = delta > 0;
  const tone = flat ? colors.textDim : up ? colors.bad : colors.good;
  return (
    <View
      style={s.delta}
      accessible
      accessibilityLabel={
        flat
          ? t('home.delta.none')
          : t(up ? 'home.delta.up' : 'home.delta.down', { kg: fmt(Math.abs(delta)) })
      }
    >
      <IconDelta color={tone} size={15} dir={flat ? 'flat' : up ? 'up' : 'down'} />
      <Text style={[s.deltaText, { color: tone }]}>{signed(delta)} kg</Text>
    </View>
  );
}

/** Öğün durumu: biçim de değişir — tik, çizikli halka, boş halka. */
function mealStateMark(state: MealView['state']) {
  if (state === 'eaten') return <IconCheck color={colors.good} size={16} />;
  if (state === 'skipped') return <IconSkip color={colors.warn} size={16} />;
  return <IconPending color={colors.textFaint} size={16} />;
}

/** Üç halka: dıştaki beslenme, ortadaki su, içteki antrenman (yüzde 0–1). */
type RingRow = { frac: number };
function DayRings({
  diet,
  water,
  sport,
  center,
  centerLabel,
  a11y,
}: {
  diet: RingRow;
  water: RingRow;
  sport: RingRow;
  center: string;
  centerLabel: string;
  a11y: string;
}) {
  const rings = [
    { r: 86, frac: diet.frac, op: 1 },
    { r: 64, frac: water.frac, op: 0.7 },
    { r: 42, frac: sport.frac, op: 0.5 },
  ];
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={a11y}>
      <Svg width={140} height={140} viewBox="0 0 200 200">
        {rings.map((g) => {
          const c = 2 * Math.PI * g.r;
          const f = Math.min(1, Math.max(0, g.frac));
          return (
            <G key={g.r} rotation={-90} origin="100, 100">
              <Circle cx={100} cy={100} r={g.r} fill="none" stroke={colors.border} strokeWidth={12} />
              {f > 0 ? (
                <Circle
                  cx={100}
                  cy={100}
                  r={g.r}
                  fill="none"
                  stroke={colors.accent}
                  strokeOpacity={g.op}
                  strokeWidth={12}
                  strokeLinecap="round"
                  strokeDasharray={[c, c]}
                  strokeDashoffset={c * (1 - f)}
                />
              ) : null}
            </G>
          );
        })}
        <SvgText x={100} y={101} textAnchor="middle" fill={colors.text} fontSize={24} fontWeight="700">
          {center}
        </SvgText>
        <SvgText x={100} y={120} textAnchor="middle" fill={colors.textDim} fontSize={11}>
          {centerLabel}
        </SvgText>
      </Svg>
    </View>
  );
}

/** Hızlı öğün için kamera simgesi (Icons'ta yok; aynı çizim). */
function CameraIcon({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <Circle cx={12} cy={13} r={3.5} />
    </Svg>
  );
}

/**
 * Ana ekran (v2). Yerleşim (üstten alta):
 *
 *   adım kartı
 *   ── Bugün ──  üç halka (beslenme, su, antrenman; her biri değer ve birimle)
 *   ── Bu hafta ── gün şeridi
 *   kilo kartı (dokununca kilo ekranı) + kilo daveti (ayara göre, bir kez)
 *   sıradaki öğün  |  hızlı öğün ekle (fotoğraf)
 *   ── Günün programı ──
 *   ── Gidişat ── 30 günlük grafik
 *
 * Hedefe kalan kilo ve BMI varsayılan olarak gizli; `settings.showGoalRemaining`
 * açıkken kilo kartında görünür. Kilo girişi ana ekranda değil, kilo ekranında.
 */
export default function HomeScreen({ goTo }: { goTo: (tab: string) => void }) {
  const weightTarget = useTourTarget('home.weight');
  const tilesTarget = useTourTarget('home.tiles');
  const programTarget = useTourTarget('home.program');
  const {
    weights,
    settings,
    updateSettings,
    workouts,
    toggleWorkoutDone,
    plan,
    water,
    dietLogs,
    setMealState,
  } = useStore();

  const today = todayKey();
  const todayEntry = weights.find((w) => w.date === today);

  /** Şeritte dokunulan gün — programı ve plan ekleme bu günü hedefler. */
  const [selected, setSelected] = useState(today);
  const isToday = selected === today;

  /** Antrenman planı sayfası: kapalıyken `WorkoutSheet` null döner. */
  const [formOpen, setFormOpen] = useState(false);
  const [editingWorkout, setEditingWorkout] = useState<Workout | undefined>(undefined);

  const last = weights[weights.length - 1];
  const yesterday = weights.find((w) => w.date === addDays(today, -1));
  const first = weights[0];
  const showGoal = settings.showGoalRemaining === true;

  const stats = useMemo(() => {
    const cur = todayEntry?.kg ?? last?.kg;
    const dayDelta = todayEntry && yesterday ? todayEntry.kg - yesterday.kg : undefined;

    // Son 7 gün vs önceki 7 gün ortalaması
    const win = (from: number, to: number) => {
      const a = addDays(today, from);
      const b = addDays(today, to);
      const xs = weights.filter((w) => w.date > a && w.date <= b);
      return xs.length ? xs.reduce((t, w) => t + w.kg, 0) / xs.length : undefined;
    };
    const thisWeek = win(-7, 0);
    const lastWeek = win(-14, -7);
    const weekDelta = thisWeek != null && lastWeek != null ? thisWeek - lastWeek : undefined;

    const totalDelta = cur != null && first ? cur - first.kg : undefined;
    const toTarget = cur != null ? cur - settings.targetWeight : undefined;
    const bmi = bmiOf(cur, settings.heightCm);

    return { cur, dayDelta, weekDelta, totalDelta, toTarget, bmi };
  }, [weights, todayEntry, yesterday, first, settings, today, last]);

  /**
   * Hedef yolunun ne kadarı bitti: ilk kayıttan hedefe kadarki mesafenin
   * yüzdesi. İlk kayıt yoksa ya da başlangıç zaten hedefteyse çubuk hiç çizilmez.
   */
  const targetPct = useMemo(() => {
    const start = first?.kg;
    const cur = stats.cur;
    const goal = settings.targetWeight;
    if (start == null || cur == null || !goal) return null;
    const span = start - goal;
    if (Math.abs(span) < 0.1) return null;
    return Math.min(100, Math.max(0, ((start - cur) / span) * 100));
  }, [first, stats.cur, settings.targetWeight]);

  /**
   * Kilo daveti. Ayar 'off' ise hiç gösterilmez; 'weekly' ya da 'daily' kipinde
   * dönem içinde kilo kaydı yoksa ve kullanıcı bu dönemi reddetmediyse gösterilir.
   */
  const recent = useMemo(() => {
    const from = addDays(today, -29);
    return weights.filter((w) => w.date >= from).map((w) => ({ date: w.date, kg: w.kg }));
  }, [weights, today]);

  /** Kutucuklar bugünü işler: beslenme, su ve antrenman "şimdi" yapılan işler. */
  const meals = useMemo(
    () => dayMeals(plan, dietLogs, today, settings.reminders),
    [plan, dietLogs, today, settings.reminders]
  );
  const dietTotals = useMemo(() => dayTotalsOf(meals), [meals]);
  const firstPending = meals.find((m) => m.state === 'pending');

  const waterMl = totalFor(water, today);
  const waterGoalMl = settings.waterGoalMl || 0;
  const waterFrac = waterGoalMl ? waterMl / waterGoalMl : 0;

  /** Beslenme halkası: yenen toplam / günlük kalori hedefi. */
  const kcalGoal = plan?.targets?.kcal ?? 0;
  const kcalEaten = dietTotals.eaten;
  const dietFrac = kcalGoal > 0 ? kcalEaten / kcalGoal : 0;

  const byDate = useMemo(() => {
    const map: Record<string, Workout[]> = {};
    for (const w of workouts) (map[w.date] ??= []).push(w);
    return map;
  }, [workouts]);

  const todayWorkouts = byDate[today] ?? [];
  const doneWorkouts = todayWorkouts.filter((w) => w.done).length;

  /** Şeritte seçili günün özeti — bugün seçiliyken bugünün programı. */
  const dayWorkouts = byDate[selected] ?? [];
  const dayMealList = useMemo(
    () => (isToday ? meals : dayMeals(plan, dietLogs, selected, settings.reminders)),
    [isToday, meals, plan, dietLogs, selected, settings.reminders]
  );
  const dayTotals = useMemo(() => (isToday ? dietTotals : dayTotalsOf(dayMealList)), [
    isToday,
    dietTotals,
    dayMealList,
  ]);

  const weekDates = useMemo(() => {
    const start = weekStart(selected);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [selected]);

  /** Plan kartında görünecek ad: program günü varsa o, yoksa genel tür. */
  const workoutLabel = (w: Workout) => (w.programDay ? dayLabel(w.programDay) : typeOf(w.type).label);

  /** Çizim ve renk tek başına bilgi taşımasın: şerit kendini sözle anlatır. */
  const dayA11y = (d: string, list: Workout[]) => {
    const done = list.filter((w) => w.done).length;
    const parts = [longDate(d)];
    if (d === today) parts.push(t('home.day.today'));
    parts.push(
      list.length === 0 ? t('home.day.noPlan') : tCount('home.day.plans', list.length, { done })
    );
    return parts.join(', ');
  };

  const openAdd = () => {
    setEditingWorkout(undefined);
    setFormOpen(true);
  };

  const openEdit = (w: Workout) => {
    setEditingWorkout(w);
    setFormOpen(true);
  };

  const mark = (meal: MealView, state: 'eaten' | 'skipped') =>
    setMealState(selected, meal.name, state);

  const bl = bmiLabel(stats.bmi);

  /** Kilo kartında hedef satırı (yalnızca ayar açıkken). */
  const targetHint =
    stats.toTarget == null
      ? t('home.target.only', { goal: fmt(settings.targetWeight) })
      : stats.toTarget > 0.05
      ? t('home.target.left', { left: fmt(stats.toTarget), goal: fmt(settings.targetWeight) })
      : t('home.target.reached', { goal: fmt(settings.targetWeight) });

  /** Grafiğin tek açıklama satırı: haftalık ve toplam değişim. */
  const trendHint =
    [
      stats.weekDelta != null ? t('home.trend.week', { d: signed(stats.weekDelta) }) : null,
      stats.totalDelta != null ? t('home.trend.total', { d: signed(stats.totalDelta) }) : null,
    ]
      .filter(Boolean)
      .join(' · ') || t('home.trend.empty');

  /** Seyrin yönü — renkten bağımsız okunabilsin diye ok biçimi de değişir. */
  const trendDir =
    stats.totalDelta == null || Math.abs(stats.totalDelta) < 0.05
      ? 'flat'
      : stats.totalDelta > 0
      ? 'up'
      : 'down';
  const trendColor =
    trendDir === 'flat' ? colors.textDim : trendDir === 'up' ? colors.bad : colors.good;

  /** Halka satırlarının değerleri: birim ve oran, yargı dili yok. */
  const dietValue =
    kcalGoal > 0
      ? `${formatNumber(kcalEaten, 0)} / ${formatNumber(kcalGoal, 0)} kcal`
      : '—';
  const waterValue = `${fmt(waterMl / 1000)} / ${fmt(waterGoalMl / 1000)} L`;
  const sportValue =
    todayWorkouts.length === 0
      ? t('homev2.ring.sportNoPlan')
      : doneWorkouts === 0
      ? t('homev2.ring.sportNone')
      : doneWorkouts === todayWorkouts.length
      ? t('homev2.ring.sportDone')
      : t('homev2.ring.sportPartial', { done: doneWorkouts, total: todayWorkouts.length });
  const sportFrac = todayWorkouts.length ? doneWorkouts / todayWorkouts.length : 0;

  /**
   * Haftalık şeritteki gün işareti. Renkli noktadan fazlası: yapıldıysa tik,
   * planlıysa antrenman gününün kendi simgesi, boşsa hiçbir şey.
   */
  const dayMark = (list: Workout[], active: boolean) => {
    if (list.length === 0) return <View style={s.markGap} />;
    const allDone = list.every((w) => w.done);
    const wt = typeOf(list[0].type);
    const tint = active ? colors.onAccent : allDone ? colors.good : wt.color;
    if (allDone) return <IconCheck color={tint} size={15} />;
    return (
      <WorkoutDayIcon
        name={list[0].programDay ? dayLabel(list[0].programDay) : undefined}
        kind={wt.key}
        color={tint}
        size={15}
      />
    );
  };
  const addA11y = isToday
    ? t('home.addPlanA11y.today')
    : t('home.addPlanA11y.day', { day: weekdayName(selected) });
  const weekdays = weekdayLabels();

  const ringRows = [
    { key: 'diet', label: t('homev2.ring.diet'), value: dietValue, op: 1, go: 'diet' },
    { key: 'water', label: t('homev2.ring.water'), value: waterValue, op: 0.7, go: 'water' },
    { key: 'sport', label: t('homev2.ring.sport'), value: sportValue, op: 0.5, go: 'sport' },
  ];

  return (
    <>
      <Screen
        title={settings.name ? t('home.greetingName', { name: settings.name }) : t('home.greeting')}
        subtitle={longDate(today)}
      >
        <GradientBar height={3} radius={2} style={{ marginBottom: 8, width: 64 }} />

        <Section first icon={<IconCalendar color={colors.textDim} size={17} />} title={t('homev2.section.week')} />

        {/* Haftalık şerit — hangi günün programına baktığın buradan seçilir */}
        <View style={s.week}>
          {weekDates.map((d, k) => {
            const list = byDate[d] ?? [];
            const active = d === selected;
            return (
              <Pressable
                key={d}
                onPress={() => setSelected(d)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={dayA11y(d, list)}
                accessibilityHint={t('home.day.hint')}
                style={({ pressed }) => [
                  s.dayChip,
                  active && s.dayChipOn,
                  d === today && !active && { borderColor: colors.accent },
                  pressed && { opacity: 0.7 },
                ]}
              >
                <Text style={[s.dayChipText, active && { color: colors.onAccent }]}>
                  {weekdays[k]}
                </Text>
                <Text style={[s.dayChipNum, active && { color: colors.onAccent }]}>
                  {Number(d.slice(8, 10))}
                </Text>
                {/* Yapıldıysa tik, planlıysa günün simgesi, boşsa boşluk */}
                <View style={s.markRow}>{dayMark(list, active)}</View>
              </Pressable>
            );
          })}
        </View>

        {/* Bugün dışında bir güne bakılıyorsa bu belli olsun ve dönüş tek dokunuş */}
        {!isToday && (
          <MosaicTile
            span="full"
            tone="quiet"
            style={s.banner}
            action={
              <TileAction
                title={t('home.back.title')}
                onPress={() => setSelected(today)}
                accessibilityLabel={t('home.back.a11y')}
              />
            }
          >
            <View style={{ flex: 1 }}>
              <TileLabel>{t('home.back.label')}</TileLabel>
              <TileHint>
                {t('home.back.summary', {
                  date: longDate(selected),
                  w: dayWorkouts.length,
                  m: dayMealList.length,
                })}
              </TileHint>
            </View>
          </MosaicTile>
        )}

        <StepsCard style={s.stepsCard} />

        <Section icon={<IconToday color={colors.textDim} size={17} />} title={t('homev2.section.today')} />

        {/* Üç halka: her birinin yanında değer ve birim. Satıra dokununca ilgili ekran */}
        <View {...tilesTarget}>
          <MosaicTile span="full" style={s.ringTile}>
            <View style={s.ringRow}>
              <DayRings
                diet={{ frac: dietFrac }}
                water={{ frac: waterFrac }}
                sport={{ frac: sportFrac }}
                center=""
                centerLabel=""
                a11y={t('homev2.ring.a11y', { diet: dietValue, water: waterValue, sport: sportValue })}
              />
              <View style={s.legend}>
                {ringRows.map((r) => (
                  <Pressable
                    key={r.key}
                    onPress={() => goTo(r.go)}
                    accessibilityRole="button"
                    accessibilityLabel={`${r.label}: ${r.value}`}
                    style={s.legendRow}
                  >
                    <View style={[s.swatch, { opacity: r.op }]} />
                    <View style={{ flex: 1 }}>
                      <Text style={s.legendLabel}>{r.label}</Text>
                      <Text style={s.legendValue}>{r.value}</Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            </View>
          </MosaicTile>
        </View>

        {/* Kilo kartı: tek dokunuş kilo ekranına götürür. Giriş orada yapılır. */}
        <View {...weightTarget} style={s.weightWrap}>
          <MosaicTile
            span="full"
            onPress={() => goTo('weight')}
            accessibilityLabel={t('homev2.weight.a11y')}
            accessibilityHint={t('homev2.weight.hint')}
          >
            <View style={s.artHead}>
              <View style={{ flex: 1 }}>
                <TileLabel>{t('homev2.weight.label')}</TileLabel>
                <View style={s.heroValue}>
                  <TileValue unit="kg">{stats.cur != null ? fmt(stats.cur) : '—'}</TileValue>
                  {stats.dayDelta != null ? <DeltaChip delta={stats.dayDelta} /> : null}
                </View>
              </View>
              <ArtScale size={46} />
            </View>
            <TileHint>
              {last
                ? tCount('home.weight.last', daysBetween(last.date, today), { kg: fmt(last.kg) })
                : t('home.weight.first')}
            </TileHint>
            {stats.weekDelta != null ? (
              <TileHint>{t('homev2.weight.trend', { d: signed(stats.weekDelta) })}</TileHint>
            ) : null}
            {/* Hedef bilgisi yalnızca kullanıcı açtıysa */}
            {showGoal && targetPct != null ? (
              <AnimatedBar pct={targetPct} color={colors.accent} height={7} track={colors.bgElevated} />
            ) : null}
            {showGoal ? <TileHint>{targetHint}</TileHint> : null}
            {showGoal ? <TileHint>BMI {fmt(stats.bmi)} · {bl.label}</TileHint> : null}
          </MosaicTile>
        </View>

        {/* Sıradaki öğün ve hızlı öğün: yan yana iki kutu */}
        <Mosaic style={s.row}>
          <MosaicTile
            span="half"
            onPress={() => goTo('diet')}
            accessibilityLabel={
              firstPending
                ? t('homev2.next.a11y', {
                    name: mealLabel(firstPending.name),
                    time: hhmm(firstPending.time),
                    kcal: firstPending.kcal,
                  })
                : t('homev2.next.none')
            }
            accessibilityHint={t('home.diet.hint')}
            action={
              firstPending ? (
                <TileAction
                  title={t('home.meal.eat')}
                  onPress={() => setMealState(today, firstPending.name, 'eaten')}
                  accessibilityLabel={t('home.meal.eatA11y', { name: mealLabel(firstPending.name) })}
                />
              ) : null
            }
          >
            <TileLabel>{t('homev2.next.label')}</TileLabel>
            {firstPending ? (
              <>
                <TileValue>{mealLabel(firstPending.name)}</TileValue>
                <TileHint>
                  {hhmm(firstPending.time)} · {formatNumber(firstPending.kcal, 0)} kcal
                </TileHint>
              </>
            ) : (
              <TileHint>{meals.length === 0 ? t('homev2.next.noMenu') : t('homev2.next.none')}</TileHint>
            )}
          </MosaicTile>

          <MosaicTile
            span="half"
            tone="accent"
            onPress={() => {
              requestPhotoSource('camera');
              goTo('foodPhoto');
            }}
            accessibilityLabel={t('homev2.add.a11y')}
            style={s.addTile}
          >
            <CameraIcon color={colors.accent} size={24} />
            <Text style={s.addLabel}>{t('homev2.add.label')}</Text>
          </MosaicTile>
        </Mosaic>

        {/* Seçili günün programı. Plan ekleme bu bölümün işi, başlıkta duruyor. */}
        <Section
          icon={
            isToday ? (
              <IconToday color={colors.textDim} size={17} />
            ) : (
              <IconCalendar color={colors.textDim} size={17} />
            )
          }
          title={isToday ? t('home.section.program') : longDate(selected)}
          right={
            <TileAction
              title={t('home.plan.add')}
              onPress={openAdd}
              accessibilityLabel={addA11y}
            />
          }
        />

        <View {...programTarget}>
          <MosaicTile span="full" style={s.listTile}>
            {dayWorkouts.map((w) => {
              const wt = typeOf(w.type);
              return (
                <View key={w.id} style={s.listRow}>
                  <Pressable
                    onPress={() => toggleWorkoutDone(w.id)}
                    hitSlop={8}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: w.done }}
                    accessibilityLabel={t(
                      w.done ? 'home.workout.doneA11y' : 'home.workout.notDoneA11y',
                      { name: workoutLabel(w) }
                    )}
                    accessibilityHint={t('home.workout.toggleHint')}
                    style={[
                      s.check,
                      w.done
                        ? { backgroundColor: wt.color, borderColor: wt.color }
                        : { borderColor: colors.border },
                    ]}
                  >
                    {w.done ? <IconCheck color={colors.onAccent} size={14} /> : null}
                  </Pressable>
                  <WorkoutDayIcon
                    name={w.programDay ? dayLabel(w.programDay) : undefined}
                    kind={wt.key}
                    color={w.done ? colors.textFaint : wt.color}
                    size={18}
                  />
                  <Pressable
                    style={{ flex: 1 }}
                    onPress={() => openEdit(w)}
                    accessibilityRole="button"
                    accessibilityLabel={t('home.workout.editA11y', { name: workoutLabel(w) })}
                  >
                    <Text style={[s.rowTitle, w.done && { color: colors.textDim }]}>
                      {workoutLabel(w)}
                      {w.duration ? ` · ${t('home.minutes', { n: w.duration })}` : ''}
                    </Text>
                    {w.note ? <Text style={s.rowHint}>{w.note}</Text> : null}
                  </Pressable>
                </View>
              );
            })}

            {dayMealList.map((m) => (
              <View key={m.name} style={s.listRow}>
                {/* Durum işareti: tik / çizikli halka / boş halka */}
                <View style={s.stateMark}>{mealStateMark(m.state)}</View>
                <Pressable
                  style={{ flex: 1 }}
                  onPress={() => goTo('diet')}
                  accessibilityRole="button"
                  accessibilityLabel={t('home.meal.rowA11y', {
                    name: m.name,
                    time: hhmm(m.time),
                    kcal: m.kcal,
                    state: t(
                      m.state === 'eaten'
                        ? 'home.meal.eaten'
                        : m.state === 'skipped'
                        ? 'home.meal.skipped'
                        : 'home.meal.pending'
                    ),
                  })}
                  accessibilityHint={t('home.meal.rowHint')}
                >
                  <Text
                    style={[
                      s.rowTitle,
                      m.state === 'skipped' && {
                        textDecorationLine: 'line-through',
                        color: colors.textFaint,
                      },
                    ]}
                  >
                    {mealLabel(m.name)} · {hhmm(m.time)}
                  </Text>
                  <Text style={s.rowHint} numberOfLines={1}>
                    {m.kcal} kcal
                    {m.items.length
                      ? ' · ' +
                        m.items
                          .slice(0, 2)
                          .map((x) => x.name)
                          .join(' · ')
                      : ''}
                  </Text>
                </Pressable>
                {m.state === 'pending' ? (
                  /* Listede en sık gereken tek iş: yedim. "Atladım" Diyet bölümünde duruyor. */
                  <TileAction
                    title={t('home.meal.eat')}
                    onPress={() => mark(m, 'eaten')}
                    accessibilityLabel={t('home.meal.eatA11y', { name: m.name })}
                  />
                ) : (
                  <Text style={s.rowValue}>
                    {t(m.state === 'eaten' ? 'home.meal.eaten' : 'home.meal.skipped')}
                  </Text>
                )}
              </View>
            ))}

            {dayWorkouts.length === 0 && dayMealList.length === 0 && (
              <Muted style={{ padding: 8 }}>
                {isToday
                  ? t('home.empty.today')
                  : t('home.empty.day')}
              </Muted>
            )}

            {dayMealList.length > 0 ? (
              <TileHint style={s.listFoot}>
                {dayTotals.skipped > 0
                  ? t('home.foot.skipped', { kcal: dayTotals.expected })
                  : t('home.foot.planned', { kcal: dayTotals.planned })}
              </TileHint>
            ) : null}
          </MosaicTile>
        </View>

        {/* Gidişat: geçmişe bakış tek bir kutucukta */}
        <Section icon={<IconChart color={colors.textDim} size={17} />} title={t('home.section.trend')} />

        <MosaicTile
          span="full"
          onPress={() => goTo('chart')}
          accessibilityLabel={t('home.trend.a11y', { hint: trendHint })}
          accessibilityHint={t('home.trend.hint')}
          style={s.chartTile}
        >
          <View style={[s.hintRow, { paddingHorizontal: 8 }]}>
            <TileLabel style={{ flex: 1 }}>{t('home.trend.label')}</TileLabel>
            <ArtTrend size={26} dir={trendDir} color={trendColor} />
          </View>
          {recent.length > 0 ? (
            <WeightChart
              data={recent}
              target={showGoal ? settings.targetWeight : undefined}
              height={132}
            />
          ) : (
            <TileHint style={{ paddingHorizontal: 8 }}>{t('home.trend.chartEmpty')}</TileHint>
          )}
          <TileHint style={{ paddingHorizontal: 8 }}>{trendHint}</TileHint>
        </MosaicTile>
      </Screen>

      <WorkoutSheet
        visible={formOpen}
        date={selected}
        editing={editingWorkout}
        onClose={() => setFormOpen(false)}
      />
    </>
  );
}

const s = themedStyles((colors) => ({
  /* Bölüm başlığı — bölümler arasındaki nefes payı buradaki üst boşluktan gelir */
  section: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 34,
    marginBottom: 14,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 16.5,
    fontWeight: '800',
    letterSpacing: 0.1,
    flex: 1,
  },

  sectionFirst: { marginTop: 14 },
  /* Adım kartı: haftalık şeritten ayrık dursun */
  stepsCard: { marginTop: 14 },

  /* Mozaik satırları ve kilo sarmalayıcısının genişliği */
  row: { marginTop: 12 },
  spanFull: { width: '100%' },
  weightWrap: { width: '100%', marginTop: 12 },
  invite: { marginTop: 12 },

  /** Halka kutusu: halkalar solda, değer satırları sağda. */
  ringTile: { paddingVertical: 14 },
  ringRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  legend: { flex: 1, minWidth: 0, gap: 4 },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  swatch: { width: 10, height: 10, borderRadius: 3, marginTop: 5, backgroundColor: colors.accent },
  legendLabel: { color: colors.textDim, fontSize: 11.5, fontWeight: '700' },
  legendValue: { color: colors.text, fontSize: 14, fontWeight: '700' },

  /** Kutucuk başı: yazı blokuyla ona ait çizim yan yana. */
  artHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  /** Kilo kartının büyük sayısı ve düne göre farkı — tek satır. */
  heroValue: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  /** Çizimli ipucu satırı — işaret solda, yazı yanında. */
  hintRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },

  delta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  deltaText: { fontSize: 13, fontWeight: '800' },

  /* Hızlı öğün kutusu: kamera ve ad, ortalanmış */
  addTile: { alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 110 },
  addLabel: { color: colors.accent, fontSize: 13.5, fontWeight: '700', textAlign: 'center' },

  /* Haftalık şerit — Spor ekranıyla aynı dil, tek satıra sığacak ölçüde */
  week: { flexDirection: 'row', gap: 7, marginBottom: 2 },
  dayChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cardAlt,
    alignItems: 'center',
    gap: 5,
  },
  dayChipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  dayChipText: { color: colors.textDim, fontSize: 10.5, fontWeight: '700' },
  dayChipNum: { color: colors.text, fontSize: 15, fontWeight: '800' },
  /** Gün işareti satırı — işaret olmasa da yükseklik sabit kalsın */
  markRow: { height: 15, alignItems: 'center', justifyContent: 'center' },
  markGap: { height: 15 },

  banner: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 0, marginTop: 16 },

  chartTile: { paddingHorizontal: 6 },

  /* Program listesi: tek kutucuk yüzeyi, ayırıcı çizgi yok */
  listTile: { gap: 6, paddingVertical: 10, paddingHorizontal: 12 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  listFoot: { paddingHorizontal: 2, paddingTop: 2, paddingBottom: 4 },
  rowTitle: { color: colors.text, fontSize: 14, fontWeight: '600' },
  rowHint: { color: colors.textFaint, fontSize: 11.5, marginTop: 3 },
  rowValue: { color: colors.textDim, fontSize: 12, fontWeight: '700' },
  /** Öğün durumu işareti — antrenman satırındaki kutuyla aynı genişlikte dursun */
  stateMark: { width: 23, alignItems: 'center' },
  check: {
    width: 23,
    height: 23,
    borderRadius: 12,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));

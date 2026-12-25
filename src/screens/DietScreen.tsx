import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import Calendar, { DayMark } from '../components/Calendar';
import MealPlate from '../components/MealPlate';
import MealSheet from '../components/MealSheet';
import Screen from '../components/Screen';
import {
  Collapsible,
  Mosaic,
  MosaicTile,
  Muted,
  SectionTitle,
  TileHint,
  TileLabel,
  useSmoothNumber,
} from '../components/ui';
import { dayMealsWithSlots, dayTotalsOf, hhmm, mealEaten, mealLabel, mealTimeOf, MealView, sumItems } from '../dietLog';
import { foodLine } from '../foods';
import { mealForText } from '../foodText';
import { t } from '../i18n';
import { targetText } from '../onboarding';
import { useStore } from '../store';
import { useTourTarget } from '../tour';
import { Food, TimeOfDay } from '../types';
import { plannedItems, weekdayIndex } from '../weekMenu';
import { colors, themedStyles } from '../themeContext';
import { addDays, formatLong, fromKey, shiftMonth, todayKey, weekStart, WEEKDAYS_SHORT } from '../utils';

/* ------------------------------------------------------------------ */
/* Yerel çizimler                                                      */
/* ------------------------------------------------------------------ */

/**
 * Icons.tsx ile aynı çizgisel dil: yalnızca kontur, yuvarlak uç ve köşe,
 * renk dışarıdan gelir. Buradaki çizimler yalnızca Diyet ekranında
 * kullanıldığı için paylaşılan dosyaya taşınmadı.
 */
const line = (color: string, w = 1.9) => ({
  stroke: color,
  strokeWidth: w,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  fill: 'none' as const,
});

// SVG özellikleri native sürücüyü desteklemediği için animasyonlu halka
// bileşeni gerekiyor; kalıp ExerciseAnim.tsx ile aynı. Sürücü ayarı
// `useSmoothValue` içinde (useNativeDriver: false).
/* --- Makro işaretleri --- */

/* --- Öğün işaretleri: hangi öğün olduğu şekille ayrışır --- */

type MealKind = 'breakfast' | 'lunch' | 'dinner' | 'snack';

/** Öğün türünün ekran okuyucu etiketi — sözlük anahtarı, render sırasında çevrilir. */
const MEAL_KIND_KEY: Record<MealKind, string> = {
  breakfast: 'diet.kind.breakfast',
  lunch: 'diet.kind.lunch',
  dinner: 'diet.kind.dinner',
  snack: 'diet.kind.snack',
};

/**
 * Öğün adından ve saatinden türü çıkarır. Öğle ile akşam ayrı işaretlenir
 * ki dört öğünün işareti birbirine benzemesin.
 */
function mealKind(name: string, time: TimeOfDay): MealKind {
  const n = name.toLocaleLowerCase('tr-TR');
  if (n.includes('kahvalt')) return 'breakfast';
  if (n.includes('ara')) return 'snack';
  if (n.includes('akşam') || n.includes('aksam')) return 'dinner';
  if (n.includes('öğle') || n.includes('ogle')) return 'lunch';
  return time.hour >= 16 ? 'dinner' : 'lunch';
}

/** Kahvaltı: ufuktan doğan güneş. */
function GlyphBreakfast({ color, size = 20 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 17.5h16" {...line(color)} />
      <Path d="M7.6 17.5a4.4 4.4 0 0 1 8.8 0" {...line(color)} />
      <Path d="M12 4.5v2.4M5.6 7.2l1.7 1.7M18.4 7.2l-1.7 1.7M3.5 13H5M19 13h1.5" {...line(color, 1.7)} />
    </Svg>
  );
}

/** Öğle: tepedeki güneş. */
function GlyphLunch({ color, size = 20 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="4.2" {...line(color)} />
      <Path
        d="M12 3.4v2.2M12 18.4v2.2M3.4 12h2.2M18.4 12h2.2M6 6l1.6 1.6M16.4 16.4L18 18M18 6l-1.6 1.6M7.6 16.4L6 18"
        {...line(color, 1.7)}
      />
    </Svg>
  );
}

/** Akşam: hilal ve yıldız. */
function GlyphDinner({ color, size = 20 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M19 14.8A8 8 0 0 1 9.2 5a8.4 8.4 0 1 0 9.8 9.8z" {...line(color)} />
      <Path d="M17.4 4.2l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7z" {...line(color, 1.5)} />
    </Svg>
  );
}

/** Ara öğün: elma. */
function GlyphSnack({ color, size = 20 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 8.2c-1-1-2.1-1.5-3.3-1.5C6.6 6.7 5 8.6 5 11.4c0 3.8 3.1 8 5.5 8 .6 0 1-.2 1.5-.4.5.2.9.4 1.5.4 2.4 0 5.5-4.2 5.5-8 0-2.8-1.6-4.7-3.7-4.7-1.2 0-2.3.5-3.3 1.5z"
        {...line(color)}
      />
      <Path d="M12 8.2V5.2M12 5.2c1.5 0 2.6-.9 2.9-2.2-1.6-.2-2.7.6-2.9 2.2z" {...line(color, 1.6)} />
    </Svg>
  );
}

function MealGlyph({ kind, color, size = 20 }: { kind: MealKind; color: string; size?: number }) {
  const Glyph =
    kind === 'breakfast'
      ? GlyphBreakfast
      : kind === 'lunch'
      ? GlyphLunch
      : kind === 'dinner'
      ? GlyphDinner
      : GlyphSnack;
  return <Glyph color={color} size={size} />;
}

/* ------------------------------------------------------------------ */

export default function DietScreen({
  onOpenPhoto,
  onOpenRecipes,
  onOpenWeekMenu,
}: {
  onOpenPhoto?: () => void;
  onOpenRecipes?: () => void;
  onOpenWeekMenu?: () => void;
} = {}) {
  const { plan, dietLogs, settings, setMealItems, recipes } = useStore();
  const today = todayKey();

  const [date, setDate] = useState(today);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [sheet, setSheet] = useState<string | null>(null);
  /** "Öğün ekle" ile açılan, henüz kaydı olmayan yeni öğün. */
  const [draftMeal, setDraftMeal] = useState<MealView | null>(null);
  const [month, setMonth] = useState(() => {
    const d = fromKey(today);
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  const TARGETS = plan?.targets;
  /** Tanıtım turu öğünleri buradan gösterir. */
  const mealsTarget = useTourTarget('diet.meals');

  /** Dört sabit öğün ve o güne eklenen öğünler. */
  const meals = useMemo(
    () => dayMealsWithSlots(dietLogs, date, settings.reminders),
    [dietLogs, date, settings.reminders]
  );
  const totals = useMemo(() => dayTotalsOf(meals), [meals]);

  /** Haftalık programda bu güne yazılı olup henüz kaydedilmemiş öğünler. */
  const weekday = weekdayIndex(date);
  const plannedOf = (meal: string) => plannedItems(settings.weekMenu, weekday, meal);
  const waiting = meals.filter((m) => m.state === 'pending' && plannedOf(m.name).length > 0);
  const waitingKcal = Math.round(sumItems(waiting.flatMap((m) => plannedOf(m.name))).kcal);
  const applyPlan = (list: MealView[]) =>
    list.forEach((m) => setMealItems(date, m.name, plannedOf(m.name).map((x) => ({ ...x }))));

  /** Seçili haftanın ortalaması: yalnız kayıtlı günler; yarım kalan bugün sayılmaz. */
  const weekAvg = useMemo(() => {
    const start = weekStart(date);
    const end = addDays(start, 6);
    const days = dietLogs
      .filter((l) => l.date >= start && l.date <= end && l.date < today)
      .map((l) => l.meals.flatMap((m) => m.items ?? []))
      .filter((items) => items.length > 0)
      .map(sumItems);
    if (!days.length) return null;
    return {
      n: days.length,
      kcal: Math.round(days.reduce((a, x) => a + x.kcal, 0) / days.length),
      protein: Math.round(days.reduce((a, x) => a + x.p, 0) / days.length),
    };
  }, [dietLogs, date, today]);

  /** Tabak: günün tüm öğünlerinin makrosu. */
  const dayMacros = useMemo(() => sumItems(meals.flatMap((m) => m.items)), [meals]);

  /**
   * "Öğün ekle": şu anki saate denk gelen öğünü açar (Mini'deki saat mantığı);
   * o öğün yoksa adı boş numaralı bir öğün açar. Kaydedilince yalnızca bugüne yazılır.
   */
  const addMeal = () => {
    const current = mealForText('', new Date());
    if (meals.some((m) => m.name === current)) {
      setSheet(current);
      return;
    }
    let n = meals.length + 1;
    const taken = new Set(meals.map((m) => m.name));
    while (taken.has(t('diet.meal.numbered', { n }))) n += 1;
    const name = t('diet.meal.numbered', { n });
    setDraftMeal({
      name,
      items: [],
      state: 'pending',
      time: mealTimeOf(name, settings.reminders),
      kcal: 0,
      protein: 0,
    });
  };

  const weekDates = useMemo(() => {
    const start = weekStart(date);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [date]);

  /**
   * Kalori sayıları yumuşakça değişsin: "Yedim"e basınca rakam zıplamak
   * yerine hedefe doğru akıyor. Kancalar koşulsuz çağrılmak zorunda
   * olduğu için menüsüz günün erken dönüşünden ÖNCE duruyorlar; hedef
   * yoksa sıfır üzerinden çalışıyorlar.
   */
  const kcalTarget = TARGETS?.kcal ?? 0;
  /* Kalan kalori hedefin altına düştüğünde eksiye geçer (örn. -200), o zaman kırmızı gösterilir. */
  const remainKcal = kcalTarget - totals.eaten;
  const overKcal = Math.max(0, totals.eaten - kcalTarget);
  const smoothRemain = useSmoothNumber(remainKcal);
  /* Aşımda büyük sayı sıfırda durur; aşım bilgisi nötr metinle ayrıca söylenir. */
  const remainText = String(Math.max(0, smoothRemain));

  /** Takvimdeki noktalar: yenen öğünler dolu, atlananlar boş halka. */
  const marks = useMemo(() => {
    const out: Record<string, DayMark> = {};
    for (const log of dietLogs) {
      const dots: DayMark['dots'] = [];
      const eaten = log.meals.filter(mealEaten).length;
      const skipped = log.meals.filter((m) => m.state === 'skipped' && !mealEaten(m)).length;
      if (eaten) dots.push({ color: colors.good, done: true });
      if (skipped) dots.push({ color: colors.warn, done: false });
      if (dots.length) out[log.date] = { dots };
    }
    return out;
  }, [dietLogs]);

  const openMeal = meals.find((m) => m.name === sheet) ?? null;

  /** Başlığın sağındaki tek dokunuşluk "bugüne dön". */
  const todayLink =
    date === today ? undefined : (
      <Pressable
        onPress={() => setDate(today)}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={t('diet.backToday')}
        style={({ pressed }) => [pressed && { opacity: 0.6 }]}
      >
        <Text style={s.link}>{t('diet.todayLink')}</Text>
      </Pressable>
    );

  if (!TARGETS) {
    return (
      <Screen title={t('diet.title')}>
        <Mosaic style={{ marginTop: 16 }}>
          <MosaicTile span="full" tone="quiet">
            <View style={s.emptyRow}>
              <MealGlyph kind="lunch" color={colors.textDim} size={26} />
              <View style={{ flex: 1, gap: 8 }}>
                <TileHint>{t('diet.noMenuHintNoTargets')}</TileHint>
              </View>
            </View>
          </MosaicTile>
        </Mosaic>
      </Screen>
    );
  }

  // Buraya gelindiyse hedefler tanımlı
  const T = TARGETS!;
  /** Halkanın dolduğu oran: alınan kalorinin hedefe göre payı. */
  const kcalRatio = T.kcal > 0 ? totals.eaten / T.kcal : 0;
  /** Yenen oran bant genişliği; yüzde olarak sınırlanır ki bant taşmasın. */
  const fillPct = `${Math.min(100, kcalRatio * 100)}%`;

  const sheetMeal = openMeal ?? draftMeal;

  return (
    <>
      {sheetMeal ? (
        <MealSheet
          key={`${date}-${sheetMeal.name}`}
          date={date}
          meal={sheetMeal}
          planned={plannedOf(sheetMeal.name)}
          onClose={() => {
            setSheet(null);
            setDraftMeal(null);
          }}
        />
      ) : null}

      <Screen
        title={t('diet.title')}
        subtitle={t('diet.subtitle', { kcal: T.kcal, protein: T.protein })}
        right={todayLink}
      >
        {/* Haftanın günleri — hangi günü işaretlediğin buradan seçilir */}
        {/* Sabit genişlik 375 px'lik telefonda yedinci günü alt satıra atıyordu;
            çipler esneyerek tek satıra sığıyor (ana ekranla aynı ölçü). */}
        <View style={s.week}>
          {weekDates.map((d, k) => {
            const active = d === date;
            const logged = dietLogs.find((l) => l.date === d);
            const skippedDay = logged?.meals.some((m) => m.state === 'skipped' && !mealEaten(m)) ?? false;
            return (
              <Pressable
                key={d}
                onPress={() => setDate(d)}
                accessibilityRole="button"
                accessibilityLabel={[
                  formatLong(d),
                  d === today ? t('diet.a11y.today') : null,
                  logged
                    ? skippedDay
                      ? t('diet.a11y.skippedMeal')
                      : t('diet.a11y.hasLog')
                    : t('diet.a11y.noLog'),
                ]
                  .filter(Boolean)
                  .join(', ')}
                accessibilityState={{ selected: active }}
                style={({ pressed }) => [
                  s.dayChip,
                  active && s.dayChipOn,
                  d === today && !active && { borderColor: colors.accent },
                  pressed && { opacity: 0.7 },
                ]}
              >
                <Text style={[s.dayChipText, active && { color: colors.onAccent }]}>
                  {WEEKDAYS_SHORT[k]}
                </Text>
                <Text style={[s.dayChipNum, active && { color: colors.onAccent }]}>
                  {Number(d.slice(8, 10))}
                </Text>
                {/* Kayıt izi: dolu nokta yenen gün, içi boş halka atlanan öğün */}
                <View
                  style={[
                    s.dayChipDot,
                    logged
                      ? skippedDay
                        ? { borderColor: active ? colors.onAccent : colors.warn, borderWidth: 1.5 }
                        : { backgroundColor: active ? colors.onAccent : colors.good }
                      : null,
                  ]}
                />
              </Pressable>
            );
          })}
        </View>

        <Pressable
          onPress={() => setCalendarOpen((v) => !v)}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={calendarOpen ? t('diet.calendar.close') : t('diet.calendar.open')}
          accessibilityHint={t('diet.calendar.hint')}
          style={s.calToggle}
        >
          <Text style={s.calToggleText}>
            {calendarOpen ? `⌄ ${t('diet.calendar.close')}` : `› ${t('diet.calendar')}`}
          </Text>
        </Pressable>

        {calendarOpen && (
          <>
            <Calendar
              year={month.year}
              month={month.month}
              selected={date}
              marks={marks}
              onSelect={(k) => setDate(k)}
              onPrev={() => setMonth((m) => shiftMonth(m.year, m.month, -1))}
              onNext={() => setMonth((m) => shiftMonth(m.year, m.month, 1))}
            />
            <Muted style={{ marginTop: 8 }}>
              {t('diet.calendar.legend')}
            </Muted>
          </>
        )}

        {weekAvg && <Muted>{t('rev.diet.weekAvg', weekAvg)}</Muted>}

        <SectionTitle>{formatLong(date)}</SectionTitle>

        {/*
          Tek kutu: kalan kalori, gün hedef bandı ve günün tabağı birlikte.
          Bandın altında açıklama yazısı yok; hedef ve aşım tek satırda.
        */}
        <View style={s.dayBox}>
          <TileLabel>{t('diet.remaining')}</TileLabel>
          <View
            style={s.bigRow}
            accessible
            accessibilityLabel={
              (remainKcal < 0
                ? t('diet.a11y.over', { kcal: overKcal })
                : t('diet.a11y.remaining', { kcal: remainKcal })) +
              ', ' +
              t('diet.a11y.taken', { eaten: totals.eaten, target: T.kcal })
            }
          >
            <Text style={s.bigNum}>{remainText}</Text>
            <Text style={s.bigUnit}>kcal</Text>
          </View>
          <Text style={s.bigSub}>
            {remainKcal < 0
              ? t('diet.v2.over', { kcal: overKcal })
              : t('diet.v2.target', { kcal: T.kcal })}
          </Text>

          <View
            style={s.band}
            accessible
            accessibilityLabel={t('diet.v2.bandA11y', {
              eaten: totals.eaten,
              target: T.kcal,
              planned: totals.planned,
            })}
          >
            <View style={[s.bandFill, { width: fillPct }]} />
          </View>
          <View style={s.scaleRow}>
            <Text style={s.scaleText}>0</Text>
            <Text style={s.scaleText}>{t('diet.v2.targetShort', { kcal: T.kcal })}</Text>
          </View>

          <Text style={s.bigSub}>
            {t('rev.diet.protein', { eaten: Math.round(dayMacros.p), target: T.protein })}
          </Text>
          <View style={s.band}>
            <View
              style={[s.bandFill, { width: `${T.protein > 0 ? Math.min(100, (dayMacros.p / T.protein) * 100) : 0}%` }]}
            />
          </View>

          <View style={s.plateWrap}>
            <MealPlate p={dayMacros.p} c={dayMacros.c} f={dayMacros.f} />
          </View>
        </View>

        {/*
          Günün öğünleri: dört sabit öğün ve eklenenler. Bir öğüne dokunmak
          besin ekleme penceresini açar; kalori o öğünün satırında görünür.
        */}
        <View style={s.card} {...mealsTarget}>
          <TileLabel>{t('diet.v2.todayMenu')}</TileLabel>
          {meals.map((m) => (
            <MealRow
              key={m.name}
              meal={m}
              planned={m.state === 'pending' ? plannedOf(m.name) : []}
              onOpen={() => setSheet(m.name)}
              onApply={() => applyPlan([m])}
            />
          ))}
          {waiting.length > 1 ? (
            <Pressable
              onPress={() => applyPlan(waiting)}
              accessibilityRole="button"
              style={({ pressed }) => [s.applyAll, pressed && { opacity: 0.7 }]}
            >
              <Text style={s.link}>{t('rev.wm.applyDay', { kcal: waitingKcal })}</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={s.acts}>
          <Pressable
            onPress={addMeal}
            accessibilityRole="button"
            accessibilityLabel={t('diet.menu.addMeal')}
            style={({ pressed }) => [s.btn, pressed && { opacity: 0.7 }]}
          >
            <Text style={s.btnText}>{t('diet.menu.addMeal')}</Text>
          </Pressable>
          {onOpenPhoto ? (
            <Pressable
              onPress={onOpenPhoto}
              accessibilityRole="button"
              accessibilityLabel={`${t('diet.v2.photoAdd')}, ${t('diet.v2.estimate')}`}
              style={({ pressed }) => [s.btnGhost, pressed && { opacity: 0.7 }]}
            >
              <Text style={s.btnGhostText}>{t('diet.v2.photoAdd')}</Text>
              <Text style={s.tag}>{t('diet.v2.estimate')}</Text>
            </Pressable>
          ) : null}
        </View>
        <View style={s.acts}>
          {onOpenRecipes ? (
            <Pressable
              onPress={onOpenRecipes}
              accessibilityRole="button"
              style={({ pressed }) => [s.btnGhost, pressed && { opacity: 0.7 }]}
            >
              <Text style={s.btnGhostText}>{t('dietData.my.title')}</Text>
              <Text style={s.mealSub}>{t('rev.wm.recipeCount', { n: recipes.length })}</Text>
            </Pressable>
          ) : null}
          {onOpenWeekMenu ? (
            <Pressable
              onPress={onOpenWeekMenu}
              accessibilityRole="button"
              style={({ pressed }) => [s.btnGhost, pressed && { opacity: 0.7 }]}
            >
              <Text style={s.btnGhostText}>{t('rev.wm.title')}</Text>
              <Text style={s.mealSub}>
                {settings.weekMenu && Object.keys(settings.weekMenu).length ? t('rev.wm.editHint') : t('rev.wm.createHint')}
              </Text>
            </Pressable>
          ) : null}
        </View>
        <Muted style={{ marginTop: 8, textAlign: 'center' }}>{t('diet.v2.help')}</Muted>

        {/*
          Aşağıdakiler her gün değil, arada bakılan bilgiler — katlı duruyorlar
          ki günlük akış öğünlerle bitsin.
        */}
        <Collapsible
          title={t('diet.limits')}
          hint={t('diet.limitsHint', {
            fiber: targetText(T.fiber),
            salt: targetText(T.salt),
            water: targetText(T.water),
          })}
        >
          <MosaicTile span="full" tone="quiet">
            <Muted>
              {t('diet.limitsFull', {
                fiber: targetText(T.fiber),
                satFat: targetText(T.satFat),
                salt: targetText(T.salt),
                water: targetText(T.water),
              })}
            </Muted>
          </MosaicTile>
        </Collapsible>

      </Screen>
    </>
  );
}

/**
 * Günün öğün satırı: tür işareti, ad, saat ve kalori. Dokunmak öğünü açar;
 * boş öğünde sağda "Besin ekle" yazar.
 */
function MealRow({
  meal,
  planned,
  onOpen,
  onApply,
}: {
  meal: MealView;
  /** Haftalık programda bu öğün için yazılı, henüz kaydedilmemiş besinler. */
  planned: Food[];
  onOpen: () => void;
  onApply: () => void;
}) {
  const name = mealLabel(meal.name);
  const kind = mealKind(meal.name, meal.time);
  const filled = meal.items.length > 0;

  return (
    <View style={s.mealRow}>
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={t('diet.a11y.mealTile', {
        meal: name,
        kind: t(MEAL_KIND_KEY[kind]),
        time: hhmm(meal.time),
        kcal: meal.kcal,
        state: filled ? t('diet.state.eatenSay') : t('diet.state.pendingSay'),
      })}
      accessibilityHint={t('diet.a11y.mealTileHint')}
      style={({ pressed }) => [s.mealMain, pressed && { opacity: 0.7 }]}
    >
      <View style={s.mealGlyph}>
        <MealGlyph kind={kind} color={colors.accent} size={17} />
      </View>
      <View style={s.mealText}>
        <Text style={s.mealName} numberOfLines={1}>
          {name}
        </Text>
        <Text style={s.mealSub} numberOfLines={1}>
          {`${hhmm(meal.time)} · ${meal.kcal} kcal`}
        </Text>
        {planned.length ? (
          <Text style={s.plannedText} numberOfLines={2}>
            {t('rev.wm.planned', {
              kcal: Math.round(sumItems(planned).kcal),
              items: planned.map((x) => foodLine(x.name)).join(', '),
            })}
          </Text>
        ) : null}
        {filled && (
          <Text style={s.mealSub} numberOfLines={1}>
            {meal.items.map((x) => foodLine(x.name)).join(', ')}
          </Text>
        )}
      </View>
      {planned.length ? null : (
        <Text style={{ color: colors.accent, fontSize: 13, fontWeight: '700' }}>
          {filled ? '›' : t('diet.addFood')}
        </Text>
      )}
    </Pressable>
    {planned.length ? (
        <Pressable
          onPress={onApply}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('rev.wm.applyA11y', { meal: name })}
          style={({ pressed }) => [s.apply, pressed && { opacity: 0.7 }]}
        >
          <Text style={s.applyText}>{t('rev.picker.quickAdd')}</Text>
        </Pressable>
    ) : null}
    </View>
  );
}

const s = themedStyles((colors) => ({
  link: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  meal: { color: colors.accent, fontSize: 13, fontWeight: '800', letterSpacing: 0.3 },
  mealHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  mealBody: { gap: 4 },
  mealKcalRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 4, marginTop: 2 },
  mealKcal: { color: colors.text, fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  mealKcalUnit: { color: colors.textFaint, fontSize: 11, fontWeight: '700' },
  mealGlyph: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentSoft,
  },
  mealActions: { gap: 6, marginTop: 8 },
  mealTime: { color: colors.textFaint, fontSize: 11.5, fontWeight: '600' },
  stateRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  state: { color: colors.textDim, fontSize: 12, fontWeight: '700' },
  info: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoText: { color: colors.accent, fontSize: 12, fontWeight: '800' },
  changed: { color: colors.warn, fontSize: 11, fontWeight: '700' },
  week: { flexDirection: 'row', gap: 6, marginTop: 12 },
  dayChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cardAlt,
    alignItems: 'center',
    gap: 3,
  },
  dayChipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  dayChipText: { color: colors.textDim, fontSize: 10.5, fontWeight: '700' },
  dayChipNum: { color: colors.text, fontSize: 15, fontWeight: '800' },
  dayChipDot: { width: 7, height: 7, borderRadius: 4 },
  calToggle: { paddingVertical: 14 },
  calToggleText: { color: colors.accent, fontSize: 13, fontWeight: '700' },

  /* --- Diyet ana ekranı v2 --- */
  dayBox: {
    backgroundColor: colors.cardAlt,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    padding: 14,
    marginTop: 12,
    gap: 6,
    minWidth: 0,
  },
  bigRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 6 },
  bigNum: { color: colors.text, fontSize: 36, fontWeight: '800', letterSpacing: -0.5, fontVariant: ['tabular-nums'] },
  bigUnit: { color: colors.textDim, fontSize: 14, fontWeight: '700' },
  bigSub: { color: colors.textDim, fontSize: 13, fontWeight: '600' },
  band: {
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.border,
    marginTop: 10,
    overflow: 'visible',
  },
  bandFill: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 5, backgroundColor: colors.accent },
  bandTick: {
    position: 'absolute',
    top: -4,
    bottom: -4,
    width: 2,
    marginLeft: -1,
    borderRadius: 1,
    backgroundColor: colors.text,
  },
  scaleRow: { flexDirection: 'row', justifyContent: 'space-between' },
  scaleText: { color: colors.textFaint, fontSize: 11, fontWeight: '600', fontVariant: ['tabular-nums'] },
  plateWrap: { borderTopWidth: 1, borderTopColor: colors.border, marginTop: 12, paddingTop: 12, minWidth: 0 },
  card: {
    backgroundColor: colors.cardAlt,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    padding: 14,
    marginTop: 12,
    gap: 2,
    minWidth: 0,
  },
  mealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: 10,
    minWidth: 0,
  },
  plannedText: { color: colors.accent, fontSize: 12, fontWeight: '600' },
  apply: { paddingVertical: 7, paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.accentDeep },
  applyText: { color: colors.onAccent, fontSize: 13, fontWeight: '700' },
  applyAll: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12, paddingBottom: 2, alignItems: 'center' },
  mealMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 0 },
  mealText: { flex: 1, minWidth: 0, gap: 2 },
  mealName: { color: colors.text, fontSize: 14, fontWeight: '700' },
  mealSub: { color: colors.textFaint, fontSize: 12, fontWeight: '600' },
  markBtns: { flexDirection: 'row', gap: 6 },
  miniOn: {
    minHeight: 34,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: colors.accentDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniOnText: { color: colors.onAccent, fontSize: 12, fontWeight: '700' },
  miniOff: {
    minHeight: 34,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.textFaint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniOffText: { color: colors.textDim, fontSize: 12, fontWeight: '700' },
  pill: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.textFaint,
  },
  pillDone: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
  pillText: { color: colors.textDim, fontSize: 12, fontWeight: '700' },
  acts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  btn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: colors.accentDeep,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  btnText: { color: colors.onAccent, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  btnGhost: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.textFaint,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    gap: 2,
  },
  btnWide: { flexBasis: '100%', flexGrow: 0 },
  btnGhostText: { color: colors.text, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  tag: {
    color: colors.textDim,
    fontSize: 10.5,
    fontWeight: '600',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.textFaint,
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 1,
    overflow: 'hidden',
  },

  /* --- Çizim yerleşimleri --- */
  ringWrap: { alignItems: 'center', justifyContent: 'center' },
  ringCenter: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  ringRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  ringText: { flex: 1, gap: 4 },
  ringSub: { color: colors.textDim, fontSize: 12, fontWeight: '600' },
  markRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  macroHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  /**
   * Erişilebilirlik için tek düğüme toplanan başlık + sayı bloğu.
   * Kutucuğun kendi `gap` payı sarmalayıcıya taşındı ki yerleşim
   * değişmesin.
   */
  tileBlock: { gap: 8 },
  emptyRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  linkIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentSoft,
  },
}));

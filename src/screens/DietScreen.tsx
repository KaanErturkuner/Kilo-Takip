import React, { useMemo, useState } from 'react';
import { Animated, Modal, Pressable, StyleProp, Text, View, ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import Calendar, { DayMark } from '../components/Calendar';
import MealPlate from '../components/MealPlate';
import MealSheet from '../components/MealSheet';
import RecipeSheet from '../components/RecipeSheet';
import { slotFromMealName } from '../recipes';
import Screen from '../components/Screen';
import {
  AnimatedBar,
  Collapsible,
  Mosaic,
  MosaicTile,
  Muted,
  SectionTitle,
  TileAction,
  TileHint,
  TileLabel,
  TileValue,
  useSmoothNumber,
  useSmoothValue,
} from '../components/ui';
import { dayMeals, dayTotalsOf, hhmm, mealLabel, mealTimeOf, MealView, sumItems } from '../dietLog';
import { t } from '../i18n';
import { targetText } from '../onboarding';
import { HABITS, SWAPS } from '../plan';
import { useStore } from '../store';
import { useTourTarget } from '../tour';
import { MealLogState, TimeOfDay } from '../types';
import { colors, themedStyles } from '../themeContext';
import { addDays, formatLong, fromKey, shiftMonth, todayKey, weekStart, WEEKDAYS_SHORT } from '../utils';
import DietSetupScreen from './DietSetupScreen';
import MenuEditorScreen from './MenuEditorScreen';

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
const AnimatedCircle = Animated.createAnimatedComponent(
  Circle
) as unknown as React.ComponentType<any>;

/**
 * Halka gösterge. Çıplak sayının yanında "hedefin ne kadarı doldu"
 * sorusunu tek bakışta cevaplar; ortasına küçük bir işaret konabilir.
 * Oran yalnızca renkle değil yay uzunluğuyla da anlatıldığı için
 * renk körlüğünde de okunur.
 *
 * "Yedim" işaretlendiğinde yay zıplamak yerine akar: dolu uzunluk sabit
 * `strokeDasharray` üzerinde `strokeDashoffset` ile sürülüyor — dizi
 * değerinin kendisi (iki sayılık metin) animasyona uygun değil.
 */
function Ring({
  ratio,
  color,
  size = 58,
  width = 6,
  center,
}: {
  ratio: number;
  color: string;
  size?: number;
  width?: number;
  center?: React.ReactNode;
}) {
  const r = (size - width) / 2;
  const circumference = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(1, ratio));
  const anim = useSmoothValue(clamped);

  const dashoffset = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [circumference, 0],
    extrapolate: 'clamp',
  });
  /**
   * Oran sıfırken yay hiç görünmesin: uzunluğu sıfır olan bir parçanın
   * yuvarlak ucu nokta gibi çizilebiliyor. Eşik, eski sürümdeki "0,8 px"
   * eşiğinin orana çevrilmiş hâli.
   */
  const strokeOpacity = anim.interpolate({
    inputRange: [0, 0.8 / circumference, 1],
    outputRange: [0, 1, 1],
    extrapolate: 'clamp',
  });

  return (
    <View style={[s.ringWrap, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Boş kısım: halkanın tamamı soluk çizilir */}
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.border} strokeWidth={width} fill="none" />
        {/* Dolu kısım: saat 12'den başlayıp sağa doğru ilerler */}
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={width}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circumference}`}
          strokeDashoffset={dashoffset}
          strokeOpacity={strokeOpacity}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      {center ? <View style={s.ringCenter}>{center}</View> : null}
    </View>
  );
}

/**
 * Çubuk gösterge: halkaya yer olmayan dar kutucuklarda aynı işi yapar.
 * Hedefi aşan değerde çubuk uyarı rengine döner ve tamamen dolar.
 * Genişlik `AnimatedBar` ile yumuşakça akıyor.
 */
function Bar({ ratio, color }: { ratio: number; color: string }) {
  return (
    <AnimatedBar
      pct={Math.max(0, Math.min(1, ratio)) * 100}
      color={color}
      height={7}
      track={colors.scheme === 'dark' ? colors.bgElevated : colors.cardAlt}
    />
  );
}

/* --- Makro işaretleri --- */

/** Protein: yumurta. */
function GlyphProtein({ color, size = 18 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 3.6c3 2.8 4.7 6.4 4.7 9.4 0 3.4-2.1 5.6-4.7 5.6s-4.7-2.2-4.7-5.6c0-3 1.7-6.6 4.7-9.4z"
        {...line(color)}
      />
    </Svg>
  );
}

/** Karbonhidrat: buğday başağı. */
function GlyphCarb({ color, size = 18 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 20.5V6" {...line(color)} />
      <Path d="M12 11.5c-2.3 0-3.5-1.3-3.5-3.3 2.3 0 3.5 1.3 3.5 3.3z" {...line(color, 1.7)} />
      <Path d="M12 11.5c2.3 0 3.5-1.3 3.5-3.3-2.3 0-3.5 1.3-3.5 3.3z" {...line(color, 1.7)} />
      <Path d="M12 16.2c-2.3 0-3.5-1.3-3.5-3.3 2.3 0 3.5 1.3 3.5 3.3z" {...line(color, 1.7)} />
      <Path d="M12 16.2c2.3 0 3.5-1.3 3.5-3.3-2.3 0-3.5 1.3-3.5 3.3z" {...line(color, 1.7)} />
    </Svg>
  );
}

/** Yağ: içinde çekirdeği olan damla — su damlasından ayrışsın. */
function GlyphFat({ color, size = 18 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 3.6c3.1 3.5 5.3 6.1 5.3 8.8a5.3 5.3 0 0 1-10.6 0c0-2.7 2.2-5.3 5.3-8.8z"
        {...line(color)}
      />
      <Circle cx="12" cy="13" r="2.1" {...line(color, 1.6)} />
    </Svg>
  );
}

/** Kalori: alev. */
function GlyphFlame({ color, size = 22 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 2.8c.6 3.1 2.3 4 3.5 5.6a6.8 6.8 0 0 1 1.5 4.6 5 5 0 0 1-10 0c0-1.7.6-2.9 1.4-3.8.3 1.1.9 1.7 1.8 1.9C9.5 8.4 10.5 5.5 12 2.8z"
        {...line(color, 2)}
      />
    </Svg>
  );
}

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
 * Öğün adından ve saatinden türü çıkarır. `slotFromMealName` yalnızca
 * üç kova biliyor (kahvaltı / ara / ana); burada öğle ile akşamı da
 * ayırıyoruz ki dört öğünün işareti birbirine benzemesin.
 */
function mealKind(name: string, time: TimeOfDay): MealKind {
  const slot = slotFromMealName(name);
  if (slot === 'breakfast') return 'breakfast';
  if (slot === 'snack') return 'snack';
  const n = name.toLocaleLowerCase('tr-TR');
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

export default function DietScreen({ onOpenPhoto }: { onOpenPhoto?: () => void } = {}) {
  const { plan, dietLogs, settings, setPlan, setMealState } = useStore();
  const today = todayKey();

  const [date, setDate] = useState(today);
  const [setupOpen, setSetupOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [sheet, setSheet] = useState<string | null>(null);
  /** "Öğün ekle" ile açılan, henüz kaydı olmayan yeni öğün. */
  const [draftMeal, setDraftMeal] = useState<MealView | null>(null);
  /** "i" ile açılan tarif penceresi — o öğünün malzemelerine göre. */
  const [recipes, setRecipes] = useState<MealView | null>(null);
  const [month, setMonth] = useState(() => {
    const d = fromKey(today);
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  const TARGETS = plan?.targets;
  /** Tanıtım turu öğünleri buradan gösterir. */
  const mealsTarget = useTourTarget('diet.meals');

  const meals = useMemo(() => {
    const menuMeals = dayMeals(plan, dietLogs, date, settings.reminders);
    if (menuMeals.length === 0) return menuMeals;
    // "Öğün ekle" ile bugüne eklenen öğünler menüde yoktur; yalnızca o günün kaydında durur.
    const names = new Set(menuMeals.map((m) => m.name));
    const extra: MealView[] = (dietLogs.find((l) => l.date === date)?.meals ?? [])
      .filter((m) => m.items != null && !names.has(m.meal))
      .map((m) => {
        const items = m.items ?? [];
        const sum = sumItems(items);
        return {
          name: m.meal,
          items,
          base: [],
          changed: true,
          state: m.state,
          time: mealTimeOf(m.meal, settings.reminders),
          kcal: Math.round(sum.kcal),
          protein: Math.round(sum.p),
        };
      });
    return [...menuMeals, ...extra];
  }, [plan, dietLogs, date, settings.reminders]);
  const totals = useMemo(() => dayTotalsOf(meals), [meals]);

  /** Tabak: günün tüm öğünlerinin makrosu; işaretlemeye bağlı değil, böylece sabit kalır. */
  const dayMacros = useMemo(() => sumItems(meals.flatMap((m) => m.items)), [meals]);

  /** "Öğün ekle": menüde olmayan boş bir öğün açar; kaydedilince yalnızca bugüne yazılır. */
  const addMeal = () => {
    let n = meals.length + 1;
    const taken = new Set(meals.map((m) => m.name));
    while (taken.has(t('diet.meal.numbered', { n }))) n += 1;
    const name = t('diet.meal.numbered', { n });
    setDraftMeal({
      name,
      items: [],
      base: [],
      changed: true,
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
      const eaten = log.meals.filter((m) => m.state === 'eaten').length;
      const skipped = log.meals.filter((m) => m.state === 'skipped').length;
      if (eaten) dots.push({ color: colors.good, done: true });
      if (skipped) dots.push({ color: colors.warn, done: false });
      if (dots.length) out[log.date] = { dots };
    }
    return out;
  }, [dietLogs]);

  const setupModal = (
    <>
      <Modal visible={setupOpen} animationType="slide">
        <DietSetupScreen onClose={() => setSetupOpen(false)} />
      </Modal>
      <Modal visible={editorOpen} animationType="slide">
        <MenuEditorScreen
          initial={plan?.weekMenu ?? []}
          targets={plan?.targets}
          onSave={(weekMenu) => {
            if (plan) setPlan({ ...plan, weekMenu });
            setEditorOpen(false);
          }}
          onClose={() => setEditorOpen(false)}
        />
      </Modal>
    </>
  );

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

  if (meals.length === 0) {
    return (
      <>
        {setupModal}
        <Screen
          title={t('diet.title')}
          subtitle={
            TARGETS ? t('diet.subtitle', { kcal: TARGETS.kcal, protein: TARGETS.protein }) : undefined
          }
        >
          <Mosaic style={{ marginTop: 16 }}>
            {TARGETS ? (
              <>
                <MosaicTile span="wide" tone="accent">
                  <View style={s.ringRow}>
                    {/* Hedef henüz boş: halka boş, alev işareti ne olduğunu anlatır */}
                    <Ring
                      ratio={0}
                      color={colors.accent}
                      center={<GlyphFlame color={colors.accent} />}
                    />
                    <View style={s.ringText}>
                      <TileLabel>{t('diet.dailyTarget')}</TileLabel>
                      <TileValue unit="kcal">{TARGETS.kcal}</TileValue>
                    </View>
                  </View>
                  <TileHint>{t('diet.targetsReady')}</TileHint>
                </MosaicTile>

                <MacroTile
                  span="narrow"
                  label={t('diet.macro.protein')}
                  value={0}
                  target={TARGETS.protein}
                  color={colors.good}
                  Glyph={GlyphProtein}
                />
                <MacroTile
                  span="half"
                  label={t('diet.macro.carbs')}
                  value={0}
                  target={TARGETS.carbs}
                  color={colors.accent}
                  Glyph={GlyphCarb}
                />
                <MacroTile
                  span="half"
                  label={t('diet.macro.fat')}
                  value={0}
                  target={TARGETS.fat}
                  color={colors.violet}
                  Glyph={GlyphFat}
                />
              </>
            ) : null}

            <MosaicTile
              span="full"
              tone={TARGETS ? 'accent' : 'quiet'}
              action={
                TARGETS ? (
                  <TileAction
                    title={t('diet.createMenu')}
                    onPress={() => setSetupOpen(true)}
                    accessibilityLabel={t('diet.createMenu')}
                    style={{ marginTop: 4 }}
                  />
                ) : undefined
              }
            >
              <View style={s.emptyRow}>
                <MealGlyph kind="lunch" color={colors.textDim} size={26} />
                <View style={{ flex: 1, gap: 8 }}>
                  <TileLabel>{t('diet.noMenu')}</TileLabel>
                  <TileHint>
                    {TARGETS ? t('diet.noMenuHint') : t('diet.noMenuHintNoTargets')}
                  </TileHint>
                </View>
              </View>
            </MosaicTile>
          </Mosaic>
        </Screen>
      </>
    );
  }

  // Buraya gelindiyse plan var demektir, hedefler de kesin tanımlı
  const T = TARGETS!;
  /** Halkanın dolduğu oran: alınan kalorinin hedefe göre payı. */
  const kcalRatio = T.kcal > 0 ? totals.eaten / T.kcal : 0;
  /** Programın öngördüğü toplamın hedefe oranı: bantta ayrı bir işaret olarak durur. */
  const plannedRatio = T.kcal > 0 ? Math.min(1, totals.planned / T.kcal) : 0;
  /** Yenen oran bant genişliği; yüzde olarak sınırlanır ki bant taşmasın. */
  const fillPct = `${Math.min(100, kcalRatio * 100)}%`;

  /** "Bu güne özel değişiklik": bekleyen ilk öğün, yoksa ilk öğün. */
  const changeToday = () => {
    const target = meals.find((m) => m.state === 'pending') ?? meals[0];
    if (target) setSheet(target.name);
  };

  const sheetMeal = openMeal ?? draftMeal;

  return (
    <>
      {setupModal}
      {sheetMeal ? (
        <MealSheet
          date={date}
          meal={sheetMeal}
          onClose={() => {
            setSheet(null);
            setDraftMeal(null);
          }}
        />
      ) : null}

      <RecipeSheet
        visible={recipes != null}
        title={recipes ? t('diet.recipesWith', { meal: mealLabel(recipes.name) }) : undefined}
        slot={recipes ? slotFromMealName(recipes.name) : undefined}
        itemNames={recipes ? recipes.items.map((x) => x.name) : undefined}
        onClose={() => setRecipes(null)}
      />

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
            const skippedDay = logged?.meals.some((m) => m.state === 'skipped') ?? false;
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
            {plannedRatio > 0 ? (
              <View style={[s.bandTick, { left: `${plannedRatio * 100}%` }]} />
            ) : null}
          </View>
          <View style={s.scaleRow}>
            <Text style={s.scaleText}>0</Text>
            <Text style={s.scaleText}>{t('diet.v2.targetShort', { kcal: T.kcal })}</Text>
          </View>

          <View style={s.plateWrap}>
            <MealPlate p={dayMacros.p} c={dayMacros.c} f={dayMacros.f} />
          </View>
        </View>

        {/*
          Bugünün menüsü: tek ekranda. İşaretlenmemiş öğünde Yedim / Atladım
          düğmeleri; işaretli öğünde durum rozeti (dokununca geri alınır).
        */}
        <View style={s.card} {...mealsTarget}>
          <TileLabel>{t('diet.v2.todayMenu')}</TileLabel>
          {meals.map((m) => (
            <MealRow
              key={m.name}
              meal={m}
              onDetail={() => setSheet(m.name)}
              onRecipes={() => setRecipes(m)}
              onMark={(state) => setMealState(date, m.name, state)}
            />
          ))}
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
          <Pressable
            onPress={changeToday}
            accessibilityRole="button"
            accessibilityLabel={t('diet.v2.changeToday')}
            style={({ pressed }) => [s.btnGhost, s.btnWide, pressed && { opacity: 0.7 }]}
          >
            <Text style={s.btnGhostText}>{t('diet.v2.changeToday')}</Text>
          </Pressable>
          <Pressable
            onPress={() => setEditorOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={t('diet.v2.weeklyEdit')}
            accessibilityHint={t('diet.editMenuHint')}
            style={({ pressed }) => [s.btnGhost, s.btnWide, pressed && { opacity: 0.7 }]}
          >
            <Text style={s.btnGhostText}>{t('diet.v2.weeklyEdit')}</Text>
          </Pressable>
        </View>
        <Muted style={{ marginTop: 8, textAlign: 'center' }}>{t('diet.v2.help')}</Muted>

        <Mosaic style={{ marginTop: 20 }}>
          <MosaicTile
            span="full"
            tone="quiet"
            onPress={() => setSetupOpen(true)}
            accessibilityLabel={t('diet.rebuildA11y')}
            accessibilityHint={t('diet.rebuildA11yHint')}
          >
            <View style={s.linkRow}>
              <View style={s.linkIcon}>
                <GlyphFlame color={colors.accent} size={19} />
              </View>
              <View style={{ flex: 1, gap: 6 }}>
                <TileLabel>{t('diet.rebuild')}</TileLabel>
                <TileHint>{t('diet.rebuildHint')}</TileHint>
              </View>
            </View>
          </MosaicTile>
        </Mosaic>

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

        <Collapsible title={t('diet.swaps')} hint={t('diet.swapsHint', { n: SWAPS.length })}>
          <Mosaic>
            {SWAPS.map((x, k) => (
              <MosaicTile key={k} span="full" tone="quiet">
                <TileLabel>{x.title}</TileLabel>
                <Muted>{x.text}</Muted>
              </MosaicTile>
            ))}
          </Mosaic>
        </Collapsible>

        <Collapsible title={t('diet.habits')} hint={t('diet.habitsHint', { n: HABITS.length })}>
          <MosaicTile span="full" tone="quiet">
            {HABITS.map((h, k) => (
              <Muted key={k}>• {h}</Muted>
            ))}
          </MosaicTile>
        </Collapsible>
      </Screen>
    </>
  );
}

/**
 * Makro kutucuğu: işaret + sayı + hedefe göre dolan çubuk. Daha önce
 * yalnızca "0 g / hedef 150 g" yazıyordu; oran artık çizimle de okunuyor.
 *
 * Çubukla rakam aynı ritimde akıyor: biri akıp öteki zıplarsa gösterge
 * geri kalmış gibi görünüyor. Ekran okuyucunun duyduğu etiket her zaman
 * gerçek değeri söylüyor, animasyonun ara değerini değil.
 */
function MacroTile({
  span,
  label,
  value,
  target,
  color,
  Glyph,
  style,
}: {
  span: 'third' | 'half' | 'narrow';
  label: string;
  value: number;
  target: number;
  color: string;
  Glyph: (p: { color: string; size?: number }) => React.JSX.Element;
  /** Mozaikin genişlik stili; iletilmezse kutu satırı doldurmaz. */
  style?: StyleProp<ViewStyle>;
}) {
  const ratio = target > 0 ? value / target : 0;
  const over = target > 0 && value > target;
  const shown = useSmoothNumber(value);
  return (
    <MosaicTile span={span} style={style}>
      <View
        style={s.tileBlock}
        accessible
        accessibilityLabel={
          t('diet.a11y.macro', { label, value, target }) +
          (over ? ', ' + t('diet.a11y.aboveTarget') : '')
        }
      >
        <View style={s.macroHead}>
          <Glyph color={color} size={17} />
          <TileLabel style={{ flex: 1 }}>{label}</TileLabel>
        </View>
        <TileValue unit="g">{shown}</TileValue>
      </View>
      <Bar ratio={ratio} color={over ? colors.warn : color} />
      <TileHint>{t('diet.targetG', { target })}</TileHint>
    </MosaicTile>
  );
}

/**
 * Bugünün menüsünde tek öğün satırı: tür işareti, ad, saat ve kalori; sağda
 * "i" (tarifler) ve durum. İşaretsizse "Yedim / Atladım" yan yana; işaretliyse
 * rozet, rozete dokunmak işareti geri alır. İç içe Pressable yok.
 */
function MealRow({
  meal,
  onDetail,
  onRecipes,
  onMark,
}: {
  meal: MealView;
  onDetail: () => void;
  /** "i": bu malzemelerle yapılabilecek tarifler. */
  onRecipes: () => void;
  onMark: (state: MealLogState) => void;
}) {
  const skipped = meal.state === 'skipped';
  const eaten = meal.state === 'eaten';
  const marked = eaten || skipped;

  const stateSay = eaten
    ? t('diet.state.eatenSay')
    : skipped
    ? t('diet.state.skippedSay')
    : t('diet.state.pendingSay');
  /** Görünen ad; kayıttaki Türkçe ad (`meal.name`) anahtar olarak kalır. */
  const name = mealLabel(meal.name);
  const kind = mealKind(meal.name, meal.time);

  return (
    <View style={s.mealRow}>
      <Pressable
        onPress={onDetail}
        accessibilityRole="button"
        accessibilityLabel={t('diet.a11y.mealTile', {
          meal: name,
          kind: t(MEAL_KIND_KEY[kind]),
          time: hhmm(meal.time),
          kcal: meal.kcal,
          state: stateSay,
        })}
        accessibilityHint={t('diet.a11y.mealTileHint')}
        style={({ pressed }) => [s.mealMain, pressed && { opacity: 0.7 }]}
      >
        <View style={[s.mealGlyph, skipped && { backgroundColor: colors.cardAlt }]}>
          <MealGlyph kind={kind} color={skipped ? colors.textFaint : colors.accent} size={17} />
        </View>
        <View style={s.mealText}>
          <Text
            style={[s.mealName, skipped && { color: colors.textFaint, textDecorationLine: 'line-through' }]}
            numberOfLines={1}
          >
            {name}
          </Text>
          <Text style={s.mealSub} numberOfLines={1}>
            {`${hhmm(meal.time)} · ${meal.kcal} kcal${meal.changed ? ` · ${t('diet.todayOnly')}` : ''}`}
          </Text>
        </View>
      </Pressable>

      <Pressable
        onPress={onRecipes}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={t('diet.a11y.recipes', { meal: name })}
        style={({ pressed }) => [s.info, pressed && { opacity: 0.6 }]}
      >
        <Text style={s.infoText}>i</Text>
      </Pressable>

      {marked ? (
        <Pressable
          onPress={() => onMark('pending')}
          accessibilityRole="button"
          accessibilityLabel={`${name}, ${stateSay}`}
          accessibilityHint={t('diet.sheet.unmark')}
          style={({ pressed }) => [
            s.pill,
            eaten && s.pillDone,
            pressed && { opacity: 0.6 },
          ]}
        >
          <Text style={[s.pillText, eaten && { color: colors.text }]}>
            {eaten ? t('diet.ate') : t('diet.skipped')}
          </Text>
        </Pressable>
      ) : (
        <View style={s.markBtns}>
          <Pressable
            onPress={() => onMark('eaten')}
            accessibilityRole="button"
            accessibilityLabel={t('diet.a11y.markEaten', { meal: name })}
            style={({ pressed }) => [s.miniOn, pressed && { opacity: 0.7 }]}
          >
            <Text style={s.miniOnText}>{t('diet.ate')}</Text>
          </Pressable>
          <Pressable
            onPress={() => onMark('skipped')}
            accessibilityRole="button"
            accessibilityLabel={t('diet.a11y.markSkipped', { meal: name })}
            style={({ pressed }) => [s.miniOff, pressed && { opacity: 0.7 }]}
          >
            <Text style={s.miniOffText}>{t('diet.skipped')}</Text>
          </Pressable>
        </View>
      )}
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

import { getLang, t } from './i18n';
import { DEFAULT_REMINDERS } from './notifications';
import { DietDay, Food, MealLog, MealLogState, Reminders, TimeOfDay } from './types';

/* ------------------------------------------------------------------ */
/* Saklanan Türkçe değerlerin görünen hâli                             */
/* ------------------------------------------------------------------ */

/**
 * Öğün adları kayıtlarda (menü, günlük kayıt, bildirim eşlemesi) anahtar
 * olarak Türkçe saklanır; burada yalnızca gösterim için çevrilir.
 * Anahtarlar küçük harfli (tr-TR) karşılaştırılır.
 */
const MEAL_LABEL_KEYS: Record<string, string> = {
  kahvaltı: 'diet.meal.breakfast',
  'sabah kahvaltısı': 'diet.meal.breakfast',
  öğle: 'diet.meal.lunch',
  'öğle yemeği': 'diet.meal.lunch',
  akşam: 'diet.meal.dinner',
  'akşam yemeği': 'diet.meal.dinner',
  'ara öğün': 'diet.meal.snack',
  kuşluk: 'diet.meal.midMorning',
  ikindi: 'diet.meal.afternoon',
  gece: 'diet.meal.night',
  'gece atıştırması': 'diet.meal.night',
  öğün: 'diet.meal.generic',
  'akşam (tek öğün)': 'diet.meal.onlyMeal',
  'öğle (ilk öğün)': 'diet.meal.firstMeal',
  'akşam (ikinci öğün)': 'diet.meal.secondMeal',
};

/**
 * Saklanan öğün adı → ekranda görünen ad. Bilinen bir Türkçe öğün adıysa
 * geçerli dile çevrilir; kullanıcının kendi yazdığı ad olduğu gibi kalır.
 * Türkçede saklanan ad harfi harfine gösterilir.
 */
export function mealLabel(name: string): string {
  if (getLang() === 'tr') return name;
  const n = name.trim().toLocaleLowerCase('tr-TR');
  const key = MEAL_LABEL_KEYS[n];
  if (key) return t(key);
  const numbered = n.match(/^öğün\s+(\d+)$/);
  if (numbered) return t('diet.meal.numbered', { n: numbered[1] });
  return name;
}

/**
 * Birim gösterimi. 'adet' veri olarak Türkçe saklanır (besin satırının adı
 * "Yumurta 2 adet" biçimindedir ve `portion.ts` bunu ayrıştırır); yalnızca
 * birim etiketi çevrilir.
 */
export function unitLabel(unit: string): string {
  return unit === 'adet' ? t('diet.unit.piece') : unit;
}

/** Menüdeki öğün adını hatırlatma saatlerindeki anahtara eşler. */
export function mealKeyOf(mealName: string): string {
  const n = mealName.toLocaleLowerCase('tr-TR');
  if (n.includes('kahvalt')) return 'breakfast';
  if (n.includes('öğle')) return 'lunch';
  if (n.includes('akşam')) return 'dinner';
  return 'snack';
}

/** Öğünün saati — kullanıcının bildirim saatlerinden okunur. */
export function mealTimeOf(mealName: string, reminders?: Reminders): TimeOfDay {
  const items = reminders?.meals?.items ?? DEFAULT_REMINDERS.meals.items;
  const key = mealKeyOf(mealName);
  const found = items.find((m) => m.key === key);
  const fallback = DEFAULT_REMINDERS.meals.items.find((m) => m.key === key)!;
  return { hour: found?.hour ?? fallback.hour, minute: found?.minute ?? fallback.minute };
}

export const hhmm = (time: TimeOfDay) =>
  `${String(time.hour).padStart(2, '0')}:${String(time.minute).padStart(2, '0')}`;

export const sumItems = (items: Food[]) =>
  items.reduce(
    (acc, it) => ({
      kcal: acc.kcal + (it.kcal ?? 0),
      p: acc.p + (it.p ?? 0),
      c: acc.c + (it.c ?? 0),
      f: acc.f + (it.f ?? 0),
    }),
    { kcal: 0, p: 0, c: 0, f: 0 }
  );

export type MealView = {
  name: string;
  /** Kayıtlı besinler. Boşsa öğün henüz doldurulmamış. */
  items: Food[];
  state: MealLogState;
  time: TimeOfDay;
  kcal: number;
  protein: number;
};

/**
 * Kalori sayma için dört sabit öğün. Diyet ekranında kayıt olmasa bile
 * görünür; dokununca içine besin eklenir.
 */
export const DEFAULT_MEAL_SLOTS = ['Kahvaltı', 'Öğle', 'Akşam', 'Ara öğün'];

/** Öğün yenmiş mi: içinde besin varsa ya da elle işaretlendiyse. */
export function mealEaten(m: MealLog): boolean {
  return (m.items?.length ?? 0) > 0 || m.state === 'eaten';
}

/**
 * Bir günün öğünleri — yalnızca o güne yazılan kayıtlar. Besin eklenmiş
 * öğün "yenmiş" sayılır; boş kayıt "bekliyor" durumundadır.
 */
export function dayMeals(logs: DietDay[], date: string, reminders?: Reminders): MealView[] {
  const day = logs.find((l) => l.date === date);
  return (day?.meals ?? []).map((m) => {
    const items = m.items ?? [];
    const totals = sumItems(items);
    const state: MealLogState =
      items.length > 0 || m.state === 'eaten' ? 'eaten' : m.state === 'skipped' ? 'skipped' : 'pending';
    return {
      name: m.meal,
      items,
      state,
      time: mealTimeOf(m.meal, reminders),
      kcal: Math.round(totals.kcal),
      protein: Math.round(totals.p),
    };
  });
}

/** Kayıtlı öğünlere eksik sabit öğünleri boş olarak ekler; saate göre sıralar. */
export function dayMealsWithSlots(logs: DietDay[], date: string, reminders?: Reminders): MealView[] {
  const meals = dayMeals(logs, date, reminders);
  const names = new Set(meals.map((m) => m.name));
  const empty: MealView[] = DEFAULT_MEAL_SLOTS.filter((n) => !names.has(n)).map((name) => ({
    name,
    items: [],
    state: 'pending',
    time: mealTimeOf(name, reminders),
    kcal: 0,
    protein: 0,
  }));
  return [...meals, ...empty].sort((a, b) => a.time.hour * 60 + a.time.minute - (b.time.hour * 60 + b.time.minute));
}

/** Şu anki saate düşen öğün: saati gelmiş son öğün, yoksa günün ilki. `meals` saate göre sıralı olmalı. */
export function mealAt(meals: MealView[], now = new Date()): string | null {
  const min = now.getHours() * 60 + now.getMinutes();
  const past = meals.filter((m) => m.time.hour * 60 + m.time.minute <= min);
  return (past[past.length - 1] ?? meals[0])?.name ?? null;
}

export type DayTotals = {
  /** Programın o gün için öngördüğü toplam. */
  planned: number;
  /** Yenmiş olarak işaretlenen öğünlerin toplamı. */
  eaten: number;
  /** Atlanan öğünlerin toplamı — plandan düşülür. */
  skipped: number;
  /** Henüz işaretlenmemiş öğünlerin toplamı. */
  pending: number;
  /** Atlananlar düşüldükten sonra günün beklenen kalorisi. */
  expected: number;
  protein: number;
  eatenCount: number;
  skippedCount: number;
  pendingCount: number;
  total: number;
};

export function dayTotalsOf(meals: MealView[]): DayTotals {
  let planned = 0;
  let eaten = 0;
  let skipped = 0;
  let pending = 0;
  let protein = 0;
  let eatenCount = 0;
  let skippedCount = 0;
  let pendingCount = 0;

  for (const m of meals) {
    planned += m.kcal;
    if (m.state === 'eaten') {
      eaten += m.kcal;
      protein += m.protein;
      eatenCount += 1;
    } else if (m.state === 'skipped') {
      skipped += m.kcal;
      skippedCount += 1;
    } else {
      pending += m.kcal;
      pendingCount += 1;
    }
  }

  return {
    planned,
    eaten,
    skipped,
    pending,
    expected: planned - skipped,
    protein,
    eatenCount,
    skippedCount,
    pendingCount,
    total: meals.length,
  };
}

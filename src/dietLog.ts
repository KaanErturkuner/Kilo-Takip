import { getLang, getLocale, t } from './i18n';
import { DEFAULT_REMINDERS } from './notifications';
import { DietDay, Food, MealLogState, MenuDay, Reminders, TimeOfDay, UserPlan } from './types';
import { fromKey } from './utils';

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

/** Menüde saklanan Türkçe gün adları (pazartesiden başlar). */
const TR_WEEKDAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

/**
 * `MenuDay.day` → görünen gün adı. Kayıtta Türkçe gün adı ("Pazartesi") ya
 * da "Gün 3" durur; gösterirken dile göre yazılır. Bilinmeyen ad aynen kalır.
 */
export function menuDayLabel(day: string): string {
  if (getLang() === 'tr') return day;
  const i = TR_WEEKDAYS.indexOf(day.trim());
  if (i >= 0) {
    try {
      // 1 Ocak 2024 pazartesi
      return new Intl.DateTimeFormat(getLocale(), { weekday: 'long' }).format(new Date(2024, 0, 1 + i));
    } catch {
      return day;
    }
  }
  const m = day.trim().match(/^Gün\s+(\d+)$/);
  if (m) return t('diet.dayN', { n: m[1] });
  return day;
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

/** Tarihin haftalık menüdeki karşılığı (menü pazartesi ile başlar). */
export function menuDayFor(plan: UserPlan | null, date: string): MenuDay | undefined {
  const week = plan?.weekMenu;
  if (!week?.length) return undefined;
  const i = (fromKey(date).getDay() + 6) % 7;
  return week[Math.min(i, week.length - 1)];
}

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
  /** O gün geçerli olan besinler: değiştirildiyse değişmiş hâli. */
  items: Food[];
  /** Programdaki asıl besinler — değişiklik var mı diye kıyaslanır. */
  base: Food[];
  changed: boolean;
  state: MealLogState;
  time: TimeOfDay;
  kcal: number;
  protein: number;
};

/**
 * Bir günün öğünleri: programdaki menü + o güne yazılmış kayıtlar.
 * Program hiç değişmez; günlük düzenlemeler yalnızca o günün kaydında durur.
 */
export function dayMeals(
  plan: UserPlan | null,
  logs: DietDay[],
  date: string,
  reminders?: Reminders
): MealView[] {
  const menu = menuDayFor(plan, date);
  if (!menu) return [];
  const log = logs.find((l) => l.date === date);

  return menu.meals.map((m) => {
    const entry = log?.meals.find((x) => x.meal === m.name);
    const items = entry?.items ?? m.items;
    const totals = sumItems(items);
    return {
      name: m.name,
      items,
      base: m.items,
      changed: entry?.items != null,
      state: entry?.state ?? 'pending',
      time: mealTimeOf(m.name, reminders),
      kcal: Math.round(totals.kcal),
      protein: Math.round(totals.p),
    };
  });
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

/** Gün tamamen işaretlendi mi — takvimde dolu nokta için. */
export function dayLogged(meals: MealView[]): boolean {
  return meals.length > 0 && meals.every((m) => m.state !== 'pending');
}

/**
 * Saati geçtiği hâlde işaretlenmemiş öğünler. Uygulama açılışında
 * "yedin mi?" sorusu bunlar için çıkar.
 */
export function overdueMeals(
  meals: MealView[],
  now: Date = new Date(),
  graceMinutes = 60
): MealView[] {
  const minutes = now.getHours() * 60 + now.getMinutes();
  return meals.filter(
    (m) => m.state === 'pending' && minutes >= m.time.hour * 60 + m.time.minute + graceMinutes
  );
}

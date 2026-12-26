/**
 * iOS ana ekran widget'ları için veri köprüsü.
 *
 * Uygulama her değişiklikte günün özetini App Group deposuna yazar ("snapshot").
 * Widget düğmeleriyle eklenen su ve öğünler "queue" anahtarında bekler; uygulama
 * açılınca işler ve kimliklerini özetteki `applied` ile bildirir. Her anahtarın
 * tek yazarı var (karşı taraf: targets/widget/WidgetData.swift).
 * Yalnızca iOS'ta çalışır. Android'de ve eski build'lerde hiçbir şey yapmaz.
 */

import { Platform } from 'react-native';
import { dayMeals, dayTotalsOf, DEFAULT_MEAL_SLOTS, mealLabel, mealTimeOf, sumItems } from './dietLog';
import { foodLine } from './foods';
import { KEYS, load, save } from './storage';
import { trendSeries } from './trend';
import { totalFor } from './water';
import { addDays, todayKey } from './utils';
import { plannedItems } from './weekMenu';
import type { DietDay, Food, Settings, UserPlan, WaterEntry, WeightEntry, Workout } from './types';
import { typeOf } from './workouts';

/** App Group kimliği — app.json ve targets/widget/expo-target.config.js ile aynı olmalı. */
export const WIDGET_GROUP = 'group.com.kaanerturkuner.kilotakip';

export type WidgetSnapshot = {
  date: string;
  kcalTarget: number;
  kcalEaten: number;
  proteinTarget: number;
  proteinEaten: number;
  carbsTarget: number;
  carbsEaten: number;
  fatTarget: number;
  fatEaten: number;
  waterMl: number;
  waterGoalMl: number;
  weightKg: number | null;
  /** Son 7 kayıt, eskiden yeniye: haftalık kilo grafiği için. */
  weekWeights: number[];
  /** Bugün planlı antrenman var mı ve adı (yoksa boş). */
  workoutTitle: string;
  workoutDone: boolean;
  /** Bugünkü öğünlerden yenmiş / toplam. */
  mealsEaten: number;
  mealsTotal: number;
  lang: string;
  /** Verinin sahibi hesap; widget eklediği kaydı bununla damgalar. */
  owner: string;
  /** Uygulamanın işlediği widget kayıtları. */
  applied: string[];
  targetWeight: number;
  /** Kilo trendi, eskiden yeniye. */
  trend: number[];
  /** Son yedi gün: kalori ve antrenman yapıldı mı. */
  days: { d: string; kcal: number; w: boolean }[];
  /** Haftalık program: gün ("0" pazartesi) → öğünler, saate göre. */
  week: Record<string, WidgetMeal[]>;
  /** Bugün dolu ya da atlanmış öğünler. */
  filled: string[];
  /** Önümüzdeki günlerin antrenmanı: tarih → ad. */
  workouts: Record<string, string>;
};

type WidgetMeal = {
  meal: string;
  label: string;
  minute: number;
  kcal: number;
  p: number;
  c: number;
  f: number;
  text: string;
  /** Besin listesinin JSON'u; widget içine bakmadan geri verir. */
  items: string;
};

/** Widget düğmesiyle eklenen kayıt. */
export type WidgetAction = { id: string; date: string; at: string } & (
  | { kind: 'water'; ml: number }
  | { kind: 'meal'; meal: string; items: Food[] }
);

/** Widget'ın okuyacağı anahtar. */
const KEY = 'snapshot';
const QUEUE_KEY = 'queue';
/** `KEYS` dışında: hesap değişiminde silinirse kuyruktaki eski kayıtlar yeniden işlenirdi. */
const APPLIED_KEY = 'kilotakip:widget-applied';
/** Trend grafiğindeki nokta sayısı. */
const TREND_POINTS = 14;

export function buildSnapshot(input: {
  settings: Settings;
  plan: UserPlan | null;
  dietLogs: DietDay[];
  water: WaterEntry[];
  weights: WeightEntry[];
  workouts: Workout[];
  lang: string;
  owner: string;
  applied: string[];
}): WidgetSnapshot {
  const { settings, plan, dietLogs, water, weights, workouts, lang, owner, applied } = input;
  const today = todayKey();
  const meals = dayMeals(dietLogs, today, settings.reminders);
  const totals = dayTotalsOf(meals);

  // Yenmiş öğünlerin makroları (sumItems ile).
  let p = 0;
  let c = 0;
  let f = 0;
  for (const m of meals) {
    if (m.state !== 'eaten') continue;
    const s = sumItems(m.items);
    p += s.p;
    c += s.c;
    f += s.f;
  }

  const sorted = [...weights].sort((a, b) => a.date.localeCompare(b.date));
  const last = sorted[sorted.length - 1];
  const weekWeights = sorted.slice(-7).map((w) => Math.round(w.kg * 10) / 10);

  const todays = workouts.find((w) => w.date === today);
  const workoutTitle = todays ? (todays.programDay || typeOf(todays.type).label) : '';

  // Widget tarafı Int bekliyor; ondalıklı bir değer tüm anlık görüntünün çözümlenmesini bozar.
  const t = plan?.targets;
  const int = (n: number | null | undefined) => Math.round(Number.isFinite(n as number) ? (n as number) : 0);

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(today, i - 6);
    return {
      d,
      kcal: int(dayTotalsOf(dayMeals(dietLogs, d)).eaten),
      w: workouts.some((x) => x.date === d && x.done === true),
    };
  });

  const week: Record<string, WidgetMeal[]> = {};
  for (let day = 0; day < 7; day++) {
    const list = DEFAULT_MEAL_SLOTS.flatMap((meal) => {
      const items = plannedItems(settings.weekMenu, day, meal);
      if (!items.length) return [];
      const sum = sumItems(items);
      const time = mealTimeOf(meal, settings.reminders);
      return [
        {
          meal,
          label: mealLabel(meal),
          minute: time.hour * 60 + time.minute,
          kcal: int(sum.kcal),
          p: int(sum.p),
          c: int(sum.c),
          f: int(sum.f),
          text: items.map((x) => foodLine(x.name)).join(', '),
          items: JSON.stringify(items),
        },
      ];
    });
    if (list.length) week[String(day)] = list.sort((a, b) => a.minute - b.minute);
  }

  const upcoming: Record<string, string> = {};
  const until = addDays(today, 7);
  for (const w of workouts) {
    if (w.date > today && w.date <= until && !upcoming[w.date]) upcoming[w.date] = w.programDay || typeOf(w.type).label;
  }

  return {
    date: today,
    kcalTarget: int(t?.kcal),
    kcalEaten: int(totals.eaten),
    proteinTarget: int(t?.protein),
    proteinEaten: int(p),
    carbsTarget: int(t?.carbs),
    carbsEaten: int(c),
    fatTarget: int(t?.fat),
    fatEaten: int(f),
    waterMl: int(totalFor(water, today)),
    waterGoalMl: int(settings.waterGoalMl),
    weightKg: last ? last.kg : null,
    weekWeights,
    workoutTitle,
    workoutDone: todays ? todays.done === true : false,
    mealsEaten: totals.eatenCount,
    mealsTotal: meals.length,
    lang,
    owner,
    applied,
    targetWeight: Number.isFinite(settings.targetWeight) ? settings.targetWeight : 0,
    trend: trendSeries(weights)
      .slice(-TREND_POINTS)
      .map((x) => Math.round(x.trend * 10) / 10),
    days,
    week,
    filled: meals.filter((m) => m.state !== 'pending').map((m) => m.name),
    workouts: upcoming,
  };
}

type RawAction = {
  id?: unknown;
  owner?: unknown;
  date?: unknown;
  at?: unknown;
  kind?: unknown;
  ml?: unknown;
  meal?: unknown;
  items?: unknown;
};

function parseAction(r: RawAction): WidgetAction | null {
  if (typeof r.id !== 'string' || typeof r.date !== 'string') return null;
  const base = { id: r.id, date: r.date, at: typeof r.at === 'string' ? r.at : '12:00' };
  if (r.kind === 'water') {
    return typeof r.ml === 'number' && r.ml > 0 ? { ...base, kind: 'water', ml: r.ml } : null;
  }
  if (r.kind !== 'meal' || typeof r.meal !== 'string' || typeof r.items !== 'string') return null;
  try {
    const items = JSON.parse(r.items) as Food[];
    return Array.isArray(items) && items.length ? { ...base, kind: 'meal', meal: r.meal, items } : null;
  } catch {
    return null;
  }
}

/** Kayıtlar cihaz deposuna gerçekten yazıldı mı; yazma eşzamansız olduğu için kısa süre beklenir. */
async function stored(actions: WidgetAction[]): Promise<boolean> {
  for (let i = 0; i < 20; i++) {
    const water = new Set((await load<WaterEntry[]>(KEYS.water, [])).map((x) => x.id));
    const logs = await load<DietDay[]>(KEYS.dietLogs, []);
    const ok = actions.every((a) =>
      a.kind === 'water'
        ? water.has(a.id)
        : logs.some((d) => d.date === a.date && d.meals.some((m) => m.meal === a.meal && m.items?.length))
    );
    if (ok) return true;
    await new Promise((r) => setTimeout(r, 100));
  }
  return false;
}

/**
 * Widget'tan eklenip henüz işlenmemiş kayıtları `apply` ile işler ve özette
 * bildirilecek kimlikleri döner. Önce kayıt, sonra işaret yazılır: arada
 * uygulama kapanırsa kayıt yeniden gelir ve kimliğinden tanınır.
 */
export async function takeWidgetActions(
  owner: string,
  apply: (actions: WidgetAction[]) => void
): Promise<string[]> {
  if (Platform.OS !== 'ios') return [];
  const applied = await load<string[]>(APPLIED_KEY, []);
  try {
    const { ExtensionStorage } = await import('@bacons/apple-targets');
    const raw = new ExtensionStorage(WIDGET_GROUP).get(QUEUE_KEY);
    const queue = raw ? (JSON.parse(raw) as RawAction[]) : [];
    const fresh = queue.filter((q) => q.owner === owner && !applied.includes(q.id as string));
    if (!fresh.length) return applied;
    const actions = fresh.map(parseAction).filter((a): a is WidgetAction => a !== null);
    apply(actions);
    // Kuyruktan ayıklanmış kimlikler artık gerekmez
    const queued = new Set(queue.map((q) => q.id));
    const next = [...applied.filter((id) => queued.has(id)), ...fresh.map((q) => q.id as string)];
    // Yazma doğrulanamadıysa kalıcı işaret konmaz; sonraki açılışta zararsızca yeniden denenir
    if (await stored(actions)) await save(APPLIED_KEY, next);
    return next;
  } catch {
    return applied;
  }
}

/** Anlık görüntüyü widget deposuna yazar ve widget'ları yeniler. */
export async function syncWidget(snapshot: WidgetSnapshot): Promise<void> {
  if (Platform.OS !== 'ios') return;
  try {
    const { ExtensionStorage } = await import('@bacons/apple-targets');
    const storage = new ExtensionStorage(WIDGET_GROUP);
    storage.set(KEY, JSON.stringify(snapshot));
    ExtensionStorage.reloadWidget();
  } catch {
    // Native modül yoksa (eski build) sessizce geç; uygulamanın geri kalanı etkilenmez.
  }
}

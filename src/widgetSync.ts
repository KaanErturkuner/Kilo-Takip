/**
 * iOS ana ekran widget'ları için veri köprüsü.
 *
 * Uygulama her değişiklikte bugünün özetini (kalori, makrolar, su, kilo, haftalık
 * kilo) JSON olarak App Group paylaşımlı deposuna yazar; widget bu veriyi okur.
 * Yalnızca iOS'ta çalışır. Android'de ve eski build'lerde hiçbir şey yapmaz.
 */

import { Platform } from 'react-native';
import { dayMeals, dayTotalsOf, sumItems } from './dietLog';
import { totalFor } from './water';
import { todayKey } from './utils';
import type { DietDay, Settings, UserPlan, WaterEntry, WeightEntry, Workout } from './types';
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
};

/** Widget'ın okuyacağı anahtar. */
const KEY = 'snapshot';

export function buildSnapshot(input: {
  settings: Settings;
  plan: UserPlan | null;
  dietLogs: DietDay[];
  water: WaterEntry[];
  weights: WeightEntry[];
  workouts: Workout[];
  lang: string;
}): WidgetSnapshot {
  const { settings, plan, dietLogs, water, weights, workouts, lang } = input;
  const today = todayKey();
  const meals = dayMeals(plan, dietLogs, today, settings.reminders);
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
  };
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

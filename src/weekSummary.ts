/**
 * Haftalık özet: geçen tam haftanın (Pazartesi–Pazar) kilo trendi, ortalama
 * kalori ve protein, antrenman sayısı. Saf fonksiyon — React yok.
 *
 * Ortalamalar yalnızca kayıt girilmiş günlerden alınır; kayıt olmayan gün
 * sıfır sayılmaz (yoksa ortalama yanıltıcı biçimde düşer).
 */

import { sumItems } from './dietLog';
import { trendAt, trendSeries } from './trend';
import type { DietDay, WeightEntry, Workout } from './types';

export type WeekSummary = {
  /** Haftanın Pazartesi'si ve Pazar'ı ('YYYY-MM-DD'). */
  start: string;
  end: string;
  /** Hafta sonu trendi − bir önceki hafta sonu trendi (kg); veri yoksa null. */
  trendDelta: number | null;
  trendEnd: number | null;
  avgKcal: number | null;
  avgProtein: number | null;
  loggedDays: number;
  workoutsDone: number;
};

const DAY_MS = 86_400_000;
const shift = (key: string, n: number) =>
  new Date(Date.parse(`${key}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);

/** Verilen günden önceki tam haftanın Pazartesi'si. */
export function lastWeekStart(today: string): string {
  const dow = new Date(`${today}T00:00:00Z`).getUTCDay(); // 0 = Pazar
  const sinceMonday = (dow + 6) % 7;
  return shift(today, -sinceMonday - 7);
}

export function weekSummary(
  today: string,
  weights: WeightEntry[],
  dietLogs: DietDay[],
  workouts: Workout[]
): WeekSummary {
  const start = lastWeekStart(today);
  const end = shift(start, 6);

  const series = trendSeries(weights);
  const trendEnd = trendAt(series, end);
  const trendPrev = trendAt(series, shift(start, -1));
  const hasWeekWeight = weights.some((w) => w.date >= start && w.date <= end);
  const trendDelta =
    hasWeekWeight && trendEnd != null && trendPrev != null ? Math.round((trendEnd - trendPrev) * 10) / 10 : null;

  let kcal = 0;
  let protein = 0;
  let loggedDays = 0;
  for (const day of dietLogs) {
    if (day.date < start || day.date > end) continue;
    const items = day.meals.flatMap((m) => m.items ?? []);
    if (items.length === 0) continue;
    const tot = sumItems(items);
    kcal += tot.kcal;
    protein += tot.p;
    loggedDays += 1;
  }

  const workoutsDone = workouts.filter((w) => w.done && w.date >= start && w.date <= end).length;

  return {
    start,
    end,
    trendDelta,
    trendEnd: trendEnd == null ? null : Math.round(trendEnd * 10) / 10,
    avgKcal: loggedDays ? Math.round(kcal / loggedDays) : null,
    avgProtein: loggedDays ? Math.round(protein / loggedDays) : null,
    loggedDays,
    workoutsDone,
  };
}

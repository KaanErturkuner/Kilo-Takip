import { DEFAULT_MEAL_SLOTS } from './dietLog';
import { Food, WeekMenu } from './types';
import { fromKey } from './utils';

/**
 * Haftalık beslenme programı: haftanın her günü için öğün → besin listesi.
 * Kişinin kendi kurduğu, her hafta yinelenen bir şablondur; günlük kayda
 * kendiliğinden yazılmaz, kişi "ekle" deyince o günün öğününe geçer.
 */

/** Pazartesi 0, pazar 6. */
export const weekdayIndex = (date: string): number => (fromKey(date).getDay() + 6) % 7;

export const plannedItems = (menu: WeekMenu | undefined, day: number, meal: string): Food[] =>
  menu?.[String(day)]?.[meal] ?? [];

/** Günün bütün planlı besinleri. */
export const plannedDay = (menu: WeekMenu | undefined, day: number): Food[] =>
  DEFAULT_MEAL_SLOTS.flatMap((m) => plannedItems(menu, day, m));

const copyItems = (items: Food[]) => items.map((x) => ({ ...x }));

/** Bir öğünü yazar; boş liste o öğünü programdan çıkarır. */
export function setPlanned(menu: WeekMenu | undefined, day: number, meal: string, items: Food[]): WeekMenu {
  const next: WeekMenu = { ...menu };
  const meals = { ...next[String(day)] };
  if (items.length) meals[meal] = copyItems(items);
  else delete meals[meal];
  if (Object.keys(meals).length) next[String(day)] = meals;
  else delete next[String(day)];
  return next;
}

/** Günü başka günlere kopyalar; hedef günlerin eski içeriğinin yerine geçer. */
export function copyDay(menu: WeekMenu | undefined, from: number, to: number[]): WeekMenu {
  const next: WeekMenu = { ...menu };
  const src = next[String(from)];
  for (const d of to) {
    if (d === from) continue;
    if (src) next[String(d)] = Object.fromEntries(Object.entries(src).map(([m, it]) => [m, copyItems(it)]));
    else delete next[String(d)];
  }
  return next;
}

export function clearDay(menu: WeekMenu | undefined, day: number): WeekMenu {
  const next: WeekMenu = { ...menu };
  delete next[String(day)];
  return next;
}

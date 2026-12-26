import { DEFAULT_MEAL_SLOTS } from './dietLog';
import type { Exercise, Food, TrainingDay, WeekMenu } from './types';

/**
 * Koçun (yönetici panelinden) gönderdiği program ve diyet listesi. Sunucudan
 * gelen içerik kayda yazılmadan önce burada süzülür: bilinmeyen alan ve bozuk
 * değer uygulamaya girmez.
 */
export type Assignment = { id: number; kind: string; payload: unknown; note: string | null };

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {});
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const num = (v: unknown, max: number) =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max ? Math.round(v * 10) / 10 : 0;

export function readProgram(payload: unknown): TrainingDay[] | null {
  const days = list(payload)
    .slice(0, 14)
    .map((d, i): TrainingDay => {
      const o = obj(d);
      const exercises = list(o.exercises)
        .slice(0, 40)
        .map((x): Exercise => {
          const e = obj(x);
          const minutes = text(e.minutes, 10);
          const kcal = text(e.kcal, 10);
          return {
            name: text(e.name, 80),
            sets: text(e.sets, 40),
            rpe: text(e.rpe, 20),
            start: text(e.start, 40),
            note: text(e.note, 300),
            ...(minutes && { minutes }),
            ...(kcal && { kcal }),
          };
        })
        .filter((e) => e.name);
      return { day: text(o.day, 60) || `${i + 1}. gün`, exercises, cardio: text(o.cardio, 200) || null };
    })
    .filter((d) => d.exercises.length || d.cardio);
  return days.length ? days : null;
}

export function readMenu(payload: unknown): WeekMenu | null {
  const src = obj(payload);
  const menu: WeekMenu = {};
  for (let day = 0; day < 7; day++) {
    const meals = obj(src[String(day)]);
    for (const slot of DEFAULT_MEAL_SLOTS) {
      const items = list(meals[slot])
        .slice(0, 30)
        .map((x): Food => {
          const f = obj(x);
          const food: Food = { name: text(f.name, 120), kcal: num(f.kcal, 5000), p: num(f.p, 500), c: num(f.c, 1000), f: num(f.f, 500) };
          if (typeof f.fiber === 'number') food.fiber = num(f.fiber, 500);
          if (typeof f.sugar === 'number') food.sugar = num(f.sugar, 1000);
          if (typeof f.sodium === 'number') food.sodium = num(f.sodium, 50000);
          return food;
        })
        .filter((f) => f.name);
      if (items.length) (menu[String(day)] ??= {})[slot] = items;
    }
  }
  return Object.keys(menu).length ? menu : null;
}

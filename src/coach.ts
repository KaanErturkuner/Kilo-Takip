import { DEFAULT_MEAL_SLOTS } from './dietLog';
import type { Exercise, Food, Reminders, TimeOfDay, TrainingDay, WeekMenu } from './types';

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

export type CoachTargets = {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  waterGoalMl: number;
  targetWeight: number;
};

/** Hedefler. Beslenme kurallarına uygunluk ayrıca `targetsAllowed` ile denetlenir. */
export function readTargets(payload: unknown): CoachTargets | null {
  const o = obj(payload);
  const within = (v: unknown, min: number, max: number) =>
    typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : null;
  const kcal = within(o.kcal, 1, 10000);
  const protein = within(o.protein, 1, 1000);
  const carbs = within(o.carbs, 0, 2000);
  const fat = within(o.fat, 1, 1000);
  const waterGoalMl = within(o.waterGoalMl, 250, 10000);
  const targetWeight = within(o.targetWeight, 20.1, 400);
  if (kcal == null || protein == null || carbs == null || fat == null || waterGoalMl == null || targetWeight == null) {
    return null;
  }
  return {
    kcal: Math.round(kcal),
    protein: Math.round(protein),
    carbs: Math.round(carbs),
    fat: Math.round(fat),
    waterGoalMl: Math.round(waterGoalMl),
    targetWeight: Math.round(targetWeight * 10) / 10,
  };
}

/** Hedef kilo kurulumdaki kurallara uyuyor mu: 35–300 kg ve amacın yönünde. */
export function targetWeightAllowed(target: number, goal: string | undefined, kg: number | null): boolean {
  if (target < 35 || target > 300) return false;
  if (kg == null) return true;
  if (goal === 'lose') return target < kg;
  if (goal === 'gain' || goal === 'muscle') return target >= kg;
  return true;
}

/** Hatırlatmalar: gelen geçerli alanlar kişinin şu anki ayarının üstüne yazılır, gerisi kalır. */
export function readReminders(payload: unknown, current: Reminders): Reminders | null {
  const o = obj(payload);
  if (!['weight', 'water', 'measure', 'meals'].some((k) => k in o)) return null;
  const on = (v: unknown, cur: boolean) => (typeof v === 'boolean' ? v : cur);
  const int = (v: unknown, max: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max;
  const time = (v: unknown, cur: TimeOfDay): TimeOfDay => {
    const x = obj(v);
    return int(x.hour, 23) && int(x.minute, 59)
      ? { hour: x.hour, minute: x.minute }
      : { hour: cur.hour, minute: cur.minute };
  };
  const water = obj(o.water);
  const meals = obj(o.meals);
  const items = list(meals.items).map(obj);
  const hours = water.intervalHours;
  return {
    weight: { ...current.weight, ...time(o.weight, current.weight), enabled: on(obj(o.weight).enabled, current.weight.enabled) },
    water: {
      ...current.water,
      enabled: on(water.enabled, current.water.enabled),
      start: time(water.start, current.water.start),
      end: time(water.end, current.water.end),
      intervalHours: typeof hours === 'number' && hours >= 0.5 && hours <= 12 ? hours : current.water.intervalHours,
    },
    measure: { ...current.measure, ...time(o.measure, current.measure), enabled: on(obj(o.measure).enabled, current.measure.enabled) },
    meals: {
      ...current.meals,
      enabled: on(meals.enabled, current.meals.enabled),
      items: current.meals.items.map((m) => {
        const x = items.find((i) => i.key === m.key);
        return x ? { ...m, ...time(x, m), enabled: on(x.enabled, m.enabled) } : m;
      }),
    },
  };
}

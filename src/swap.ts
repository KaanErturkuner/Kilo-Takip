/**
 * Hareket değiştirme: aynı kası çalıştıran, kişinin yerine, seviyesine ve
 * sakatlık kısıtlarına uyan başka hareketler. Yeni antrenman kuralı üretilmez;
 * süzgeçler `exercises.ts`'ten, set/tekrar şeması `programGen.ts`'ten gelir.
 */

import {
  Caution,
  cautionAllowed,
  equipmentAllowed,
  exerciseByName,
  ExerciseDef,
  EXERCISES,
  Level,
  levelAllowed,
  needsGear,
  Place,
} from './exercises';
import { GoalKey } from './onboarding';
import { toExercise } from './programGen';
import { Exercise, TrainingDay } from './types';

const key = (name: string) => name.trim().toLocaleLowerCase('tr-TR');

/** Seviye bilinmiyorsa değiştirilen hareketin zorluğu aşılmaz. */
function levelOf(e: ExerciseDef): Level {
  return e.beginner ? 'beginner' : e.advanced ? 'advanced' : 'intermediate';
}

/** Yer kayıtlı değilse (eski programlar) programdaki hareketlerin ekipmanından çıkarılır. */
export function placeOf(program: TrainingDay[]): Place {
  const defs = program
    .flatMap((d) => d.exercises.map((e) => exerciseByName(e.name)))
    .filter((e): e is ExerciseDef => !!e && e.muscle !== 'cardio');
  if (!defs.length) return 'gym';
  return (['bodyweight', 'home'] as Place[]).find((p) => defs.every((e) => equipmentAllowed(e, p))) ?? 'gym';
}

export type SwapFilter = { place?: Place; level?: Level; cautions: Caution[] };

/** En benzer hareket önce: aynı tip (çok eklemli/izole), sonra aynı hareket kalıbı. */
export function alternativesFor(name: string, taken: string[], f: SwapFilter): ExerciseDef[] {
  const cur = exerciseByName(name);
  if (!cur || cur.muscle === 'cardio') return [];
  const blocked = new Set([name, ...taken].map(key));
  const place = f.place ?? 'gym';
  const score = (e: ExerciseDef) => (e.compound === cur.compound ? 0 : 2) + (e.pattern === cur.pattern ? 0 : 1);
  return EXERCISES.filter((e) => {
    // Aynı adın ikinci kaydı önerilmez: program satırı adıyla ilk kayda çözülür
    if (e.muscle !== cur.muscle || blocked.has(key(e.name)) || exerciseByName(e.name) !== e) return false;
    // Alet isteyen hareket, salon dışında yalnızca kişi zaten öyle bir hareket yapıyorsa önerilir
    if (place !== 'gym' && needsGear(e) && !needsGear(cur)) return false;
    if (!equipmentAllowed(e, place) || !levelAllowed(e, f.level ?? levelOf(cur))) return false;
    return cautionAllowed(e, f.cautions);
  }).sort((a, b) => score(a) - score(b));
}

/** Satırı yeni harekete çevirir. Tip aynıysa kişinin set/tekrar değerleri korunur. */
export function swapExercise(row: Exercise, next: ExerciseDef, goal: GoalKey, level?: Level): Exercise {
  const cur = exerciseByName(row.name);
  const fresh = toExercise(next, goal, level ?? (cur ? levelOf(cur) : 'beginner'));
  return cur?.compound === next.compound ? { ...fresh, sets: row.sets, rpe: row.rpe } : fresh;
}

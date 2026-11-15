/**
 * Öneri programlar: pilates (aletsiz / aletli) ve kalistenik. Kişi bir öneri seçer,
 * zorluğu kendisi belirler. Program `programGen` üzerinden kurulur; burada yeni bir
 * antrenman kuralı üretilmez.
 */

import { Caution, EXERCISES, ExerciseDef, Level, Place } from './exercises';
import { GoalKey } from './onboarding';
import { PILATES_MAT, PILATES_REFORMER } from './pilates';
import { DisciplineKey, generateDisciplineProgram } from './programGen';
import { TrainingDay } from './types';

export type Discipline = 'pilates' | 'calisthenics';

export type Preset = {
  key: DisciplineKey;
  discipline: Discipline;
  days: number;
  place: Place;
};

/** Öneriler; ekrandaki seçim sırası bu sıradır. */
export const PRESETS: Preset[] = [
  { key: 'pilatesMat', discipline: 'pilates', days: 3, place: 'bodyweight' },
  { key: 'pilatesReformer', discipline: 'pilates', days: 3, place: 'gym' },
  { key: 'calisthenicsFull', discipline: 'calisthenics', days: 3, place: 'bodyweight' },
  { key: 'calisthenicsSplit', discipline: 'calisthenics', days: 3, place: 'bodyweight' },
];

export function presetsFor(d: Discipline): Preset[] {
  return PRESETS.filter((p) => p.discipline === d);
}

/** Pilates için pilates hareketleri; kalistenik için vücut ağırlığı hareketleri. */
function poolFor(key: DisciplineKey): ExerciseDef[] {
  if (key === 'pilatesMat') return PILATES_MAT;
  if (key === 'pilatesReformer') return [...PILATES_MAT, ...PILATES_REFORMER];
  return EXERCISES.filter((e) => e.equipment === 'bodyweight' && e.muscle !== 'cardio');
}

/** Öneriyi seçilen zorlukla kurar. Boş dönerse ekran "plan çıkmadı" der. */
export function buildPreset(
  p: Preset,
  level: Level,
  goal: GoalKey,
  cautions: Caution[]
): { program: TrainingDay[]; notes: string[] } {
  const program = generateDisciplineProgram({
    key: p.key,
    daysPerWeek: p.days,
    pool: poolFor(p.key),
    level,
    goal,
    cautions,
  });
  return { program, notes: [] };
}

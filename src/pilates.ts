/**
 * Pilates hareketleri. Ana havuzda değil: yalnızca pilates önerilerinde kullanılır,
 * böylece salon programlarının hareket seçimi değişmez.
 *
 * `MAT` aletsiz (mat), `REFORMER` aletlidir (reformer makinesi, yalnızca salonda).
 * Set/tekrar şeması programGen'deki ortak kuraldan gelir.
 */

import type { ExerciseDef } from './exercises';

export const PILATES_MAT: ExerciseDef[] = [
  { id: 'pl_hundred', name: 'Hundred', muscle: 'core', equipment: 'bodyweight', pattern: 'core', compound: false, beginner: true },
  { id: 'pl_rollup', name: 'Roll Up', muscle: 'core', equipment: 'bodyweight', pattern: 'core', compound: false, beginner: true },
  { id: 'pl_singleleg', name: 'Tek Bacak Germe', muscle: 'core', equipment: 'bodyweight', pattern: 'core', compound: false, beginner: true },
  { id: 'pl_doubleleg', name: 'Çift Bacak Germe', muscle: 'core', equipment: 'bodyweight', pattern: 'core', compound: false, beginner: true },
  { id: 'pl_criss', name: 'Çapraz Crunch (Criss Cross)', muscle: 'core', equipment: 'bodyweight', pattern: 'core', compound: false, beginner: true },
  { id: 'pl_legcircle', name: 'Bacak Çemberi', muscle: 'core', equipment: 'bodyweight', pattern: 'core', compound: false, beginner: true },
  { id: 'pl_spine', name: 'Omurga Germe', muscle: 'core', equipment: 'bodyweight', pattern: 'core', compound: false, beginner: true },
  { id: 'pl_saw', name: 'Testere', muscle: 'core', equipment: 'bodyweight', pattern: 'core', compound: false, beginner: true },
  { id: 'pl_bridge', name: 'Pilates Köprü', muscle: 'glute', equipment: 'bodyweight', pattern: 'hinge', compound: false, beginner: true },
  { id: 'pl_sidekick', name: 'Yan Tekme', muscle: 'glute', equipment: 'bodyweight', pattern: 'hinge', compound: false, beginner: true },
  { id: 'pl_swan', name: 'Kuğu', muscle: 'back', equipment: 'bodyweight', pattern: 'hinge', compound: false, beginner: false, stress: ['lowBack'] },
  { id: 'pl_teaser', name: 'Teaser', muscle: 'core', equipment: 'bodyweight', pattern: 'core', compound: false, beginner: false, advanced: true, stress: ['lowBack'] },
  { id: 'pl_rollover', name: 'Roll Over', muscle: 'core', equipment: 'bodyweight', pattern: 'core', compound: false, beginner: false, advanced: true, stress: ['lowBack'] },
];

export const PILATES_REFORMER: ExerciseDef[] = [
  { id: 'rf_footwork', name: 'Ayak İşi (Footwork)', muscle: 'quad', equipment: 'machine', pattern: 'squat', compound: true, beginner: true },
  { id: 'rf_legpress', name: 'Bacak İtme (Leg Press)', muscle: 'quad', equipment: 'machine', pattern: 'squat', compound: true, beginner: true },
  { id: 'rf_rowing', name: 'Kürek (Rowing)', muscle: 'back', equipment: 'machine', pattern: 'pull', compound: true, beginner: true },
  { id: 'rf_bridge', name: 'Reformer Köprü', muscle: 'glute', equipment: 'machine', pattern: 'hinge', compound: true, beginner: true },
  { id: 'rf_longstretch', name: 'Uzun Germe (Long Stretch)', muscle: 'core', equipment: 'machine', pattern: 'core', compound: true, beginner: false },
  { id: 'rf_shortbox', name: 'Kısa Kutu (Short Box)', muscle: 'core', equipment: 'machine', pattern: 'core', compound: false, beginner: false, advanced: true },
];

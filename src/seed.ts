import { BodyAnalysis, DietProgram, WeightEntry } from './types';

/**
 * İlk açılışta yüklenen veriler.
 * Kaynak: "beslenme programı 15.10.2026.pdf" ve "Vücut Analizi 15.10.2026.pdf"
 * (Uzm. Dyt. Banu Doğanlar / Medical Park TEM Hastanesi, TANITA Perfecto).
 */

/** Eski diyetisyen programı kaldırıldı (25.10.2026); menü artık plan.ts'den gelir. */
export const SEED_DIET: DietProgram | null = null;

export const SEED_ANALYSES: BodyAnalysis[] = [
  {
    id: 'a-2026-08-29',
    date: '2026-08-29',
    time: '12:30',
    weight: 112.4,
    water: 50.92,
    fat: 40.58,
    fatFreeMass: 71.82,
    height: 181,
  },
  {
    id: 'a-2026-09-07',
    date: '2026-09-07',
    time: '10:34',
    weight: 111.4,
    water: 50.35,
    fat: 40.44,
    fatFreeMass: 70.96,
    height: 181,
  },
  {
    id: 'a-2026-09-21',
    date: '2026-09-21',
    time: '15:17',
    weight: 112.6,
    water: 51.12,
    fat: 40.31,
    fatFreeMass: 72.29,
    height: 181,
  },
  {
    id: 'a-2026-09-28',
    date: '2026-09-28',
    time: '11:06',
    weight: 110.4,
    water: 49.9,
    fat: 39.85,
    fatFreeMass: 70.55,
    height: 181,
  },
  {
    id: 'a-2026-10-06',
    date: '2026-10-06',
    time: '09:35',
    weight: 110.2,
    water: 49.48,
    fat: 39.45,
    fatFreeMass: 70.75,
    height: 181,
  },
  {
    id: 'a-2026-10-15',
    date: '2026-10-15',
    time: '15:00',
    weight: 110.3,
    height: 181,
    bmi: 33.7,
    idealWeight: 70.44,
    fatFreeMass: 70.26,
    fatFreePct: 63.7,
    muscle: 66.8,
    musclePct: 60.56,
    fat: 40.04,
    fatPct: 36.3,
    water: 49.97,
    waterPct: 45.3,
    protein: 15.17,
    proteinPct: 13.75,
    mineral: 5.13,
    mineralPct: 4.65,
    icw: 30.0,
    ecw: 20.0,
    metabolicAge: 32,
    bmr: 2191,
    bodyDensity: 1.0144,
    obesityDegree: 56.59,
    visceralFat: 13.5,
    softLeanMass: 65.14,
    skeletalMuscle: 39.77,
    organMuscle: 23.71,
    fitScore: 34,
    hr: 97,
    bmrPerWeight: 20,
    waist: 126,
    waistHip: 1,
    waistHeight: 0.7,
    segments: {
      rightLeg: { fatPct: 37.5, fat: 6.95, muscle: 11.0 },
      leftLeg: { fatPct: 35.2, fat: 6.55, muscle: 11.45 },
      rightArm: { fatPct: 38.1, fat: 2.43, muscle: 3.75 },
      leftArm: { fatPct: 40.7, fat: 2.64, muscle: 3.65 },
      trunk: { fatPct: 35.6, fat: 21.5, muscle: 36.95 },
    },
  },
];

/** Analiz ölçümleri grafiğe başlangıç verisi olarak da işlenir. */
export const SEED_WEIGHTS: WeightEntry[] = SEED_ANALYSES.map((a) => ({
  date: a.date,
  kg: a.weight as number,
  note: 'Vücut analizi ölçümü',
}));

/** Kaan'ın bildirdiği aktif kilo. */
export const SEED_ACTIVE_WEIGHT: WeightEntry = { date: '2026-10-25', kg: 113, note: 'Aktif kilo (program başlangıcı)' };

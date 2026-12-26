import { KEYS, load, save } from './storage';

/** Kişinin tartarak doğruladığı tek öğün: modelin tahmini ve gerçek kalori. */
export type PhotoCheck = { est: number; act: number };

const MAX_CHECKS = 50;

export const loadPhotoChecks = () => load<PhotoCheck[]>(KEYS.photoChecks, []);

export async function addPhotoCheck(check: PhotoCheck): Promise<PhotoCheck[]> {
  const next = [...(await loadPhotoChecks()), check].slice(-MAX_CHECKS);
  await save(KEYS.photoChecks, next);
  return next;
}

/** Ortalama mutlak sapma ve yönlü sapma (yüzde; artı = fazla tahmin). Ölçüm yoksa null. */
export function photoAccuracy(checks: PhotoCheck[]): { n: number; off: number; bias: number } | null {
  const xs = checks.filter((c) => c.act > 0).map((c) => ((c.est - c.act) / c.act) * 100);
  if (!xs.length) return null;
  const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  return { n: xs.length, off: Math.round(mean(xs.map(Math.abs))), bias: Math.round(mean(xs)) };
}

/**
 * Kalori ile makrolar birbirini tutuyor mu: protein×4 + karb.×4 + yağ×9,
 * beyan edilen kalorinin ±%15'i içinde olmalı (knowledge/beslenme.md §8).
 */
export function energyConsistent(v: { kcal: number; p: number; c: number; f: number }): boolean {
  if (v.kcal <= 0) return true;
  return Math.abs(v.p * 4 + v.c * 4 + v.f * 9 - v.kcal) <= v.kcal * 0.15;
}

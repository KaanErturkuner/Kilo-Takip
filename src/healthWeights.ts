import type { WeightEntry } from './types';
import { toKey } from './utils';

/** Sağlık deposundan okunan tek tartı. */
export type WeightSample = { at: Date; kg: number };

/** Her günün son tartısı, uygulamadaki tek ondalıkla. Aralık dışı değerler atılır (elle girişle aynı sınır). */
export function dailyWeights(samples: WeightSample[]): WeightEntry[] {
  const byDay = new Map<string, WeightSample>();
  for (const x of samples) {
    if (!Number.isFinite(x.kg) || x.kg <= 20 || x.kg > 400) continue;
    const day = toKey(x.at);
    const cur = byDay.get(day);
    if (!cur || x.at >= cur.at) byDay.set(day, x);
  }
  return [...byDay.entries()]
    .map(([date, x]) => ({ date, kg: Math.round(x.kg * 10) / 10, source: 'health' as const }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Kaydedilecek tartılar. Elle girilen gün hiç değişmez; kişinin sildiği
 * gün (`skipped`) geri getirilmez.
 */
export function newHealthWeights(weights: WeightEntry[], incoming: WeightEntry[], skipped: string[]): WeightEntry[] {
  const current = new Map(weights.map((w) => [w.date, w]));
  return incoming.filter((x) => {
    const cur = current.get(x.date);
    if (!cur) return !skipped.includes(x.date);
    return cur.source === 'health' && cur.kg !== x.kg;
  });
}

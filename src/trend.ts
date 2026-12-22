/**
 * Kilo trendi. Saf fonksiyonlar — React yok, durum yok, test edilebilir.
 *
 * Günlük tartı su, tuz ve bağırsak içeriğiyle 1–2 kg oynar. Trend bu gürültüyü
 * üstel ağırlıklı hareketli ortalamayla (EWMA) süzer: her yeni tartı trendi
 * aradaki farkın yalnızca bir kısmı kadar çeker.
 *
 *     trend_bugün = trend_dün + a × (tartı − trend_dün)
 *     a = 1 − (1 − α)^gün        (α = 0,1; araya boş gün girince a büyür)
 *
 * α = 0,1 yaygın kullanılan değerdir (Hacker's Diet, Happy Scale ve benzeri
 * uygulamalar aynı yaklaşımı kullanır). Bu bir gösterim yumuşatmasıdır,
 * beslenme kararı değildir; kalori hedefini değiştirmez.
 *
 * Bütün ekranlar (Bugün, Grafik, Kilo) trendi buradan okur ki aynı gün iki
 * ekranda farklı sayı görünmesin.
 */

import type { WeightEntry } from './types';

export const TREND_ALPHA = 0.1;
/** Haftalık hızın hesaplandığı pencere (gün). */
export const RATE_WINDOW_DAYS = 21;
/** Hız için en az bu kadar günlük bir aralık gerekir. */
const MIN_SPAN_DAYS = 7;

export type TrendPoint = { date: string; kg: number; trend: number };

const DAY_MS = 86_400_000;
const dayIndex = (key: string) => Math.round(Date.parse(`${key}T00:00:00Z`) / DAY_MS);

/** Tarih sırasına göre trend serisi; aynı güne iki kayıt varsa sonuncusu geçerli. */
export function trendSeries(weights: WeightEntry[], alpha = TREND_ALPHA): TrendPoint[] {
  const byDate = new Map<string, number>();
  for (const w of weights) if (Number.isFinite(w.kg) && w.kg > 0) byDate.set(w.date, w.kg);
  const dates = [...byDate.keys()].sort();
  const out: TrendPoint[] = [];
  let prev: { day: number; trend: number } | null = null;
  for (const date of dates) {
    const kg = byDate.get(date)!;
    const day = dayIndex(date);
    let trend: number;
    if (!prev) trend = kg;
    else {
      const gap = Math.max(1, day - prev.day);
      const a = 1 - Math.pow(1 - alpha, gap);
      trend = prev.trend + a * (kg - prev.trend);
    }
    out.push({ date, kg, trend: Math.round(trend * 100) / 100 });
    prev = { day, trend };
  }
  return out;
}

/** Verilen güne kadarki son trend değeri (yoksa null). */
export function trendAt(series: TrendPoint[], date: string): number | null {
  let v: number | null = null;
  for (const p of series) {
    if (p.date > date) break;
    v = p.trend;
  }
  return v;
}

/**
 * Haftalık değişim hızı (kg/hafta): son `RATE_WINDOW_DAYS` gündeki trend
 * noktalarına en küçük kareler doğrusu. Veri yetersizse null.
 */
export function weeklyRate(series: TrendPoint[], today: string, windowDays = RATE_WINDOW_DAYS): number | null {
  const end = dayIndex(today);
  const pts = series
    .map((p) => ({ x: dayIndex(p.date), y: p.trend }))
    .filter((p) => p.x <= end && p.x > end - windowDays);
  if (pts.length < 3) return null;
  if (pts[pts.length - 1].x - pts[0].x < MIN_SPAN_DAYS) return null;
  const n = pts.length;
  const mx = pts.reduce((s, p) => s + p.x, 0) / n;
  const my = pts.reduce((s, p) => s + p.y, 0) / n;
  let num = 0;
  let den = 0;
  for (const p of pts) {
    num += (p.x - mx) * (p.y - my);
    den += (p.x - mx) ** 2;
  }
  if (den === 0) return null;
  return Math.round((num / den) * 7 * 100) / 100;
}

/**
 * Bu hızla hedefe ulaşılacak tahmini gün ('YYYY-MM-DD'). Hız hedefe doğru
 * değilse, çok yavaşsa (haftada 0,05 kg'dan az) ya da iki yıldan uzaksa null.
 */
export function goalEta(current: number, target: number, ratePerWeek: number | null, today: string): string | null {
  if (ratePerWeek == null || !target) return null;
  const diff = target - current;
  if (Math.abs(diff) < 0.05) return today;
  if (Math.abs(ratePerWeek) < 0.05 || Math.sign(diff) !== Math.sign(ratePerWeek)) return null;
  const days = Math.ceil((diff / ratePerWeek) * 7);
  if (days > 730) return null;
  const d = new Date(Date.parse(`${today}T00:00:00Z`) + days * DAY_MS);
  return d.toISOString().slice(0, 10);
}

/** Kullanıcının en son tartıdaki kilosu (kg). Tartı yoksa null. */
export function lastWeightKg(weights: WeightEntry[]): number | null {
  if (weights.length === 0) return null;
  const last = [...weights].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  return last ? last.kg : null;
}

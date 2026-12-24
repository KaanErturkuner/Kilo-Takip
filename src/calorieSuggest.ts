/**
 * Uyarlanabilir kalori önerisi (saf hesap). Son 14 günün ortalama alımı ile
 * kilo trendinin haftalık hızından günlük harcamayı tahmin eder ve hedef için
 * bir öneri üretir. Hedefi kendisi değiştirmez; uygulama kullanıcı onayıyla olur.
 *
 * Formül (onay bekliyor, docs/revizyon/onay-bekleyenler.md):
 *   harcama = ortalama alım − (haftalık trend değişimi × KCAL_PER_KG ÷ 7)
 *   önerilen hedef = harcama + (hedef yönü × KCAL_PER_KG ÷ 7)
 * Hedef yönü: hedefin üstündeysen haftada en fazla 0,5 kg verme, altındaysan
 * 0,25 kg alma; hedefe yakınsan 0. Alt sınır MIN_TARGET_KCAL.
 */
import { sumItems } from './dietLog';
import { weeklyRate, TrendPoint } from './trend';
import { DietDay } from './types';

/** Varsayılan değer; onaylı değil, kullanıcı kararı bekleniyor. */
export const KCAL_PER_KG = 7700;
export const WINDOW_DAYS = 14;
export const MIN_LOGGED_DAYS = 10;
export const MIN_TARGET_KCAL = 1200;

export type CalorieSuggestion = {
  loggedDays: number;
  avgIntake: number;
  weeklyKg: number;
  expenditure: number;
  suggestedTarget: number;
};

/** 'YYYY-MM-DD' tarihinden n gün geri (yerel saat). */
function shiftDate(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const dt = new Date(y, m - 1, d - days);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
}

export function calorieSuggestion(
  series: TrendPoint[],
  diet: DietDay[],
  today: string,
  currentKg: number | null,
  goalKg: number | null
): CalorieSuggestion | null {
  const byDate = new Map(diet.map((d) => [d.date, d]));
  const kcals: number[] = [];
  // Bugün yarım olabilir, ortalamayı düşürmesin: dünden geriye sayılır
  for (let i = 1; i <= WINDOW_DAYS; i++) {
    const day = byDate.get(shiftDate(today, i));
    if (!day) continue;
    const kcal = sumItems(day.meals.flatMap((m) => m.items ?? [])).kcal;
    if (kcal > 0) kcals.push(kcal);
  }
  if (kcals.length < MIN_LOGGED_DAYS) return null;

  const weeklyKg = weeklyRate(series, today);
  if (weeklyKg == null) return null;

  const avgIntake = kcals.reduce((a, b) => a + b, 0) / kcals.length;
  const perDay = (KCAL_PER_KG / 7);
  const expenditure = avgIntake - weeklyKg * perDay;

  let direction = 0;
  if (currentKg != null && goalKg != null) {
    const diff = currentKg - goalKg;
    if (diff >= 1) direction = -0.5;
    else if (diff > 0.05) direction = -0.25;
    else if (diff < -0.05) direction = 0.25;
  }
  const suggestedTarget = Math.max(MIN_TARGET_KCAL, Math.round(expenditure + direction * perDay));

  return {
    loggedDays: kcals.length,
    avgIntake: Math.round(avgIntake),
    weeklyKg,
    expenditure: Math.round(expenditure),
    suggestedTarget,
  };
}

import { formatNumber, getLang, getLocale, t } from './i18n';
import { WaterEntry } from './types';
import { addDays, formatLong, fromKey, monthLabel, toKey, weekStart, WEEKDAYS_SHORT } from './utils';

/**
 * Hazır miktar seçenekleri — sonuncusu kendi değerini açar.
 * Simgeler burada değil: miktarı WaterScreen vektörel çizime çeviriyor.
 * Etiket modül düzeyinde çevrilmez; gösterirken `t(p.labelKey)`.
 */
export const WATER_PRESETS = [
  { ml: 200, labelKey: 'water.preset.ml200' },
  { ml: 500, labelKey: 'water.preset.ml500' },
  { ml: 1000, labelKey: 'water.preset.ml1000' },
];

/** Günlük hedef için hazır seçenekler. */
export const GOAL_PRESETS = [2000, 3000, 4000, 5000];

export const WATER_GOAL_MIN = 500;
export const WATER_GOAL_MAX = 8000;

export type BottleKind = 'pet' | 'glass' | 'carboy';

/**
 * Hedefe göre kap: 2 litreye kadar pet şişe (500 ml bölmeler),
 * 4 litreye kadar büyük cam şişe (750 ml), üstü damacana (1000 ml).
 */
export function bottleFor(goalMl: number): { kind: BottleKind; step: number; label: string } {
  if (goalMl <= 2000) return { kind: 'pet', step: 500, label: t('water.bottle.pet') };
  if (goalMl <= 4000) return { kind: 'glass', step: 750, label: t('water.bottle.glass') };
  return { kind: 'carboy', step: 1000, label: t('water.bottle.carboy') };
}

/** Miktar etiketi: "750 ml", "1,5 L" — ondalık ayırıcı dile göre. */
export function mlLabel(ml: number): string {
  if (ml >= 1000) {
    return `${formatNumber(ml / 1000, 1)} L`;
  }
  return `${Math.round(ml)} ml`;
}

/*
 * Tarih etiketleri. Türkçede `utils` içindeki mevcut biçimler aynen
 * kullanılır (Türkçe kullanıcı fark görmesin); diğer dillerde `Intl`.
 */

/** "4 Kasım 2026, Çarşamba" / "Wednesday, November 4, 2026". */
export function longDateLabel(key: string): string {
  if (getLang() === 'tr') return formatLong(key);
  try {
    return new Intl.DateTimeFormat(getLocale(), {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(fromKey(key));
  } catch {
    return formatLong(key);
  }
}

/** Takvim başlığı: "Kasım 2026" / "November 2026". */
export function monthTitle(year: number, month: number): string {
  if (getLang() === 'tr') return monthLabel(year, month);
  try {
    return new Intl.DateTimeFormat(getLocale(), { month: 'long', year: 'numeric' }).format(
      new Date(year, month, 1)
    );
  } catch {
    return monthLabel(year, month);
  }
}

/** Pazartesiden başlayan kısa gün adları — her çağrıda geçerli dille. */
export function weekdayShortLabels(): string[] {
  if (getLang() === 'tr') return WEEKDAYS_SHORT;
  try {
    const fmt = new Intl.DateTimeFormat(getLocale(), { weekday: 'short' });
    // 5 Ocak 2026 bir pazartesi
    return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(2026, 0, 5 + i)));
  } catch {
    return WEEKDAYS_SHORT;
  }
}

export function totalFor(entries: WaterEntry[], date: string): number {
  return entries.reduce((t, e) => (e.date === date ? t + e.ml : t), 0);
}

export type DayStat = {
  date: string;
  total: number;
  goal: number;
  reached: boolean;
};

/** İçinde bulunulan haftanın (Pzt→Paz) günlük toplamları. */
export function weekStats(entries: WaterEntry[], today: string, goal: number): DayStat[] {
  const start = weekStart(today);
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(start, i);
    const total = totalFor(entries, date);
    return { date, total, goal, reached: total >= goal };
  });
}

/** Son N günün istatistiği (bugün dahil, eskiden yeniye). */
export function lastDays(entries: WaterEntry[], today: string, goal: number, n: number): DayStat[] {
  return Array.from({ length: n }, (_, i) => {
    const date = addDays(today, -(n - 1 - i));
    const total = totalFor(entries, date);
    return { date, total, goal, reached: total >= goal };
  });
}

/** Bir ayın günlük toplamları — 'YYYY-MM' önekine göre. */
export function monthStats(
  entries: WaterEntry[],
  year: number,
  month: number,
  goal: number
): { byDate: Record<string, DayStat>; reached: number; days: number; average: number } {
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const byDate: Record<string, DayStat> = {};
  let sum = 0;
  let days = 0;
  let reached = 0;

  for (const e of entries) {
    if (!e.date.startsWith(prefix)) continue;
    if (!byDate[e.date]) byDate[e.date] = { date: e.date, total: 0, goal, reached: false };
    byDate[e.date].total += e.ml;
  }
  for (const d of Object.values(byDate)) {
    d.reached = d.total >= goal;
    sum += d.total;
    days += 1;
    if (d.reached) reached += 1;
  }
  return { byDate, reached, days, average: days ? sum / days : 0 };
}

/** Bugünün son su girişi (saat sırasına göre). */
export function lastEntryToday(entries: WaterEntry[], today: string): WaterEntry | undefined {
  const list = entries.filter((e) => e.date === today).sort((a, b) => a.at.localeCompare(b.at));
  return list[list.length - 1];
}

/** Hedefe ulaşılan gün sayısı — ardışık seri (bugünden geriye). */
export function goalStreak(entries: WaterEntry[], today: string, goal: number): number {
  let streak = 0;
  let cur = totalFor(entries, today) >= goal ? today : addDays(today, -1);
  while (totalFor(entries, cur) >= goal) {
    streak++;
    cur = addDays(cur, -1);
  }
  return streak;
}

export function nowHm(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function todayKeyLocal(): string {
  return toKey(new Date());
}

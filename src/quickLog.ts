/**
 * Hızlı kayıt yardımcıları: son kullanılanlar, favoriler, önceki öğünü
 * kopyalama ve yalnız kaloriyle hızlı ekleme. Saf fonksiyonlar — veri
 * kaydın kendisinden (`DietDay[]`) türetilir, ayrı bir depo tutulmaz.
 *
 * Neden: kalori takibini bırakmanın en sık nedeni kaydın uzun sürmesi.
 * Sık yenen bir besin, besin seçiciyi açtıktan sonra iki dokunuşta
 * eklenebilmeli (son kullanılanlar → Ekle).
 */

import { mealKeyOf } from './dietLog';
import { poolFoodByName } from './foods';
import { parsePortion } from './portion';
import { DietDay, Food } from './types';

/** Son kullanılan bir besin: havuz adı, son miktarı ve son satırın kendisi. */
export type RecentFood = {
  /** Miktarsız ad ("Tavuk göğsü (ızgara)"); favori ve tekrar ekleme anahtarı. */
  base: string;
  /** Son eklenen miktar; satır miktarsızsa null. */
  amount: number | null;
  unit: 'g' | 'ml' | 'adet' | null;
  /** Son eklenen satır — havuzda bulunmayan besinler bu satırla aynen eklenir. */
  last: Food;
  /** Kaç farklı günde eklendi (sıralama için). */
  days: number;
};

/** Hızlı ekleme satırlarının adı. Kayıtta Türkçe kalır, ekranda çevrilir. */
export const QUICK_ADD_NAME = 'Hızlı ekleme';

/** Satırın miktarsız adı. */
export function baseName(food: Food): string {
  return parsePortion(food.name)?.base ?? food.name;
}

/**
 * Son kullanılan besinler, en yeniden eskiye. Aynı besin bir kez listelenir
 * (son miktarıyla). Hızlı ekleme satırları listelenmez.
 */
export function recentFoods(logs: DietDay[], limit = 8, today?: string): RecentFood[] {
  const seen = new Map<string, RecentFood>();
  const dayCount = new Map<string, Set<string>>();
  const days = [...logs]
    .filter((d) => !today || d.date <= today)
    .sort((a, b) => b.date.localeCompare(a.date));
  for (const day of days) {
    // Gün içinde son eklenen önce gelsin diye öğünler ve besinler ters sırada
    for (const meal of [...day.meals].reverse()) {
      for (const it of [...(meal.items ?? [])].reverse()) {
        if (it.name.startsWith(QUICK_ADD_NAME)) continue;
        const p = parsePortion(it.name);
        const base = p?.base ?? it.name;
        const key = base.toLocaleLowerCase('tr-TR');
        if (!dayCount.has(key)) dayCount.set(key, new Set());
        dayCount.get(key)!.add(day.date);
        if (!seen.has(key)) {
          seen.set(key, { base, amount: p?.amount ?? null, unit: p?.unit ?? null, last: it, days: 0 });
        }
      }
    }
  }
  return [...seen.entries()]
    .map(([key, r]) => ({ ...r, days: dayCount.get(key)?.size ?? 1 }))
    .slice(0, limit);
}

/**
 * Bir öğünün aynı adlı en son dolu kaydı (verilen günden önce). "Dünkü
 * kahvaltıyı kopyala" bununla çalışır; öğün adları farklı yazılmış olsa da
 * (Kahvaltı / Sabah kahvaltısı) aynı öğün anahtarına düşenler eşleşir.
 */
export function previousMeal(
  logs: DietDay[],
  date: string,
  mealName: string
): { date: string; items: Food[] } | null {
  const key = mealKeyOf(mealName);
  const earlier = logs.filter((d) => d.date < date).sort((a, b) => b.date.localeCompare(a.date));
  for (const day of earlier) {
    const exact = day.meals.find((m) => m.meal === mealName && m.items?.length);
    const same = exact ?? day.meals.find((m) => mealKeyOf(m.meal) === key && m.items?.length);
    if (same?.items?.length) return { date: day.date, items: same.items };
  }
  return null;
}

/** Yalnız kalori (ve isterse protein) girilen satır. */
export function quickAddFood(kcal: number, protein?: number | null): Food {
  const p = protein != null && protein > 0 ? Math.round(protein * 10) / 10 : 0;
  return { name: QUICK_ADD_NAME, kcal: Math.round(kcal), p, c: 0, f: 0 };
}

/** Favori listesinde var mı (büyük/küçük harf duyarsız). */
export function isFavorite(favorites: string[] | undefined, base: string): boolean {
  const k = base.toLocaleLowerCase('tr-TR');
  return (favorites ?? []).some((f) => f.toLocaleLowerCase('tr-TR') === k);
}

/** Favoriyi açar/kapatır; yeni listeyi döndürür (en yeni başta, en fazla 30). */
export function toggleFavorite(favorites: string[] | undefined, base: string): string[] {
  const list = favorites ?? [];
  if (isFavorite(list, base)) {
    const k = base.toLocaleLowerCase('tr-TR');
    return list.filter((f) => f.toLocaleLowerCase('tr-TR') !== k);
  }
  return [base, ...list].slice(0, 30);
}

/** Havuzdaki besin mi — öyleyse miktar adımı havuz değerleriyle açılır. */
export function isPoolFood(base: string): boolean {
  return poolFoodByName(base) != null;
}

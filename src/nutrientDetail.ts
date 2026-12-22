/**
 * Besinin ek değerleri (lif, şeker, sodyum). Kaynak: USDA FoodData Central,
 * `fdcNutrients.ts` içinde 100 g başına. Havuzda karşılığı olmayan besin için
 * null döner. Kalori/makrolar bu modülde değildir; onlar `foods.ts`'de kalır.
 */
import { FDC_NUTRIENTS } from './fdcNutrients';
import { poolFoodByName } from './foods';
import { parsePortion } from './portion';

export type ExtraNutrients = {
  fiber: number | null;
  sugar: number | null;
  /** Miligram. */
  sodiumMg: number | null;
  /** Gramla miktar yazılıysa o miktara göre ölçeklenmiş; değilse 100 g başına. */
  scaledToGrams: number | null;
};

/** Öğün satırının adından (miktarlı ya da miktarsız) ek değerleri çıkarır. */
export function extraNutrients(foodName: string): ExtraNutrients | null {
  const portion = parsePortion(foodName);
  const base = portion?.base ?? foodName;
  const pool = poolFoodByName(base);
  const src = pool ? FDC_NUTRIENTS[pool.id] : undefined;
  if (!src) return null;

  const grams = portion?.unit === 'g' ? portion.amount : null;
  const k = grams != null ? grams / 100 : 1;
  const r = (n: number | null | undefined) => (n == null ? null : Math.round(n * k * 10) / 10);
  return {
    fiber: r(src.fiber),
    sugar: r(src.sugar),
    sodiumMg: r(src.sodium),
    scaledToGrams: grams,
  };
}

/** Ev ölçüleri (yemek kaşığı, dilim vb.) — gram karşılığıyla. Yoksa boş liste. */
export function householdPortions(foodName: string): { unit: string; amount: number; grams: number }[] {
  const portion = parsePortion(foodName);
  const pool = poolFoodByName(portion?.base ?? foodName);
  return (pool && FDC_NUTRIENTS[pool.id]?.portions) || [];
}

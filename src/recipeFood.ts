import { sumItems } from './dietLog';
import { Food, Recipe } from './types';

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Tarifin bir porsiyonu: toplam, porsiyon sayısına bölünür. */
export function perPortion(items: Food[], portions: number) {
  const t = sumItems(items);
  const n = Math.max(1, portions);
  return {
    kcal: Math.round(t.kcal / n),
    p: round1(t.p / n),
    c: round1(t.c / n),
    f: round1(t.f / n),
  };
}

/**
 * Öğüne eklenecek tek kalem. Ad "1 adet" ile biter: böylece öğün satırındaki
 * miktar düzenlenince (ör. 2 porsiyon) değerler aynı mantıkla ölçeklenir.
 * "adet" kayıttaki birim anahtarıdır (portion.ts); dilden bağımsız kalır.
 */
export function portionFood(recipe: Recipe): Food {
  return { name: `${recipe.name} 1 adet`, ...perPortion(recipe.items, recipe.portions) };
}

/**
 * Alışveriş listesi: kişinin kendi tarifleri ve elle eklediği maddeler.
 * Hazır bir menüden üretilmez; liste yalnızca kişinin oluşturduklarından gelir.
 */

import { parsePortion } from './portion';
import { Recipe } from './types';

export type RecipeLine = {
  /** Kayıtta kararlı kimlik; işaretli durumu bu anahtarla tutulur. */
  id: string;
  name: string;
  /** "170 g" gibi toplam miktar; miktarsız malzemede boş. */
  amount: string;
  /** Malzemenin geçtiği tariflerin adları. */
  sources: string[];
};

const key = (s: string) => s.toLocaleLowerCase('tr-TR');
const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Tüm tariflerdeki malzemeleri birleştirir. Aynı malzeme (ad + birim) farklı
 * tariflerde geçiyorsa miktarları toplanır. Miktarı olmayan satırlar ada
 * göre birleşir ve yalnızca adıyla görünür.
 */
export function recipeShoppingLines(recipes: Recipe[]): RecipeLine[] {
  const acc = new Map<string, { name: string; unit: string; amount: number; sources: Set<string> }>();
  for (const r of recipes) {
    for (const it of r.items) {
      const p = parsePortion(it.name);
      const base = p ? p.base : it.name.trim();
      const unit = p ? p.unit : '';
      const k = `${key(base)}|${unit}`;
      const cur = acc.get(k) ?? { name: base, unit, amount: 0, sources: new Set<string>() };
      cur.amount += p ? p.amount : 0;
      cur.sources.add(r.name);
      acc.set(k, cur);
    }
  }

  return [...acc.entries()]
    .map(([k, v]) => ({
      id: `rec:${k}`,
      name: v.name,
      amount: v.unit ? `${v.unit === 'adet' ? round1(v.amount) : Math.round(v.amount)} ${v.unit}` : '',
      sources: [...v.sources],
    }))
    .sort((a, b) => key(a.name).localeCompare(key(b.name), 'tr-TR'));
}

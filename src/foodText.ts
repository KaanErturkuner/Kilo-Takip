/**
 * Doğal dilde besin kaydı: "150 g tavuk, 1 yumurta" → öğüne eklenecek besinler.
 *
 * Yalnızca besin havuzundaki (`foods.ts`) besinlerle çalışır. Değerler havuzdan
 * ölçeklenir, model çağrılmaz ve veri dışarı çıkmaz. Bir parça havuzda
 * bulunamazsa ya da miktar birimi uyuşmazsa tüm metin `null` döner; böylece
 * çağıran taraf isteği modele bırakır.
 */

import { DEFAULT_MEAL_SLOTS } from './dietLog';
import { findPoolFood } from './foodPhoto';
import { Food } from './types';

export type FoodPhrase = {
  name: string;
  amount: number;
  unit: 'g' | 'ml' | 'adet' | null;
};

const UNITS: Record<string, 'g' | 'ml' | 'adet'> = {
  g: 'g',
  gr: 'g',
  gram: 'g',
  ml: 'ml',
  adet: 'adet',
  tane: 'adet',
  dilim: 'adet',
};
const UNIT_RE = 'gram|gr|g|ml|adet|tane|dilim';
const NUM = '\\d+(?:[.,]\\d+)?';
/** "150 g tavuk", "1 yumurta", "2 dilim ekmek" */
const AMOUNT_FIRST = new RegExp(`^(${NUM})\\s*(${UNIT_RE})?\\.?\\s+(.+)$`);
/** "tavuk 150 g", "süt 200 ml" */
const AMOUNT_LAST = new RegExp(`^(.+?)\\s+(${NUM})\\s*(${UNIT_RE})$`);
/** Cümleyi süsleyen fiiller: "150 g tavuk yedim" → "150 g tavuk". */
const FILLER = /\b(yedim|yiyorum|yedi|içtim|içiyorum|aldım|ekle|ekler misin|kaydet)\b/g;
// Virgül, ondalık ayırıcı değilse ("1,5 adet") parça ayırır.
const SEPARATOR = /\s*(?:,(?!\d)|;|\+|\n|\bve\b)\s*/;

const num = (s: string) => Number(s.replace(',', '.'));
const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Metni besin parçalarına ayırır. Her parça miktarlı olmalı; biri bile
 * uymuyorsa (soru, sohbet, miktarsız ad) `null` döner.
 */
export function parseFoodText(text: string): FoodPhrase[] | null {
  const clean = text.trim();
  if (!clean || clean.length > 200 || clean.includes('?')) return null;

  const parts = clean.toLocaleLowerCase('tr-TR').split(SEPARATOR).map((s) => s.trim()).filter(Boolean);
  if (parts.length === 0) return null;

  const out: FoodPhrase[] = [];
  for (const raw of parts) {
    const seg = raw
      .replace(/^bir\s+/, '1 ')
      .replace(FILLER, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    let phrase: FoodPhrase | null = null;
    const first = seg.match(AMOUNT_FIRST);
    if (first) {
      phrase = {
        amount: num(first[1]),
        unit: first[2] ? UNITS[first[2]] : null,
        name: first[3].trim(),
      };
    } else {
      const last = seg.match(AMOUNT_LAST);
      if (last) phrase = { amount: num(last[2]), unit: UNITS[last[3]], name: last[1].trim() };
    }
    if (!phrase || !phrase.name || !Number.isFinite(phrase.amount) || phrase.amount <= 0) return null;
    out.push(phrase);
  }
  return out;
}

/**
 * Bir parçayı havuz besinine çevirir. Birim havuzla uyuşmalı (g↔g, adet↔adet);
 * birim yazılmadıysa havuzun kendi birimi varsayılır, ama o da gram ise
 * "150 tavuk" gibi belirsiz bir girdi reddedilir.
 */
export function resolvePhrase(p: FoodPhrase): Food | null {
  const pool = findPoolFood(p.name, true);
  if (!pool) return null;
  const unit = p.unit ?? (pool.unit === 'adet' ? 'adet' : null);
  if (!unit || unit !== pool.unit) return null;

  const factor = p.amount / pool.per;
  const amount = unit === 'adet' ? r1(p.amount) : Math.round(p.amount);
  return {
    name: `${pool.name} ${amount} ${unit}`,
    kcal: Math.round(pool.kcal * factor),
    p: r1(pool.p * factor),
    c: r1(pool.c * factor),
    f: r1(pool.f * factor),
  };
}

/**
 * Hangi öğüne yazılacağı: metinde öğün adı varsa o, yoksa saate göre.
 * Öğün adları `DEFAULT_MEAL_SLOTS` ile aynıdır (kayıtta Türkçe tutulur).
 */
export function mealForText(text: string, now: Date): string {
  const [breakfast, lunch, dinner, snack] = DEFAULT_MEAL_SLOTS;
  const n = text.toLocaleLowerCase('tr-TR');
  if (n.includes('kahvalt')) return breakfast;
  if (n.includes('öğle')) return lunch;
  if (n.includes('akşam')) return dinner;
  if (/ara öğün|atıştır/.test(n)) return snack;
  const h = now.getHours();
  if (h < 11) return breakfast;
  if (h < 16) return lunch;
  if (h < 21) return dinner;
  return snack;
}

/**
 * Metin bir besin kaydıysa öğünü ve besinleri döner; değilse `null`.
 * Kaydı yapan taraf bu besinleri `food.add` eylemi olarak uygular.
 */
export function localFoodLog(text: string, now: Date = new Date()): { meal: string; foods: Food[] } | null {
  const phrases = parseFoodText(text);
  if (!phrases) return null;
  const foods: Food[] = [];
  for (const p of phrases) {
    const food = resolvePhrase(p);
    if (!food) return null;
    foods.push(food);
  }
  return { meal: mealForText(text, now), foods };
}

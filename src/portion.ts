import { Food } from './types';

export type Portion = {
  /** Miktar yazısı çıkarılmış besin adı: "Tavuk göğsü (ızgara)". */
  base: string;
  amount: number;
  unit: 'g' | 'ml' | 'adet';
};

/**
 * Öğün satırındaki miktarı ayırır: "Tavuk göğsü (ızgara) 170 g" →
 * { base: 'Tavuk göğsü (ızgara)', amount: 170, unit: 'g' }.
 * Elle yazılmış, miktarsız satırlarda null döner.
 */
export function parsePortion(name: string): Portion | null {
  const m = name.match(/^(.*?)\s+(\d+(?:[.,]\d+)?)\s*(g|ml|adet)$/i);
  if (!m) return null;
  const amount = Number(m[2].replace(',', '.'));
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return { base: m[1].trim(), amount, unit: m[3].toLowerCase() as Portion['unit'] };
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Besini verilen oranda büyütüp küçültür; adı miktarsızsa olduğu gibi kalır. */
export function scaleFood(food: Food, factor: number): Food {
  const p = parsePortion(food.name);
  const amount = p ? p.amount * factor : null;
  const name =
    p && amount != null
      ? p.unit === 'adet'
        ? `${p.base} ${round1(amount)} adet`
        : `${p.base} ${Math.round(amount)} ${p.unit}`
      : food.name;

  return {
    name,
    kcal: Math.round(food.kcal * factor),
    p: round1(food.p * factor),
    c: round1(food.c * factor),
    f: round1(food.f * factor),
  };
}

/** Besini yeni miktara göre yeniden ölçekler. */
export function setPortion(food: Food, amount: number): Food {
  const p = parsePortion(food.name);
  if (!p || amount <= 0) return food;
  return scaleFood(food, amount / p.amount);
}

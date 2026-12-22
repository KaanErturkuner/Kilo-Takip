/**
 * Open Food Facts: paketli ürün araması (barkod ya da ad).
 *
 * - Veri ODbL lisanslı, görseller CC BY-SA. Uygulamada "Veri: Open Food Facts
 *   katkıcıları (ODbL)" atfı gösterilir; görsel kullanılmıyor.
 * - Anahtar gerekmez. Open Food Facts istemcinin kendini `User-Agent` ile
 *   tanıtmasını istiyor (web'de tarayıcı bu başlığı değiştirmeye izin vermez;
 *   orada sessizce atlanır).
 * - Arama uç noktası dakikada ~10 istekle sınırlı: arama yalnızca kullanıcı
 *   "Ara"ya basınca yapılır, yazarken yapılmaz.
 * - Topluluk verisidir: değerler kullanıcıya önerilir, paketle karşılaştırması
 *   istenir. Seçilen ürün `UserFood` olarak cihaza kaydedilir, tekrar
 *   aranmaz.
 *
 * Yeni native paket yok — yalnızca `fetch`. Barkod kamerası için yeni bir
 * native build gerekir; o karar verilene kadar barkod elle yazılır.
 */

import { UserFood } from './types';

const BASE = 'https://world.openfoodfacts.org';
const USER_AGENT = 'KiloTakip/1.0 (kisisel uygulama)';
const FIELDS = [
  'code',
  'product_name',
  'product_name_tr',
  'brands',
  'quantity',
  'nutrition_data_per',
  'nutriments',
].join(',');

/** Sonuç listesindeki tek ürün. Değerler 100 g (ya da 100 ml) içindir. */
export type PackagedFood = {
  code: string;
  name: string;
  brand?: string;
  unit: 'g' | 'ml';
  kcal: number | null;
  p: number;
  c: number;
  f: number;
  fiber?: number;
  sugar?: number;
  /** mg */
  sodium?: number;
};

type OffProduct = {
  code?: string;
  product_name?: string;
  product_name_tr?: string;
  brands?: string;
  quantity?: string;
  nutriments?: Record<string, number | string | undefined>;
};

const num = (v: unknown): number | undefined => {
  const n = typeof v === 'string' ? Number(v.replace(',', '.')) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) ? n : undefined;
};
const r1 = (n: number | undefined) => (n == null ? undefined : Math.round(n * 10) / 10);

/** Ham Open Food Facts ürününü uygulamanın biçimine çevirir. Saf fonksiyon. */
export function parseProduct(p: OffProduct): PackagedFood | null {
  const name = (p.product_name_tr || p.product_name || '').trim();
  if (!p.code || !name) return null;
  const n = p.nutriments ?? {};
  let kcal = num(n['energy-kcal_100g']);
  // Bazı ürünlerde yalnızca kJ var: 1 kcal = 4,184 kJ
  if (kcal == null) {
    const kj = num(n['energy-kj_100g']) ?? num(n['energy_100g']);
    if (kj != null) kcal = kj / 4.184;
  }
  const liquid = /\b\d+([.,]\d+)?\s*(ml|cl|l|lt)\b/i.test(p.quantity ?? '');
  const sodiumG = num(n['sodium_100g']);
  return {
    code: p.code,
    name,
    brand: p.brands?.split(',')[0]?.trim() || undefined,
    unit: liquid ? 'ml' : 'g',
    kcal: kcal == null ? null : Math.round(kcal),
    p: r1(num(n['proteins_100g'])) ?? 0,
    c: r1(num(n['carbohydrates_100g'])) ?? 0,
    f: r1(num(n['fat_100g'])) ?? 0,
    fiber: r1(num(n['fiber_100g'])),
    sugar: r1(num(n['sugars_100g'])),
    sodium: sodiumG == null ? undefined : Math.round(sodiumG * 1000),
  };
}

/** Yalnızca rakamlardan oluşan 8–14 haneli girdi barkod sayılır. */
export function isBarcode(q: string): boolean {
  return /^\d{8,14}$/.test(q.replace(/\s+/g, ''));
}

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`off ${res.status}`);
  return res.json();
}

/**
 * Barkodla tek ürün, adla en fazla 20 ürün. Ağ hatasında hata fırlatır;
 * bulunamazsa boş dizi döner.
 */
export async function searchPackaged(query: string): Promise<PackagedFood[]> {
  const q = query.trim();
  if (!q) return [];
  if (isBarcode(q)) {
    const code = q.replace(/\s+/g, '');
    const data = (await getJson(`${BASE}/api/v2/product/${code}.json?fields=${FIELDS}`)) as {
      status?: number;
      product?: OffProduct;
    } | null;
    if (!data || data.status === 0 || !data.product) return [];
    const one = parseProduct({ ...data.product, code: data.product.code ?? code });
    return one ? [one] : [];
  }
  const url =
    `${BASE}/cgi/search.pl?search_simple=1&json=1&page_size=20` +
    `&search_terms=${encodeURIComponent(q)}&fields=${FIELDS}`;
  const data = (await getJson(url)) as { products?: OffProduct[] } | null;
  return (data?.products ?? []).map(parseProduct).filter((x): x is PackagedFood => x != null);
}

/** Seçilen ürünü "Benim besinlerim" kaydına çevirir (100 g / 100 ml için). */
export function toUserFood(p: PackagedFood): Omit<UserFood, 'id' | 'createdAt'> {
  const label = p.brand && !p.name.toLocaleLowerCase('tr-TR').includes(p.brand.toLocaleLowerCase('tr-TR'))
    ? `${p.name} (${p.brand})`
    : p.name;
  return {
    name: label,
    unit: p.unit,
    per: 100,
    kcal: p.kcal ?? 0,
    p: p.p,
    c: p.c,
    f: p.f,
    fiber: p.fiber,
    sugar: p.sugar,
    sodium: p.sodium,
    barcode: p.code,
    source: 'off',
  };
}

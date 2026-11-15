import {
  allowed,
  DietStyle,
  FoodDef,
  FoodKind,
  FOODS,
  visibleFoods,
  GENERATED_KINDS,
  isQuick,
  Restriction,
  Slot,
  foodName,
  unitLabel,
} from './foods';
import { formatNumber, getLang, getLocale, t } from './i18n';
import { Food, MenuDay, ShoppingCategory, Targets } from './types';

/**
 * Dil notu: üretilen menü ve alışveriş listesi kullanıcının planına
 * (UserPlan) yazılır ve içindeki değerler anahtar olarak kullanılır — gün adı
 * (`MenuDay.day`, haftanın günüyle eşlenir), öğün adı, besin satırı, raf adı
 * (alışveriş işareti kimliği `raf|ad`). Bu yüzden hepsi Türkçe yazılır;
 * ekranda aşağıdaki `menuDayLabel`, `menuKindLabel`, `shoppingCategoryLabel`,
 * `shoppingAmountLabel`, `shoppingNoteLabel` ile geçerli dile çevrilir.
 */
const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

export type MealCount = 3 | 4 | 5 | 6;

type MealPlan = { name: string; slot: Slot; p: number; c: number; f: number };

/** Öğün sayısına göre günün makro dağılımı. */
const LAYOUTS: Record<MealCount, MealPlan[]> = {
  3: [
    { name: 'Kahvaltı', slot: 'breakfast', p: 0.25, c: 0.25, f: 0.3 },
    { name: 'Öğle', slot: 'main', p: 0.35, c: 0.4, f: 0.35 },
    { name: 'Akşam', slot: 'main', p: 0.4, c: 0.35, f: 0.35 },
  ],
  4: [
    { name: 'Kahvaltı', slot: 'breakfast', p: 0.25, c: 0.25, f: 0.3 },
    { name: 'Öğle', slot: 'main', p: 0.3, c: 0.3, f: 0.3 },
    { name: 'Ara öğün', slot: 'snack', p: 0.1, c: 0.15, f: 0.15 },
    { name: 'Akşam', slot: 'main', p: 0.35, c: 0.3, f: 0.25 },
  ],
  5: [
    { name: 'Kahvaltı', slot: 'breakfast', p: 0.22, c: 0.22, f: 0.25 },
    { name: 'Kuşluk', slot: 'snack', p: 0.08, c: 0.12, f: 0.12 },
    { name: 'Öğle', slot: 'main', p: 0.28, c: 0.28, f: 0.25 },
    { name: 'İkindi', slot: 'snack', p: 0.1, c: 0.13, f: 0.13 },
    { name: 'Akşam', slot: 'main', p: 0.32, c: 0.25, f: 0.25 },
  ],
  6: [
    { name: 'Kahvaltı', slot: 'breakfast', p: 0.2, c: 0.2, f: 0.22 },
    { name: 'Kuşluk', slot: 'snack', p: 0.08, c: 0.1, f: 0.1 },
    { name: 'Öğle', slot: 'main', p: 0.25, c: 0.25, f: 0.23 },
    { name: 'İkindi', slot: 'snack', p: 0.09, c: 0.12, f: 0.12 },
    { name: 'Akşam', slot: 'main', p: 0.28, c: 0.23, f: 0.23 },
    { name: 'Gece', slot: 'snack', p: 0.1, c: 0.1, f: 0.1 },
  ],
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Diyet tarzına göre makro hedeflerini kaydırır. Kalori sabit kalır;
 * yalnızca protein / karbonhidrat / yağ dağılımı değişir.
 */
export function applyStyle(t: Targets, style: DietStyle): Targets {
  if (style === 'balanced') return t;

  const kcal = t.kcal;
  if (style === 'highProtein') {
    const protein = Math.round(t.protein * 1.2);
    const fat = Math.round(t.fat * 0.95);
    const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
    return { ...t, protein, fat, carbs };
  }
  if (style === 'lowCarb') {
    const protein = Math.round(t.protein * 1.1);
    const carbs = Math.round(t.carbs * 0.55);
    const fat = Math.max(0, Math.round((kcal - protein * 4 - carbs * 4) / 9));
    return { ...t, protein, carbs, fat };
  }
  // Akdeniz: yağ biraz yukarı, karbonhidrat biraz aşağı
  const fat = Math.round(t.fat * 1.15);
  const protein = t.protein;
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { ...t, fat, carbs };
}

/** Bir besinden, hedeflenen makroyu verecek porsiyonu hesaplar. */
function portionFor(food: FoodDef, grams: number, macro: 'p' | 'c' | 'f'): number {
  const perUnit = food[macro] / food.per;
  const step = food.step ?? 1;
  if (perUnit <= 0) return clamp(food.min ?? step, food.min ?? step, food.max ?? 1000);
  const raw = grams / perUnit;
  const rounded = Math.round(raw / step) * step;
  return clamp(rounded, food.min ?? step, food.max ?? 10000);
}

/** Öğün satırı — kayda yazıldığı için Türkçe havuz adı ve "adet" kullanılır. */
function toItem(food: FoodDef, amount: number): Food {
  const k = amount / food.per;
  const label =
    food.unit === 'adet'
      ? `${food.name} ${amount} adet`
      : `${food.name} ${Math.round(amount)} ${food.unit}`;
  return {
    name: label,
    kcal: Math.round(food.kcal * k),
    p: Math.round(food.p * k * 10) / 10,
    c: Math.round(food.c * k * 10) / 10,
    f: Math.round(food.f * k * 10) / 10,
  };
}

export type DietOptions = {
  mealCount: MealCount;
  restrictions: Restriction[];
  style: DietStyle;
  /** Menüden tamamen çıkarılacak besin kimlikleri. */
  dislikes: string[];
  /** Yalnızca 15 dakikada hazırlanan besinler kullanılsın. */
  quickOnly: boolean;
  /** Ara öğünler tatlı tada kaysın. */
  sweetSnacks: boolean;
};

export const DEFAULT_DIET_OPTIONS: DietOptions = {
  mealCount: 4,
  restrictions: [],
  style: 'balanced',
  dislikes: [],
  quickOnly: false,
  sweetSnacks: false,
};

/** Seçeneklere uyan besinleri süzer. */
function filtered(opts: DietOptions): FoodDef[] {
  return visibleFoods().filter(
    (f) =>
      // İçecek ve dışarıda yenenler havuzda duruyor ama menüye kendiliğinden
      // girmiyor — kişi elle ekler
      GENERATED_KINDS.includes(f.kind) &&
      allowed(f, opts.restrictions) &&
      !opts.dislikes.includes(f.id) &&
      (!opts.quickOnly || isQuick(f))
  );
}

function pool(
  list: FoodDef[],
  kinds: FoodDef['kind'][],
  slot: Slot,
  prefer?: (f: FoodDef) => boolean
): FoodDef[] {
  const matching = list.filter((f) => kinds.includes(f.kind) && f.slots.includes(slot));
  if (!prefer) return matching;
  // Tercih edilenleri başa al ama diğerlerini de bırak — havuz boş kalmasın
  return [...matching.filter(prefer), ...matching.filter((f) => !prefer(f))];
}

/**
 * Havuzdan sırayla besin veren seçici.
 *
 * Her çağrıda bir sonraki besne geçer; "yasak" listesindekileri atlar.
 * `avoid` o gün zaten kullanılmış besinler (asla tekrar etmesin),
 * `soft` ise dün kullanılanlar (mümkünse tekrar etmesin). İkisi de
 * tükenirse sıradakini verir — havuz tek kişilikse başka çare yok.
 */
type Picker = (avoid: Set<string>, soft?: Set<string>) => FoodDef | undefined;

function rotator(list: FoodDef[]): Picker {
  let cursor = 0;
  const take = (step: number) => {
    const item = list[(cursor + step) % list.length];
    cursor = (cursor + step + 1) % list.length;
    return item;
  };
  return (avoid, soft) => {
    if (!list.length) return undefined;
    for (let k = 0; k < list.length; k++) {
      const c = list[(cursor + k) % list.length];
      if (!avoid.has(c.id) && !soft?.has(c.id)) return take(k);
    }
    for (let k = 0; k < list.length; k++) {
      const c = list[(cursor + k) % list.length];
      if (!avoid.has(c.id)) return take(k);
    }
    return take(0);
  };
}

/**
 * Hedef kalori ve makrolara göre 7 günlük menü üretir.
 *
 * Her gün için protein, karbonhidrat ve yağ kaynakları sırayla değiştirilerek
 * çeşitlilik sağlanır; porsiyonlar hedefi tutturacak şekilde ölçeklenir.
 * Besin eklendikçe kalan makro hedefinden düşülür, yoksa protein kaynağının
 * yağı ile karbonhidratın proteini üst üste binip hedefi aşıyor.
 */
export function generateWeekMenu(targets: Targets, opts: DietOptions): MenuDay[] {
  const t = applyStyle(targets, opts.style);
  const layout = LAYOUTS[opts.mealCount] ?? LAYOUTS[4];
  const list = filtered(opts);

  const med = opts.style === 'mediterranean';
  const proteinMain = rotator(pool(list, ['protein'], 'main', med ? (f) => !!f.fish : undefined));
  const proteinBreakfast = rotator(pool(list, ['protein', 'dairy'], 'breakfast'));
  const proteinSnack = rotator(pool(list, ['protein', 'dairy'], 'snack'));
  const carbMain = rotator(pool(list, ['carb'], 'main'));
  const carbBreakfast = rotator(pool(list, ['carb'], 'breakfast'));
  const fatMain = rotator(pool(list, ['fat'], 'main'));
  const fatBreakfast = rotator(pool(list, ['fat'], 'breakfast'));
  const fatSnack = rotator(
    pool(list, ['fat'], 'snack', opts.sweetSnacks ? (f) => !!f.sweet : undefined)
  );
  const vegMain = rotator(pool(list, ['veg'], 'main'));
  const vegBreakfast = rotator(pool(list, ['veg'], 'breakfast'));
  const fruits = rotator(pool(list, ['fruit'], 'snack'));

  /** Bir önceki günün protein kaynakları — arka arkaya aynı et gelmesin. */
  let yesterdayProteins = new Set<string>();

  return DAYS.map((dayName) => {
    // Aynı besin bir günde iki kez çıkmasın (sabah da akşam da yumurta olmasın)
    const usedToday = new Set<string>();
    const proteinsToday = new Set<string>();

    const meals = layout.map((m) => {
      const items: Food[] = [];

      const pTarget = t.protein * m.p;
      const cTarget = t.carbs * m.c;
      const fTarget = t.fat * m.f;

      const acc = { p: 0, c: 0, f: 0 };
      const add = (food: FoodDef | undefined, amount: number) => {
        if (!food) return;
        const it = toItem(food, amount);
        items.push(it);
        usedToday.add(food.id);
        if (food.kind === 'protein' || food.kind === 'dairy') proteinsToday.add(food.id);
        acc.p += it.p;
        acc.c += it.c;
        acc.f += it.f;
      };
      const left = (target: number, got: number) => Math.max(0, target - got);

      if (m.slot === 'breakfast') {
        const prot = proteinBreakfast(usedToday, yesterdayProteins);
        if (prot) add(prot, portionFor(prot, pTarget, 'p'));
        const veg = vegBreakfast(usedToday);
        if (veg) add(veg, veg.min ?? 100);
        const carb = carbBreakfast(usedToday);
        if (carb && left(cTarget, acc.c) > 5) add(carb, portionFor(carb, left(cTarget, acc.c), 'c'));
        const fat = fatBreakfast(usedToday);
        if (fat && left(fTarget, acc.f) > 3) add(fat, portionFor(fat, left(fTarget, acc.f), 'f'));
      } else if (m.slot === 'snack') {
        const prot = proteinSnack(usedToday);
        if (prot) add(prot, portionFor(prot, pTarget, 'p'));
        const fruit = fruits(usedToday);
        if (fruit && left(cTarget, acc.c) > 5) add(fruit, portionFor(fruit, left(cTarget, acc.c), 'c'));
        const fat = fatSnack(usedToday);
        if (fat && left(fTarget, acc.f) > 3) add(fat, portionFor(fat, left(fTarget, acc.f), 'f'));
      } else {
        const prot = proteinMain(usedToday, yesterdayProteins);
        if (prot) add(prot, portionFor(prot, pTarget, 'p'));
        const veg = vegMain(usedToday);
        if (veg) add(veg, veg.min ?? 150);
        const carb = carbMain(usedToday);
        if (carb && left(cTarget, acc.c) > 5) add(carb, portionFor(carb, left(cTarget, acc.c), 'c'));
        const fat = fatMain(usedToday);
        if (fat && left(fTarget, acc.f) > 3) add(fat, portionFor(fat, left(fTarget, acc.f), 'f'));
      }

      return { name: m.name, items };
    });

    yesterdayProteins = proteinsToday;

    // Günün adı akşam öğününün ana proteininden türetilir
    const dinner = meals[meals.length - 1];
    const kind = dinner.items[0]?.name.split('(')[0].split(/\d/)[0].trim() || 'Karışık';

    return { day: dayName, kind, meals };
  });
}

/** Üretilen menünün gerçekte tuttuğu ortalama günlük değerler. */
export function menuAverages(menu: MenuDay[]) {
  if (menu.length === 0) return { kcal: 0, p: 0, c: 0, f: 0 };
  const totals = menu.reduce(
    (acc, day) => {
      for (const meal of day.meals) {
        for (const it of meal.items) {
          acc.kcal += it.kcal;
          acc.p += it.p;
          acc.c += it.c;
          acc.f += it.f;
        }
      }
      return acc;
    },
    { kcal: 0, p: 0, c: 0, f: 0 }
  );
  const n = menu.length;
  return {
    kcal: Math.round(totals.kcal / n),
    p: Math.round(totals.p / n),
    c: Math.round(totals.c / n),
    f: Math.round(totals.f / n),
  };
}

// ---- Alışveriş listesi ------------------------------------------------------

/** Alışveriş listesi rafları — liste ekranda bu sırayla görünür. */
type ShoppingBucket =
  | 'protein'
  | 'carb'
  | 'veg'
  | 'fruit'
  | 'dairy'
  | 'fat'
  | 'drink'
  | 'other';

/** Raf başlıkları. Markette dolaşma sırasına yakın durmaları için bu düzende. */
const SHOPPING_LABELS: Record<ShoppingBucket, string> = {
  protein: 'Et & Protein',
  carb: 'Tahıl & Karbonhidrat',
  veg: 'Sebze',
  fruit: 'Meyve',
  dairy: 'Süt ürünleri',
  fat: 'Yağ & Kuruyemiş',
  drink: 'İçecek',
  other: 'Diğer',
};

const SHOPPING_ORDER: ShoppingBucket[] = [
  'protein',
  'carb',
  'veg',
  'fruit',
  'dairy',
  'fat',
  'drink',
  'other',
];

/** Besin türünden rafa. Dışarıda yenenler ve serbestler "Diğer"e düşer. */
const KIND_TO_BUCKET: Record<FoodKind, ShoppingBucket> = {
  protein: 'protein',
  carb: 'carb',
  fat: 'fat',
  veg: 'veg',
  fruit: 'fruit',
  dairy: 'dairy',
  drink: 'drink',
  treat: 'other',
  free: 'other',
};

/** Notta kullanılan gün kısaltmaları. */
const DAY_SHORT: Record<string, string> = {
  Pazartesi: 'Pzt',
  Salı: 'Sal',
  Çarşamba: 'Çar',
  Perşembe: 'Per',
  Cuma: 'Cum',
  Cumartesi: 'Cmt',
  Pazar: 'Paz',
};

/** Öğün adının sonundaki miktar eki: "… 150 g", "… 200 ml", "… 2 adet". */
const AMOUNT_RE = /\s+(\d+(?:[.,]\d+)?)\s*(g|ml|adet)$/i;

/** Ad eşleştirme için sadeleştirir — küçük harf, fazlalık boşluk atılmış. */
function normalizeName(name: string): string {
  return name.replace(/\s+/g, ' ').trim().toLocaleLowerCase('tr');
}

/** Besin havuzunun ada göre dizini — öğün adından `kind` bulmak için. */
const FOOD_BY_NAME: Map<string, FoodDef> = new Map(
  FOODS.map((f) => [normalizeName(f.name), f])
);

function bucketFor(normalized: string): ShoppingBucket {
  const food = FOOD_BY_NAME.get(normalized);
  return food ? KIND_TO_BUCKET[food.kind] : 'other';
}

/** Türkçe ondalık virgülle yazar, gereksiz sıfırı atar: 1.6 → "1,6". */
function trNumber(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return (Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)).replace('.', ',');
}

/** Birim başına toplamı okunur hâle getirir: 1600 g → "~1,6 kg". */
function formatAmount(total: number, unit: string): string {
  if (unit === 'adet') return `${trNumber(total)} adet`;
  if (unit === 'g') return total >= 1000 ? `~${trNumber(total / 1000)} kg` : `~${trNumber(total)} g`;
  if (unit === 'ml') return total >= 1000 ? `~${trNumber(total / 1000)} L` : `~${trNumber(total)} ml`;
  return `~${trNumber(total)} ${unit}`;
}

/**
 * Menüden alışveriş listesi çıkarır.
 *
 * Aynı besin bütün hafta boyunca tek satırda toplanır: miktarı öğün
 * adlarındaki gramajdan toplanır (1000'i geçerse kg/L'ye çevrilir), notuna
 * besinin geçtiği günlerin kısa adları yazılır. Havuzda karşılığı bulunan
 * besin türüne göre raflara ayrılır; eşleşmeyenler "Diğer"de kalır — hiçbir
 * malzeme listeden düşmez.
 */
export function shoppingFromMenu(menu: MenuDay[]): ShoppingCategory[] {
  type Entry = {
    name: string;
    bucket: ShoppingBucket;
    /** Birim → toplam. Aynı besin hep aynı birimde gelir ama elle girilen
     *  menüde karışabilir, o yüzden birim başına ayrı tutuluyor. */
    totals: Map<string, number>;
    /** Geçtiği günlerin kısa adları, menüdeki sırada ve tekrarsız. */
    days: string[];
    /** Kaç öğünde geçtiği — miktar hiç bulunamazsa yedek ölçü. */
    times: number;
  };

  const entries = new Map<string, Entry>();

  for (const day of menu) {
    const short = DAY_SHORT[day.day] ?? day.day;
    for (const meal of day.meals) {
      for (const it of meal.items) {
        const match = it.name.match(AMOUNT_RE);
        const base = it.name.replace(AMOUNT_RE, '').trim();
        if (!base) continue;
        const key = normalizeName(base);

        let entry = entries.get(key);
        if (!entry) {
          entry = { name: base, bucket: bucketFor(key), totals: new Map(), days: [], times: 0 };
          entries.set(key, entry);
        }

        entry.times += 1;
        if (match) {
          const value = Number(match[1].replace(',', '.'));
          const unit = match[2].toLocaleLowerCase('en');
          if (Number.isFinite(value)) {
            entry.totals.set(unit, (entry.totals.get(unit) ?? 0) + value);
          }
        }
        if (!entry.days.includes(short)) entry.days.push(short);
      }
    }
  }

  const all = [...entries.values()];
  return SHOPPING_ORDER.map((bucket) => ({
    category: SHOPPING_LABELS[bucket],
    items: all
      .filter((e) => e.bucket === bucket)
      .sort((a, b) => b.times - a.times || a.name.localeCompare(b.name, 'tr'))
      .map((e) => ({
        name: e.name,
        amount: e.totals.size
          ? [...e.totals.entries()].map(([unit, total]) => formatAmount(total, unit)).join(' + ')
          : `${e.times} öğün`,
        note: e.days.join(', '),
      })),
  })).filter((c) => c.items.length > 0);
}

// ---- Gösterim ----------------------------------------------------------------

/** Raf adı (saklanan Türkçe) → sözlük anahtarı. Hazır listenin rafları da var. */
const CATEGORY_KEYS: Record<string, string> = {
  ...Object.fromEntries(
    (Object.keys(SHOPPING_LABELS) as ShoppingBucket[]).map((b) => [SHOPPING_LABELS[b], `dietData.shop.${b}`])
  ),
  'Et & Tavuk': 'dietData.shop.meatPoultry',
  'Süt & Yumurta': 'dietData.shop.dairyEggs',
  'Tahıl & Baklagil': 'dietData.shop.grainsLegumes',
};

/** Alışveriş rafının geçerli dildeki adı; bilinmeyen raf olduğu gibi kalır. */
export function shoppingCategoryLabel(category: string): string {
  const key = CATEGORY_KEYS[category];
  return key && getLang() !== 'tr' ? t(key) : category;
}

/**
 * Alışveriş miktarını geçerli dilde yazar: "~1,6 kg" → "~1.6 kg",
 * "3 adet" → "3 pc", "4 öğün" → "4 meals". Elle yazılmış metin bozulmaz.
 */
export function shoppingAmountLabel(amount: string): string {
  if (getLang() === 'tr') return amount;
  return amount
    .split(' + ')
    .map((part) => {
      const m = part.match(/^(~?)(\d+(?:,\d+)?)\s*(kg|g|ml|L|adet|öğün)$/);
      if (!m) return part;
      const n = Number(m[2].replace(',', '.'));
      if (m[3] === 'öğün') return t('dietData.mealsCount', { n: formatNumber(n, 1) });
      return `${m[1]}${formatNumber(n, 1)} ${unitLabel(m[3])}`;
    })
    .join(' + ');
}

/** Türkçe gün adının haftadaki sırası (Pazartesi = 0); değilse -1. */
function dayIndex(day: string): number {
  return DAYS.indexOf(day);
}

/** Pazartesi = 0 için geçerli dilde gün adı. 1 Ocak 2024 bir pazartesiydi. */
function weekdayName(i: number, style: 'long' | 'short'): string {
  try {
    return new Intl.DateTimeFormat(getLocale(), { weekday: style }).format(new Date(2024, 0, 1 + i));
  } catch {
    return style === 'long' ? DAYS[i] : Object.values(DAY_SHORT)[i];
  }
}

/**
 * Menü gününün geçerli dildeki adı: "Pazartesi" → "Monday",
 * "Gün 3" → "Day 3". Kullanıcının kendi yazdığı gün adı olduğu gibi kalır.
 */
export function menuDayLabel(day: string): string {
  if (getLang() === 'tr') return day;
  const i = dayIndex(day);
  if (i >= 0) return weekdayName(i, 'long');
  const n = day.match(/^Gün (\d+)$/);
  if (n) return t('dietData.dayN', { n: n[1] });
  return day;
}

/**
 * Menü gününün türü (`MenuDay.kind`) geçerli dilde. Üretilen menüde bu, akşam
 * yemeğinin ana besininin parantezsiz adıdır ("Tavuk göğsü"); havuzda bulunursa
 * çevirisinin parantezsiz kısmı döner. "Karışık" / "Kendi menün" de çevrilir.
 */
export function menuKindLabel(kind: string): string {
  if (getLang() === 'tr') return kind;
  if (kind === 'Karışık') return t('dietData.mixed');
  if (kind === 'Kendi menün') return t('dietData.ownMenu');
  const head = (s: string) => s.split(/[(（]/)[0].split(/\d/)[0].trim();
  const hit = FOODS.find((f) => head(f.name) === kind);
  return hit ? head(foodName(hit)) || kind : kind;
}

/**
 * Alışveriş notunu geçerli dilde yazar. Üretilen notlar gün kısaltmalarından
 * oluşur ("Pzt, Çar, Cmt"); yalnızca öyleyse çevrilir, elle yazılmış not kalır.
 */
export function shoppingNoteLabel(note: string): string {
  if (getLang() === 'tr' || !note) return note;
  const shorts = Object.values(DAY_SHORT);
  const parts = note.split(', ');
  if (!parts.every((p) => shorts.includes(p))) return note;
  return parts.map((p) => weekdayName(shorts.indexOf(p), 'short')).join(t('dietData.listSep'));
}

/**
 * Düz metin menüyü okur. Kalori/makro yazılmazsa 0 kabul edilir;
 * böylece diyetisyenden gelen liste olduğu gibi girilebilir.
 *
 *   Pazartesi
 *   # Kahvaltı
 *   - 2 haşlanmış yumurta | 144 kcal | 12 p
 *   - 2 dilim tam tahıllı ekmek
 */
export function parseMenuText(text: string): MenuDay[] {
  const days: MenuDay[] = [];
  let day: MenuDay | null = null;
  let meal: { name: string; items: Food[] } | null = null;

  const num = (s: string, unit: string) => {
    const m = s.match(new RegExp(`(\\d+(?:[.,]\\d+)?)\\s*${unit}\\b`, 'i'));
    return m ? Number(m[1].replace(',', '.')) : 0;
  };

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;

    if (/^[-•*]/.test(line)) {
      if (!day) {
        day = { day: `Gün ${days.length + 1}`, kind: 'Kendi menün', meals: [] };
        days.push(day);
      }
      if (!meal) {
        meal = { name: 'Öğün', items: [] };
        day.meals.push(meal);
      }
      const body = line.replace(/^[-•*]\s*/, '');
      const [namePart, ...rest] = body.split('|');
      const extras = rest.join(' ');
      meal.items.push({
        name: namePart.trim(),
        kcal: num(extras, 'kcal'),
        p: num(extras, 'p'),
        c: num(extras, 'k'),
        f: num(extras, 'y'),
      });
      continue;
    }

    if (/^#/.test(line)) {
      if (!day) {
        day = { day: `Gün ${days.length + 1}`, kind: 'Kendi menün', meals: [] };
        days.push(day);
      }
      meal = { name: line.replace(/^#\s*/, '').trim() || 'Öğün', items: [] };
      day.meals.push(meal);
      continue;
    }

    day = { day: line, kind: 'Kendi menün', meals: [] };
    days.push(day);
    meal = null;
  }

  return days.filter((d) => d.meals.some((m) => m.items.length > 0));
}

#!/usr/bin/env node
/**
 * USDA FoodData Central toplu CSV setlerinden (Foundation + SR Legacy) besin
 * havuzu için 100 g başına değerleri çıkarır. API anahtarı gerektirmez.
 *
 *   node scripts/fdc-yerel.mjs <csv-klasörü>
 *
 * <csv-klasörü>: iki zip'in açıldığı dizin (alt klasörler taranır). Ham veri
 * depoya konmaz; yalnızca üretilen dosyalar yazılır:
 *   - src/fdcNutrients.ts : id → FDC kaydı + lif/şeker/sodyum (100 g)
 *   - docs/revizyon/fdc-karsilastirma.md : havuz kcal/p/c/f ile fark raporu
 *
 * kcal/protein/karbonhidrat/yağ `foods.ts`'ye YAZILMAZ; fark raporu insan
 * onayı içindir (knowledge/beslenme.md). Lif/şeker/sodyum ek bilgidir.
 * FDC verisi ABD kamu malıdır.
 */
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const dataDir = process.argv[2];
if (!dataDir) {
  console.error('Kullanım: node scripts/fdc-yerel.mjs <csv-klasörü>');
  process.exit(1);
}

/** Tırnaklı alanları doğru ayıran küçük CSV okuyucu. */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; } else q = false;
      } else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

function findFile(dir, name) {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) {
      const hit = findFile(p, name);
      if (hit) return hit;
    } else if (e === name) return p;
  }
  return null;
}

/** Yalnızca belirli sütunları ve satırları okumak için yardımcı. */
function readTable(name, keep) {
  const rows = parseCsv(readFileSync(findFile(dataDir, name), 'utf8'));
  const header = rows.shift();
  return { header, rows: rows.filter((r) => keep(r)) };
}

const pool = readFileSync(join(root, 'src', 'foods.ts'), 'utf8');
const map = JSON.parse(readFileSync(join(here, 'fdc-map.json'), 'utf8')).items;

/** Havuz satırı: id, ad, birim, per ve 100 g'a çevrilebilir makrolar. */
function poolEntry(id) {
  const line = pool.split('\n').find((l) => l.includes(`id: '${id}'`));
  if (!line) return null;
  const get = (k) => {
    const m = line.match(new RegExp(`\\b${k}: ([\\d.]+)`));
    return m ? Number(m[1]) : null;
  };
  return {
    name: line.match(/name: '([^']*)'/)?.[1],
    unit: line.match(/unit: '(g|ml|adet)'/)?.[1],
    per: get('per'),
    kcal: get('kcal'),
    p: get('p'),
    c: get('c'),
    f: get('f'),
  };
}

// --- Veri setlerini yükle (Foundation öncelikli, sonra SR Legacy) ---
const NUT = { kcal: '1008', protein: '1003', fat: '1004', carb: '1005', fiber: '1079', sugar: '2000', sodium: '1093' };
const wanted = new Set(Object.values(NUT));

const dirs = readdirSync(dataDir).map((d) => join(dataDir, d)).filter((p) => statSync(p).isDirectory());
const sets = [];
for (const d of dirs) {
  for (const sub of readdirSync(d).map((x) => join(d, x))) {
    if (statSync(sub).isDirectory()) sets.push(sub);
  }
}
// Alt klasör yoksa doğrudan verilen dizine bak
if (sets.length === 0) sets.push(dataDir);
const isFoundation = (p) => /foundation/i.test(p);
sets.sort((a, b) => Number(isFoundation(b)) - Number(isFoundation(a)));

const candidates = []; // {fdc, desc, src}
for (const setDir of sets) {
  const foodFile = join(setDir, 'food.csv');
  let rows;
  try {
    rows = parseCsv(readFileSync(foodFile, 'utf8'));
  } catch {
    continue;
  }
  rows.shift();
  for (const r of rows) candidates.push({ fdc: r[0], desc: r[2], src: isFoundation(setDir) ? 'Foundation' : 'SR Legacy' });
}

const STOP = new Set(['only']);
function matchesFor(query) {
  const toks = query.toLowerCase().split(/\s+/).filter((t) => t && !STOP.has(t));
  // Kelime sınırına göre eşleşir: "round" içinde "ground" aranmaz
  const hits = candidates.filter((c) => {
    const words = new Set(c.desc.toLowerCase().split(/[^a-z0-9]+/));
    return toks.every((t) => words.has(t));
  });
  // Daha az ek kelimeli (daha kısa) açıklama, en doğru eşleşmedir
  hits.sort((a, b) => a.desc.length - b.desc.length);
  return hits[0] ?? null;
}

const chosen = [];
for (const item of map) {
  const hit = matchesFor(item.query);
  chosen.push({ id: item.id, query: item.query, hit });
}
const fdcIds = new Set(chosen.filter((c) => c.hit).map((c) => c.hit.fdc));

// --- Besin değerlerini çek (yalnız seçilen kimlikler, 100 g) ---
const values = new Map(); // fdc → {nutrientNumber → amount}
for (const setDir of sets) {
  let rows;
  try {
    rows = parseCsv(readFileSync(join(setDir, 'food_nutrient.csv'), 'utf8'));
  } catch {
    continue;
  }
  // header: id, fdc_id, nutrient_id, amount, ...
  const header = rows.shift();
  const iFdc = header.indexOf('fdc_id');
  const iNut = header.indexOf('nutrient_id');
  const iAmt = header.indexOf('amount');
  for (const r of rows) {
    if (!fdcIds.has(r[iFdc])) continue;
    if (!wanted.has(r[iNut])) continue;
    if (!values.has(r[iFdc])) values.set(r[iFdc], {});
    values.get(r[iFdc])[r[iNut]] = Number(r[iAmt]);
  }
}

// Foundation'da nutrient_id yerine nutrient_nbr kullanılan sürümler için yedek:
// bulunamayan kimlikler SR Legacy değerleriyle tamamlanır (zaten döngüde).
const round = (n) => (n == null || !Number.isFinite(n) ? null : Math.round(n * 10) / 10);

const outEntries = [];
const report = [];
report.push('# FDC karşılaştırması (yerel toplu veri)\n');
report.push('Değerler 100 g başınadır. Havuz satırları `per` gramına göre 100 g\'a ölçeklenir; `adet` birimli satırlar atlanır.');
report.push('Bu rapor insan onayı içindir; `foods.ts` değerleri bu dosyayla değişmez (knowledge/beslenme.md).\n');
report.push('| Havuz id | FDC eşleşmesi | Kaynak | kcal (havuz / FDC) | protein | yağ | karbonhidrat |');
report.push('|---|---|---|---|---|---|---|');

for (const c of chosen) {
  if (!c.hit) {
    report.push(`| ${c.id} | (bulunamadı: ${c.query}) | | | | | |`);
    continue;
  }
  const v = values.get(c.hit.fdc) ?? {};
  const entry = {
    fdc: Number(c.hit.fdc),
    desc: c.hit.desc,
    source: c.hit.src,
    fiber: round(v[NUT.fiber]),
    sugar: round(v[NUT.sugar]),
    sodium: round(v[NUT.sodium]), // mg / 100 g
  };
  outEntries.push(`  ${c.id}: ${JSON.stringify(entry)},`);

  const pe = poolEntry(c.id);
  const scale = pe && pe.unit !== 'adet' && pe.per ? 100 / pe.per : null;
  const fmt = (poolVal, fdcVal) =>
    poolVal == null || scale == null ? `– / ${round(fdcVal) ?? '–'}` : `${round(poolVal * scale)} / ${round(fdcVal) ?? '–'}`;
  report.push(
    `| ${c.id} | ${c.hit.desc.replace(/\|/g, '/')} | ${c.hit.src} | ${fmt(pe?.kcal, v[NUT.kcal])} | ${fmt(pe?.p, v[NUT.protein])} | ${fmt(pe?.f, v[NUT.fat])} | ${fmt(pe?.c, v[NUT.carb])} |`
  );
}

const header = `// Bu dosya scripts/fdc-yerel.mjs ile üretildi; elle düzenlemeyin.
// USDA FoodData Central (kamu malı), değerler 100 g başına.
// Lif ve şeker gram, sodyum miligram cinsindedir. kcal/protein/yağ/karbonhidrat
// burada yok: onlar foods.ts'de kalır (knowledge/beslenme.md onayı).

export type FdcNutrients = {
  fdc: number;
  desc: string;
  source: 'Foundation' | 'SR Legacy';
  fiber?: number | null;
  sugar?: number | null;
  sodium?: number | null;
};

export const FDC_NUTRIENTS: Record<string, FdcNutrients> = {
`;
mkdirSync(join(root, 'src'), { recursive: true });
writeFileSync(join(root, 'src', 'fdcNutrients.ts'), header + outEntries.join('\n') + '\n};\n');
mkdirSync(join(root, 'docs', 'revizyon'), { recursive: true });
writeFileSync(join(root, 'docs', 'revizyon', 'fdc-karsilastirma.md'), report.join('\n') + '\n');
console.log(`eşleşen: ${outEntries.length} / ${map.length}`);

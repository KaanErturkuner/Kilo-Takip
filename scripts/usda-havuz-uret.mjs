#!/usr/bin/env node
/**
 * scripts/usda-havuz-kaynak.json'daki Türkçe besinleri USDA FoodData Central
 * toplu verisinde (Foundation + SR Legacy) bulup havuz dosyası üretir.
 *
 *   node scripts/usda-havuz-uret.mjs <csv-klasörü>
 *
 * Çıktılar:
 *   - src/foodsUsda.ts : FoodDef listesi (değerler 100 g başına, USDA)
 *   - docs/revizyon/usda-havuz-inceleme.md : her eşleşmenin İngilizce kaynak adı
 *     ve değerleri; insan incelemesi için
 * Kalori/makrolar `knowledge/beslenme.md` onayı bekler; bu dosya onaylı değildir.
 */
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const dataDir = process.argv[2];
if (!dataDir) {
  console.error('Kullanım: node scripts/usda-havuz-uret.mjs <csv-klasörü>');
  process.exit(1);
}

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

// Veri setleri: dataDir altındaki alt klasörler
const sets = readdirSync(dataDir)
  .map((d) => join(dataDir, d))
  .filter((p) => statSync(p).isDirectory())
  .flatMap((d) => readdirSync(d).map((x) => join(d, x)).filter((p) => statSync(p).isDirectory()));
const isFoundation = (p) => /foundation/i.test(p);
sets.sort((a, b) => Number(isFoundation(b)) - Number(isFoundation(a)));

const candidates = [];
for (const setDir of sets) {
  const rows = parseCsv(readFileSync(join(setDir, 'food.csv'), 'utf8'));
  rows.shift();
  for (const r of rows) candidates.push({ fdc: r[0], desc: r[2], src: isFoundation(setDir) ? 'Foundation' : 'SR Legacy' });
}

const EXCLUDE = [/babyfood|baby food/i, /restaurant|fast food|mcdonald/i, /dehydrated/i, /powder/i, /\bmix\b/i,
  /\bNFS\b|commodity/i, /frozen/i, /breaded|battered/i, /with sauce/i, /^milk, dry/i, /coconut milk/i];

function findMatch(query) {
  // "=123456" ile başlayan sorgu doğrudan o USDA kaydını seçer.
  if (query.startsWith('=')) return candidates.find((c) => c.fdc === query.slice(1)) ?? null;
  const toks = query.toLowerCase().split(/[\s-]+/).filter(Boolean);
  // Sorgunun kendisi istediği kelimeyi eleme kuralı yok saymaz.
  const rules = EXCLUDE.filter((r) => !r.test(query));
  const hits = candidates.filter((c) => {
    if (rules.some((r) => r.test(c.desc))) return false;
    const words = new Set(c.desc.toLowerCase().split(/[^a-z0-9]+/));
    return toks.every((t) => words.has(t));
  });
  // En kısa açıklama, kaynak: Foundation önce (sort sırası)
  hits.sort((a, b) => a.desc.length - b.desc.length);
  return hits[0] ?? null;
}

// Besin değerleri
const NUT = { kcal: '1008', protein: '1003', fat: '1004', carb: '1005' };
const wanted = new Set(Object.values(NUT));
const kcalFix = new Map();
const mapping = JSON.parse(readFileSync(join(here, 'usda-havuz-kaynak.json'), 'utf8'));
const matches = mapping.map(([tr, kind, query]) => ({ tr, kind, query, hit: findMatch(query) }));
const fdcIds = new Set(matches.filter((m) => m.hit).map((m) => m.hit.fdc));

const values = new Map();
for (const setDir of sets) {
  const rows = parseCsv(readFileSync(join(setDir, 'food_nutrient.csv'), 'utf8'));
  const header = rows.shift();
  const iFdc = header.indexOf('fdc_id');
  const iNut = header.indexOf('nutrient_id');
  const iAmt = header.indexOf('amount');
  for (const r of rows) {
    if (!fdcIds.has(r[iFdc]) || !wanted.has(r[iNut])) continue;
    if (!values.has(r[iFdc])) values.set(r[iFdc], {});
    values.get(r[iFdc])[r[iNut]] = Number(r[iAmt]);
  }
}
void kcalFix;

// Ad ve ID üretimi
const slug = (s) =>
  s.toLowerCase()
    .replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

const pool = readFileSync(join(root, 'src', 'foods.ts'), 'utf8');
const existingNames = new Set([...pool.matchAll(/name: '([^']*)'/g)].map((m) => m[1].toLocaleLowerCase('tr-TR')));

const KINDS = { protein: 'protein', carb: 'carb', fat: 'fat', veg: 'veg', fruit: 'fruit', dairy: 'dairy', drink: 'drink', treat: 'treat', free: 'free' };
// Alerjen/kısıt işaretleri (foods.ts `allowed` bunlara bakar). Adlar tr-TR küçük harfe çevrilip aranır.
const RULES = {
  meat: /tavuk (?!yumurta)|dana|kuzu|hindi (?!stan)|domuz|kıyma|karaciğer|ciğer|pirzola|biftek|rosto|kaburga|et suyu/,
  fish: /somon|alabalık|mezgit|morina|levrek|lüfer|hamsi|palamut|istavrit|sardalya|ringa|yengeç|istiridye|karides|midye|ahtapot|kalamar|çipura|balığı/,
  red: /dana|kuzu|domuz|et suyu|^(?!.*(tavuk|hindi)).*kıyma/,
  egg: /yumurta|omlet|mayonez|\bkek\b|mısır ekmeği/,
  gluten: /ekmek|ekmeği|makarna|bulgur|lavaş|kuskus|yufka|\bkek\b|kurabiye|bisküvi|kraker|galeta|buğday (un|)|arpa|freekeh|müsli|granola|seitan|soya sosu|mısır gevreği/,
  lactose: /^(?!soya|badem|hindistan).*süt|krema|kaymak|tereyağ|dondurma|kurabiye|\bkek\b|pesto|sıcak çikolata|mısır ekmeği|ekşi krema|peynir|yoğurt|kefir|mozzarella|parmesan|cheddar|gouda|ricotta|mascarpone|hellim/,
  nut: /ceviz|badem|fındık|fıstı|kaju|kuru yemiş|pesto|granola|müsli/,
};

const entries = [];
const review = [];
let skipped = 0;
for (const m of matches) {
  if (!m.hit) {
    review.push(`| ${m.tr} | (bulunamadı: ${m.query}) | | | | | |`);
    continue;
  }
  if (existingNames.has(m.tr.toLocaleLowerCase('tr-TR'))) {
    skipped++;
    continue;
  }
  const v = values.get(m.hit.fdc) ?? {};
  if (v[NUT.kcal] == null) {
    review.push(`| ${m.tr} | ${m.hit.desc} | ${m.hit.src} | – | – | – | – |`);
    continue;
  }
  const kcal = Math.round(v[NUT.kcal]);
  const p = Math.round((v[NUT.protein] ?? 0) * 10) / 10;
  const c = Math.round((v[NUT.carb] ?? 0) * 10) / 10;
  const f = Math.round((v[NUT.fat] ?? 0) * 10) / 10;
  const isDrink = m.kind === 'drink';
  const id = `usda_${slug(m.tr)}`;
  const flags = [];
  const lower = m.tr.toLocaleLowerCase('tr-TR');
  for (const [flag, rule] of Object.entries(RULES)) if (rule.test(lower)) flags.push(`${flag}: true`);
  if (m.kind === 'dairy' && !flags.includes('lactose: true')) flags.push('lactose: true');
  if (m.kind === 'treat' || m.kind === 'fruit') flags.push('sweet: true');
  const step = m.kind === 'free' ? 5 : 50;
  const min = m.kind === 'free' ? 5 : 50;
  const max = m.kind === 'free' ? 50 : 300;
  const slots = m.kind === 'free' || m.kind === 'treat' ? "['snack', 'main']" : "['main']";
  const prep = m.query.includes('raw') || m.kind === 'fruit' || m.kind === 'veg' ? 0 : 1;
  entries.push(
    `  { id: '${id}', name: '${m.tr}', kind: '${KINDS[m.kind]}', unit: '${isDrink ? 'ml' : 'g'}', per: 100, kcal: ${kcal}, p: ${p}, c: ${c}, f: ${f}, step: ${step}, min: ${min}, max: ${max}, slots: ${slots}, prep: ${prep}${flags.length ? ', ' + flags.join(', ') : ''} },`
  );
  review.push(`| ${m.tr} | ${m.hit.desc.replace(/\|/g, '/')} | ${m.hit.src} | ${kcal} | ${p} | ${f} | ${c} |`);
}

const header = `// Bu dosya scripts/usda-havuz-uret.mjs ile üretildi. Değerler USDA FoodData
// Central'dan (kamu malı), 100 g başına. Kalori ve makrolar knowledge/beslenme.md
// onayını bekliyor; adlar Türkçe çeviridir, incelenmelidir.
import type { FoodDef } from './foods';

export const USDA_FOODS: FoodDef[] = [
`;
writeFileSync(join(root, 'src', 'foodsUsda.ts'), header + entries.join('\n') + '\n];\n');

mkdirSync(join(root, 'docs', 'revizyon'), { recursive: true });
const doc = [
  '# USDA ile havuz genişletme: inceleme tablosu\n',
  `Eklenen: ${entries.length} besin. Zaten havuzda olan (ad eşleşmesi): ${skipped}. Bulunamayan: ${review.filter((r) => r.includes('bulunamadı')).length}.\n`,
  'Değerler 100 g içindir. Adlar Türkçe çeviridir; eşleşen İngilizce USDA kaydı yanındadır. Onay: knowledge/beslenme.md.\n',
  '| Türkçe ad | USDA kaydı | Kaynak | kcal | protein | yağ | karb. |',
  '|---|---|---|---|---|---|---|',
  ...review,
];
writeFileSync(join(root, 'docs', 'revizyon', 'usda-havuz-inceleme.md'), doc.join('\n') + '\n');
console.log(`eklenen: ${entries.length}, zaten var: ${skipped}, bulunamayan: ${review.filter((r) => r.includes('bulunamadı')).length}`);

#!/usr/bin/env node
/**
 * Et ürünlerini USDA FoodData Central kaydından (SR Legacy, kamu malı) üretir:
 *   node scripts/et-havuz-uret.mjs <FoodData_Central_sr_legacy_food_csv klasörü>
 * Çıktı: src/foodsMeat.ts. Kaynak kayıt her satırın sonunda yazar; değerler
 * knowledge/beslenme.md onayını bekler. `foods.ts` içindeki kalemler değişmez.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// [kimlik, Türkçe ad, USDA kaydı]. Yağ yüzdesi adı geçen kıymada çiğ ağırlığa göredir.
const RED = [
  ['kiyma5', 'Dana kıyma, yağsız %5 (pişmiş)', 171791],
  ['kiyma10', 'Dana kıyma, az yağlı %10 (pişmiş)', 174031],
  ['kiyma15', 'Dana kıyma, orta yağlı %15 (pişmiş)', 174032],
  ['kiyma20', 'Dana kıyma, yağlı %20 (pişmiş)', 171797],
  ['kiyma30', 'Dana kıyma, tam yağlı %30 (pişmiş)', 168651],
  ['kiyma5c', 'Çiğ dana kıyma, yağsız %5', 171790],
  ['kiyma10c', 'Çiğ dana kıyma, az yağlı %10', 174030],
  ['kiyma15c', 'Çiğ dana kıyma, orta yağlı %15', 171796],
  ['kiyma20c', 'Çiğ dana kıyma, yağlı %20', 174036],
  ['kiyma30c', 'Çiğ dana kıyma, tam yağlı %30', 168652],
  ['antrikot', 'Dana antrikot, yağlı (ızgara)', 172165],
  ['antrikot_az', 'Dana antrikot, yağsız (ızgara)', 171237],
  ['kontrfile', 'Dana kontrfile, yağlı (ızgara)', 169539],
  ['kontrfile_az', 'Dana kontrfile, yağsız (ızgara)', 171813],
  ['tbone', 'T-bone biftek (ızgara)', 169464],
  ['bonfile_yagli', 'Dana bonfile, yağlı (ızgara)', 169543],
  ['sirloin_yagli', 'Dana biftek, yağlı (ızgara)', 168727],
  ['nuar', 'Dana but rosto, az yağlı (fırın)', 170627],
  ['dana_kusbasi', 'Dana kuşbaşı, az yağlı (haşlama)', 171203],
  ['dana_kol', 'Dana kol, yağlı (haşlama)', 170213],
  ['dana_gerdan', 'Dana döş, yağlı (haşlama)', 170611],
  ['dana_dos_az', 'Dana döş, yağsız (haşlama)', 170612],
  ['dana_incik', 'Dana incik, yağsız (haşlama)', 169442],
  ['dana_kaburga_yagli', 'Dana kaburga, yağlı (haşlama)', 168613],
  ['sut_dana_kiyma', 'Süt danası kıyma (pişmiş)', 175291],
  ['sut_dana_pirzola', 'Süt danası pirzola, yağsız (ızgara)', 172644],
  ['kuzu_kiyma_cig', 'Çiğ kuzu kıyma, yağlı', 174370],
  ['kuzu_kusbasi', 'Kuzu kuşbaşı, yağsız (ızgara)', 172510],
  ['kuzu_but_yagli', 'Kuzu but, yağlı (fırın)', 174373],
  ['kuzu_bel_pirzola', 'Kuzu bel pirzolası, yağlı (ızgara)', 174375],
  ['kuzu_pirzola_kaburga', 'Kuzu pirzola, yağlı (ızgara)', 174378],
  ['kuzu_kol_yagli', 'Kuzu kol, yağlı (fırın)', 174379],
  ['kuzu_kol_az', 'Kuzu kol, yağsız (fırın)', 172499],
  ['kuzu_incik_yagli', 'Kuzu incik, yağlı (haşlama)', 172482],
  ['kuzu_incik_az', 'Kuzu incik, yağsız (haşlama)', 172484],
  ['kuzu_ciger', 'Kuzu ciğeri (tava)', 172533],
  ['dana_iskembe', 'Dana işkembe (haşlama)', 174769],
  ['dana_dil', 'Dana dil (haşlama)', 170598],
  ['dana_yurek', 'Dana yürek (haşlama)', 169448],
  ['dana_bobrek', 'Dana böbrek (haşlama)', 169450],
  ['dana_salam_az', 'Dana salam, az yağlı', 168101],
  ['keci', 'Keçi eti (fırın)', 175304],
];
const WHITE = [
  ['tavuk_gogus_derili', 'Tavuk göğsü, derili (fırın)', 171075],
  ['tavuk_gogus_haslama', 'Tavuk göğsü, derisiz (haşlama)', 171478],
  ['tavuk_gogus_cig', 'Çiğ tavuk göğsü, derisiz', 171077],
  ['tavuk_but_derili', 'Tavuk but, derili (fırın)', 173617],
  ['tavuk_ust_but_derili', 'Tavuk üst but, derili (fırın)', 173625],
  ['tavuk_kanat_derili', 'Tavuk kanat, derili (fırın)', 173630],
  ['tavuk_butun_haslama', 'Bütün tavuk, derisiz (haşlama)', 171451],
  ['tavuk_butun_derili', 'Bütün tavuk, derili (haşlama)', 171051],
  ['tavuk_yurek', 'Tavuk yüreği (haşlama)', 171059],
  ['hindi_gogus_derili', 'Hindi göğsü, derili (fırın)', 171492],
  ['hindi_salam', 'Hindi salam', 172937],
  ['hindi_sosis', 'Hindi sosis', 171625],
  ['ordek_derisiz', 'Ördek eti, derisiz (fırın)', 172411],
  ['ordek_derili', 'Ördek eti, derili (fırın)', 172409],
  ['kaz_derisiz', 'Kaz eti, derisiz (fırın)', 172414],
  ['bildircin', 'Bıldırcın (pişmiş)', 169902],
  ['tavsan', 'Tavşan eti (haşlama)', 174346],
];

const dir = process.argv[2];
if (!dir) throw new Error('Kullanım: node scripts/et-havuz-uret.mjs <csv-klasörü>');
// SR Legacy satırlarında yalnızca metin sütunlarında virgül olur; tırnaklı alanlar bölünmez
const rows = (file) =>
  readFileSync(join(dir, file), 'utf8').trim().split('\n').slice(1)
    .map((l) => [...l.matchAll(/"((?:[^"]|"")*)"(?:,|\r?$)/g)].map((m) => m[1].replace(/""/g, '"')));
const desc = new Map(rows('food.csv').map((r) => [r[0], r[2]]));
const NUT = { 1008: 'kcal', 1003: 'p', 1005: 'c', 1004: 'f' };
const val = new Map();
for (const r of rows('food_nutrient.csv')) {
  if (!NUT[r[2]]) continue;
  if (!val.has(r[1])) val.set(r[1], {});
  val.get(r[1])[NUT[r[2]]] = Number(r[3]);
}
const r1 = (n) => Math.round(n * 10) / 10;
const line = (red) => ([id, name, fdc]) => {
  const v = val.get(String(fdc));
  if (!v || [v.kcal, v.p, v.c, v.f].some((n) => n == null)) throw new Error(`eksik değer: ${name} ${fdc}`);
  const deli = /salam|sosis/.test(name);
  return `  // USDA ${fdc}: ${desc.get(String(fdc))}\n  { id: 'et_${id}', name: '${name}', kind: 'protein', unit: 'g', per: 100, kcal: ${Math.round(v.kcal)}, p: ${r1(v.p)}, c: ${r1(v.c)}, f: ${r1(v.f)}, step: 10, min: ${deli ? 20 : 50}, max: ${deli ? 100 : 300}, slots: [${deli ? "'breakfast', 'snack'" : "'main'"}], prep: ${deli ? 0 : /fırın|haşlama/.test(name) ? 2 : 1}, meat: true${red ? ', red: true' : ''} },`;
};
const out = `// Bu dosya scripts/et-havuz-uret.mjs ile üretildi; elle düzenlemeyin. Değerler USDA
// FoodData Central (SR Legacy, kamu malı), 100 g başına. Kesim adları en yakın Türkçe
// karşılıktır; knowledge/beslenme.md onayını bekliyor.
import type { FoodDef } from './foods';

export const MEAT_FOODS: FoodDef[] = [
${[...RED.map(line(true)), ...WHITE.map(line(false))].join('\n')}
];
`;
writeFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'foodsMeat.ts'), out);
console.log(`${RED.length + WHITE.length} besin yazıldı`);

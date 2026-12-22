#!/usr/bin/env node
/**
 * Besin havuzunu (src/foods.ts) USDA FoodData Central ile karşılaştırır.
 *
 *   FDC_API_KEY=... node scripts/fdc-karsilastir.mjs > fdc-rapor.md
 *
 * - API anahtarı ücretsiz: https://fdc.nal.usda.gov/api-key-signup
 * - FDC verisi ABD kamu malıdır (U.S. Government Work / public domain).
 * - Yalnızca Foundation ve SR Legacy setlerinde arar (marka ürünleri değil).
 * - foods.ts'ye YAZMAZ. Çıktı bir rapordur; hangi değerin değişeceği
 *   knowledge/beslenme.md'deki onay sürecine bağlı (insan imzası).
 *
 * Değerler 100 g içindir; havuzda `per` 100 g olmayan (adet, 10 g) satırlar
 * 100 g'a ölçeklenerek karşılaştırılır, `adet` birimli satırlar atlanır.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const key = process.env.FDC_API_KEY;
if (!key) {
  console.error('FDC_API_KEY ortam değişkeni gerekli (https://fdc.nal.usda.gov/api-key-signup).');
  process.exit(1);
}

const map = JSON.parse(readFileSync(join(here, 'fdc-map.json'), 'utf8')).items;
const foodsSrc = readFileSync(join(here, '..', 'src', 'foods.ts'), 'utf8');

/** foods.ts içinden tek satırlık FoodDef nesnelerini okur (id, name, unit, per, kcal, p, c, f). */
function poolEntry(id) {
  const line = foodsSrc.split('\n').find((l) => l.includes(`id: '${id}'`));
  if (!line) return null;
  const get = (k) => {
    const m = line.match(new RegExp(`\\b${k}: ([\\d.]+)`));
    return m ? Number(m[1]) : null;
  };
  const name = line.match(/name: '([^']*)'/)?.[1];
  const unit = line.match(/unit: '(g|ml|adet)'/)?.[1];
  return { id, name, unit, per: get('per'), kcal: get('kcal'), p: get('p'), c: get('c'), f: get('f') };
}

const NUTRIENT = { kcal: [1008, 2047, 2048], p: [1003], c: [1005], f: [1004], fiber: [1079], sugar: [2000, 1063], sodium: [1093] };

function pick(food, ids) {
  for (const id of ids) {
    const n = food.foodNutrients?.find((x) => x.nutrientId === id || x.nutrient?.id === id);
    if (n) return n.value ?? n.amount ?? null;
  }
  return null;
}

async function search(query) {
  const url = new URL('https://api.nal.usda.gov/fdc/v1/foods/search');
  url.searchParams.set('api_key', key);
  url.searchParams.set('query', query);
  url.searchParams.set('dataType', 'Foundation,SR Legacy');
  url.searchParams.set('pageSize', '1');
  const res = await fetch(url, { headers: { 'User-Agent': 'KiloTakip-fdc-karsilastir' } });
  if (!res.ok) throw new Error(`FDC ${res.status} — ${query}`);
  const data = await res.json();
  return data.foods?.[0] ?? null;
}

const pct = (a, b) => (b ? Math.round(((a - b) / b) * 100) : null);
const rows = [];
for (const item of map) {
  const pool = poolEntry(item.id);
  if (!pool) {
    rows.push(`| ${item.id} | — | havuzda yok | | | | | |`);
    continue;
  }
  if (pool.unit === 'adet' || !pool.per) {
    rows.push(`| ${item.id} | ${pool.name} | adet birimli, atlandı | | | | | |`);
    continue;
  }
  const k = 100 / pool.per;
  const food = await search(item.query);
  if (!food) {
    rows.push(`| ${item.id} | ${pool.name} | FDC'de bulunamadı | | | | | |`);
    continue;
  }
  const v = Object.fromEntries(Object.entries(NUTRIENT).map(([n, ids]) => [n, pick(food, ids)]));
  const ours = { kcal: pool.kcal * k, p: pool.p * k, c: pool.c * k, f: pool.f * k };
  const d = pct(ours.kcal, v.kcal);
  const flag = d != null && Math.abs(d) >= 15 ? ' ⚠' : '';
  rows.push(
    `| ${item.id} | ${pool.name} | ${food.description} (${food.fdcId}) | ${Math.round(ours.kcal)} / ${Math.round(v.kcal ?? 0)}${flag} | ${ours.p.toFixed(1)} / ${(v.p ?? 0).toFixed(1)} | ${ours.c.toFixed(1)} / ${(v.c ?? 0).toFixed(1)} | ${ours.f.toFixed(1)} / ${(v.f ?? 0).toFixed(1)} | ${v.fiber ?? '—'} / ${v.sugar ?? '—'} / ${v.sodium ?? '—'} |`
  );
  await new Promise((r) => setTimeout(r, 250));
}

console.log('# Besin havuzu — USDA FDC karşılaştırması\n');
console.log(`Tarih: ${new Date().toISOString().slice(0, 10)}. Değerler 100 g için, "bizim / FDC". ⚠ = kalori farkı %15 ve üstü.\n`);
console.log('| id | Havuz adı | FDC eşleşmesi | kcal | protein | karb | yağ | FDC lif g / şeker g / sodyum mg |');
console.log('|---|---|---|---|---|---|---|---|');
for (const r of rows) console.log(r);

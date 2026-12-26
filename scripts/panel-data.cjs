/**
 * Yönetici panelinin hareket ve besin listesi: node scripts/panel-data.cjs > admin/data.json
 * Web yayınında üretilir; depoya girmez.
 */
require('./ts-loader.cjs');
const { EXERCISES } = require('../src/exercises.ts');
const { FOODS } = require('../src/foods.ts');

process.stdout.write(
  JSON.stringify({
    exercises: EXERCISES.map((e) => e.name),
    foods: FOODS.filter((f) => !f.only || f.only.includes('tr')).map((f) => [f.name, f.unit, f.per, f.kcal, f.p, f.c, f.f]),
  })
);

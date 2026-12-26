import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readMenu, readProgram, readReminders, readTargets, targetWeightAllowed } from '../src/coach';

test('koç programı: bozuk ve boş satırlar atılır', () => {
  const r = readProgram([
    { day: 'Üst', exercises: [{ name: 'Bench Press', sets: '3 x 8', kcal: '90', zararli: 1 }, { sets: '3' }, null], cardio: 5 },
    { day: 'Boş', exercises: [] },
  ])!;
  assert.deepEqual(r, [
    { day: 'Üst', exercises: [{ name: 'Bench Press', sets: '3 x 8', rpe: '', start: '', note: '', kcal: '90' }], cardio: null },
  ]);
  for (const bad of [null, {}, 'x', [], [1]]) assert.equal(readProgram(bad), null);
});

test('koç diyeti: yalnızca bilinen gün, öğün ve sayılar girer', () => {
  const r = readMenu({
    0: { Öğle: [{ name: 'Pilav 100 g', kcal: 130.04, p: 'x', c: -5, f: 1, sodium: 5 }, {}], Gece: [{ name: 'a' }] },
    9: { Öğle: [{ name: 'a' }] },
  });
  assert.deepEqual(r, { 0: { Öğle: [{ name: 'Pilav 100 g', kcal: 130, p: 0, c: 0, f: 1, sodium: 5 }] } });
  for (const bad of [null, [], 'x', { 0: { Öğle: 'x' } }]) assert.equal(readMenu(bad), null);
});

test('koç hedefi: eksik ya da sınır dışı değer bütün gönderiyi geçersiz kılar', () => {
  const ok = { kcal: 2000.4, protein: 150, carbs: 200, fat: 66, waterGoalMl: 2500, targetWeight: 75.04 };
  assert.deepEqual(readTargets(ok), { ...ok, kcal: 2000, targetWeight: 75 });
  for (const bad of [{ kcal: '2000' }, { fat: -1 }, { waterGoalMl: 0 }, { targetWeight: 5 }]) {
    assert.equal(readTargets({ ...ok, ...bad }), null);
  }
});

test('koç hatırlatması: geçerli alanlar değişir, gerisi kalır', () => {
  const cur = {
    weight: { enabled: true, hour: 8, minute: 0 },
    water: { enabled: true, start: { hour: 8, minute: 0 }, end: { hour: 23, minute: 0 }, intervalHours: 2 },
    measure: { enabled: false, days: [6], hour: 9, minute: 0 },
    meals: { enabled: false, leadMinutes: 60, items: [{ key: 'lunch', label: 'Öğle yemeği', enabled: true, hour: 13, minute: 0 }] },
  };
  const r = readReminders(
    {
      weight: { enabled: false, hour: 25, minute: 0 },
      water: { intervalHours: 3, start: { hour: 9, minute: 30 } },
      meals: { enabled: true, items: [{ key: 'lunch', hour: 12, minute: 15 }, { key: 'x', enabled: true }] },
    },
    cur
  )!;
  assert.deepEqual(r.weight, { enabled: false, hour: 8, minute: 0 });
  assert.deepEqual(r.water, { ...cur.water, intervalHours: 3, start: { hour: 9, minute: 30 } });
  assert.deepEqual(r.measure, cur.measure);
  assert.deepEqual(r.meals.items, [{ key: 'lunch', label: 'Öğle yemeği', enabled: true, hour: 12, minute: 15 }]);
  assert.equal(readReminders({}, cur), null);
});

test('hedef kilo: kurulum sınırı ve amacın yönü', () => {
  assert.equal(targetWeightAllowed(75, 'lose', 80), true);
  assert.equal(targetWeightAllowed(95, 'lose', 80), false);
  assert.equal(targetWeightAllowed(25, 'lose', 80), false);
  assert.equal(targetWeightAllowed(75, 'gain', 80), false);
  assert.equal(targetWeightAllowed(75, 'maintain', null), true);
});

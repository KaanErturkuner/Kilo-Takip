import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readMenu, readProgram } from '../src/coach';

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

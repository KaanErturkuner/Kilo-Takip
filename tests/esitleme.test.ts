import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mergeSnapshots, sameHashes, snapshotHashes as H } from '../src/sync';

const empty: any = {
  version: 1, weights: [], diets: [], analyses: [], workouts: [], measures: [], shoppingChecked: [], shoppingExtra: [],
  plan: null, water: [], gymSessions: [], gymDraft: null, labNotes: [], labFiles: [], dietLogs: [], userFoods: [],
  recipes: [], settings: {},
};
const meal = (name: string, items: unknown[] = []) => ({ meal: name, state: 'pending', items });
const B: any = {
  ...empty,
  syncV: 2,
  plan: { program: [1], targets: { kcal: 2000, p: 1 } },
  settings: { goal: 'lose', name: 'x', onboardedAt: 'x' },
  weights: [1, 2, 3, 4, 5].map((i) => ({ date: `0${i}`, kg: 80 + i })),
  water: [{ id: 'w1', date: '1', ml: 1500 }],
  dietLogs: [{ date: '1', meals: [meal('Öğle', [{ name: 'a' }])] }],
};
const base: any = { stamp: '1', hashes: H(B) };
const merge = (local: any, remote: any, b: any = base) => mergeSnapshots(local, remote, b) as any;

test('iki cihazdaki farklı değişiklikler birlikte kalır', () => {
  const m = merge(
    { ...B, water: [...B.water, { id: 'w2', date: '2', ml: 200 }] },
    { ...B, plan: { program: [2], targets: { kcal: 1800, p: 1 } }, settings: { ...B.settings, goal: 'gain' } }
  );
  assert.equal(m.water.length, 2);
  assert.equal(m.plan.program[0], 2);
  assert.equal(m.settings.goal, 'gain');
});

test('silinen kayıt iki yönde de geri gelmez', () => {
  const less = { ...B, weights: B.weights.slice(1) };
  assert.equal(merge(less, B).weights.length, 4);
  assert.equal(merge(B, less).weights.length, 4);
});

test('aynı güne iki cihazda eklenen öğünler birleşir', () => {
  const add = (name: string) => ({ ...B, dietLogs: [{ date: '1', meals: [...B.dietLogs[0].meals, meal(name)] }] });
  assert.equal(merge(add('Akşam'), add('Kahvaltı')).dietLogs[0].meals.length, 3);
});

test('telefondaki depo boşalırsa bulut geri gelir; bilinçli sıfırlama uygulanır', () => {
  const local = { ...empty, settings: { def: 1 } };
  assert.equal(merge(local, B).weights.length, 5);
  assert.equal(merge(local, B, { ...base, reset: true }).weights.length, 0);
});

test('eski sürüm eksik yazarsa kayıt kaybolmaz', () => {
  assert.equal(merge(B, { ...B, syncV: undefined, weights: B.weights.slice(0, 3) }).weights.length, 5);
});

test('haftalık programda farklı günler birleşir', () => {
  const w = (weekMenu: any) => ({ ...B, settings: { ...B.settings, weekMenu } });
  const f = [{ name: 'a' }];
  const o = w({ 0: { Öğle: f } });
  const m = merge(w({ 0: { Öğle: f }, 2: { Akşam: f } }), w({ 0: { Öğle: f }, 1: { Akşam: f } }), { stamp: '1', hashes: H(o) });
  assert.equal(Object.keys(m.settings.weekMenu).length, 3);
});

test('Sağlık tartısı başka cihazda elle girileni ezmez', () => {
  const add = (w: any) => ({ ...B, weights: [...B.weights, w] });
  const m = merge(add({ date: '09', kg: 80.6, source: 'health' }), add({ date: '09', kg: 80, note: 'n' }));
  assert.equal(m.weights.find((w: any) => w.date === '09').note, 'n');
});

test('değişiklik yoksa özet aynı kalır', () => {
  assert.ok(sameHashes(H(merge(B, B)), base.hashes));
});

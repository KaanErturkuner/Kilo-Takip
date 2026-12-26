import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calorieSuggestion } from '../src/calorieSuggest';
import { buildDailyCsv, csvCell } from '../src/csvExport';
import { scrub } from '../src/errorReport';
import { exerciseHistory } from '../src/gym';
import { dailyWeights, newHealthWeights } from '../src/healthWeights';
import { energyConsistent, photoAccuracy } from '../src/photoAccuracy';
import { setPortion } from '../src/portion';
import { perPortion } from '../src/recipeFood';
import { goalEta, trendSeries, weeklyRate } from '../src/trend';
import { addDays, weekStart } from '../src/utils';
import { copyDay, plannedDay, setPlanned, weekdayIndex } from '../src/weekMenu';

const food = (name: string, kcal: number) => ({ name, kcal, p: 10, c: 20, f: 5 });
const day = (date: string, kcal: number) =>
  ({ date, meals: [{ meal: 'Öğle', state: 'done', items: [food('x', kcal)] }] }) as any;
const days = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i));

test('trend tek tartıdan az etkilenir, aynı günün son kaydını alır', () => {
  const s = trendSeries([{ date: '2026-12-01', kg: 80 }, { date: '2026-12-02', kg: 90 }, { date: '2026-12-02', kg: 82 }]);
  assert.deepEqual(s.map((x) => x.trend), [80, 80.2]);
});

test('haftalık hız ve hedef tarihi', () => {
  const s = days('2026-12-01', 15).map((date, i) => ({ date, kg: 0, trend: 80 - i * 0.1 }));
  assert.equal(weeklyRate(s, '2026-12-15'), -0.7);
  assert.equal(weeklyRate(s.slice(0, 2), '2026-12-15'), null);
  assert.equal(goalEta(80, 79.5, -0.5, '2026-12-15'), '2026-12-22');
  assert.equal(goalEta(80, 85, -0.7, '2026-12-15'), null);
});

test('kalori önerisi: yeterli kayıt yoksa öneri yok, alt sınırın altına inmez', () => {
  const series = days('2026-12-01', 15).map((date) => ({ date, kg: 80, trend: 80 }));
  const diet = days('2026-12-01', 14).map((d) => day(d, 2000));
  const r = calorieSuggestion(series, diet, '2026-12-15', 80, 80)!;
  assert.equal(r.expenditure, 2000);
  assert.equal(r.suggestedTarget, 2000);
  assert.equal(calorieSuggestion(series, diet.slice(0, 5), '2026-12-15', 80, 80), null);
  const low = days('2026-12-01', 14).map((d) => day(d, 900));
  assert.equal(calorieSuggestion(series, low, '2026-12-15', 80, 70)!.suggestedTarget, 1200);
});

test('porsiyon ve tarif payı oransal', () => {
  const f = setPortion(food('Yoğurt 200 g', 120), 100);
  assert.equal(f.name, 'Yoğurt 100 g');
  assert.equal(f.kcal, 60);
  assert.equal(perPortion([food('a', 300), food('b', 100)], 4).kcal, 100);
});

test('hafta: pazartesi başlar, gün kopyalanır', () => {
  assert.equal(weekStart('2026-12-27'), '2026-12-21');
  assert.equal(weekdayIndex('2026-12-21'), 0);
  assert.equal(weekdayIndex('2026-12-27'), 6);
  const menu = setPlanned(undefined, 0, 'Öğle', [food('a', 1)]);
  assert.equal(plannedDay(copyDay(menu, 0, [3]), 3).length, 1);
  assert.equal(plannedDay(menu, 3).length, 0);
});

test('Sağlık tartısı: günün son kaydı alınır, sınır dışı atılır', () => {
  const at = (s: string) => new Date(`2026-12-${s}`);
  const r = dailyWeights([
    { at: at('01T20:00:00'), kg: 81.04 },
    { at: at('01T08:00:00'), kg: 80 },
    { at: at('02T08:00:00'), kg: 5 },
  ]);
  assert.deepEqual(r, [{ date: '2026-12-01', kg: 81, source: 'health' }]);
});

test('Sağlık tartısı: elle girilen değişmez, silinen geri gelmez, yeni ve değişen alınır', () => {
  const h = (date: string, kg: number) => ({ date, kg, source: 'health' as const });
  const r = newHealthWeights(
    [{ date: '1', kg: 80 }, h('2', 80), h('3', 80)],
    [h('1', 81), h('2', 81), h('3', 80), h('4', 81), h('5', 81)],
    ['4']
  );
  assert.deepEqual(r.map((x) => x.date), ['2', '5']);
});

test('hareket gelişimi: en ağır, hacim, tekrar', () => {
  const set = (exercise: string, weight?: number, reps?: number) => ({ id: '', exercise, weight, reps });
  const s = [
    { date: '2026-12-03', sets: [set('Squat', 70, 5)] },
    { date: '2026-12-01', sets: [set('Squat', 60, 8), set('Squat', 65, 5), set('Bench', 40, 8), set('Squat', 99, 0)] },
  ] as any;
  assert.deepEqual(exerciseHistory(s, 'Squat', 'weight').map((x) => x.value), [65, 70]);
  assert.deepEqual(exerciseHistory(s, 'Squat', 'volume').map((x) => x.value), [805, 350]);
  assert.deepEqual(exerciseHistory(s, 'Squat', 'reps').map((x) => x.value), [8, 5]);
});

test('fotoğraf doğruluğu ve enerji tutarlılığı', () => {
  assert.equal(photoAccuracy([]), null);
  assert.deepEqual(photoAccuracy([{ est: 110, act: 100 }, { est: 80, act: 100 }]), { n: 2, off: 15, bias: -5 });
  assert.equal(energyConsistent({ kcal: 165, p: 31, c: 0, f: 3.6 }), true);
  assert.equal(energyConsistent({ kcal: 400, p: 10, c: 10, f: 1 }), false);
});

test('CSV hücresi ve hata metni temizliği', () => {
  assert.equal(csvCell('a,"b"'), '"a,""b"""');
  assert.match(buildDailyCsv([{ date: '2026-12-01', kg: 80 }], [day('2026-12-01', 500)]), /2026-12-01,80,500,10,20,5/);
  assert.equal(scrub('ali.veli@ornek.com 5551234567 hata 42'), '<e-posta> <sayı> hata 42');
});

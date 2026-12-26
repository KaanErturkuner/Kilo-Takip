import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Caution, cautionAllowed, equipmentAllowed, exerciseByName, EXERCISES, levelAllowed, needsGear } from '../src/exercises';
import { isOpenDraft, swapInSession, swappedName } from '../src/gym';
import { generateProgram } from '../src/programGen';
import { alternativesFor, placeOf, swapExercise } from '../src/swap';
import { GymSession } from '../src/types';

const PLACES = ['gym', 'home', 'bodyweight'] as const;
const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
const DAYS = [2, 3, 4, 5, 6] as const;
const CAUTIONS: Caution[][] = [[], ['knee'], ['lowBack'], ['shoulder'], ['elbow', 'wrist']];

test('önerilen program: yer, seviye ve sakatlık süzgeci hiçbir birleşimde sızmaz', () => {
  for (const place of PLACES)
    for (const level of LEVELS)
      for (const daysPerWeek of DAYS)
        for (const minutes of [30, 60, 90] as const)
          for (const cautions of CAUTIONS) {
            if (place === 'bodyweight' && daysPerWeek > 4) continue; // ekranda sunulmuyor
            const tag = JSON.stringify({ place, level, daysPerWeek, minutes, cautions });
            const program = generateProgram({ place, level, daysPerWeek, minutes, cautions, goal: 'lose' });
            assert.equal(program.length, daysPerWeek, tag);
            assert.equal(new Set(program.map((d) => d.day)).size, daysPerWeek, tag);
            for (const d of program) {
              assert.ok(d.exercises.length > 1, `boş gün ${tag} ${d.day}`);
              assert.equal(new Set(d.exercises.map((e) => e.name)).size, d.exercises.length, tag);
              for (const e of d.exercises) {
                const def = exerciseByName(e.name)!;
                assert.ok(place === 'gym' || !needsGear(def), `alet ${tag} ${e.name}`);
                assert.ok(equipmentAllowed(def, place) && levelAllowed(def, level) && cautionAllowed(def, cautions), `${tag} ${e.name}`);
              }
            }
          }
});

test('hareket değiştirme: aynı kas, süzgeçlere uygun, günde olmayan', () => {
  const opts = alternativesFor('Bench Press', ['Şınav'], { place: 'home', level: 'beginner', cautions: ['shoulder'] });
  assert.ok(opts.length > 0);
  for (const e of opts) {
    assert.equal(e.muscle, 'chest');
    assert.notEqual(e.name, 'Şınav');
    assert.ok(equipmentAllowed(e, 'home') && levelAllowed(e, 'beginner') && cautionAllowed(e, ['shoulder']));
  }
  assert.deepEqual(alternativesFor('Elle yazılmış hareket', [], { cautions: [] }), []);
});

test('hareket değiştirme: aynı tipte kişinin set değerleri korunur', () => {
  const row = { name: 'Bench Press', sets: '6 x 3', rpe: '9', start: '', note: '' };
  const next = exerciseByName('Şınav')!;
  const out = swapExercise(row, next, 'lose', 'beginner');
  assert.equal(out.name, 'Şınav');
  assert.equal(out.sets, '6 x 3');
});

test('sakatlık etiketi: §7 tablosundaki hareket aileleri etiketsiz kalmaz', () => {
  const rules: [RegExp, Caution][] = [
    [/squat|lunge|leg extension|step up/i, 'knee'],
    [/deadlift|barbell row|meadows|rdl/i, 'lowBack'],
    [/bench press|(dumbbell|smith machine) göğüs press|eğimli dumbbell press|\bdips?\b|upright row/i, 'shoulder'],
    [/skull|overhead.*triceps|triceps.*overhead|tepeden/i, 'elbow'],
  ];
  const miss = EXERCISES.flatMap((e) =>
    rules.filter(([re, c]) => re.test(e.name) && !e.stress?.includes(c)).map(([, c]) => `${e.id}:${c}`)
  );
  assert.deepEqual(miss, []);
});

test('salonda süreye düşen hareket sayısı dolar, itme çekmeyi ezmez', () => {
  for (const daysPerWeek of DAYS)
    for (const [minutes, n] of [[30, 4], [60, 6], [90, 8]] as const) {
      const p = generateProgram({ place: 'gym', level: 'beginner', daysPerWeek, minutes, goal: 'muscle' });
      for (const d of p) assert.equal(d.exercises.length, n, `${daysPerWeek}/${minutes} ${d.day}`);
      const sets = (ms: string[]) =>
        p.flatMap((d) => d.exercises).reduce((t, e) => t + (ms.includes(exerciseByName(e.name)!.muscle) ? parseInt(e.sets, 10) : 0), 0);
const push = sets(['chest', 'shoulder', 'triceps']);
      const pull = sets(['back', 'biceps', 'trap']);
      // Eşik antrenman kuralı değil; bugünkü dengenin bozulmasını yakalar
      assert.ok(push <= pull * 1.6, `${daysPerWeek}/${minutes} itme ${push} çekme ${pull}`);
    }
});

test('seansta değiştirme: yalnız o gün, zincir geri döner, çakışma reddedilir', () => {
  const base: GymSession = { id: 'x', date: '2026-01-01', type: 'other', programDay: '1. A', startedAt: '10:00', sets: [] };
  assert.equal(isOpenDraft(base), false);
  const b = swapInSession(base, ['A', 'C'], 'A', 'B');
  assert.equal(swappedName(b, 'A'), 'B');
  assert.equal(swappedName({ ...b, programDay: '2. B' }, 'A'), 'A');
  assert.equal(swappedName(swapInSession(b, ['A', 'C'], 'B', 'A'), 'A'), 'A');
  assert.equal(swapInSession(base, ['A', 'C'], 'A', 'C'), base);
});

test('eski programda yer hareketlerden çıkarılır', () => {
  const day = (name: string) => [{ day: '1', cardio: null, exercises: [{ name, sets: '', rpe: '', start: '', note: '' }] }];
  assert.equal(placeOf(day('Şınav')), 'bodyweight');
  assert.equal(placeOf(day('Goblet Squat')), 'home');
  assert.equal(placeOf(day('Bench Press')), 'gym');
});

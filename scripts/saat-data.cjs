/**
 * Saat denemesinin program ve hareket çizimleri: node scripts/saat-data.cjs > site/saat/data.json
 * Çizimler uygulamadaki ExerciseAnim'den alınır: her çizginin başlangıç ve bitiş hâli.
 */
require('./ts-loader.cjs');
const Module = require('module');

const jsx = (type, props) => ({ type, props: props ?? {} });
let duration = 0;
// Döngünün başı `a`, ortası `b` duruşudur; aradaki yumuşak geçişi saat ekranı kurar
const value = { interpolate: ({ outputRange }) => [outputRange[0], outputRange[4]], setValue() {} };
const over = (base, extra) => new Proxy(base, { get: (o, k) => extra[k] ?? o[k] });
const react = { useMemo: (f) => f(), useEffect: (f) => void f(), Fragment: 'fragment', createElement: jsx };
react.default = react;
const extras = {
  react,
  'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'fragment' },
  'react-native-svg': { default: 'svg', Circle: 'circle', Line: 'line', Path: 'path' },
  'react-native': {
    Animated: {
      createAnimatedComponent: (c) => c,
      Value: function () { return value; },
      timing: (_, o) => { duration = o.duration; },
      loop: () => ({ start() {}, stop() {} }),
    },
  },
};
const load = Module._load;
Module._load = function (request, ...rest) {
  const base = load.call(this, request, ...rest);
  return extras[request] ? over(base, extras[request]) : base;
};
const { ExerciseAnim } = require('../src/components/ExerciseAnim.tsx');
const { exerciseByName } = require('../src/exercises.ts');
const pilates = Object.values(require('../src/pilates.ts')).filter(Array.isArray).flat();
const { PRESETS, buildPreset } = require('../src/programPresets.ts');
const { generateProgram } = require('../src/programGen.ts');
const { colors } = require('../src/themeContext.tsx');

const n1 = (x) => Math.round(x * 10) / 10;
const pair = (v) => (Array.isArray(v) ? v.map(n1) : [n1(v), n1(v)]);

/** Bileşenin ağacını gezer, çizgi ve daireleri [koordinatlar, kalınlık, vurgu mu, saydamlık] olarak toplar. */
function shapes(node, out = []) {
  if (Array.isArray(node)) node.forEach((x) => shapes(x, out));
  else if (node?.type) {
    const { type, props: p } = node;
    if (typeof type === 'function') shapes(type(p), out);
    else if (type === 'line' || type === 'circle') {
      const at = type === 'line' ? [p.x1, p.y1, p.x2, p.y2] : [p.cx, p.cy, p.r];
      out.push([at.map(pair), p.strokeWidth, p.stroke === colors.accent ? 1 : 0, p.strokeOpacity ?? 1]);
    } else if (type === 'path') throw new Error('path çizimi desteklenmiyor');
    else shapes(p.children, out);
  }
  return out;
}

const drawings = {};
const day = (d) => ({
  name: d.day,
  exercises: d.exercises.map((e) => {
    const def = exerciseByName(e.name) ?? pilates.find((x) => x.name === e.name);
    if (def && !drawings[def.id]) {
      const lines = shapes(ExerciseAnim({ exercise: def }));
      if (lines.length) drawings[def.id] = { ms: duration, lines };
    }
    const [, sets, reps] = e.sets.match(/^(\d+) x (.+)$/) ?? [null, '3', e.sets];
    return { name: e.name, id: def?.id, sets: Number(sets), reps, body: def?.equipment === 'bodyweight' };
  }),
});
const preset = (key) => buildPreset(PRESETS.find((p) => p.key === key), 'beginner', 'muscle', []).program.map(day);

process.stdout.write(
  JSON.stringify({
    programs: [
      { name: 'Spor salonu', days: generateProgram({ daysPerWeek: 3, goal: 'muscle', level: 'beginner', place: 'gym', cardio: 'none' }).map(day) },
      { name: 'Ev, aletsiz', days: preset('calisthenicsFull') },
      { name: 'Mat pilates', days: preset('pilatesMat') },
    ],
    drawings,
  })
);

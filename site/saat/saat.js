/**
 * Apple Watch uygulamasının tarayıcıda denenen taslağı. Hesaba bağlanmaz; durum
 * yalnızca bu tarayıcıda tutulur. Program ve çizimler data.json'dan gelir
 * (scripts/saat-data.cjs üretir).
 */
const $ = (id) => document.getElementById(id);
const screen = $('screen');
const SIZES = { '41 mm': [176, 215], '45 mm': [198, 242], '49 mm': [205, 251] };
const REST = 60; // uygulamanın varsayılanı (src/restTimer.ts)
const KG_STEP = 2.5;
const GOAL = { water: 2500, kcal: 2200, eaten: 1340 };
const KEY = 'saat-deneme';

const today = () => new Date().toLocaleDateString('sv');
const fresh = () => ({ day: today(), water: 750, lastAdd: 0, program: 0, size: '45 mm', design: 'mini', kg: {}, session: null, doneDay: null, lastDay: null });
let S = fresh();
try {
  S = { ...S, ...JSON.parse(localStorage.getItem(KEY)) };
} catch { /* bozuk ya da kapalı depo: baştan başlar */ }
/** Gün değiştiyse su ve "bugün yapıldı" işareti sıfırlanır; sıradaki antrenman korunur. */
const rollDay = () => {
  if (S.day === today()) return false;
  Object.assign(S, { day: today(), water: 0, lastAdd: 0, doneDay: null });
  return true;
};
rollDay();
if (!SIZES[S.size]) S.size = '45 mm';
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* depo kapalı */ } };

let DATA = null;
/** view: home | days | count | work | rest | summary. x, y: sayfa konumu. */
let ui = { view: 'home', x: 0, y: 0, focus: null };
let summary = null;
let countEnd = 0;

/* ---------------------------------------------------------------- yardımcılar */
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids.flat(Infinity).filter((k) => k || k === 0));
  return n;
};
const div = (className, ...kids) => el('div', { className }, ...kids);
const btn = (className, label, onclick, a11y) => {
  const b = el('button', { className, onclick }, label);
  if (a11y) b.setAttribute('aria-label', a11y);
  return b;
};
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs, ...kids) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  n.append(...kids);
  return n;
};
const mmss = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const num = (x) => x.toLocaleString('tr-TR', { maximumFractionDigits: 1 });
const buzz = (pattern) => {
  navigator.vibrate?.(pattern);
  screen.classList.remove('buzz');
  void screen.offsetWidth;
  screen.classList.add('buzz');
};

/** Oranı gösteren halka; `width` 100'lük tuvaldeki kalınlık. */
function ring(frac, color, r, width) {
  const c = 2 * Math.PI * r;
  const base = { cx: 50, cy: 50, r, fill: 'none', 'stroke-width': width, stroke: color };
  return [
    svg('circle', { ...base, 'stroke-opacity': 0.22 }),
    svg('circle', { ...base, class: 'arc', 'stroke-linecap': 'round', transform: 'rotate(-90 50 50)', 'stroke-dasharray': `${Math.min(1, frac) * c} ${c}` }),
  ];
}

/** Mini'nin yüzü, merkezi (0,0). mood: happy | rest | proud */
function face(r, mood) {
  const ink = { fill: 'none', stroke: '#14122E', 'stroke-width': r * 0.11, 'stroke-linecap': 'round' };
  const eye = (x) => (mood === 'rest' || mood === 'proud'
    ? svg('path', { ...ink, d: `M${x - r * 0.15} ${-r * 0.02} q${r * 0.15} ${mood === 'rest' ? r * 0.16 : -r * 0.22} ${r * 0.3} 0` })
    : svg('g', { class: 'eye' }, svg('ellipse', { cx: x, cy: -r * 0.05, rx: r * 0.13, ry: r * 0.18, fill: '#14122E' }), svg('circle', { cx: x + r * 0.05, cy: -r * 0.12, r: r * 0.05, fill: '#fff' })));
  const cheek = (x) => svg('ellipse', { cx: x, cy: r * 0.22, rx: r * 0.16, ry: r * 0.1, fill: '#F08CB4', opacity: 0.7 });
  return [svg('circle', { r, fill: 'url(#mini)' }), svg('ellipse', { cx: -r * 0.35, cy: -r * 0.55, rx: r * 0.32, ry: r * 0.17, fill: '#fff', opacity: 0.35, transform: `rotate(-24 ${-r * 0.35} ${-r * 0.55})` }),
    eye(-r * 0.32), eye(r * 0.32), cheek(-r * 0.58), cheek(r * 0.58),
    svg('path', { ...ink, d: `M${-r * 0.16} ${r * 0.22} q${r * 0.16} ${mood === 'proud' ? r * 0.34 : r * 0.18} ${r * 0.32} 0` })];
}
const mini = (mood) => svg('svg', { class: `draw mini ${mood}`, viewBox: '-50 -50 100 100', 'aria-hidden': 'true' }, ...face(44, mood));

/** Hareket çizimi: iki duruş arasında yumuşak gidip gelir. */
let anim = null;
function drawing(id, withMini) {
  const d = DATA.drawings[id];
  if (!d) return null;
  const parts = d.lines.map(([at, width, accent, opacity], k) => {
    // Son daire baştır: sade tasarımda hareketi Mini'nin kendisi yapar
    if (withMini && k === d.lines.length - 1 && at.length === 3) {
      const r = at[2][0] * 1.5;
      const g = svg('g', {}, ...face(r, 'happy'));
      return (w) => { g.setAttribute('transform', `translate(${at[0][0] + (at[0][1] - at[0][0]) * w} ${at[1][0] + (at[1][1] - at[1][0]) * w})`); return g; };
    }
    const names = at.length === 4 ? ['x1', 'y1', 'x2', 'y2'] : ['cx', 'cy', 'r'];
    const n = svg(at.length === 4 ? 'line' : 'circle', {
      fill: 'none', stroke: accent ? 'var(--teal)' : '#F3F2FB', 'stroke-width': width, 'stroke-opacity': opacity, 'stroke-linecap': 'round',
    });
    return (w) => { at.forEach(([a, b], i) => n.setAttribute(names[i], a + (b - a) * w)); return n; };
  });
  // Kadraj, iki duruşun kapladığı alana göre daralır: küçük ekranda çizim büyür
  const box = [[], []];
  for (const [at, width] of d.lines) {
    const pad = (at.length === 3 ? at[2][0] * (withMini ? 1.5 : 1) : 0) + width / 2 + 1;
    at.slice(0, at.length === 3 ? 2 : 4).forEach((v, i) => box[i % 2].push(v[0] - pad, v[1] - pad, v[0] + pad, v[1] + pad));
  }
  const [x0, y0, x1, y1] = [Math.min(...box[0]), Math.min(...box[1]), Math.max(...box[0]), Math.max(...box[1])];
  const root = svg('svg', { class: 'draw', viewBox: `${x0} ${y0} ${x1 - x0} ${y1 - y0}`, 'aria-hidden': 'true' }, ...parts.map((f) => f(0)));
  anim = { root, ms: d.ms, step: (w) => parts.forEach((f) => f(w)) };
  return root;
}

/* ---------------------------------------------------------------- antrenman durumu */
const program = () => DATA.programs[S.program] ?? DATA.programs[0];
const exercises = () => S.session.exercises;
const current = () => exercises()[S.session.i];
const isDone = (e) => e.log.length >= e.sets;
const elapsed = () => {
  const s = S.session;
  return (s.pausedAt ?? Date.now()) - s.start - s.paused;
};
/** Örnek nabız: dinlenirken düşer, sette yükselir. Gerçek uygulamada saatten gelir. */
const pulse = () => Math.round((S.session.restEnd ? 104 : 126) + 7 * Math.sin(Date.now() / 5200) + 3 * Math.sin(Date.now() / 1700));
const burned = () => Math.round((elapsed() / 60000) * 5.5);
const topReps = (reps) => Number(reps.match(/\d+/g)?.at(-1) ?? 10);

function start(day) {
  S.session = {
    name: day.name,
    start: Date.now(), paused: 0, pausedAt: null, restEnd: null, i: 0,
    exercises: day.exercises.map((e) => ({ ...e, kg: S.kg[e.name] ?? 20, rep: topReps(e.reps), log: [] })),
  };
  save();
  go('work', 1, 0);
}
function begin(day) {
  ui = { view: 'count', x: 0, y: 0, focus: null, day };
  countEnd = Date.now() + 3000;
  render();
}
function finishSet() {
  const e = current();
  e.log.push({ kg: e.body ? 0 : e.kg, rep: e.rep });
  if (!e.body) S.kg[e.name] = e.kg;
  buzz(60);
  if (exercises().every(isDone)) return finish();
  if (isDone(e)) S.session.i = nextIndex();
  S.session.restEnd = Date.now() + REST * 1000;
  save();
  go('rest');
}
/** Sıradaki bitmemiş hareket: önce sonrakiler, sonra baştakiler. */
function nextIndex() {
  const list = exercises();
  for (let k = 1; k <= list.length; k++) {
    const i = (S.session.i + k) % list.length;
    if (!isDone(list[i])) return i;
  }
  return S.session.i;
}
function endRest() {
  S.session.restEnd = null;
  save();
  go('work', 1, 0);
}
function pause() {
  const s = S.session;
  if (s.pausedAt) {
    const gap = Date.now() - s.pausedAt;
    s.paused += gap;
    s.pausedAt = null;
  } else s.pausedAt = Date.now();
  save();
  render();
}
function finish() {
  const logs = exercises().flatMap((e) => e.log);
  summary = { time: elapsed(), sets: logs.length, volume: logs.reduce((n, l) => n + l.kg * l.rep, 0), kcal: burned() };
  rollDay();
  if (logs.length) S.doneDay = S.lastDay = S.session.name;
  S.session = null;
  save();
  buzz([80, 60, 80]);
  go('summary');
}
const addWater = (ml) => {
  rollDay();
  S.lastAdd = ml > 0 ? ml : 0;
  S.water = Math.max(0, S.water + ml);
  save();
  buzz(30);
  render();
};

/* ---------------------------------------------------------------- ekranlar */
/** Sade tasarım: her ekranda tek iş ve tek büyük düğme, kaydırma yok. */
const SIMPLE = {
  home: () => [[simpleHome()]],
  water: () => [[simpleWater()]],
  days: () => [[days()]],
  count: () => [[count()]],
  work: () => [[simpleWork()]],
  menu: () => [[simpleMenu()]],
  rest: () => [[simpleRest()]],
  summary: () => [[simpleSummary()]],
};
const back = (to, label = 'Geri') => btn('back', '‹', () => go(to), label);
const nextDay = () => { const l = program().days; return l[(l.findIndex((d) => d.name === S.lastDay) + 1) % l.length]; };

function simpleHome() {
  const left = GOAL.water - S.water;
  const next = nextDay();
  const [say, label, act] = S.session ? ['Antrenman sürüyor', 'Devam et', () => go(S.session.restEnd ? 'rest' : 'work')]
    : !S.doneDay ? [next.name, 'Başla', () => begin(next)]
    : left > 0 ? ['Biraz su içelim mi?', 'Su içtim', () => go('water')] : ['Bugün tamam', null];
  return div('page', mini(label ? 'happy' : 'proud'), el('div', { className: 'title', style: 'text-align:center;margin:.3rem 0 .6rem' }, say),
    label ? btn('cta', label, act) : null,
    div('row', btn('tile', 'Su', () => go('water')), btn('tile', 'Spor', () => (S.session ? go(S.session.restEnd ? 'rest' : 'work') : go('days')))));
}
function simpleWater() {
  const frac = Math.min(1, S.water / GOAL.water);
  const wave = (cls) => svg('svg', { class: cls, viewBox: '0 0 100 10', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, svg('path', { fill: '#3F8CF0', d: 'M0 5q12.5-8 25 0t25 0t25 0t25 0V10H0Z' }));
  const sea = div('sea', wave('wave b'), wave('wave'));
  sea.style.height = `${8 + frac * 80}%`;
  // Bir önceki yükseklikten başlasın ki su dolarken görünsün
  if (ui.seen != null && ui.seen !== S.water) {
    sea.style.height = `${8 + Math.min(1, ui.seen / GOAL.water) * 80}%`;
    requestAnimationFrame(() => requestAnimationFrame(() => { sea.style.height = `${8 + frac * 80}%`; }));
  }
  ui.seen = S.water;
  const p = div('page', btn('tapall', '', () => addWater(200), '200 mililitre su ekle'), sea,
    div('grow center front', el('div', { className: 'big' }, `${num(S.water / 1000)} L`), el('div', { className: 'title', style: 'margin-top:.6rem' }, frac >= 1 ? 'Hedef tamam' : 'Dokun: +200 ml')),
    S.lastAdd ? btn('tile undo front live', 'Geri al', () => addWater(-S.lastAdd)) : null, back('home'));
  return p;
}
function simpleWork() {
  // Klasikten duraklatılmış ya da bitmiş harekette gelinmişse: sade tasarımda ikisinin de düğmesi yok
  const s = S.session;
  if (s.pausedAt) { s.paused += Date.now() - s.pausedAt; s.pausedAt = null; }
  if (isDone(current())) s.i = nextIndex();
  save();
  const e = current();
  const shift = (d) => () => { e.kg = Math.min(500, Math.max(0, e.kg + d)); save(); render(); };
  return div('page tight', back('menu', 'Menü'), drawing(e.id, true),
    el('div', { className: 'title', style: `text-align:center;${e.name.length > 18 ? 'font-size:1.35rem' : ''}` }, e.name),
    div('sets', Array.from({ length: e.sets }, (_, i) => el('i', { className: i < e.log.length ? 'on' : '' }))),
    e.body ? el('div', { className: 'title', style: 'text-align:center;margin-bottom:.6rem' }, `${e.reps} tekrar`)
      : div('kg', btn('step', '−', shift(-KG_STEP), 'Ağırlığı azalt'), el('div', {}, el('div', { className: 'title' }, `${num(e.kg)} kg`), el('div', { className: 'small' }, `${e.reps} tekrar`)), btn('step', '+', shift(KG_STEP), 'Ağırlığı artır')),
    btn('cta', 'Bitti', finishSet));
}
function simpleMenu() {
  return div('page', div('grow center', div('stack',
    btn('cta', 'Devam et', () => go('work')),
    btn('tile', 'Bu hareketi atla', () => { S.session.i = nextIndex(); save(); go('work'); }),
    btn('tile', 'Antrenmanı bitir', finish))));
}
function simpleRest() {
  const e = current();
  return div('page', mini('rest'), el('div', { className: 'big', id: 'rest-left', style: 'text-align:center;margin:.3rem 0' }),
    el('div', { className: 'small', style: 'text-align:center;margin-bottom:.6rem' }, `Sırada ${e.name}`), btn('cta', 'Hazırım', endRest));
}
function simpleSummary() {
  return div('page', mini('proud'), el('div', { className: 'title', style: 'text-align:center' }, 'Eline sağlık!'),
    el('div', { className: 'small', style: 'text-align:center;margin:.2rem 0 .6rem' }, `${summary.sets} set · ${Math.max(1, Math.round(summary.time / 60000))} dk`), btn('cta', 'Tamam', () => go('home')));
}

const simple = () => S.design === 'mini';
const VIEWS = {
  home: () => [[homeToday(), homeWater(), homeWorkout()]],
  days: () => [[days()]],
  count: () => [[count()]],
  work: () => [[controls()], [setPage(), metrics()], [list()]],
  rest: () => [[rest()]],
  summary: () => [[summaryPage()]],
};

function homeToday() {
  const sport = S.doneDay ? 1 : 0;
  const rings = svg('svg', { class: 'draw', viewBox: '0 0 100 100', 'aria-hidden': 'true' },
    ...ring(GOAL.eaten / GOAL.kcal, 'var(--teal)', 44, 9), ...ring(S.water / GOAL.water, 'var(--blue)', 33, 9), ...ring(sport, 'var(--good)', 22, 9));
  const line = (color, label, value) => el('div', { className: 'small' }, el('span', { style: `color:${color};font-weight:700` }, value), ` ${label}`);
  return div('page', div('row grow', rings),
    div('', line('var(--teal)', 'kcal kaldı', num(GOAL.kcal - GOAL.eaten)), line('var(--blue)', `/ ${num(GOAL.water / 1000)} L su`, num(S.water / 1000)),
      line('var(--good)', '', S.doneDay ? 'Antrenman yapıldı' : 'Antrenman bekliyor')));
}
function homeWater() {
  return div('page', div('grow center', el('div', { className: 'small' }, 'Bugün içilen su'),
    el('div', { className: 'big', style: 'color:var(--blue)' }, `${num(S.water / 1000)} L`),
    el('div', { className: 'small' }, `Hedef ${num(GOAL.water / 1000)} L`),
    S.lastAdd ? btn('small undo', `${S.lastAdd} ml geri al`, () => addWater(-S.lastAdd)) : null),
  div('row', btn('cta', '+200', () => addWater(200), '200 mililitre ekle'), btn('cta', '+500', () => addWater(500), '500 mililitre ekle')));
}
function homeWorkout() {
  const list = program().days;
  const next = list[(list.findIndex((d) => d.name === S.lastDay) + 1) % list.length];
  return div('page', div('grow center', el('div', { className: 'small' }, S.session ? 'Süren antrenman' : 'Sıradaki'),
    el('div', { className: 'title' }, S.session?.name ?? next.name),
    el('div', { className: 'small' }, S.session ? 'Kaldığın yerden sürer' : `${program().name} · ${next.exercises.length} hareket`)),
  S.session ? btn('cta', 'Sürdür', () => go(S.session.restEnd ? 'rest' : 'work', S.session.restEnd ? 0 : 1, 0)) : btn('cta', 'Başla', () => begin(next)),
  S.session ? null : el('div', { style: 'height:.6rem' }),
  S.session ? null : btn('tile', 'Başka antrenman', () => go('days')));
}
function days() {
  return div('page scroll',
    DATA.programs.map((p, i) => [el('div', { className: 'small' }, p.name),
      p.days.map((d) => btn('tile', [d.name, el('div', { className: 'small' }, `${d.exercises.length} hareket`)], () => { S.program = i; begin(d); }))]),
    btn('tile', '‹ Geri', () => go('home', 0, simple() ? 0 : 2)));
}
function count() {
  return div('page center', el('div', { className: 'big', id: 'count', style: 'font-size:9rem;color:var(--teal)' }, '3'));
}
function controls() {
  const s = S.session;
  const cell = (icon, label, color, on) => div('cell', Object.assign(btn('round', icon, on, label), { style: `background:${color}33;color:${color}` }), label);
  return div('page', div('grid',
    cell('✕', 'Bitir', '#F2777A', finish),
    cell(s.pausedAt ? '▶' : 'II', s.pausedAt ? 'Sürdür' : 'Duraklat', '#E8B65A', pause),
    cell('»', 'Atla', '#5BC0BE', () => { s.i = nextIndex(); save(); go('work', 1, 0); }),
    cell('+', 'Su 200 ml', '#6FA8FF', () => { addWater(200); go('work', 1, 0); })));
}
function setPage() {
  const e = current();
  const focus = (k) => () => { ui.focus = ui.focus === k ? null : k; render(); };
  const val = (k, value, label) => {
    const b = btn(`val${ui.focus === k ? ' on' : ''}`, [String(value), el('small', {}, label)], focus(k));
    b.setAttribute('aria-pressed', String(ui.focus === k));
    return b;
  };
  return div('page', div('stage', drawing(e.id), div('vals', e.body ? null : val('kg', num(e.kg), 'kg'), val('rep', e.rep, 'tekrar'))),
    el('div', { className: 'title', style: e.name.length > 20 ? 'font-size:1.35rem' : '' }, e.name),
    el('div', { className: 'small', style: 'margin-bottom:.6rem' }, isDone(e) ? 'Tamamlandı' : `Set ${e.log.length + 1}/${e.sets} · hedef ${e.reps}`),
    S.session.pausedAt ? btn('cta', 'Sürdür', pause)
      : isDone(e) ? btn('cta', 'Sıradaki hareket', () => { S.session.i = nextIndex(); save(); render(); }) : btn('cta', 'Set bitti', finishSet));
}
function metrics() {
  const line = (id, unit, color) => div('metric', el('span', { id, style: `color:${color}` }), el('small', {}, unit));
  return div('page', div('grow center', div('', line('m-time', '', 'var(--warn)'), line('m-hr', 'nabız', 'var(--bad)'), line('m-kcal', 'kcal', '#F3F2FB'), line('m-sets', 'set', 'var(--good)'))));
}
function list() {
  return div('page scroll', exercises().map((e, i) => btn(`tile${i === S.session.i ? ' now' : ''}`,
    [e.name, el('div', { className: `small${isDone(e) ? ' done' : ''}` }, isDone(e) ? '✓ Tamamlandı' : `${e.log.length}/${e.sets} set`)],
    () => { S.session.i = i; save(); go('work', 1, 0); })));
}
function rest() {
  const e = current();
  const circle = svg('svg', { class: 'draw', id: 'rest-ring', viewBox: '0 0 100 100', 'aria-hidden': 'true' }, ...ring(1, 'var(--teal)', 44, 7),
    svg('text', { id: 'rest-left', x: 50, y: 59, 'text-anchor': 'middle', fill: '#fff', 'font-size': 26, 'font-weight': 700 }));
  const shift = (d) => () => { S.session.restEnd = Math.max(Date.now(), S.session.restEnd + d * 1000); save(); tick(); };
  return div('page', circle, el('div', { className: 'small', style: 'text-align:center;margin:.4rem 0 .6rem' }, `Sırada: ${e.name} · ${e.log.length + 1}/${e.sets}`),
    div('row', btn('tile', '−15', shift(-15), '15 saniye azalt'), btn('cta', 'Geç', endRest), btn('tile', '+15', shift(15), '15 saniye ekle')));
}
function summaryPage() {
  const row = (label, value, color) => div('', el('div', { className: 'small' }, label), el('div', { className: 'title', style: `color:${color};font-size:2.2rem` }, value));
  return div('page scroll', el('div', { className: 'title' }, 'Antrenman bitti'),
    row('Süre', mmss(summary.time), 'var(--warn)'), row('Set', String(summary.sets), 'var(--good)'),
    summary.volume ? row('Kaldırılan toplam', `${num(summary.volume)} kg`, 'var(--teal)') : null, row('Yakılan (örnek)', `${summary.kcal} kcal`, 'var(--bad)'),
    btn('cta', 'Tamam', () => go('home', 0, 0)));
}

/* ---------------------------------------------------------------- çizim ve gezinme */
let cols = [];
function go(view, x = 0, y = 0) {
  ui = { view, x, y, focus: null };
  render();
}
function place() {
  cols.forEach((col, x) => col.forEach((p, y) => {
    const here = x === ui.x && y === (x === ui.x ? ui.y : 0);
    p.style.transform = `translate(${(x - ui.x) * 100}%, ${x === ui.x ? (y - ui.y) * 100 : y * 100}%)`;
    p.inert = !here;
  }));
  const dots = (cls, n, at) => (n > 1 ? el('div', { className: `dots ${cls}` }, ...Array.from({ length: n }, (_, i) => el('i', { className: i === at ? 'on' : '' }))) : null);
  screen.querySelectorAll('.dots').forEach((d) => d.remove());
  screen.append(...[dots('x', cols.length, ui.x), dots('y', cols[ui.x].length, ui.y)].filter(Boolean));
}
function render() {
  const scroll = cols[ui.x]?.[ui.y]?.scrollTop;
  const same = screen.dataset.view === ui.view;
  anim = null;
  cols = ((simple() ? SIMPLE : VIEWS)[ui.view])();
  ui.x = Math.min(ui.x, cols.length - 1);
  ui.y = Math.min(ui.y, cols[ui.x].length - 1);
  screen.dataset.view = ui.view;
  screen.replaceChildren(div('top', el('span', { id: 'left' }), el('span', { id: 'clock' })), ...cols.flat());
  place();
  if (same && scroll) cols[ui.x][ui.y].scrollTop = scroll;
  tick();
}
function move(dx, dy) {
  const x = Math.min(cols.length - 1, Math.max(0, ui.x + dx));
  const y = dx ? 0 : Math.min(cols[x].length - 1, Math.max(0, ui.y + dy));
  if (x === ui.x && y === ui.y) return;
  const refocus = ui.focus;
  ui = { ...ui, x, y, focus: null };
  if (refocus) render(); else place();
}
/** Döner düğme: seçili değer varsa onu, yoksa listeyi ya da sayfayı çevirir. */
let turned = 0;
function turn(steps) {
  if (simple() && ui.view === 'work' && !current().body) {
    const e = current();
    e.kg = Math.min(500, Math.max(0, e.kg + steps * KG_STEP));
    save();
    return render();
  }
  if (ui.focus && S.session) {
    const e = current();
    if (ui.focus === 'kg') e.kg = Math.min(500, Math.max(0, e.kg + steps * KG_STEP));
    else e.rep = Math.min(100, Math.max(1, e.rep + steps));
    navigator.vibrate?.(8);
    save();
    return render();
  }
  const page = cols[ui.x][ui.y];
  if (page.classList.contains('scroll')) return void (page.scrollTop -= steps * 24);
  turned += steps;
  if (Math.abs(turned) >= 3) { move(0, turned > 0 ? -1 : 1); turned = 0; }
}

/** Her saniye değişen yazılar; ekranı yeniden kurmaz. */
function tick() {
  const set = (id, text) => { const n = $(id); if (n && n.textContent !== text) n.textContent = text; };
  const now = Date.now();
  if (rollDay()) {
    save();
    if (ui.view === 'home') return render();
  }
  set('clock', new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }));
  const low = screen.classList.contains('low');
  const s = S.session;
  set('left', simple() ? '' : ui.view === 'home' ? ['Bugün', 'Su', 'Spor'][ui.y] : ui.view === 'days' ? 'Antrenman' : ui.view === 'work' ? (s.pausedAt ? 'Durdu' : low ? `${Math.floor(elapsed() / 60000)} dk` : mmss(elapsed())) : ui.view === 'rest' ? 'Dinlen' : '');
  if (ui.view === 'count') {
    if (now >= countEnd) return start(ui.day);
    set('count', String(Math.ceil((countEnd - now) / 1000)));
  }
  if (s?.restEnd && now >= s.restEnd) {
    s.restEnd = null;
    save();
    buzz([200, 100, 200]);
    if (ui.view === 'rest') go('work', 1, 0);
    return;
  }
  if (ui.view === 'work') {
    set('m-time', mmss(elapsed()));
    set('m-hr', String(pulse()));
    set('m-kcal', String(burned()));
    set('m-sets', `${exercises().reduce((n, e) => n + e.log.length, 0)}/${exercises().reduce((n, e) => n + e.sets, 0)}`);
  }
  if (ui.view === 'rest') {
    const left = s.restEnd - now;
    set('rest-left', mmss(left + 999));
    const c = 2 * Math.PI * 44;
    $('rest-ring')?.querySelector('.arc').setAttribute('stroke-dasharray', `${Math.min(1, left / (REST * 1000)) * c} ${c}`);
  }
}
setInterval(() => DATA && tick(), 250);

const still = matchMedia('(prefers-reduced-motion: reduce)');
(function frame(ts) {
  if (anim?.root.isConnected && !still.matches && !screen.classList.contains('low')) anim.step((1 - Math.cos((2 * Math.PI * ts) / anim.ms)) / 2);
  requestAnimationFrame(frame);
})(0);

/* ---------------------------------------------------------------- dokunma, düğme, klavye */
let drag = null;
let swiped = false;
screen.addEventListener('pointerdown', (e) => { swiped = false; drag = { x: e.clientX, y: e.clientY, list: e.target.closest('.scroll') }; });
addEventListener('pointerup', (e) => {
  if (!drag || !DATA) return;
  const dx = e.clientX - drag.x;
  const dy = e.clientY - drag.y;
  const across = Math.abs(dx) > Math.abs(dy);
  const { list } = drag;
  drag = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;
  swiped = true;
  if (across) move(dx < 0 ? 1 : -1, 0);
  else if (!list) move(0, dy < 0 ? 1 : -1);
  else if (e.pointerType === 'mouse') list.scrollBy({ top: -dy * 1.5, behavior: 'smooth' });
});
addEventListener('pointercancel', () => (drag = null));
// Kaydırma bir düğmenin üstünde biterse düğme çalışmaz
screen.addEventListener('click', (e) => { if (swiped) { e.stopPropagation(); e.preventDefault(); swiped = false; } }, true);

const crown = $('crown');
let grip = null;
crown.addEventListener('pointerdown', (e) => { grip = e.clientY; crown.setPointerCapture(e.pointerId); });
crown.addEventListener('pointermove', (e) => {
  if (grip == null || !DATA) return;
  const steps = Math.trunc((grip - e.clientY) / 14);
  if (steps) { grip -= steps * 14; turn(steps); }
});
for (const t of ['pointerup', 'pointercancel']) crown.addEventListener(t, () => { grip = null; turned = 0; });
let wheel = 0;
document.querySelector('.watch').addEventListener('wheel', (e) => {
  e.preventDefault();
  if (!DATA) return;
  wheel += e.deltaY;
  const steps = Math.trunc(wheel / 40);
  if (steps) { wheel -= steps * 40; turn(-Math.sign(steps) * Math.min(3, Math.abs(steps))); }
}, { passive: false });
addEventListener('keydown', (e) => {
  if (!DATA) return;
  const d = { ArrowUp: 1, ArrowDown: -1 }[e.key];
  if (d) { e.preventDefault(); if (ui.focus || cols[ui.x][ui.y].classList.contains('scroll')) turn(d); else move(0, -d); }
  if (e.key === 'ArrowLeft') move(-1, 0);
  if (e.key === 'ArrowRight') move(1, 0);
});

function fit() {
  const [w, h] = SIZES[S.size];
  screen.style.setProperty('--w', `${w / 10}rem`);
  screen.style.setProperty('--h', `${h / 10}rem`);
  const k = Math.min(1.9, (innerWidth - 76) / (w + 22), Math.max(1.1, (innerHeight - 310) / (h + 22)));
  document.documentElement.style.fontSize = `${k * 10}px`;
  $('sizes').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === S.size)));
}
addEventListener('resize', fit);
$('sizes').append(...Object.keys(SIZES).map((k) => el('button', { onclick: () => { S.size = k; save(); fit(); } }, k)));
const DESIGNS = { mini: 'Sade (Mini)', klasik: 'Klasik' };
const mark = () => $('designs').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === DESIGNS[S.design])));
$('designs').append(...Object.entries(DESIGNS).map(([k, label]) => el('button', { onclick: () => {
  S.design = k;
  save();
  mark();
  if (!DATA) return;
  if (ui.view === 'count') render();
  else if (S.session) go(S.session.restEnd ? 'rest' : 'work', S.session.restEnd ? 0 : 1, 0);
  else go('home');
} }, label)));
mark();
$('wrist').onclick = () => {
  const low = screen.classList.toggle('low');
  $('wrist').setAttribute('aria-pressed', String(low));
  $('wrist').textContent = low ? 'Bileği kaldır' : 'Bileği indir';
  if (DATA) tick();
};
$('reset').onclick = () => {
  if (!confirm('Bu denemede girdiklerin silinsin mi?')) return;
  S = { ...fresh(), size: S.size, design: S.design };
  save();
  go('home');
};
fit();
fetch('data.json').then((r) => { if (!r.ok) throw new Error(); return r.json(); }).then((d) => {
  DATA = d;
  if (S.session) go(S.session.restEnd ? 'rest' : 'work', S.session.restEnd ? 0 : 1, 0);
  else go('home');
}).catch(() => screen.replaceChildren(div('page center', el('div', { className: 'small' }, 'Yüklenemedi. Sayfayı yenile.'))));

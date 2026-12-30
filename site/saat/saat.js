/**
 * Apple Watch uygulaması için üç görsel yön, tarayıcıda denenir. Üçü de aynı iki
 * hareketle çalışır: dokun (set bitti / su ekle), yukarı-aşağı sürükle (değeri değiştir).
 * Hareketler data.json'dan gelir (scripts/saat-data.cjs üretir).
 */
const $ = (id) => document.getElementById(id);
const cv = $('screen');
const g = cv.getContext('2d');
const W = 198;
const H = 242;
const REST = 60; // uygulamanın varsayılanı (src/restTimer.ts)
const KG_STEP = 2.5;
const WATER_GOAL = 2500;
const FONT = '-apple-system, system-ui, "SF Pro Display", "Segoe UI", Roboto, sans-serif';
const still = matchMedia('(prefers-reduced-motion: reduce)');

const LOOKS = { dolum: 'Dolum', kadran: 'Kadran', isik: 'Işık izi' };
const SCENES = { spor: 'Antrenman', su: 'Su' };
let look = 'dolum';
try { look = LOOKS[localStorage.getItem('saat-yon')] ? localStorage.getItem('saat-yon') : look; } catch { /* depo kapalı */ }
let scene = 'spor';
let DATA = null;
let S = null;

const num = (x) => x.toLocaleString('tr-TR', { maximumFractionDigits: 1 });
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const TAU = 2 * Math.PI;

/* ---------------------------------------------------------------- durum */
const reset = () => {
  S = { list: DATA.programs[0].days[0].exercises.map((e) => ({ ...e, kg: 20, done: 0 })), i: 0, restEnd: 0, end: false, water: 800 };
};
const cur = () => S.list[S.i];
const total = () => S.list.reduce((n, e) => n + e.sets, 0);
const doneAll = () => S.list.reduce((n, e) => n + e.done, 0);
const resting = () => S.restEnd > Date.now();
const restLeft = () => Math.max(0, (S.restEnd - Date.now()) / 1000);

/** Dokunma: su ekler, seti bitirir, dinlenmeyi geçer ya da baştan başlatır. */
function tap(x, y) {
  burst = { x, y, t: performance.now() };
  navigator.vibrate?.(30);
  if (scene === 'su') S.water += 200;
  else if (S.end) { const { water } = S; reset(); S.water = water; }
  else if (resting()) S.restEnd = 0;
  else {
    const e = cur();
    e.done += 1;
    if (e.done >= e.sets) {
      if (S.i === S.list.length - 1) S.end = true;
      else S.i += 1;
    }
    if (!S.end) S.restEnd = Date.now() + REST * 1000;
  }
  say();
}
/** Sürükleme ya da döner düğme: ağırlığı, dinlenmeyi veya suyu değiştirir. */
function turn(n) {
  if (scene === 'su') S.water = Math.max(0, S.water + n * 100);
  else if (S.end) return;
  else if (resting()) S.restEnd = Math.max(Date.now(), S.restEnd + n * 5000);
  else if (!cur().body) cur().kg = clamp(cur().kg + n * KG_STEP, 0, 500);
  navigator.vibrate?.(6);
  say();
}
/** Ekranın okuyucuya ve alttaki ipucuna yazılan hâli. */
function say() {
  const e = cur();
  const [now, hint] = scene === 'su' ? [`Bugün ${num(S.water / 1000)} litre su`, 'Dokun: 200 ml ekle. Yukarı ya da aşağı sürükle: düzelt.']
    : S.end ? ['Antrenman bitti', 'Dokun: baştan başla.']
    : resting() ? ['Dinlenme', 'Dokun: beklemeden sıradaki sete geç. Sürükle: süreyi değiştir.']
    : [`${e.name}, set ${e.done + 1}/${e.sets}${e.body ? '' : `, ${num(e.kg)} kilo`}`, e.body ? 'Dokun: set bitti.' : 'Dokun: set bitti. Yukarı ya da aşağı sürükle: kiloyu değiştir.'];
  cv.setAttribute('aria-label', `${now}. ${hint}`);
  $('hint').textContent = hint;
}

/* ---------------------------------------------------------------- çizim araçları */
function text(str, x, y, size, color, { weight = 700, align = 'center', max } = {}) {
  g.font = `${weight} ${size}px ${FONT}`;
  if (max) {
    const w = g.measureText(str).width;
    if (w > max) g.font = `${weight} ${(size * max) / w}px ${FONT}`;
  }
  g.textAlign = align;
  g.fillStyle = color;
  g.fillText(str, x, y);
}
const clock = () => new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

/** Hareketin iki duruşunun birlikte kapladığı alan; kadraj hareket ederken oynamaz. */
const boxes = new Map();
function boxOf(id) {
  if (!boxes.has(id)) {
    const b = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [at, width] of DATA.drawings[id].lines) {
      for (const k of [0, 1]) {
        const v = at.map((p) => p[k]);
        const pad = width / 2 + (v.length === 3 ? v[2] : 0);
        for (const [x, y] of v.length === 3 ? [[v[0], v[1]]] : [[v[0], v[1]], [v[2], v[3]]]) {
          b[0] = Math.min(b[0], x - pad); b[1] = Math.min(b[1], y - pad); b[2] = Math.max(b[2], x + pad); b[3] = Math.max(b[3], y + pad);
        }
      }
    }
    boxes.set(id, b);
  }
  return boxes.get(id);
}
/** Figürü verilen kutuya sığdırıp çizer; `w` iki duruş arasındaki yer (0–1). */
function figure(id, w, [bx, by, bw, bh], color, { accent = color, alpha = 1, fat = 1 } = {}) {
  const d = DATA.drawings[id];
  if (!d) return;
  const [x0, y0, x1, y1] = boxOf(id);
  const k = Math.min(bw / (x1 - x0), bh / (y1 - y0));
  g.save();
  g.translate(bx + (bw - k * (x1 - x0)) / 2 - k * x0, by + (bh - k * (y1 - y0)) / 2 - k * y0);
  g.scale(k, k);
  g.lineCap = 'round';
  for (const [at, width, acc, op] of d.lines) {
    const v = at.map(([a, b]) => a + (b - a) * w);
    g.globalAlpha = alpha * op;
    g.strokeStyle = acc ? accent : color;
    g.lineWidth = width * fat;
    g.beginPath();
    if (v.length === 3) g.arc(v[0], v[1], v[2], 0, TAU);
    else { g.moveTo(v[0], v[1]); g.lineTo(v[2], v[3]); }
    g.stroke();
  }
  g.restore();
}
const swing = (t, ms) => (still.matches ? 0.5 : (1 - Math.cos((TAU * t) / ms)) / 2);

/** Hedefe yumuşak yaklaşan değerler; her karede ilerler. */
const soft = {};
let dt = 0;
function ease(key, to, speed = 7) {
  if (!(key in soft) || still.matches) soft[key] = to;
  soft[key] += (to - soft[key]) * (1 - Math.exp(-speed * dt));
  return soft[key];
}
let burst = null;

/** O an ekranda ne var: bütün yönler aynı bilgiyi kendi diliyle çizer. */
function now() {
  if (scene === 'su') return { kind: 'su', big: num(S.water / 1000), unit: 'litre', frac: Math.min(1, S.water / WATER_GOAL), top: 'Su', foot: S.water >= WATER_GOAL ? 'Hedef tamam' : `Hedef ${num(WATER_GOAL / 1000)} L` };
  if (S.end) return { kind: 'son', big: String(total()), unit: 'set', frac: 1, top: 'Bitti', foot: 'Eline sağlık' };
  const e = cur();
  if (resting()) return { kind: 'dinlen', big: String(Math.ceil(restLeft())), unit: 'saniye', frac: Math.min(1, restLeft() / REST), top: 'Dinlen', foot: `Sırada ${e.name}`, e };
  return { kind: 'set', big: e.body ? e.reps : num(e.kg), unit: e.body ? 'tekrar' : 'kg', frac: (e.done + 1) / e.sets, top: e.name, foot: e.body ? `Set ${e.done + 1}/${e.sets}` : `${e.reps} tekrar`, e };
}

/* ---------------------------------------------------------------- 1. Dolum: ekranın kendisi gösterge */
const FIELD = ['#FF5B3A', '#D4FF3D', '#A98BFF', '#FFC530', '#FF86C8', '#4DE3B0'];
function dolum(n, t) {
  const color = n.kind === 'su' ? '#3FA9FF' : n.kind === 'son' ? '#D4FF3D' : FIELD[S.i % FIELD.length];
  const lvl = H * (1 - ease(`d-${scene}`, n.frac, n.kind === 'dinlen' ? 14 : 5));
  const amp = still.matches ? 0 : n.kind === 'su' ? 5 : 2.5;
  const layer = (ink, sub) => {
    text(clock(), W - 25, 28, 13, ink, { align: 'right', weight: 600 });
    text(n.top, 25, 28, 13, ink, { align: 'left', max: 108 });
    if (n.kind === 'set') figure(n.e.id, swing(t, DATA.drawings[n.e.id]?.ms ?? 2400), [30, 40, W - 60, 76], ink, { fat: 1.15 });
    const tall = n.kind !== 'set';
    text(n.big, W / 2, tall ? 158 : 198, tall ? 140 : 104, ink, { weight: 800, max: W - 26 });
    text(tall ? n.unit : `${n.unit} · ${n.foot}`, W / 2, tall ? 184 : 219, 15, sub, { max: W - 60 });
    if (tall) text(n.foot, W / 2, 216, 14, sub, { max: W - 64, weight: 600 });
  };
  g.fillStyle = '#000';
  g.fillRect(0, 0, W, H);
  layer(color, color);
  // Dolan bölge: aynı yazılar renk değiştirerek suyun içinden geçer
  g.save();
  g.beginPath();
  g.moveTo(0, H);
  for (let x = 0; x <= W; x += 6) g.lineTo(x, lvl + (n.frac >= 1 && n.kind !== 'dinlen' ? -8 : 0) + Math.sin(x / 26 + t / 520) * amp);
  g.lineTo(W, H);
  g.clip();
  g.fillStyle = color;
  g.fillRect(0, 0, W, H);
  layer('#0B0B0B', '#0B0B0B');
  g.restore();
}

/* ---------------------------------------------------------------- 2. Kadran: bütün antrenman ekranın kenarında */
const EDGE = 8;
function edgePath() {
  const p = new Path2D();
  const r = 42 - EDGE;
  // Saat 12 yönünden başlar, saat yönünde döner
  p.moveTo(W / 2, EDGE);
  p.arcTo(W - EDGE, EDGE, W - EDGE, H - EDGE, r);
  p.arcTo(W - EDGE, H - EDGE, EDGE, H - EDGE, r);
  p.arcTo(EDGE, H - EDGE, EDGE, EDGE, r);
  p.arcTo(EDGE, EDGE, W - EDGE, EDGE, r);
  p.closePath();
  return p;
}
const EDGE_PATH = edgePath();
const EDGE_LEN = 2 * (W - 2 * EDGE + H - 2 * EDGE) - 8 * (42 - EDGE) + TAU * (42 - EDGE);
function arc(from, to, color, width) {
  if (to - from <= 0.0005) return;
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'butt';
  g.setLineDash([(to - from) * EDGE_LEN, EDGE_LEN * 2]);
  g.lineDashOffset = -from * EDGE_LEN;
  g.stroke(EDGE_PATH);
  g.setLineDash([]);
}
/** Dönen tambur: komşu değerler üstte ve altta görünür, sürükleyince akar. */
function drum(key, value, step, fmt, cy) {
  const pos = ease(key, value / step, 16);
  g.save();
  g.beginPath();
  g.rect(20, cy - 62, W - 40, 114);
  g.clip();
  for (let i = Math.floor(pos) - 2; i <= Math.ceil(pos) + 2; i++) {
    if (i < 0) continue;
    const off = i - pos;
    const near = Math.max(0, 1 - Math.abs(off));
    g.globalAlpha = clamp(1 - Math.abs(off) * 0.62, 0, 1);
    text(fmt(i * step), W / 2, cy + off * 40 + 8 + near * 14, 22 + near * 42, near > 0.5 ? '#F7F3EA' : '#A9A398', { weight: near > 0.5 ? 800 : 600, max: 120 });
  }
  g.restore();
}
function kadran(n, t) {
  const hot = n.kind === 'su' ? '#39A7FF' : '#FF6A2B';
  g.fillStyle = '#0A0A0A';
  g.fillRect(0, 0, W, H);
  if (n.kind === 'set' || n.kind === 'son') {
    const all = total();
    const done = doneAll();
    let k = 0;
    // Hareketler arasında geniş, setler arasında dar boşluk: kenar aynı zamanda programın haritası
    S.list.forEach((e) => {
      for (let s = 0; s < e.sets; s++, k++) {
        const pulse = still.matches ? 1 : 0.55 + 0.45 * Math.sin(t / 260);
        g.globalAlpha = k === done ? pulse : 1;
        arc((k + 0.08) / all, (k + (s === e.sets - 1 ? 0.7 : 0.92)) / all, k <= done ? hot : '#34322E', k === done ? 11 : 8);
        g.globalAlpha = 1;
      }
    });
  } else {
    arc(0, 1, '#262420', 8);
    arc(0, ease(`k-${scene}`, n.frac, n.kind === 'su' ? 6 : 14), hot, 11);
  }
  if (n.kind === 'set') {
    text(n.top, W / 2, 41, 15, '#F7F3EA', { max: 132 });
    figure(n.e.id, swing(t, DATA.drawings[n.e.id]?.ms ?? 2400), [44, 50, W - 88, 58], '#F7F3EA', { accent: hot });
    if (n.e.body) text(n.big, W / 2, 178, 54, '#F7F3EA', { weight: 800, max: 140 });
    else drum(`kg-${S.i}`, n.e.kg, KG_STEP, num, 155);
    text(n.e.body ? n.unit : `kg × ${n.e.reps}`, W / 2, 222, 14, hot);
  } else {
    text(n.top, W / 2, 48, 16, hot);
    if (n.kind === 'su') drum('su', S.water, 100, (v) => num(v / 1000), 120);
    else text(n.big, W / 2, 148, 92, '#F7F3EA', { weight: 800, max: 150 });
    text(n.unit, W / 2, 188, 15, '#A9A398', { weight: 600 });
    text(n.foot, W / 2, 211, 14, '#F7F3EA', { max: 132, weight: 600 });
  }
}

/* ---------------------------------------------------------------- 3. Işık izi: uzun pozlama gibi hareketin izi */
const hue = (h, a = 1) => `hsla(${h}, 95%, 62%, ${a})`;
function isik(n, t) {
  g.fillStyle = '#04030A';
  g.fillRect(0, 0, W, H);
  const time = still.matches ? 0 : t;
  g.globalCompositeOperation = 'lighter';
  if (n.kind === 'set') {
    const base = 190 + S.i * 47;
    const box = [18, 38, W - 36, 126];
    // Hareketin bütün yolu soluk iz olarak durur, figür üstünden geçerken parlar
    const w = swing(time, DATA.drawings[n.e.id]?.ms ?? 2400);
    for (let i = 0; i <= 12; i++) {
      const at = i / 12;
      const heat = Math.exp(-((at - w) ** 2) / 0.03);
      figure(n.e.id, at, box, hue(base + at * 130), { alpha: 0.07 + heat * 0.16, fat: 1 + heat * 1.6 });
    }
    figure(n.e.id, w, box, '#fff', { alpha: 0.95, fat: 0.55 });
  } else if (n.kind === 'su') {
    const lvl = ease('i-su', n.frac, 5);
    for (let i = 0; i < 16; i++) {
      const y = H - 4 - (i / 15) * (H * 0.86) * lvl;
      g.strokeStyle = hue(185 + i * 5, 0.25 + 0.5 * (i / 15));
      g.lineWidth = 1.2 + (i / 15) * 2;
      g.beginPath();
      for (let x = -4; x <= W + 4; x += 6) g.lineTo(x, y + Math.sin(x / 30 + time / 700 + i * 0.35) * (3 + i * 0.45));
      g.stroke();
    }
  } else {
    // Dinlenirken nefes alan ışık: dört saniyede genişler, dört saniyede toplanır
    const breath = still.matches ? 1 : 0.86 + 0.14 * Math.sin((TAU * time) / 8000);
    for (let i = 0; i < 26; i++) {
      const lit = i / 26 < n.frac;
      const r = 88 * breath;
      g.strokeStyle = hue(200 + i * 6, lit ? 0.5 : 0.1);
      g.lineWidth = 1.6;
      g.beginPath();
      g.ellipse(W / 2, H / 2 - 6, r, r * 0.62, (i / 26) * Math.PI + time / 9000, 0, TAU);
      g.stroke();
    }
  }
  if (burst) {
    const p = (performance.now() - burst.t) / 700;
    if (p < 1 && !still.matches) {
      g.strokeStyle = `rgba(255,255,255,${(1 - p) * 0.8})`;
      g.lineWidth = 14 * (1 - p);
      g.beginPath();
      g.arc(burst.x, burst.y, 20 + p * 230, 0, TAU);
      g.stroke();
    }
  }
  g.globalCompositeOperation = 'source-over';
  text(clock(), W - 25, 28, 13, '#fff', { align: 'right', weight: 600 });
  text(n.top, 25, 28, 13, '#fff', { align: 'left', max: 108 });
  if (n.kind === 'set') {
    text(n.e.body ? n.big : `${n.big} kg`, W / 2, 200, 36, '#fff', { weight: 300, max: 160 });
    text(n.e.body ? n.unit : n.foot, W / 2, 218, 13, '#CFCBE6', { weight: 500 });
    for (let i = 0; i < n.e.sets; i++) {
      g.fillStyle = i < n.e.done ? '#fff' : 'rgba(255,255,255,.3)';
      g.beginPath();
      g.arc(W / 2 + (i - (n.e.sets - 1) / 2) * 11, 230, 2.6, 0, TAU);
      g.fill();
    }
  } else {
    // Parlak çizgilerin üstünde rakam okunur kalsın
    const shade = g.createRadialGradient(W / 2, H / 2 - 6, 10, W / 2, H / 2 - 6, 74);
    shade.addColorStop(0, 'rgba(4,3,10,.92)');
    shade.addColorStop(1, 'rgba(4,3,10,0)');
    g.fillStyle = shade;
    g.fillRect(0, 0, W, H);
    text(n.big, W / 2, 138, 68, '#fff', { weight: 200, max: 130 });
    text(n.unit, W / 2, 158, 14, '#CFCBE6', { weight: 500 });
    g.fillStyle = 'rgba(4,3,10,.75)';
    g.beginPath();
    if (g.roundRect) g.roundRect(28, 203, W - 56, 24, 12);
    else g.rect(28, 203, W - 56, 24);
    g.fill();
    text(n.foot, W / 2, 219.5, 13, '#fff', { weight: 600, max: W - 76 });
  }
}

/* ---------------------------------------------------------------- döngü */
const DRAW = { dolum, kadran, isik };
let last = 0;
let was = '';
function frame(t) {
  requestAnimationFrame(frame);
  if (!DATA) return;
  dt = Math.min(0.1, (t - last) / 1000);
  last = t;
  // Dinlenme kendiliğinden bittiğinde haber ver
  const kind = now().kind;
  if (was === 'dinlen' && kind === 'set') { navigator.vibrate?.([150, 80, 150]); say(); }
  was = kind;
  const px = Math.round(cv.clientWidth * devicePixelRatio);
  if (cv.width !== px) { cv.width = px; cv.height = Math.round((px * H) / W); }
  g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
  g.globalAlpha = 1;
  DRAW[look](now(), t);
}
requestAnimationFrame(frame);

/* ---------------------------------------------------------------- dokunma ve klavye */
const DRAG = 16; // bir adım için ekran noktası
let hold = null;
const at = (e) => {
  const r = cv.getBoundingClientRect();
  return [((e.clientX - r.left) * W) / r.width, ((e.clientY - r.top) * H) / r.height];
};
cv.addEventListener('pointerdown', (e) => {
  if (!DATA || !e.isPrimary) return;
  const [x, y] = at(e);
  hold = { x, y, from: y, moved: false, kind: now().kind };
  cv.setPointerCapture(e.pointerId);
});
cv.addEventListener('pointermove', (e) => {
  if (!hold || !e.isPrimary) return;
  // Ekran parmak altındayken değiştiyse (dinlenme bitti) hareket sıradaki ekrana taşmaz
  if (now().kind !== hold.kind) { hold.moved = true; return; }
  const [x, y] = at(e);
  if (Math.hypot(x - hold.x, y - hold.y) > 9) hold.moved = true;
  const n = Math.trunc((hold.from - y) / DRAG);
  if (n) { hold.from -= n * DRAG; turn(n); }
});
cv.addEventListener('pointerup', (e) => {
  if (!hold || !e.isPrimary) return;
  if (!hold.moved && now().kind === hold.kind) tap(hold.x, hold.y);
  hold = null;
});
cv.addEventListener('pointercancel', () => { hold = null; });
let wheel = 0;
cv.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (!DATA) return;
  wheel += e.deltaY;
  const n = Math.trunc(wheel / 60);
  if (n) { wheel -= n * 60; turn(-n); }
}, { passive: false });
cv.addEventListener('keydown', (e) => {
  if (!DATA) return;
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) tap(W / 2, H / 2); }
  const n = { ArrowUp: 1, ArrowDown: -1 }[e.key];
  if (n) { e.preventDefault(); turn(n); }
});

function choices(id, options, get, set) {
  const mark = () => [...$(id).children].forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === get())));
  for (const [k, label] of Object.entries(options)) {
    const b = document.createElement('button');
    b.dataset.k = k;
    b.textContent = label;
    b.onclick = () => { set(k); mark(); if (DATA) say(); };
    $(id).append(b);
  }
  mark();
}
choices('looks', LOOKS, () => look, (k) => { look = k; try { localStorage.setItem('saat-yon', k); } catch { /* depo kapalı */ } });
choices('scenes', SCENES, () => scene, (k) => { scene = k; });

fetch('data.json').then((r) => { if (!r.ok) throw new Error(); return r.json(); }).then((d) => { DATA = d; reset(); say(); })
  .catch(() => { $('hint').textContent = 'Yüklenemedi. Sayfayı yenile.'; });

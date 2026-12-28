// Yönetici paneli. Yetkiyi bu sayfa değil, supabase/admin.sql denetler.
// Kullanıcıdan gelen her metin textContent ile yazılır; innerHTML kullanılmaz.
const URL_ = 'https://dyfozrwsdrlilffewjci.supabase.co';
const KEY = 'sb_publishable_xkfDhqRZtnrULXYB7JrfDg_JWVXu1uB';
const STORE = 'kt-yonetim';
const $ = (q) => document.querySelector(q);

// Oturum yalnızca bu sekmede durur, sekme kapanınca biter
let session = JSON.parse(sessionStorage.getItem(STORE) || 'null');
let tab = 'overview';
let person = null; // ayrıntısı açık kişi {id, label}
let draft = { audience: 'all', users: [], title: '', body: '' };

const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids.flat().filter((k) => k != null && k !== false));
  return n;
};
const div = (cls, ...kids) => el('div', { className: cls }, ...kids);
const when = (s) => (s ? new Date(s).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' }) : '—');
const ago = (s) => {
  const m = Math.round((Date.now() - new Date(s)) / 60000);
  return m < 2 ? 'az önce' : m < 60 ? `${m} dk önce` : m < 1440 ? `${Math.round(m / 60)} sa önce` : `${Math.round(m / 1440)} gün önce`;
};

async function auth(path, body, token) {
  const res = await fetch(`${URL_}/auth/v1/${path}`, {
    method: 'POST',
    headers: { apikey: KEY, 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error_code === 'invalid_credentials' ? 'E-posta ya da şifre yanlış.' : data.msg || `Hata ${res.status}`);
  return data;
}
function keep(s) {
  session = s && { access: s.access_token, refresh: s.refresh_token, until: Date.now() + s.expires_in * 1000 };
  if (session) sessionStorage.setItem(STORE, JSON.stringify(session));
  else sessionStorage.removeItem(STORE);
}
let refreshing = null;
let turn = 0; // çıkışta da artar: yolda kalan yanıtlar yok sayılır
async function rpc(name, args = {}) {
  if (session.until - Date.now() < 60_000) {
    refreshing ??= auth('token?grant_type=refresh_token', { refresh_token: session.refresh }).then((s) => session ? keep(s) : auth('logout?scope=local', {}, s.access_token).catch(() => {})).finally(() => (refreshing = null));
    try {
      await refreshing;
      if (!session) throw new Error('çıkıldı');
    } catch {
      if (!session) throw new Error('Oturum kapandı.');
      signOut('Oturum süresi doldu, yeniden giriş yap.');
      throw new Error('Oturum süresi doldu.');
    }
  }
  const res = await fetch(`${URL_}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: KEY, Authorization: `Bearer ${session.access}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (res.ok) return data;
  if (data?.code === '42501') {
    signOut('Bu hesabın yönetici yetkisi yok.');
  }
  throw new Error(data?.message || `Hata ${res.status}`);
}

function signOut(message = '') {
  if (session) auth('logout?scope=local', {}, session.access).catch(() => {});
  keep(null);
  turn++;
  $('#view').replaceChildren();
  $('#panel').hidden = true;
  $('#login').hidden = false;
  $('#login .error').textContent = message;
}

const tile = (label, value, note) => div('card', div('dim', label), div('num', String(value)), note && div('dim', note));
function bars(title, days, key) {
  const max = Math.max(1, ...days.map((d) => d[key]));
  const total = days.reduce((a, d) => a + d[key], 0);
  const chart = div('bars', days.map((d) => {
    const b = el('div', { title: `${new Date(d.day).toLocaleDateString('tr-TR')}: ${d[key]}` });
    b.style.height = `${(d[key] / max) * 100}%`;
    return b;
  }));
  chart.setAttribute('role', 'img');
  chart.setAttribute('aria-label', `${title}: toplam ${total}, en yüksek gün ${max}`);
  return div('card', el('h2', { textContent: title }), chart, div('row dim', el('span', { textContent: '30 gün önce' }), el('span', { textContent: `Toplam ${total}` }), el('span', { textContent: 'Bugün' })));
}

// Uygulamadaki hareket ve besin havuzu (yayında scripts/panel-data.cjs üretir)
let pool = null;
async function loadPool() {
  if (pool) return pool;
  try { pool = await (await fetch('data.json')).json(); } catch { return { exercises: [], foods: [] }; }
  document.body.append(
    el('datalist', { id: 'exercises' }, pool.exercises.map((n) => el('option', { value: n }))),
    el('datalist', { id: 'foods' }, pool.foods.map((f) => el('option', { value: f[0] }))));
  return pool;
}

const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
const SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const MEALS = ['Kahvaltı', 'Öğle', 'Akşam', 'Ara öğün'];
const GOAL = { lose: 'Kilo vermek', maintain: 'Kiloyu korumak', muscle: 'Kas kazanmak', gain: 'Kilo almak' };
const r1 = (n) => Math.round(n * 10) / 10;
const sum = (items, k) => items.reduce((a, x) => a + (Number(x[k]) || 0), 0);
const input = (value, label, on, props = {}) => {
  const n = el('input', { value: value ?? '', placeholder: label, ...props });
  n.setAttribute('aria-label', label);
  if (props.listId) n.setAttribute('list', props.listId);
  n.oninput = () => on(n.value);
  return n;
};
const small = (text, onclick, label) => { const b = el('button', { type: 'button', textContent: text, onclick }); if (label) b.setAttribute('aria-label', label); return b; };

function weightChart(ws, target) {
  if (ws.length < 2) return div('dim', 'Grafik için en az iki tartı gerekiyor.');
  const NS = 'http://www.w3.org/2000/svg', W = 600, H = 180;
  const at = ws.map((w) => +new Date(w.date)), kg = ws.map((w) => +w.kg);
  const all = target ? [...kg, target] : kg;
  const lo = Math.min(...all) - 0.5, hi = Math.max(...all) + 0.5;
  const x = (t) => 44 + ((t - at[0]) / (at.at(-1) - at[0] || 1)) * (W - 56);
  const y = (v) => 10 + ((hi - v) / (hi - lo)) * (H - 34);
  const node = (tag, a, text) => { const n = document.createElementNS(NS, tag); for (const k in a) n.setAttribute(k, a[k]); if (text) n.textContent = text; return n; };
  const svg = node('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Kilo: ${kg[0]} kilodan ${kg.at(-1)} kiloya` });
  const label = (t, px, py, anchor = 'start') => node('text', { x: px, y: py, fill: 'var(--dim)', 'font-size': 13, 'text-anchor': anchor }, t);
  if (target) svg.append(node('line', { x1: 44, x2: W - 12, y1: y(target), y2: y(target), stroke: 'var(--good)', 'stroke-dasharray': '6 5' }), label('Hedef', 48, y(target) - 5));
  svg.append(
    node('polyline', { points: ws.map((_, i) => `${x(at[i])},${y(kg[i])}`).join(' '), fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }),
    label(r1(hi - 0.5), 0, 18), label(r1(lo + 0.5), 0, H - 26),
    label(new Date(at[0]).toLocaleDateString('tr-TR'), 44, H - 4), label(new Date(at.at(-1)).toLocaleDateString('tr-TR'), W - 12, H - 4, 'end'));
  return svg;
}

/** Yalnızca gönderilenler kartı yenilenir: öbür düzenleyicideki taslak kaybolmasın. */
const sentCard = (assigned) => el('div', { id: 'sent', className: 'card' }, el('h2', { textContent: 'Gönderdiklerin' }), assigned.length ? assigned.map((a) => div('row',
  el('span', { textContent: `${{ program: 'Program', menu: 'Diyet listesi', targets: 'Hedefler', reminders: 'Hatırlatmalar' }[a.kind]}: ${{ pending: 'yanıt bekliyor', blocked: 'güvenlik sınırına takıldı, uygulanmadı', accepted: 'uygulandı', declined: 'reddedildi', replaced: 'yenisi gönderildi' }[a.status]}` }),
  div('dim', when(a.decided_at ?? a.created_at)))) : div('dim', 'Henüz bir şey göndermedin.'));
async function refreshSent() {
  const p = await rpc('admin_person', { p_user: person.id });
  $('#sent')?.replaceWith(sentCard(p.assigned));
}

/** Göndermeden önceki ortak kısım: not alanı ve düğme. */
function sender(kind, read) {
  const note = input('', 'Not (isteğe bağlı)', () => {}, { maxLength: 300 });
  const b = el('button', { type: 'button', className: 'main', textContent: 'Gönder', onclick: async () => {
    let payload;
    try { payload = read(); } catch (err) { return fail(err); }
    if (!payload) return fail(new Error('Önce en az bir satır ekle.'));
    if (!confirm(`${person.label} kişisine gönderilsin mi? Uygulamada onaylayınca eskisinin yerine geçer.`)) return;
    b.disabled = true;
    try { await rpc('admin_assign', { p_user: person.id, p_kind: kind, p_payload: payload, p_note: note.value }); note.value = ''; fail(new Error('')); await refreshSent(); } catch (err) { fail(err); }
    b.disabled = false;
  } });
  return [el('label', {}, 'Not', note), b];
}

const field = (label, value, props) => { const n = el('input', { value: value ?? '', ...props }); return [n, el('label', {}, label, n)]; };

function targetsEditor(p) {
  if (!p.targets) return div('card dim', 'Bu kişi uygulamadaki kurulumu tamamlamadığı için hedefleri değiştirilemez.');
  const s = p.profile, x = p.targets ?? {}, kg = Number(p.weights.at(-1)?.kg) || null;
  const num = { type: 'number', min: 0, step: 'any', inputMode: 'decimal' };
  const f = {
    kcal: field('Kalori (kcal)', x.kcal, num), protein: field('Protein (g)', x.protein, num), carbs: field('Karbonhidrat (g)', x.carbs, num),
    fat: field('Yağ (g)', x.fat, num), waterGoalMl: field('Su (ml)', s.waterGoalMl, num), targetWeight: field('Hedef kilo (kg)', s.targetWeight, num),
  };
  const v = () => Object.fromEntries(Object.entries(f).map(([k, [n]]) => [k, Number(n.value)]));
  const info = div('dim');
  const count = () => { const t = v(); info.textContent = `Makroların toplamı: ${Math.round(t.protein * 4 + t.carbs * 4 + t.fat * 9)} kcal`; };
  Object.values(f).forEach(([n]) => (n.oninput = count));
  count();
  return el('details', {}, el('summary', { className: 'name', textContent: 'Hedefleri değiştir' }),
    div('grid', Object.values(f).map(([, l]) => l)), info, el('p'),
    sender('targets', () => {
      const t = v();
      if (Object.values(t).some((n) => !(n > 0))) throw new Error('Bütün hedefleri doldur.');
      if (t.waterGoalMl < 250 || t.waterGoalMl > 10000) throw new Error('Su hedefini ml olarak yaz (250–10000). Örnek: 2500');
      // Uygulamadaki kurulumla aynı sınır ve yön (OnboardingScreen)
      if (t.targetWeight !== Number(s.targetWeight)) {
        if (t.targetWeight < 35 || t.targetWeight > 300) throw new Error('Hedef kilo 35–300 kg arasında olmalı.');
        if (kg && s.goal === 'lose' && t.targetWeight >= kg) throw new Error('Kişinin amacı kilo vermek; hedef kilo şu anki kilosundan düşük olmalı.');
        if (kg && ['gain', 'muscle'].includes(s.goal) && t.targetWeight < kg) throw new Error('Kişinin amacı kilo ya da kas almak; hedef kilo şu anki kilosundan düşük olamaz.');
      }
      // knowledge/beslenme.md §3, §4, §8. Kişiye özel taban uygulamada ayrıca denetlenir.
      if (Math.abs(t.protein * 4 + t.carbs * 4 + t.fat * 9 - t.kcal) > t.kcal * 0.15) throw new Error('Makroların toplamı kaloriyi tutmuyor (fark %15’i geçmemeli).');
      if (t.kcal < 1200) throw new Error('Kalori hedefi 1200’ün altında olamaz.');
      const minFat = Math.ceil(Math.max((t.kcal * 0.25) / 9, kg ? kg * 0.8 : 0));
      if (t.fat < minFat - 0.5) throw new Error(`Yağ en az ${minFat} g olmalı.`);
      return t;
    }));
}

const REMINDERS = {
  weight: { enabled: true, hour: 8, minute: 0 },
  water: { enabled: true, start: { hour: 8, minute: 0 }, end: { hour: 23, minute: 0 }, intervalHours: 2 },
  measure: { enabled: false, hour: 9, minute: 0 },
  meals: { enabled: false, items: [] },
};
function remindersEditor(p) {
  const r = structuredClone({ ...REMINDERS, ...p.reminders });
  const toggle = (label, o) => { const n = el('input', { type: 'checkbox', checked: !!o.enabled, onchange: () => (o.enabled = n.checked) }); return el('label', { className: 'check' }, n, label); };
  const time = (label, o) => {
    const n = el('input', { type: 'time', value: `${String(o.hour).padStart(2, '0')}:${String(o.minute).padStart(2, '0')}`, onchange: () => {
      if (n.value) [o.hour, o.minute] = n.value.split(':').map(Number);
    } });
    n.setAttribute('aria-label', label);
    return n;
  };
  const every = el('select', { onchange: () => (r.water.intervalHours = Number(every.value)) },
    [...new Set([1, 2, 3, 4, r.water.intervalHours])].sort((a, b) => a - b).map((h) => el('option', { value: h, textContent: `${h} saatte bir` })));
  every.value = r.water.intervalHours;
  every.setAttribute('aria-label', 'Su hatırlatma aralığı');
  const line = (...k) => div('rem', ...k);
  return el('details', {}, el('summary', { className: 'name', textContent: 'Hatırlatma bildirimlerini ayarla' }),
    div(p.push ? 'dim' : 'error', p.push ? 'Telefonun bildirim izni açık.' : 'Telefonun bildirim izni kapalı ya da kayıtlı değil. İzni yalnızca kişi kendi telefonunun ayarlarından açabilir.'),
    line(toggle('Tartı', r.weight), time('Tartı saati', r.weight)),
    line(toggle('Su', r.water), time('Su başlangıç', r.water.start), time('Su bitiş', r.water.end), every),
    line(toggle('Vücut ölçüsü', r.measure), time('Ölçü saati', r.measure)),
    line(toggle('Öğün hatırlatmaları', r.meals)),
    r.meals.items.map((m) => line(toggle(m.label, m), time(`${m.label} saati`, m))), el('p'),
    sender('reminders', () => {
      const min = (x) => x.hour * 60 + x.minute;
      if (r.water.enabled && min(r.water.end) <= min(r.water.start)) throw new Error('Su hatırlatmasının bitişi başlangıcından sonra olmalı.');
      return r;
    }));
}

function programEditor(start) {
  const days = (Array.isArray(start) ? start : []).map((d) => ({ ...d, exercises: (d.exercises ?? []).map((e) => ({ ...e })) }));
  const box = el('div');
  const draw = () => box.replaceChildren(...days.map((d, i) => el('fieldset', {},
    el('legend', { textContent: `${i + 1}. antrenman günü` }),
    div('row', input(d.day, 'Gün adı', (v) => (d.day = v), { maxLength: 60 }), small('Günü sil', () => { days.splice(i, 1); draw(); })),
    el('p'),
    d.exercises.map((e, j) => div('line ex',
      input(e.name, 'Hareket', (v) => (e.name = v), { listId: 'exercises', maxLength: 80 }),
      e.minutes ? input(e.minutes, 'Dakika', (v) => (e.minutes = v), { maxLength: 10 }) : input(e.sets, 'Set (3 x 8–12)', (v) => (e.sets = v), { maxLength: 40 }),
      input(e.note, 'Not', (v) => (e.note = v), { maxLength: 300 }),
      small('✕', () => { d.exercises.splice(j, 1); draw(); }, 'Hareketi sil'))),
    small('+ Hareket', () => { d.exercises.push({ name: '', sets: '', rpe: '', start: '', note: '' }); draw(); }))));
  draw();
  return el('details', {}, el('summary', { className: 'name', textContent: 'Antrenman programı hazırla' }),
    div('dim', 'Kişinin şu anki programı üzerinden düzenlersin.'), box,
    div('actions', small('+ Gün', () => { days.push({ day: `${days.length + 1}. gün`, exercises: [], cardio: null }); draw(); })), el('p'),
    sender('program', () => {
      const out = days.map((d) => ({ ...d, exercises: d.exercises.filter((e) => (e.name ?? '').trim()) })).filter((d) => d.exercises.length || d.cardio);
      return out.length ? out : null;
    }));
}

function menuEditor(start, target) {
  const menu = {};
  for (let d = 0; d < 7; d++) for (const m of MEALS) menu[d] = { ...menu[d], [m]: (start?.[d]?.[m] ?? []).map((f) => ({ ...f })) };
  let day = 0;
  const box = el('div');
  const draw = () => {
    const all = MEALS.flatMap((m) => menu[day][m]);
    const total = div('dim');
    const count = () => {
      const now = MEALS.flatMap((m) => menu[day][m]);
      total.textContent = `Gün toplamı: ${Math.round(sum(now, 'kcal'))} kcal · P ${r1(sum(now, 'p'))} · K ${r1(sum(now, 'c'))} · Y ${r1(sum(now, 'f'))}${target ? ` (hedef ${target.kcal} kcal)` : ''}`;
    };
    count();
    const line = (m, f, j) => {
      const part = /^(.*?)\s+(\d+(?:[.,]\d+)?)\s*(g|ml|adet)$/.exec(f.name ?? '');
      let base = part ? part[1] : f.name ?? '', amount = part ? Number(part[2].replace(',', '.')) : null, unit = part?.[3] ?? 'g';
      // Miktar değişince bu değerler ölçeklenir: havuzdaki besin ya da satırın ilk hâli
      let from = part ? { ...f, amount } : null;
      const inPool = () => pool?.foods.find((x) => x[0] === base);
      const kcal = input(f.kcal, 'kcal', (v) => { f.kcal = Number(v) || 0; count(); }, { type: 'number', min: 0, max: 5000 });
      const scale = () => {
        if (from && amount) {
          const k = amount / from.amount;
          Object.assign(f, { kcal: Math.round(from.kcal * k), p: r1(from.p * k), c: r1(from.c * k), f: r1(from.f * k) });
          for (const x of ['fiber', 'sugar', 'sodium']) if (typeof from[x] === 'number') f[x] = r1(from[x] * k);
          kcal.value = f.kcal;
        }
        f.name = amount ? `${base} ${amount} ${unit}` : base;
        count();
      };
      const qty = input(amount ?? '', 'Miktar', (v) => { amount = Number(v) || null; scale(); }, { type: 'number', min: 0, step: 'any' });
      return div('line fd',
        input(base, 'Besin', (v) => {
          base = v.trim();
          for (const x of ['fiber', 'sugar', 'sodium']) delete f[x];
          const def = inPool();
          if (def) {
            // Birim değişmiş olabilir (g → adet): miktar besinin kendi porsiyonundan başlar
            [, unit, amount] = def;
            from = { kcal: def[3], p: def[4], c: def[5], f: def[6], amount };
            qty.value = amount;
          } else {
            from = null;
            Object.assign(f, { kcal: 0, p: 0, c: 0, f: 0 });
            kcal.value = '';
          }
          scale();
        }, { listId: 'foods', maxLength: 100 }), qty, kcal,
        small('✕', () => { menu[day][m].splice(j, 1); draw(); }, 'Besini sil'));
    };
    box.replaceChildren(
      el('nav', {}, DAYS.map((n, i) => { const b = small(SHORT[i], () => { day = i; draw(); }, n); if (i === day) b.setAttribute('aria-current', 'page'); return b; })),
      ...MEALS.map((m) => el('fieldset', {}, el('legend', { textContent: m }), menu[day][m].map((f, j) => line(m, f, j)),
        small('+ Besin', () => { menu[day][m].push({ name: '', kcal: 0, p: 0, c: 0, f: 0 }); draw(); }))),
      total,
      div('actions', small('Bu günü bütün haftaya kopyala', () => {
        if (!confirm('Öbür günlerin yerine bu gün yazılsın mı?')) return;
        for (let d = 0; d < 7; d++) if (d !== day) menu[d] = structuredClone(menu[day]);
        draw();
      })), el('p'));
    if (!all.length) box.append(div('dim', 'Bu gün boş.'));
  };
  draw();
  return el('details', {}, el('summary', { className: 'name', textContent: 'Diyet listesi hazırla' }),
    div('dim', 'Kişinin şu anki haftalık programı üzerinden düzenlersin. Miktar birimi listeden seçilen besine göredir (g, ml, adet).'), box,
    sender('menu', () => {
      const out = {};
      for (let d = 0; d < 7; d++) for (const m of MEALS) {
        const items = menu[d][m].filter((f) => (f.name ?? '').trim());
        const odd = items.find((f) => f.kcal > 5000);
        if (odd) throw new Error(`${DAYS[d]}: "${odd.name}" ${odd.kcal} kcal görünüyor, miktarını kontrol et.`);
        if (items.length) (out[d] ??= {})[m] = items;
      }
      return Object.keys(out).length ? out : null;
    }));
}

const views = {
  async person() {
    const [p] = await Promise.all([rpc('admin_person', { p_user: person.id }), loadPool()]);
    const s = p.profile, ws = p.weights, last = ws.at(-1), first = ws[0], target = Number(s.targetWeight) || null;
    const left = last && target ? r1(last.kg - target) : null;
    const month = last && ws.filter((w) => new Date(last.date) - new Date(w.date) <= 30 * 864e5)[0];
    const line = (k, v) => v != null && v !== '' && div('row', el('span', { className: 'dim', textContent: k }), el('span', { textContent: v }));
    return [
      div('row', el('h2', { textContent: person.label }), small('← Kullanıcılar', () => go('users'))),
      div('tiles',
        tile('Son kilo', last ? `${last.kg} kg` : '—', last && new Date(last.date).toLocaleDateString('tr-TR')),
        tile('Hedef kilo', target ? `${target} kg` : '—', left == null ? GOAL[s.goal] : left === 0 ? 'Hedefte' : `${Math.abs(left)} kg ${left > 0 ? 'verecek' : 'alacak'}`),
        tile('Değişim', first && last ? `${last.kg - first.kg > 0 ? '+' : ''}${r1(last.kg - first.kg)} kg` : '—', month && month !== last ? `Son 30 gün: ${r1(last.kg - month.kg)} kg` : null),
        tile('Günlük hedef', p.targets ? `${p.targets.kcal} kcal` : '—', p.targets && `P ${p.targets.protein} · K ${p.targets.carbs} · Y ${p.targets.fat}`)),
      div('card', el('h2', { textContent: 'Kilo' }), weightChart(ws, target)),
      div('card', el('h2', { textContent: 'Profil' }),
        line('Amaç', GOAL[s.goal]), line('Yaş', s.age), line('Cinsiyet', { male: 'Erkek', female: 'Kadın' }[s.sex]), line('Boy', s.heightCm && `${s.heightCm} cm`),
        line('Haftalık antrenman hedefi', s.weeklySportGoal), line('Su hedefi', s.waterGoalMl && `${s.waterGoalMl} ml`)),
      div('card', el('h2', { textContent: 'Son 14 öğün günü' }), p.diet.length ? p.diet.map((d) => el('details', {},
        el('summary', {}, div('row', el('span', { textContent: new Date(d.date).toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short' }) }),
          el('span', { textContent: `${Math.round(sum(d.items, 'kcal'))} kcal · P ${Math.round(sum(d.items, 'p'))}` }))),
        d.items.map((f) => div('row dim', el('span', { textContent: f.name }), el('span', { textContent: `${f.kcal} kcal` }))))) : div('dim', 'Kayıt yok.')),
      div('card', el('h2', { textContent: 'Son antrenmanlar' }), p.gym.length ? p.gym.map((g) => el('details', {},
        el('summary', {}, div('row', el('span', { textContent: g.day || 'Antrenman' }), div('dim', `${new Date(g.date).toLocaleDateString('tr-TR')} · ${g.sets.length} set`))),
        g.sets.map((x) => div('row dim', el('span', { textContent: x.exercise }), el('span', { textContent: [x.weight && `${x.weight} kg`, x.reps && `${x.reps} tekrar`].filter(Boolean).join(' × ') }))))) : div('dim', 'Kayıt yok.')),
      targetsEditor(p), remindersEditor(p), programEditor(p.program), menuEditor(p.menu, p.targets),
      sentCard(p.assigned),
    ];
  },

  async overview() {
    const o = await rpc('admin_overview');
    const ai = (o.ai.chat || 0) + (o.ai.photo || 0) + (o.ai.analyze || 0);
    return [
      div('tiles',
        tile('Kullanıcı', o.users, `Son 7 günde +${o.new7}`),
        tile('Bugün aktif', o.active1, 'Son 24 saat'),
        tile('Haftalık aktif', o.active7, `Aylık: ${o.active30}`),
        tile('Bildirim alabilen', o.pushUsers, 'Telefonu kayıtlı kişi'),
        tile('Yapay zekâ bugün', `${ai} / 600`, `Sohbet ${o.ai.chat || 0} · foto ${o.ai.photo || 0} · analiz ${o.ai.analyze || 0}`),
        tile('İstek / Hata', o.feedback ?? 0, 'Bekleyen'),
        tile('Çökme', o.errors1, 'Son 24 saat')),
      bars('Yeni kayıtlar', o.days, 'signups'),
      bars('Yapay zekâ kullanımı', o.days, 'ai'),
    ];
  },

  async users() {
    const list = await rpc('admin_users');
    const box = el('div');
    const act = (text, run, question, cls = '') =>
      el('button', { textContent: text, className: cls, onclick: async (e) => {
        if (question && !confirm(question)) return;
        e.target.disabled = true;
        try { await run(); await show(); } catch (err) { fail(err); e.target.disabled = false; }
      } });
    const draw = (q) => box.replaceChildren(...list
      .filter((u) => `${u.name ?? ''} ${u.email ?? ''}`.toLocaleLowerCase('tr').includes(q.toLocaleLowerCase('tr')))
      .map((u) => {
        const c = u.counts;
        const label = u.name || u.email;
        return el('details', {},
          el('summary', {}, div('row',
            div('', el('span', { className: 'name', textContent: label }),
              u.admin && el('span', { className: 'tag', textContent: 'Yönetici' }),
              u.shares && el('span', { className: 'tag', textContent: 'Paylaşıyor' }),
              u.banned && el('span', { className: 'tag bad', textContent: 'Askıda' }),
              u.ai_blocked && el('span', { className: 'tag bad', textContent: 'YZ kapalı' }),
              !u.confirmed && el('span', { className: 'tag bad', textContent: 'Onaysız' }),
              div('dim', u.email ?? '')),
            div('dim', ago(u.seen)))),
          div('dim', `Kayıt: ${when(u.created_at)} · Son görülme: ${when(u.seen)}`),
          div('dim', `Yapay zekâ: bugün ${u.ai1}, son 30 gün ${u.ai30} · Hata: ${u.errors}`),
          div('dim', `Kayıt sayıları: ${c.weights || 0} tartı, ${c.dietLogs || 0} öğün günü, ${c.gymSessions || 0} antrenman, ${c.water || 0} su, ${c.measures || 0} ölçü, ${c.recipes || 0} tarif`),
          u.devices.length
            ? u.devices.map((d) => div('dim', `Cihaz: ${{ ios: 'iPhone/iPad', android: 'Android', web: 'Web' }[d.platform]} · ${d.version || 'sürüm yok'} · bildirim ${d.push ? 'açık' : 'yok'} · ${ago(d.seen)}`))
            : div('dim', 'Cihaz kaydı yok (yeni sürümü henüz açmadı).'),
          div('actions',
            u.shares && el('button', { className: 'main', textContent: 'Ayrıntı ve program', onclick: () => { person = { id: u.id, label }; go('person'); } }),
            !u.shares && !u.banned && act('Paylaşım izni iste', () => rpc('admin_send', {
              p_title: 'Koç paylaşımı isteği', p_body: 'Sana program ve diyet listesi hazırlayabilmem için kayıtlarını benimle paylaşır mısın?', p_audience: 'user', p_user: u.id, p_kind: 'share',
            }), `${label} kişisine hedef ve kayıtlarını paylaşması için istek gönderilsin mi?`),
            !u.banned && el('button', { textContent: 'Bildirim gönder', onclick: () => {
              draft = { ...draft, kind: undefined, audience: 'user', users: [{ id: u.id, label }] };
              go('messages');
            } }),
            act(u.ai_blocked ? 'Yapay zekâyı aç' : 'Yapay zekâyı kapat', () => rpc('admin_set_ai', { p_user: u.id, p_blocked: !u.ai_blocked })),
            !u.admin && act(u.banned ? 'Askıyı kaldır' : 'Askıya al', () => rpc('admin_set_ban', { p_user: u.id, p_banned: !u.banned }),
              u.banned ? null : `${label} askıya alınsın mı? Giriş yapamaz; açık oturumu en geç bir saatte kapanır. Verisi silinmez.`, u.banned ? '' : 'bad')));
      }));
    draw('');
    return [
      el('label', {}, `Ara (${list.length} kullanıcı)`, el('input', { type: 'search', placeholder: 'Ad ya da e-posta', oninput: (e) => draw(e.target.value) })),
      box,
    ];
  },

  async messages() {
    const edit = (m, text, actions) => {
      const title = el('input', { maxLength: 80, required: true, value: m.title });
      const body = el('textarea', { rows: 3, maxLength: 500, required: true, value: m.body });
      const save = el('button', { className: 'main', textContent: 'Kaydet' });
      actions.hidden = true;
      const form = el('form', { className: 'edit', onsubmit: async (e) => {
        e.preventDefault();
        save.disabled = true;
        try { await rpc('admin_edit_message', { p_id: m.id, p_title: title.value, p_body: body.value }); await show(); }
        catch (err) { fail(err); save.disabled = false; }
      } },
        el('label', {}, 'Başlık', title), el('label', {}, 'Metin', body),
        div('dim', 'Henüz okumayanlar uygulamada yeni metni görür. Telefona düşmüş bildirim değişmez; onun için tekrar gönder.'),
        div('actions', save, el('button', { type: 'button', textContent: 'Vazgeç', onclick: () => { form.replaceWith(text); actions.hidden = false; } })));
      text.replaceWith(form);
    };
    const [sent, all] = await Promise.all([rpc('admin_messages'), rpc('admin_users')]);
    const people = all.filter((u) => !u.banned);
    // Silinen ya da askıya alınan kişi seçili kalmaz
    draft.users = draft.users.filter((x) => people.some((u) => u.id === x.id));
    const count = div('dim');
    const box = div('pick');
    const drawCount = () => { count.textContent = draft.users.length ? `Seçilen (${draft.users.length}): ${draft.users.map((x) => x.label).join(', ')}` : 'Henüz kimseyi seçmedin.'; };
    const drawPeople = (q) => {
      drawCount();
      const f = q.trim().toLocaleLowerCase('tr');
      const rows = people.filter((u) => `${u.name ?? ''} ${u.email ?? ''}`.toLocaleLowerCase('tr').includes(f));
      box.replaceChildren(...(rows.length ? rows.map((u) => {
        const label = u.name || u.email;
        const check = el('input', { type: 'checkbox', checked: draft.users.some((x) => x.id === u.id), onchange: () => {
          draft.users = draft.users.filter((x) => x.id !== u.id);
          if (check.checked) draft.users.push({ id: u.id, label });
          drawCount();
        } });
        return el('label', { className: 'check' }, check, el('span', {}, label,
          div('dim', [u.name && u.email, !u.devices.some((d) => d.push) && 'telefon bildirimi yok'].filter(Boolean).join(' · '))));
      }) : [div('dim', 'Aramaya uyan kişi yok.')]));
    };
    const search = el('input', { type: 'search', placeholder: 'Ad ya da e-posta', oninput: () => drawPeople(search.value) });
    const picker = div('', el('label', {}, 'Kişiler', search), box, count);
    picker.hidden = draft.audience !== 'user';
    drawPeople('');
    const names = { all: 'Herkes', active7: 'Son 7 günde aktif olanlar', inactive7: '7 gündür girmeyenler', user: 'Kişi seç' };
    const audience = el('select', { onchange: () => { draft.audience = audience.value; picker.hidden = draft.audience !== 'user'; } },
      Object.entries(names).map(([v, n]) => el('option', { value: v, textContent: n })));
    audience.value = draft.audience;
    const title = el('input', { maxLength: 80, required: true, value: draft.title, oninput: () => (draft.title = title.value) });
    const body = el('textarea', { rows: 3, maxLength: 500, required: true, value: draft.body, oninput: () => (draft.body = body.value) });
    const button = el('button', { className: 'main', textContent: 'Gönder' });
    const form = el('form', { className: 'card', onsubmit: async (e) => {
      e.preventDefault();
      button.disabled = true;
      try {
        const picked = draft.audience === 'user' ? draft.users : null;
        if (picked && !picked.length) throw new Error('Bildirimin gideceği en az bir kişi seç.');
        const to = { p_audience: draft.audience, p_users: picked && picked.map((x) => x.id) };
        const share = draft.audience === 'user' && draft.kind === 'share';
        const n = await rpc('admin_audience', to);
        if (!n.people) throw new Error('Bu seçime uyan kullanıcı yok.');
        if (!confirm(`${picked ? picked.slice(0, 10).map((x) => x.label).join(', ') + (picked.length > 10 ? ` ve ${picked.length - 10} kişi daha` : '') : names[draft.audience]}\n${n.people} kişi (${n.push} kişinin telefonuna bildirim düşer, diğerleri uygulamayı açınca görür).\n\n${draft.title}\n${draft.body}\n\n${share ? 'Bu bir veri paylaşım isteği: kişiye Paylaş / Şimdi değil diye sorulur.\n\n' : ''}Gönderilsin mi?`)) return;
        await rpc('admin_send', { p_title: draft.title, p_body: draft.body, ...to, p_kind: share ? 'share' : 'info' });
        draft = { audience: 'all', users: [], title: '', body: '' };
        await show();
        // Teslim sonucu birkaç saniyede gelir
        setTimeout(() => tab === 'messages' && !draft.title && !draft.body && !document.querySelector('.edit') && session && show(), 6000);
      } catch (err) { fail(err); } finally { button.disabled = false; }
    } },
      el('h2', { textContent: 'Yeni bildirim' }),
      el('label', {}, 'Kime', audience), picker, el('label', {}, 'Başlık', title), el('label', {}, 'Metin', body), button);
    const card = (m) => {
      const text = div('', el('div', { className: 'name', textContent: m.title }), div('body', m.body));
      const actions = div('actions',
        el('button', { textContent: 'Düzenle', onclick: () => edit(m, text, actions) }),
        el('button', { textContent: 'Tekrar gönder', onclick: async () => {
          if ((draft.title || draft.body) && !confirm('Yukarıda yazdığın metnin yerine bu bildirim konsun mu?')) return;
          draft = { audience: m.audience, users: m.users ?? [], title: m.title, body: m.body, kind: m.kind };
          await show();
          scrollTo(0, 0);
        } }));
      const people = div('');
      const who = el('button', { textContent: 'Kimler okudu?', onclick: async () => {
        if (people.firstChild) { people.replaceChildren(); who.textContent = 'Kimler okudu?'; return; }
        who.disabled = true;
        try {
          const list = await rpc('admin_message_people', { p_id: m.id });
          const group = (label, rows) => [el('h2', { textContent: `${label} (${rows.length})` }),
            ...rows.map((x) => div('row', el('div', {}, el('div', { textContent: x.name || x.email }), x.name && div('dim', x.email)),
              x.read_at && div('dim', when(x.read_at))))];
          people.replaceChildren(...group('Okuyanlar', list.filter((x) => x.read_at)), ...group('Okumayanlar', list.filter((x) => !x.read_at)));
          who.textContent = 'Listeyi kapat';
        } catch (err) { fail(err); } finally { who.disabled = false; }
      } });
      actions.prepend(who);
      return div('card', div('dim', when(m.created_at)), text,
        div('dim', `${{ all: 'Herkes', active7: 'Aktifler', inactive7: 'Girmeyenler', user: m.users?.length === 1 ? m.users[0].label : 'Seçilen kişiler' }[m.audience]} · ${m.people} kişi · ${m.read} okudu · ${m.push} telefona gönderildi, ${m.delivered} iletildi`),
        m.problems.length > 0 && div('error', `Sorun: ${m.problems.join(', ')}`), actions, people);
    };
    return [form, el('h2', { textContent: 'Gönderilenler' }),
      sent.length ? sent.map(card) : div('dim', 'Henüz bildirim göndermedin.')];
  },

  async feedback() {
    const list = await rpc('admin_feedback');
    if (!list.length) return [div('card dim', 'Henüz istek ya da hata bildirimi yok.')];
    return list.map((f) => {
      const shots = div('shots');
      const act = (button, work) => async () => {
        button.disabled = true;
        try { await work(); } catch (err) { fail(err); button.disabled = false; }
      };
      const open = f.images > 0 && el('button', { textContent: `Ekran görüntüsü (${f.images})` });
      if (open) open.onclick = act(open, async () => {
        const images = (await rpc('admin_feedback_images', { p_id: f.id })) ?? [];
        shots.replaceChildren(...images.map((x, i) => el('img', { src: `data:${x.mime};base64,${x.data}`, alt: `Ekran görüntüsü ${i + 1}` })));
        open.hidden = true;
      });
      const done = el('button', { textContent: f.done ? 'Yeniden aç' : 'Tamamlandı' });
      done.onclick = act(done, async () => { await rpc('admin_feedback_done', { p_id: f.id, p_done: !f.done }); await show(); });
      const reply = el('button', { textContent: 'Yanıtla', onclick: () => {
        draft = { audience: 'user', users: [{ id: f.user_id, label: f.name || f.email }], title: 'Bildirimin hakkında', body: '' };
        go('messages');
      } });
      return div('card',
        div('row', el('div', {}, el('span', { className: 'name', textContent: f.name || f.email }),
          el('span', { className: f.kind === 'bug' ? 'tag bad' : 'tag', textContent: { request: 'İstek', bug: 'Hata', other: 'Diğer' }[f.kind] }),
          f.done && el('span', { className: 'tag', textContent: 'Tamamlandı' })), div('dim', when(f.created_at))),
        div('dim', `${f.name ? `${f.email} · ` : ''}${[f.info?.os, f.info?.osVersion].filter(Boolean).join(' ')}`),
        div('body', f.body), shots, div('actions', open, reply, done));
    });
  },

  async errors() {
    const list = await rpc('admin_errors');
    if (!list.length) return [div('card dim', 'Kayıtlı hata yok.')];
    return list.map((e) => el('details', {},
      el('summary', {}, el('div', { className: 'name', textContent: e.message || '(metin yok)' }), div('dim', `${e.n} kez · ${e.people} kişi · ${ago(e.last)}`)),
      div('dim', Object.entries(e.info ?? {}).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(' · ')),
      el('pre', { textContent: e.stack || 'Kod yeri yok.' })));
  },
};

const fail = (err) => { $('#error').textContent = err.message; if (err.message) $('#error').scrollIntoView({ block: 'center' }); };
async function show() {
  const mine = ++turn;
  $('#error').textContent = '';
  document.querySelectorAll('nav button').forEach((b) => (b.dataset.tab === (tab === 'person' ? 'users' : tab) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  try {
    const nodes = await views[tab]();
    if (mine !== turn || !session) return;
    $('#login').hidden = true;
    $('#panel').hidden = false;
    $('#view').replaceChildren(...nodes.flat());
  } catch (err) {
    if (mine !== turn || !session) return;
    $('#login').hidden = true;
    $('#panel').hidden = false;
    $('#view').replaceChildren();
    fail(err);
  }
}
const go = (t) => { tab = t; $('#view').replaceChildren(div('dim', 'Yükleniyor…')); return show(); };

document.querySelectorAll('nav button').forEach((b) => (b.onclick = () => go(b.dataset.tab)));
$('#refresh').onclick = () => show();
$('#out').onclick = () => signOut();
$('#login').onsubmit = async (e) => {
  e.preventDefault();
  const f = e.target;
  const b = f.querySelector('button');
  b.disabled = true;
  $('#login .error').textContent = '';
  try {
    keep(await auth('token?grant_type=password', { email: f.email.value.trim(), password: f.password.value }));
    f.password.value = '';
    await go('overview');
  } catch (err) { $('#login .error').textContent = err.message; } finally { b.disabled = false; }
};
if (session) show();
else $('#login').hidden = false;

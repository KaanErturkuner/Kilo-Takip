// Yönetici paneli. Yetkiyi bu sayfa değil, supabase/admin.sql denetler.
// Kullanıcıdan gelen her metin textContent ile yazılır; innerHTML kullanılmaz.
const URL_ = 'https://dyfozrwsdrlilffewjci.supabase.co';
const KEY = 'sb_publishable_xkfDhqRZtnrULXYB7JrfDg_JWVXu1uB';
const STORE = 'kt-yonetim';
const $ = (q) => document.querySelector(q);

// Oturum yalnızca bu sekmede durur, sekme kapanınca biter
let session = JSON.parse(sessionStorage.getItem(STORE) || 'null');
let tab = 'overview';
let draft = { audience: 'all', user: null, title: '', body: '' };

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

const views = {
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
        tile('Hata', o.errors1, 'Son 24 saat')),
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
            !u.banned && el('button', { textContent: 'Bildirim gönder', onclick: () => {
              draft = { ...draft, audience: 'user', user: { id: u.id, label } };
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
    const sent = await rpc('admin_messages');
    const names = { all: 'Herkes', active7: 'Son 7 günde aktif olanlar', inactive7: '7 gündür girmeyenler', user: draft.user && `Yalnızca: ${draft.user.label}` };
    const audience = el('select', { onchange: () => (draft.audience = audience.value) },
      Object.entries(names).filter(([, n]) => n).map(([v, n]) => el('option', { value: v, textContent: n })));
    audience.value = draft.audience;
    const title = el('input', { maxLength: 80, required: true, value: draft.title, oninput: () => (draft.title = title.value) });
    const body = el('textarea', { rows: 3, maxLength: 500, required: true, value: draft.body, oninput: () => (draft.body = body.value) });
    const button = el('button', { className: 'main', textContent: 'Gönder' });
    const form = el('form', { className: 'card', onsubmit: async (e) => {
      e.preventDefault();
      button.disabled = true;
      try {
        const to = { p_audience: draft.audience, p_user: draft.audience === 'user' ? draft.user.id : null };
        const n = await rpc('admin_audience', to);
        if (!n.people) throw new Error('Bu seçime uyan kullanıcı yok.');
        if (!confirm(`${names[draft.audience]}\n${n.people} kişi (${n.push} kişinin telefonuna bildirim düşer, diğerleri uygulamayı açınca görür).\n\n${draft.title}\n${draft.body}\n\nGönderilsin mi?`)) return;
        await rpc('admin_send', { p_title: draft.title, p_body: draft.body, ...to });
        draft = { audience: 'all', user: null, title: '', body: '' };
        await show();
        // Teslim sonucu birkaç saniyede gelir
        setTimeout(() => tab === 'messages' && !draft.title && !draft.body && session && show(), 6000);
      } catch (err) { fail(err); } finally { button.disabled = false; }
    } },
      el('h2', { textContent: 'Yeni bildirim' }),
      el('label', {}, 'Kime', audience), el('label', {}, 'Başlık', title), el('label', {}, 'Metin', body), button);
    return [form, el('h2', { textContent: 'Gönderilenler' }),
      sent.length ? sent.map((m) => div('card',
        div('row', el('span', { className: 'name', textContent: m.title }), div('dim', when(m.created_at))),
        div('', m.body),
        div('dim', `${{ all: 'Herkes', active7: 'Aktifler', inactive7: 'Girmeyenler', user: 'Tek kişi' }[m.audience]} · ${m.people} kişi · ${m.read} okudu · ${m.push} telefona gönderildi, ${m.delivered} iletildi`),
        m.problems.length > 0 && div('error', `Sorun: ${m.problems.join(', ')}`))) : div('dim', 'Henüz bildirim göndermedin.')];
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

const fail = (err) => { $('#error').textContent = err.message; };
async function show() {
  const mine = ++turn;
  $('#error').textContent = '';
  document.querySelectorAll('nav button').forEach((b) => (b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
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

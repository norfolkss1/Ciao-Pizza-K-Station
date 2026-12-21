import { SECTIONS, DISHES } from './data-board.js';
import { RECIPES, ALLERGENS, REC_CATS } from './data-recipes.js';
import { ORDER_CATS, ORDER_ITEMS } from './data-orders.js';
import { ROUNDS, CHECKS, DEEP_CLEAN, TEMP_UNITS, AREAS, DEPTS } from './data-hygiene.js';
import * as db from './store.js';
import { FIREBASE_CONFIG } from './firebase-config.js';
const { DEL } = db;

/* ───────── helpers ───────── */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad2 = n => String(n).padStart(2, '0');
const ymd = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); };
const hm = t => t ? new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
const fdt = t => t ? new Date(t).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
const ago = t => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); if (m < 60) return m + 'm'; const h = Math.round(m / 60); return h < 48 ? h + 'h' : Math.round(h / 24) + 'd'; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const toast = m => { const t = $('#toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(t._t); t._t = setTimeout(() => t.style.display = 'none', 2400); };
const fail = e => { console.error(e); toast('Could not save — check connection'); };
const er = label => e => { S.live = false; S.err = label + ' → ' + (e && e.code || 'error') + ': ' + (e && e.message || e); console.error(label, e); render(); };
const isDark = () => document.documentElement.dataset.theme === 'dark';

/* ───────── constants ───────── */
const ROLES = { admin: 'Head Chef / Admin', kitchen: 'Kitchen Team', steward: 'Stewarding', engineer: 'Engineering' };
const RI = { admin: '👨‍🍳', kitchen: '🍕', steward: '🧽', engineer: '🔧' };
const ROLE_DEPT = { engineer: 'engineering', steward: 'stewarding', kitchen: 'kitchen' };
// Default accounts — change the PINs in Admin → Accounts straight after first login.
const DEFAULT_USERS = [
  { id: 'u1', name: 'Head Chef', role: 'admin', pin: '2222' },
  { id: 'u2', name: 'Kitchen Team', role: 'kitchen', pin: '1111' },
  { id: 'u3', name: 'Stewarding', role: 'steward', pin: '3333' },
  { id: 'u4', name: 'Engineering', role: 'engineer', pin: '4444' }
];
const TABS = [['order', '🛒', 'Order Board'], ['prep', '📋', 'Prep List'], ['rec', '📖', 'Use Records'], ['hyg', '🧼', 'Hygiene']];
const SESSION_MS = 14 * 3600 * 1000;
const greet = () => { const h = new Date().getHours(); return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };

/* ───────── state ───────── */
const S = {
  user: null, who: localStorage.getItem('ks-name') || '', users: [], usersLoaded: false, err: '', live: false, tab: 'order', mode: 'local', cfg: null, ord: {}, ohist: [], oq: '', ocat: 'all', oexp: {},
  pend: null, pin: '', shake: false,
  board: {}, hist: [], recOv: {}, tasks: [], hl: [], exp: {},
  bq: '', bsec: 'all', rq: '', rcat: 'All', scale: 1,
  hsub: 'today', round: (() => { const h = new Date().getHours(); return h < 11 ? 'open' : h < 20 ? 'mid' : 'close'; })(),
  tdept: 'all', tstat: 'pending', mv: null, fs: false, pph: null, sf: 'all'
};
const A = {}, I = {}, C = {}, MV = {};
let listening = false;

/* ───────── modal / photo viewer ───────── */
function modal(html, wide) {
  const m = $('#modal');
  if (html == null) { m.hidden = true; m.innerHTML = ''; S.mv = null; S.pph = null; document.body.classList.remove('pm-on'); return; }
  m.innerHTML = `<div class="sheet${wide ? ' wide' : ''}${S.fs ? ' full' : ''}"><div class="mtop"><span class="mbr"><img src="assets/logo.png" alt="">Ciao Pizza K-Station</span><span class="row" style="gap:6px"><button class="fsb" data-a="fs">⛶</button><button class="fsb" data-a="mx" aria-label="Close">✕</button></span></div>${html}</div>`;
  m.hidden = false;
}
function showMV(mv, keep) {
  const old = $('#modal .sheet'), st = old ? old.scrollTop : 0;
  S.mv = mv; modal(MV[mv.t](mv), mv.wide);
  if (keep) { const n = $('#modal .sheet'); if (n) n.scrollTop = st; }
}
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') modal(); });
A.mx = () => modal();
A.fs = () => { S.fs = !S.fs; const sh = $('#modal .sheet'); if (sh) sh.classList.toggle('full', S.fs); };
A.zclose = () => { $('#zm').hidden = true; $('#zimg').classList.remove('z'); };
$('#zimg').addEventListener('click', e => { e.stopPropagation(); e.target.classList.toggle('z'); });
async function viewPhoto(id, thumb, title) {
  const im = $('#zimg'); $('#zt').textContent = title || 'Photo'; im.classList.remove('z'); im.src = thumb || ''; $('#zm').hidden = false;
  if (id) { try { const d = await db.getDocData('ks_photos', id); if (d && d.d) im.src = d.d; } catch (e) { console.error(e); } }
}
A.photo = t => viewPhoto(t.dataset.pid, t.dataset.thumb || t.getAttribute('src'), t.dataset.title);

function pickFile(cb) { const f = $('#file'); f.value = ''; f.onchange = () => { const x = f.files && f.files[0]; if (x) cb(x); }; f.click(); }
function readImage(file, max, q) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', q));
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Could not read that image')); };
    im.src = url;
  });
}
async function makePhoto(file) {
  let q = .7, full = await readImage(file, 1100, q);
  while (full.length > 800000 && q > .35) { q -= .1; full = await readImage(file, 1000, q); }
  return { full, thumb: await readImage(file, 320, .6) };
}
async function uploadPhoto(p) { const id = uid(); await db.setDocData('ks_photos', id, { d: p.full, at: Date.now() }); return { id, thumb: p.thumb }; }
// photo picker used inside forms: keeps the compressed photo in S.pph and shows a preview
function formPhotoPick() {
  pickFile(async f => {
    try { toast('Preparing photo…'); S.pph = await makePhoto(f); const pv = $('#pv'); if (pv) pv.innerHTML = `<img src="${S.pph.thumb}" alt=""><button class="btn s sm" data-a="pclr">Remove</button>`; }
    catch (e) { toast(e.message); }
  });
}
A.ppick = formPhotoPick;
A.pclr = () => { S.pph = null; const pv = $('#pv'); if (pv) pv.innerHTML = ''; };
const photoField = () => `<span class="lbl">Photo (optional)</span><div class="row"><button class="btn s sm" data-a="ppick">📷 Take / choose photo</button></div><div class="pv" id="pv"></div>`;

/* ───────── generic small forms ───────── */
MV.ask = m => `<h2>${esc(m.title)}</h2><input id="ask-in" placeholder="${esc(m.ph || '')}" value="${esc(m.val || '')}" autocomplete="off" data-enter="#ask-ok"><div class="row" style="margin-top:12px"><button class="btn s w" data-a="mx">Cancel</button><button class="btn w" id="ask-ok" data-a="askok">Save</button></div>`;
function ask(title, ph, cb, val) { S.askcb = cb; showMV({ t: 'ask', title, ph, val, form: true }); setTimeout(() => { const i = $('#ask-in'); i && i.focus(); }, 60); }
A.askok = () => { const v = ($('#ask-in').value || '').trim(); if (!v) return; const cb = S.askcb; modal(); cb && cb(v); };

/* ───────── auth + boot ───────── */
const readSession = () => { try { const s = JSON.parse(localStorage.getItem('ks-session')); return s && Date.now() - s.t < SESSION_MS ? s : null; } catch (e) { return null; } };
function login(u, name) {
  S.user = u; S.who = name; S.pend = null; S.pin = ''; S.tab = 'order';
  localStorage.setItem('ks-name', name); localStorage.setItem('ks-session', JSON.stringify({ id: u.id, name, t: Date.now() }));
  startListeners(); render();
}
A.out = () => { localStorage.removeItem('ks-session'); S.user = null; S.pend = null; S.pin = ''; modal(); render(); };
A.theme = () => { const d = isDark() ? 'light' : 'dark'; document.documentElement.dataset.theme = d; localStorage.setItem('ks-theme', d); render(); };
A.pick = t => { S.pend = S.users.find(u => u.id === t.dataset.id); S.pin = ''; render(); };
A.pcancel = () => { S.pend = null; S.pin = ''; render(); };
A.pk = t => {
  if (S.pin.length >= 4) return; S.pin += t.dataset.d; render();
  if (S.pin.length === 4) {
    const name = (S.who || '').trim();
    if (!name) { S.pin = ''; render(); toast('Please type your name first'); const n = $('#pname'); n && n.focus(); return; }
    if (S.pin === S.pend.pin) login(S.pend, name);
    else { S.shake = true; render(); setTimeout(() => { S.pin = ''; S.shake = false; render(); }, 350); }
  }
};
A.pb = () => { S.pin = S.pin.slice(0, -1); render(); };
I.pname = t => { S.who = t.value; };

function loginHTML() {
  const head = `<header class="lh"><div class="grow"></div><button class="btn s sm" data-a="theme">${isDark() ? '☀️ Bright' : '🌙 Dark'}</button></header>`;
  const hero = `<div class="hero"><img src="assets/logo.png" alt="Ciao Pizza"><div class="wm"><b>Ciao Pizza</b> <span>K-Station</span></div><div class="tag">Kitchen Hub</div></div>`;
  if (S.pend) {
    const u = S.pend;
    return head + hero + `<div class="greet">${esc(u.name)}</div><div class="gsub">${ROLES[u.role]} · enter your 4-digit code</div>
    <div style="max-width:300px;margin:12px auto 0"><span class="lbl">Your name (shown on ticks &amp; reports)</span><input id="pname" data-i="pname" placeholder="e.g. Marco" value="${esc(S.who)}" autocomplete="off"></div>
    <div class="dots ${S.shake ? 'shake' : ''}">${[0, 1, 2, 3].map(i => `<i class="${i < S.pin.length ? 'on' : ''}"></i>`).join('')}</div>
    <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-a="pk" data-d="${n}">${n}</button>`).join('')}<button data-a="pcancel">←</button><button data-a="pk" data-d="0">0</button><button data-a="pb">⌫</button></div>`;
  }
  const body = S.users.length
    ? `<div class="login">${S.users.map((u, i) => `<div class="card who r-${u.role}" style="--i:${i}" data-a="pick" data-id="${u.id}"><div class="av"><span>${esc(u.name[0] || '?')}</span><em>${RI[u.role] || '👤'}</em></div><div class="nm">${esc(u.name)}</div><div class="rl">${ROLES[u.role] || ''}</div></div>`).join('')}</div>`
    : S.err ? `<div class="card" style="margin:16px"><b>Connection problem</b><p class="mut">${esc(S.err)}</p></div>` : `<div class="mut" style="text-align:center;padding:24px">Loading…</div>`;
  return head + hero + `<div class="greet">${greet()} 👋</div><div class="gsub">${new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })} · who’s on the line?</div>${body}<div class="lf">Ciao Pizza K-Station</div>`;
}

function startListeners() {
  if (listening) return; listening = true;
  db.watchDoc('ks_board', 'current', d => { S.board = d || {}; S.live = true; render(); }, er('board'));
  db.watchCol('ks_history', a => { S.hist = a.sort((x, y) => y.id.localeCompare(x.id)); render(); }, er('history'), { limit: 30 });
  db.watchCol('ks_recipes', a => { S.recOv = Object.fromEntries(a.map(r => [r.id, r])); render(); }, er('recipes'));
  db.watchCol('ks_tasks', a => { S.tasks = a; render(); }, er('tasks'));
  db.watchCol('ks_hygiene', a => { S.hl = a.sort((x, y) => y.id.localeCompare(x.id)); render(); }, er('hygiene'), { limit: 45 });
  db.watchDoc('ks_orders', 'current', d => { S.ord = d || {}; render(); }, er('orders'));
  db.watchCol('ks_orders_hist', a => { S.ohist = a.sort((x, y) => y.id.localeCompare(x.id)); render(); }, er('order history'), { limit: 30 });
  db.watchDoc('ks_config', 'checklists', d => { S.cfg = d; render(); }, er('checklists'));
  db.getDocData('ks_orders', 'current').then(d => {
    if (!d) db.setDocData('ks_orders', 'current', { qty: {}, notes: {}, meta: {}, del: {}, custom: { items: {} } }).catch(fail);
  }).catch(fail);
  db.getDocData('ks_board', 'current').then(d => {
    if (!d) db.setDocData('ks_board', 'current', { par: {}, done: {}, notes: {}, meta: {}, hold: {}, del: {}, custom: { dishes: {}, comps: {} } }).catch(fail);
  }).catch(fail);
}

async function boot() {
  S.mode = await db.initStore();
  db.watchDoc('ks_config', 'users', d => {
    S.usersLoaded = true;
    if (!d) { if (!S.seeded) { S.seeded = 1; db.setDocData('ks_config', 'users', { list: DEFAULT_USERS }).catch(fail); } return; }
    S.users = d.list || [];
    const ses = readSession();
    if (ses && !S.user) { const u = S.users.find(x => x.id === ses.id); if (u) { S.user = u; S.who = ses.name; startListeners(); } }
    else if (S.user) S.user = S.users.find(x => x.id === S.user.id) || S.user;
    render();
  }, er('accounts'));
  setTimeout(() => { if (!S.users.length && !S.err) { S.err = 'No response after 12 s — the network may be blocking Firebase (try mobile data).'; render(); } }, 12000);
  render();
}

/* ═══════════════════════════════ ORDER BOARD ═══════════════════════════════ */
const isAdmin = () => S.user && S.user.role === 'admin';
const bdoc = () => S.board || {};
const allDishes = () => {
  const b = bdoc(), cu = (b.custom && b.custom.dishes) || {};
  const list = [...DISHES, ...Object.entries(cu).map(([id, v]) => ({ id, sec: v.sec, sub: v.sub, n: v.n, rid: null, comps: [], custom: true }))];
  return list.filter(d => !(b.del && b.del[d.id]));
};
const compsOf = d => {
  const b = bdoc(), dl = b.del || {}, cc = (b.custom && b.custom.comps && b.custom.comps[d.id]) || {};
  return [...d.comps.filter(c => !dl[d.id + '__' + c.id]), ...Object.entries(cc).filter(([k]) => !dl[d.id + '__' + k]).map(([k, v]) => ({ id: k, n: v.n, custom: true }))];
};
const parOf = id => (bdoc().par || {})[id] || 0;
const isDone = (d, c) => !!(bdoc().done || {})[d + '__' + c];
const wb = f => db.updateFields('ks_board', 'current', f).catch(fail);
const dishById = id => allDishes().find(d => d.id === id);
function demand() {
  const m = {};
  for (const d of allDishes()) { if (!parOf(d.id)) continue; for (const c of compsOf(d)) if (c.s) (m[c.s] = m[c.s] || []).push(d.n); }
  return m;
}
const progress = d => { const cs = compsOf(d), n = cs.filter(c => isDone(d.id, c.id)).length; return { n, t: cs.length }; };

function dishCard(d, dem) {
  const par = parOf(d.id), cs = compsOf(d), p = progress(d), open = S.exp[d.id], need = dem[d.id];
  const fin = par > 0 && p.t > 0 && p.n === p.t, meta = (bdoc().meta || {})[d.id], note = (bdoc().notes || {})[d.id] || '';
  let body = '';
  if (open) {
    body = `<div style="margin-top:6px">${cs.map(c => {
      const on = isDone(d.id, c.id);
      return `<div class="cm ${on ? 'dn2' : ''}"><button class="tick ${on ? 'on' : ''}" data-a="tick" data-id="${d.id}" data-c="${c.id}" aria-label="Done">${on ? '✓' : ''}</button><div class="grow"><span class="cn">${esc(c.n)}</span> ${c.s ? '<span class="bd s">S</span>' : ''}${c.t ? `<span class="bd t">${c.t}</span>` : ''}</div>${isAdmin() ? `<button class="lk" data-a="delc" data-id="${d.id}" data-c="${c.id}" title="Remove">✕</button>` : ''}</div>`;
    }).join('') || '<div class="mut">No items yet</div>'}</div>`;
    if (need) body += `<div class="meta">Needed by: ${esc([...new Set(need)].join(', '))}</div>`;
    if (par) body += `<input class="note" id="nt-${d.id}" data-i="note" data-id="${d.id}" placeholder="Note for the team (optional)" value="${esc(note)}">`;
    body += `<div class="addc"><input id="ac-${d.id}" placeholder="Add item to this dish" data-enter="#acb-${d.id}" autocomplete="off"><button class="btn sm" id="acb-${d.id}" data-a="addc" data-id="${d.id}">＋</button></div>`;
    body += `<div class="row wrap" style="gap:12px;margin-top:4px">${d.rid ? `<button class="lk" data-a="rview" data-id="${d.rid}">📖 Recipe</button>` : ''}${par ? `<button class="lk" data-a="hold" data-id="${d.id}">⏸ Park</button>` : ''}${isAdmin() ? `<button class="lk" style="color:var(--bad)" data-a="deld" data-id="${d.id}">🗑 Delete dish</button>` : ''}</div>`;
  }
  return `<div class="dish ${par ? 'act' : ''} ${fin ? 'fin' : ''}">
    <div class="dh" data-a="exp" data-id="${d.id}"><div class="grow"><div class="dn">${esc(d.n)}</div>${need ? `<span class="need">needed ×${need.length}</span>` : ''}${fin ? ' <span class="bd conf">ready</span>' : ''}</div>
    <span class="step"><button data-a="par" data-id="${d.id}" data-d="-1" aria-label="Less">−</button><b>${par}</b><button data-a="par" data-id="${d.id}" data-d="1" aria-label="More">+</button></span></div>
    ${par && p.t ? `<div class="pg"><i style="width:${Math.round(p.n / p.t * 100)}%"></i></div><div class="meta">${p.n}/${p.t} prepped · par set by ${esc(meta ? meta.by : '—')} ${meta ? hm(meta.at) : ''}${note && !open ? ' · 💬 ' + esc(note) : ''}</div>` : ''}${body}</div>`;
}

function colHTML(sec, ds, dem) {
  const act = ds.filter(d => parOf(d.id)).length; let last = null;
  const rows = ds.map(d => { let h = ''; if (d.sub && d.sub !== last) h = `<div class="sub">${esc(d.sub)}</div>`; last = d.sub || last; return h + dishCard(d, dem); }).join('');
  return `<section class="col ${sec.cls}" id="col-${sec.id}"><div class="col-h"><span class="col-t">${sec.name}</span><span class="col-n">${act}/${ds.length} active</span></div>${sec.note ? `<div class="meta" style="margin:-4px 2px 6px">${sec.note} — set a par with + / −</div>` : ''}${rows || '<div class="mut" style="padding:8px">No matches</div>'}<button class="btn s sm w" data-a="adddish" data-id="${sec.id}" style="margin-top:4px">＋ Add dish</button></section>`;
}

function viewBoard() {
  const q = S.bq.trim().toLowerCase(), dem = demand(), ds = allDishes();
  const match = d => !q || d.n.toLowerCase().includes(q) || compsOf(d).some(c => c.n.toLowerCase().includes(q));
  const act = ds.filter(d => parOf(d.id)), cT = act.reduce((a, d) => a + progress(d).t, 0), cD = act.reduce((a, d) => a + progress(d).n, 0);
  const shNeed = Object.keys(dem).filter(k => !isDone(k, 'made')).length, held = Object.keys(bdoc().hold || {}).length;
  const secs = SECTIONS.filter(s => S.bsec === 'all' || S.bsec === s.id);
  return `<div class="bar1"><input class="grow" id="bq" data-i="bq" placeholder="Search dishes or items…" value="${esc(S.bq)}" autocomplete="off">
    <button class="btn s sm" data-a="sum">📋 Prep sheet</button><button class="btn s sm" data-a="hist">🕘 History</button>${isAdmin() ? '<button class="btn sm" data-a="closeday">✅ Close day</button>' : ''}</div>
  <div class="kp"><div><b>${act.length}</b>dishes active</div><div><b>${cT ? Math.round(cD / cT * 100) : 0}%</b>prepped (${cD}/${cT})</div><div><b>${shNeed}</b>shared preps to make</div><div><b>${held}</b>parked</div></div>
  <div class="chips"><span class="chip ${S.bsec === 'all' ? 'on' : ''}" data-a="bsec" data-id="all">All</span>${SECTIONS.map(s => `<span class="chip ${S.bsec === s.id ? 'on' : ''}" data-a="bsec" data-id="${s.id}">${s.name}</span>`).join('')}</div>
  <div class="board">${secs.map(s => colHTML(s, ds.filter(d => d.sec === s.id && match(d)), dem)).join('')}</div>`;
}

A.bsec = t => { S.bsec = t.dataset.id; render(); };
A.exp = t => { S.exp[t.dataset.id] = !S.exp[t.dataset.id]; render(); };
I.bq = t => { S.bq = t.value; render(); };
A.par = t => {
  const id = t.dataset.id, cur = parOf(id), nx = Math.max(0, Math.min(99, cur + (+t.dataset.d))); if (nx === cur) return;
  const f = {};
  if (nx > 0) { f['par.' + id] = nx; f['meta.' + id] = { by: S.who, at: Date.now() }; }
  else { f['par.' + id] = DEL; f['meta.' + id] = DEL; f['notes.' + id] = DEL; const d = dishById(id); if (d) compsOf(d).forEach(c => f['done.' + id + '__' + c.id] = DEL); }
  wb(f);
};
A.tick = t => { const k = 'done.' + t.dataset.id + '__' + t.dataset.c; wb({ [k]: isDone(t.dataset.id, t.dataset.c) ? DEL : { by: S.who, at: Date.now() } }); };
const noteT = {};
I.note = t => { clearTimeout(noteT[t.dataset.id]); const id = t.dataset.id, v = t.value; noteT[id] = setTimeout(() => wb({ ['notes.' + id]: v || DEL }), 450); };
A.addc = t => {
  const id = t.dataset.id, inp = $('#ac-' + id), v = (inp.value || '').trim(); if (!v) return;
  wb({ ['custom.comps.' + id + '.x' + Date.now().toString(36)]: { n: v } }); inp.value = '';
};
A.adddish = t => {
  const sec = t.dataset.id;
  ask('Add a dish to ' + SECTIONS.find(s => s.id === sec).name, 'Dish name', n => { const id = 'x' + Date.now().toString(36); wb({ ['custom.dishes.' + id]: { n, sec }, ['custom.comps.' + id + '.done']: { n: 'Done' } }); S.exp[id] = true; });
};
A.deld = t => { if (!isAdmin() || !confirm('Delete this dish from the board for everyone?')) return; const id = t.dataset.id; wb({ ['del.' + id]: true, ['par.' + id]: DEL, ['meta.' + id]: DEL }); };
A.delc = t => { if (!isAdmin() || !confirm('Remove this item from the dish?')) return; wb({ ['del.' + t.dataset.id + '__' + t.dataset.c]: true, ['done.' + t.dataset.id + '__' + t.dataset.c]: DEL }); };
A.hold = t => {
  if (!confirm('Park this dish? It leaves today’s prep list and can be restored from the prep sheet.')) return;
  const id = t.dataset.id, m = (bdoc().meta || {})[id] || {};
  wb({ ['hold.' + id]: { par: parOf(id), by: m.by || S.who, at: m.at || Date.now(), heldBy: S.who, heldAt: Date.now() }, ['par.' + id]: DEL, ['meta.' + id]: DEL });
};
A.unhold = t => { const id = t.dataset.id, h = (bdoc().hold || {})[id]; if (!h) return; wb({ ['par.' + id]: h.par || 1, ['meta.' + id]: { by: h.by, at: h.at }, ['hold.' + id]: DEL }); };

/* prep sheet (live summary) */
MV.sum = m => {
  const dem = demand(), ds = allDishes(), act = ds.filter(d => parOf(d.id));
  const secs = SECTIONS.filter(s => m.f === 'all' || m.f === s.id);
  const chips = `<div class="chips"><span class="chip ${m.f === 'all' ? 'on' : ''}" data-a="sumf" data-id="all">All</span>${SECTIONS.map(s => `<span class="chip ${m.f === s.id ? 'on' : ''}" data-a="sumf" data-id="${s.id}">${s.name}</span>`).join('')}</div>`;
  const shared = Object.keys(dem).map(k => ({ d: dishById(k), by: dem[k] })).filter(x => x.d);
  let h = `<h2>Prep sheet</h2><div class="mut" style="margin:-4px 0 8px">${esc(new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' }))} · PM shift · ticks sync live</div>${chips}`;
  if (m.f === 'all' || m.f === 'shared') {
    const sp = ds.filter(d => d.sec === 'shared' && (parOf(d.id) || dem[d.id]));
    if (sp.length) h += `<div class="sec-h c-shared">Shared preps — make first</div>` + sp.map(d => sumRow(d, dem)).join('');
  }
  for (const s of secs) {
    if (s.id === 'shared') continue;
    const rows = act.filter(d => d.sec === s.id); if (!rows.length) continue;
    h += `<div class="sec-h ${s.cls}">${s.name} (${rows.length})</div>` + rows.map(d => sumRow(d, dem)).join('');
  }
  if (!act.length && !shared.length) h += '<div class="empty">Nothing on the board yet.<br>Set pars with + / − on the Order Board.</div>';
  const held = Object.entries(bdoc().hold || {}).map(([id, v]) => ({ id, d: dishById(id), v })).filter(x => x.d);
  if (held.length) h += `<div class="hold"><div class="nm">⏸ Parked — not being prepped today (${held.length})</div>${held.map(x => `<div class="card row" style="margin:6px 0"><div class="grow"><div class="nm">${esc(x.d.n)}</div><div class="mut">par ${x.v.par} · parked by ${esc(x.v.heldBy || '')}</div></div><button class="btn s sm" data-a="unhold" data-id="${x.id}">Restore</button></div>`).join('')}</div>`;
  return h + `<div class="row no-print" style="margin-top:12px"><button class="btn s w" data-a="print">🖨 Print</button></div>`;
};
function sumRow(d, dem) {
  const par = parOf(d.id), cs = compsOf(d), note = (bdoc().notes || {})[d.id], need = dem[d.id];
  return `<div class="card"><div class="row"><div class="grow"><div class="nm">${esc(d.n)}</div>${need ? `<div class="mut">needed by ${esc([...new Set(need)].join(', '))}</div>` : ''}</div><span class="bd s">par ${par}</span><button class="btn s sm no-print" data-a="hold" data-id="${d.id}">⏸ Park</button></div>${note ? `<div class="mut" style="color:var(--bad);font-style:italic">💬 ${esc(note)}</div>` : ''}
  ${cs.map(c => { const on = isDone(d.id, c.id); return `<div class="cm ${on ? 'dn2' : ''}"><button class="tick ${on ? 'on' : ''}" data-a="tick" data-id="${d.id}" data-c="${c.id}">${on ? '✓' : ''}</button><div class="grow"><span class="cn">${esc(c.n)}</span> ${c.s ? '<span class="bd s">S</span>' : ''}${c.t ? `<span class="bd t">${c.t}</span>` : ''}</div></div>`; }).join('')}</div>`;
}
A.sum = () => showMV({ t: 'sum', f: 'all', wide: true });
A.sumf = t => showMV({ t: 'sum', f: t.dataset.id, wide: true }, true);
A.print = () => { document.body.classList.add('pm-on'); window.print(); setTimeout(() => document.body.classList.remove('pm-on'), 500); };

/* history + close day */
MV.hist = () => `<h2>Closed days</h2>${S.hist.length ? S.hist.map(h => {
  const t = (h.items || []).reduce((a, x) => a + x.t, 0), n = (h.items || []).reduce((a, x) => a + x.n, 0);
  return `<div class="card hl" data-a="histd" data-id="${h.id}"><div class="grow"><div class="nm">${fdt(h.closedAt)}</div><div class="mut">${(h.items || []).length} dishes · closed by ${esc(h.closedBy)}</div></div><span class="bd ${t && n === t ? 'conf' : 'draft'}">${t ? Math.round(n / t * 100) : 0}% prepped</span></div>`;
}).join('') : '<div class="empty">No closed days yet. The Head Chef closes the day from the Order Board.</div>'}`;
MV.histd = m => {
  const h = S.hist.find(x => x.id === m.id); if (!h) return '<div class="empty">Not found</div>';
  return `<button class="btn s sm" data-a="hist">← Back</button><h2 style="margin-top:10px">${fdt(h.closedAt)}</h2><div class="mut">Closed by ${esc(h.closedBy)}</div>` +
    (h.items || []).map(x => `<div class="card"><div class="row"><div class="grow"><div class="nm">${esc(x.name)}</div><div class="mut">${esc(x.sec)} · par ${x.par}${x.by ? ' · set by ' + esc(x.by) : ''}</div></div><span class="bd ${x.n === x.t ? 'conf' : 'draft'}">${x.n}/${x.t}</span></div>${x.note ? `<div class="mut" style="font-style:italic">💬 ${esc(x.note)}</div>` : ''}</div>`).join('');
};
A.hist = () => showMV({ t: 'hist', wide: false }, false);
A.histd = t => showMV({ t: 'histd', id: t.dataset.id });
A.closeday = async () => {
  if (!isAdmin()) return;
  const act = allDishes().filter(d => parOf(d.id)); if (!act.length) { toast('The board has no active dishes.'); return; }
  if (!confirm('Close the day? The prep sheet is saved to History and pars/ticks are cleared for everyone. Parked items stay parked.')) return;
  const now = Date.now(), meta = bdoc().meta || {}, notes = bdoc().notes || {};
  const items = act.map(d => { const p = progress(d), sec = SECTIONS.find(s => s.id === d.sec); return { name: d.n, sec: sec ? sec.name : '', par: parOf(d.id), n: p.n, t: p.t, note: notes[d.id] || '', by: (meta[d.id] || {}).by || '' }; });
  try {
    await db.setDocData('ks_history', ymd(now) + '-' + pad2(new Date(now).getHours()) + pad2(new Date(now).getMinutes()), { closedAt: now, closedBy: S.who, items });
    await wb({ par: {}, done: {}, notes: {}, meta: {} }); toast('Day closed and saved to history');
  } catch (e) { fail(e); }
};
A.rview = t => openRecipe(t.dataset.id);

/* ═══════════════════════════════ USE RECORDS (RECIPE BOOK) ═══════════════════════════════ */
const baseRec = Object.fromEntries(RECIPES.map(r => [r.id, r]));
const REC_EMO = { 'Shared Preps': '🥫', 'Starters': '🥗', 'Fresh Pasta': '🍝', 'Sourdough Pizza': '🍕', 'Dessert': '🍮', 'Kids Menu': '🧒' };
const allRecipes = () => {
  const out = [], ov = S.recOv || {};
  for (const r of RECIPES) { const o = ov[r.id] || {}; if (!o.hidden) out.push({ ...r, ...o, id: r.id }); }
  for (const o of Object.values(ov)) if (!baseRec[o.id] && !o.hidden && o.n) out.push(o);
  return out;
};
const recById = id => allRecipes().find(r => r.id === id);
const alTags = al => (al || []).map(a => `<span class="al ${a}" title="${esc(ALLERGENS[a] || a)}">${esc(a)}</span>`).join('');
const fmtN = n => n >= 10 ? String(Math.round(n)) : String(Math.round(n * 10) / 10).replace(/\.0$/, '');
function scaleLine(s, k) {
  if (k === 1) return s;
  const m = s.match(/^(\d+(?:\.\d+)?)(\s*)(.*)$/); if (!m) return s;
  const v = parseFloat(m[1]) * k; let rest = m[3];
  const u = rest.match(/^(g|ml)\b(.*)$/);
  if (u && v >= 1000) return fmtN(v / 1000) + ' ' + (u[1] === 'g' ? 'kg' : 'L') + u[2];
  rest = rest.replace(/\((\d+(?:\.\d+)?)\s?(g|ml|kg|L)\b/g, (x, a, b) => '(' + fmtN(parseFloat(a) * k) + ' ' + b);
  return fmtN(v) + m[2] + rest;
}
function viewRec() {
  const q = S.rq.trim().toLowerCase(), all = allRecipes();
  const list = all.filter(r => (S.rcat === 'All' || r.cat === S.rcat) && (!q || (r.n + ' ' + (r.ing || []).join(' ')).toLowerCase().includes(q)));
  const nDraft = all.filter(r => r.draft).length;
  return `<h2>Use Records · Recipe Book</h2>
  <div class="bar1"><input class="grow" id="rq" data-i="rq" placeholder="Search recipes or ingredients…" value="${esc(S.rq)}" autocomplete="off">${isAdmin() ? '<button class="btn sm" data-a="rnew">＋ New recipe</button>' : ''}</div>
  <div class="chips">${['All', ...REC_CATS].map(c => `<span class="chip ${S.rcat === c ? 'on' : ''}" data-a="rcat" data-id="${esc(c)}">${esc(c)}</span>`).join('')}</div>
  <div class="mut" style="margin:-4px 0 8px">${list.length} recipe${list.length === 1 ? '' : 's'} · ${nDraft} draft${nDraft === 1 ? '' : 's'} awaiting Head Chef confirmation</div>
  ${list.length ? `<div class="rg">${list.map(r => `<div class="card rc" data-a="ropen" data-id="${esc(r.id)}"><div class="th">${r.photo ? `<img src="${r.photo.thumb}" alt="">` : REC_EMO[r.cat] || '🍽️'}</div><div class="grow"><div class="nm">${esc(r.n)}</div><div class="mut">${esc(r.cat)}${r.time ? ' · ' + esc(r.time) : ''}</div><div style="margin-top:3px">${alTags(r.al)}${r.draft ? '<span class="bd draft">Draft</span>' : '<span class="bd conf">Confirmed</span>'}</div></div></div>`).join('')}</div>` : '<div class="empty">No recipes match.</div>'}
  <div class="legend">${Object.entries(ALLERGENS).map(([k, v]) => `(${k}) ${v}`).join(' · ')}<br>Recipes marked <b>Draft</b> were built from the prep list and menu descriptions and still need kitchen confirmation. Photos can be added to any recipe by the Head Chef.</div>`;
}
I.rq = t => { S.rq = t.value; render(); };
A.rcat = t => { S.rcat = t.dataset.id; render(); };
function openRecipe(id) { S.scale = 1; showMV({ t: 'rec', id }); }
A.ropen = t => openRecipe(t.dataset.id);
A.scl = t => { S.scale = +t.dataset.k; showMV(S.mv, true); };
MV.rec = m => {
  const r = recById(m.id); if (!r) return '<div class="empty">Recipe not found</div>';
  const k = S.scale, dish = DISHES.find(d => d.rid === r.id);
  const ing = (r.ing || []).map(l => {
    if (l.startsWith('#')) return `<tr class="hd"><td colspan="2">${esc(l.slice(1).trim())}</td></tr>`;
    const s = scaleLine(l, k), mm = s.match(/^(\d+(?:\.\d+)?(?:\s?(?:kg|g|ml|L|tsp|tbsp))?)\s+(.*)$/);
    return mm ? `<tr><td class="q">${esc(mm[1])}</td><td>${esc(mm[2])}</td></tr>` : `<tr><td colspan="2">${esc(s)}</td></tr>`;
  }).join('');
  return `<div class="ph">${r.photo ? `<img src="${r.photo.thumb}" data-a="photo" data-pid="${r.photo.id}" data-title="${esc(r.n)}" alt="">` : `<div>📷 No photo yet${isAdmin() ? '<br>Use “Add photo” below' : ''}</div>`}</div>
  <h2 style="margin-top:0">${esc(r.n)}</h2>
  <div style="margin-bottom:6px">${alTags(r.al)}<span class="bd s">${esc(r.cat)}</span> ${r.draft ? '<span class="bd draft">Draft — to be confirmed</span>' : `<span class="bd conf">Confirmed${r.confirmedBy ? ' by ' + esc(r.confirmedBy) : ''}</span>`}</div>
  <div class="card"><table class="tb"><tr><td class="q">Yield</td><td>${esc(r.yield || '—')}</td></tr><tr><td class="q">Storage</td><td>${esc(r.store || '—')}</td></tr><tr><td class="q">Timing</td><td>${esc(r.time || '—')}</td></tr>${dish ? `<tr><td class="q">Board</td><td>On the Order Board under <b>${esc(dish.n)}</b></td></tr>` : ''}</table></div>
  <span class="lbl">Scale quantities</span><div class="sc">${[[.5, '½×'], [1, '1×'], [2, '2×'], [3, '3×'], [4, '4×']].map(([v, l]) => `<button class="${k === v ? 'on' : ''}" data-a="scl" data-k="${v}">${l}</button>`).join('')}</div>
  <div class="card"><div class="nm" style="margin-bottom:4px">Ingredients</div><table class="tb">${ing}</table></div>
  <div class="card"><div class="nm" style="margin-bottom:4px">Method</div>${(r.steps || []).map((s, i) => `<div class="st"><b>${i + 1}</b><div>${esc(s)}</div></div>`).join('')}</div>
  ${r.note ? `<div class="card"><div class="nm">Chef’s notes</div><div>${esc(r.note)}</div></div>` : ''}
  <div class="row wrap no-print" style="gap:8px"><button class="btn s sm" data-a="print">🖨 Print</button>${isAdmin() ? `<button class="btn s sm" data-a="rphoto" data-id="${esc(r.id)}">📷 ${r.photo ? 'Replace' : 'Add'} photo</button><button class="btn s sm" data-a="redit" data-id="${esc(r.id)}">✏️ Edit</button><button class="btn ${r.draft ? 'ok' : 's'} sm" data-a="rconf" data-id="${esc(r.id)}">${r.draft ? '✔ Mark confirmed' : 'Back to draft'}</button><button class="btn d sm" data-a="rhide" data-id="${esc(r.id)}">Hide</button>` : ''}</div>`;
};
A.rphoto = t => pickFile(async f => {
  try { toast('Uploading photo…'); const p = await uploadPhoto(await makePhoto(f)); await db.setDocData('ks_recipes', t.dataset.id, { photo: p }, true); toast('Photo saved'); } catch (e) { fail(e); }
});
A.rconf = t => { const r = recById(t.dataset.id); db.setDocData('ks_recipes', t.dataset.id, r.draft ? { draft: false, confirmedBy: S.who, confirmedAt: Date.now() } : { draft: true, confirmedBy: '' }, true).catch(fail); };
A.rhide = t => { if (confirm('Hide this recipe from the book? (Admin → Restore hidden recipes brings it back)')) { db.setDocData('ks_recipes', t.dataset.id, { hidden: true }, true).then(() => modal()).catch(fail); } };
A.rnew = () => showMV({ t: 'redit', id: null, form: true });
A.redit = t => showMV({ t: 'redit', id: t.dataset.id, form: true });
MV.redit = m => {
  const r = m.id ? recById(m.id) : { n: '', cat: REC_CATS[0], yield: '', store: '', time: '', al: [], ing: [], steps: [], note: '' };
  return `<h2>${m.id ? 'Edit recipe' : 'New recipe'}</h2>
  <span class="lbl">Name</span><input id="re-n" value="${esc(r.n)}">
  <span class="lbl">Category</span><select id="re-cat">${REC_CATS.map(c => `<option ${r.cat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
  <div class="row"><div class="grow"><span class="lbl">Yield</span><input id="re-y" value="${esc(r.yield)}"></div><div class="grow"><span class="lbl">Timing</span><input id="re-t" value="${esc(r.time)}" placeholder="e.g. D-1, before service"></div></div>
  <span class="lbl">Storage / shelf life</span><input id="re-s" value="${esc(r.store)}">
  <span class="lbl">Allergen codes (comma separated: ${Object.keys(ALLERGENS).join(', ')})</span><input id="re-al" value="${esc((r.al || []).join(', '))}">
  <span class="lbl">Ingredients — one per line (start a line with # for a sub-heading)</span><textarea id="re-ing" style="min-height:150px">${esc((r.ing || []).join('\n'))}</textarea>
  <span class="lbl">Method — one step per line</span><textarea id="re-st" style="min-height:150px">${esc((r.steps || []).join('\n'))}</textarea>
  <span class="lbl">Chef’s notes</span><textarea id="re-nt">${esc(r.note || '')}</textarea>
  <div class="row" style="margin-top:12px"><button class="btn s w" data-a="mx">Cancel</button><button class="btn w" data-a="rsave" data-id="${esc(m.id || '')}">Save recipe</button></div>`;
};
A.rsave = t => {
  const n = $('#re-n').value.trim(); if (!n) { toast('Give the recipe a name'); return; }
  const lines = id => $(id).value.split('\n').map(x => x.trim()).filter(Boolean);
  const al = $('#re-al').value.split(',').map(x => x.trim()).filter(x => ALLERGENS[x]);
  const id = t.dataset.id || 'r-' + uid();
  const data = { n, cat: $('#re-cat').value, yield: $('#re-y').value.trim(), time: $('#re-t').value.trim(), store: $('#re-s').value.trim(), al, ing: lines('#re-ing'), steps: lines('#re-st'), note: $('#re-nt').value.trim() };
  if (!t.dataset.id) data.draft = true;
  db.setDocData('ks_recipes', id, data, true).then(() => { toast('Recipe saved'); showMV({ t: 'rec', id }); }).catch(fail);
};

/* ═══════════════════════════════ HYGIENE ═══════════════════════════════ */
let ITEM = {}, TOTAL_CHECKS = 0;
const defaultChecks = () => { const o = {}; for (const r of Object.keys(CHECKS)) o[r] = CHECKS[r].map(a => ({ area: a.area, items: a.items.map(([id, t]) => ({ id, t })) })); return o; };
const getChecks = () => (S.cfg && S.cfg.rounds) ? S.cfg.rounds : defaultChecks();
function rebuildItems() {
  ITEM = {}; const c = getChecks();
  for (const r of Object.keys(c)) (c[r] || []).forEach(a => (a.items || []).forEach(i => { ITEM[i.id] = { id: i.id, round: r, area: a.area, txt: i.t === '__DEEP__' ? DEEP_CLEAN[new Date().getDay()] : i.t }; }));
  TOTAL_CHECKS = Object.keys(ITEM).length;
}
rebuildItems();
const roundItems = r => Object.values(ITEM).filter(i => i.round === r);
const today = () => S.hl.find(d => d.id === ymd()) || {};
async function hw(f) {
  try { if (!S.hl.find(d => d.id === ymd())) await db.setDocData('ks_hygiene', ymd(), { date: ymd() }, true); await db.updateFields('ks_hygiene', ymd(), f); } catch (e) { fail(e); }
}
const pendingTasks = () => S.tasks.filter(t => t.status !== 'done');
const DEPT_CLS = { engineering: 'eng', stewarding: 'stw', kitchen: 'kit' };
const guessDept = area => /Stewarding|Dish|Bins|Floors/.test(area) ? 'stewarding' : /Fridges|utilities|Extraction|oven|Walk-in/i.test(area) ? 'engineering' : 'kitchen';
const canAct = t => isAdmin() || ROLE_DEPT[S.user.role] === t.dept;

function viewHyg() {
  const np = pendingTasks().length;
  const seg = `<div class="seg"><button class="${S.hsub === 'today' ? 'on' : ''}" data-a="hsub" data-id="today">Walk-through</button><button class="${S.hsub === 'tasks' ? 'on' : ''}" data-a="hsub" data-id="tasks">Tasks${np ? `<i>${np}</i>` : ''}</button><button class="${S.hsub === 'log' ? 'on' : ''}" data-a="hsub" data-id="log">Log</button></div>`;
  return `<h2>Hygiene</h2>${seg}${S.hsub === 'tasks' ? viewTasks() : S.hsub === 'log' ? viewHLog() : viewToday()}`;
}
A.hsub = t => { S.hsub = t.dataset.id; render(); };

function viewToday() {
  const d = today(), ch = d.checks || {};
  const ans = Object.keys(ch).filter(k => ITEM[k]).length, pct = Math.round(ans / (TOTAL_CHECKS || 1) * 100), iss = Object.values(ch).filter(c => c.s === 'issue').length;
  const rs = ROUNDS.map(r => { const its = roundItems(r.id), n = its.filter(i => ch[i.id]).length; return `<span class="chip nvc ${S.round === r.id ? 'on' : ''}" data-a="round" data-id="${r.id}">${r.icon} ${r.name} · ${n}/${its.length}${(d.signoff || {})[r.id] ? ' ✔' : ''}</span>`; }).join('');
  const head = `<div class="card row"><div class="ring" style="--v:${pct}"><span>${pct}%</span></div><div class="grow"><div class="nm">${new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}</div><div class="mut">${ans}/${TOTAL_CHECKS} checks done · ${iss ? `<b style="color:var(--bad)">${iss} issue${iss > 1 ? 's' : ''} logged</b>` : 'no issues'}</div></div></div><div class="chips">${rs}</div>`;
  const r = ROUNDS.find(x => x.id === S.round), its = roundItems(r.id);
  let h = head + `<div class="row" style="margin:-4px 0 8px"><div class="mut grow">${r.icon} ${r.name} — ${r.hint}</div>${isAdmin() ? '<button class="btn s sm" data-a="ckedit">✏️ Edit checklists</button>' : ''}</div>`;
  if (r.id === 'open' || r.id === 'close') h += tempCard(r.id === 'open' ? 'o' : 'c', d);
  h += (getChecks()[r.id] || []).map((a, ai) => {
    const rows = (a.items || []).map(({ id }) => {
      const it = ITEM[id], c = ch[id];
      return `<div class="chk ${c && c.s === 'issue' ? 'iss' : ''}"><div class="tx">${esc(it.txt)}${c ? `<div class="meta">${c.s === 'ok' ? '✓ OK' : '⚠ Issue logged'} · ${esc(c.by)} ${hm(c.at)}</div>` : ''}</div><div class="yn"><button class="y ${c && c.s === 'ok' ? 'on' : ''}" data-a="cok" data-id="${id}" aria-label="OK">✓</button><button class="n ${c && c.s === 'issue' ? 'on' : ''}" data-a="cbad" data-id="${id}" aria-label="Issue">⚠</button></div></div>`;
    }).join('');
    return `<div class="card"><div class="row" style="margin-bottom:2px"><div class="nm grow">${esc(a.area)}</div><button class="btn s sm" data-a="aok" data-r="${r.id}" data-ai="${ai}">✓ All OK</button></div>${rows}</div>`;
  }).join('');
  const so = (d.signoff || {})[r.id], left = its.filter(i => !ch[i.id]).length;
  h += so ? `<div class="card row"><div class="grow"><div class="nm">✔ ${r.name} signed off</div><div class="mut">${esc(so.by)} · ${hm(so.at)}</div></div>${isAdmin() ? `<button class="btn s sm" data-a="unsign" data-r="${r.id}">Undo</button>` : ''}</div>`
    : `<button class="btn ok w" data-a="sign" data-r="${r.id}">✍ Sign off ${r.name}${left ? ` (${left} unanswered)` : ''}</button>`;
  return h;
}
A.round = t => { S.round = t.dataset.id; render(); window.scrollTo(0, 0); };
A.cok = t => { const id = t.dataset.id, c = (today().checks || {})[id]; hw({ ['checks.' + id]: c && c.s === 'ok' ? DEL : { s: 'ok', by: S.who, at: Date.now() } }); };
A.aok = t => {
  const a = getChecks()[t.dataset.r][+t.dataset.ai], ch = today().checks || {}, f = {};
  a.items.forEach(({ id }) => { if (!ch[id]) f['checks.' + id] = { s: 'ok', by: S.who, at: Date.now() }; });
  if (Object.keys(f).length) hw(f);
};
A.sign = t => {
  const r = t.dataset.r, ch = today().checks || {}, left = roundItems(r).filter(i => !ch[i.id]).length;
  if (left && !confirm(left + ' check(s) are still unanswered. Sign off anyway?')) return;
  hw({ ['signoff.' + r]: { by: S.who, at: Date.now() } });
};
A.unsign = t => hw({ ['signoff.' + t.dataset.r]: DEL });
A.cbad = t => {
  const id = t.dataset.id, c = (today().checks || {})[id], it = ITEM[id];
  if (c && c.s === 'issue') { S.hsub = 'tasks'; S.tdept = 'all'; S.tstat = 'pending'; render(); toast('Issue already logged — see Tasks'); return; }
  showMV({ t: 'issue', item: id, title: it.txt, area: AREAS.find(a => it.area.includes(a.split(' ')[0])) || 'Other', dept: guessDept(it.area), pri: 'normal', form: true });
};
function tempCard(p, d) {
  const tm = d.temps || {};
  return `<div class="card"><div class="nm" style="margin-bottom:4px">🌡️ Temperature log — ${p === 'o' ? 'opening' : 'closing'}</div>${TEMP_UNITS.map(u => {
    const k = p + '_' + u.id, r = tm[k], bad = r && r.v > u.max;
    return `<div class="tmp ${bad ? 'bad' : ''}"><div class="grow"><div class="nm" style="font-size:14px">${esc(u.name)}</div><div class="meta">limit ≤ ${u.max} °C${r ? ` · ${esc(r.by)} ${hm(r.at)}` : ''}</div></div>${bad ? `<button class="btn d sm" data-a="tissue" data-u="${u.id}" data-v="${r.v}">⚠ Log</button>` : ''}<input type="number" step="0.1" inputmode="decimal" id="tp-${k}" data-ch="temp" data-k="${k}" data-u="${u.id}" value="${r ? r.v : ''}" placeholder="°C"></div>`;
  }).join('')}</div>`;
}
C.temp = t => {
  const v = parseFloat(t.value), u = TEMP_UNITS.find(x => x.id === t.dataset.u);
  if (isNaN(v)) { hw({ ['temps.' + t.dataset.k]: DEL }); return; }
  hw({ ['temps.' + t.dataset.k]: { v, by: S.who, at: Date.now() } });
  if (v > u.max) toast(u.name + ' is out of range — log an issue');
};
A.tissue = t => { const u = TEMP_UNITS.find(x => x.id === t.dataset.u); showMV({ t: 'issue', item: null, title: `${u.name} at ${t.dataset.v} °C (limit ≤ ${u.max} °C)`, area: 'Walk-in / stores', dept: 'engineering', pri: 'urgent', form: true }); };

/* issue / new task form */
MV.issue = m => `<h2>${m.item || m.title ? 'Log an issue' : 'New task'}</h2>
  <span class="lbl">What’s the problem / job?</span><input id="is-t" value="${esc(m.title)}" placeholder="e.g. Pizza oven door seal broken">
  <div class="row"><div class="grow"><span class="lbl">Area</span><select id="is-a">${AREAS.map(a => `<option ${m.area === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select></div>
  <div class="grow"><span class="lbl">Assign to</span><select id="is-d">${Object.entries(DEPTS).map(([k, v]) => `<option value="${k}" ${m.dept === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div></div>
  <span class="lbl">Priority</span><select id="is-p">${[['low', 'Low'], ['normal', 'Normal'], ['urgent', 'Urgent — affects service / safety']].map(([k, v]) => `<option value="${k}" ${m.pri === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
  <span class="lbl">Details (optional)</span><textarea id="is-n" placeholder="What happened? Where exactly?"></textarea>${photoField()}
  <div class="row" style="margin-top:12px"><button class="btn s w" data-a="mx">Cancel</button><button class="btn w" id="is-ok" data-a="issuesave">Log it</button></div>`;
A.tnew = () => showMV({ t: 'issue', item: null, title: '', area: 'Other', dept: 'engineering', pri: 'normal', form: true });
A.issuesave = async t => {
  const m = S.mv, title = $('#is-t').value.trim(); if (!title) { toast('Describe the issue first'); return; }
  t.disabled = true;
  try {
    let photo = null; if (S.pph) photo = await uploadPhoto(S.pph);
    const task = { title, area: $('#is-a').value, dept: $('#is-d').value, pri: $('#is-p').value, note: $('#is-n').value.trim(), status: 'open', by: S.who, at: Date.now(), photo, src: m.item ? 'walk-through' : (m.title ? 'temperature' : 'manual'), date: ymd() };
    const tid = await db.addDocData('ks_tasks', task);
    if (m.item) await hw({ ['checks.' + m.item]: { s: 'issue', by: S.who, at: Date.now(), tid } });
    modal(); toast('Logged → ' + DEPTS[task.dept]);
  } catch (e) { t.disabled = false; fail(e); }
};

/* tasks */
function viewTasks() {
  const pend = pendingTasks(), cnt = d => pend.filter(t => d === 'all' || t.dept === d).length;
  const chipsD = `<div class="chips">${[['all', 'All'], ...Object.entries(DEPTS)].map(([k, v]) => `<span class="chip ${S.tdept === k ? 'on' : ''}" data-a="tdept" data-id="${k}">${v}${cnt(k) ? ' · ' + cnt(k) : ''}</span>`).join('')}</div>`;
  const stat = `<div class="seg"><button class="${S.tstat === 'pending' ? 'on' : ''}" data-a="tstat" data-id="pending">Pending</button><button class="${S.tstat === 'done' ? 'on' : ''}" data-a="tstat" data-id="done">Completed</button></div>`;
  let list = S.tasks.filter(t => (S.tdept === 'all' || t.dept === S.tdept) && (S.tstat === 'pending' ? t.status !== 'done' : t.status === 'done'));
  const pr = { urgent: 0, normal: 1, low: 2 };
  list = S.tstat === 'pending' ? list.sort((a, b) => (pr[a.pri] - pr[b.pri]) || a.at - b.at) : list.sort((a, b) => ((b.done || {}).at || 0) - ((a.done || {}).at || 0)).slice(0, 60);
  return `<div class="bar1"><div class="grow mut">Pending engineering work, stewarding tasks and kitchen jobs</div><button class="btn sm" data-a="tnew">＋ New task</button></div>${chipsD}${stat}` +
    (list.length ? list.map(taskCard).join('') : `<div class="empty">${S.tstat === 'pending' ? '🎉 Nothing pending here.' : 'No completed tasks yet.'}</div>`);
}
function taskCard(t) {
  const st = t.status, ok = canAct(t), dn = t.done || {};
  return `<div class="card task ${t.pri} ${st === 'done' ? 'done' : ''}"><div class="row" style="align-items:flex-start">
    ${t.photo ? `<img class="tp" src="${t.photo.thumb}" data-a="photo" data-pid="${t.photo.id}" data-title="${esc(t.title)}" alt="">` : ''}
    <div class="grow"><div class="nm">${esc(t.title)}</div>
    <div style="margin:3px 0"><span class="bd ${DEPT_CLS[t.dept] || 'kit'}">${DEPTS[t.dept] || t.dept}</span> <span class="bd ${t.pri}">${t.pri === 'urgent' ? 'Urgent' : t.pri === 'low' ? 'Low' : 'Normal'}</span> <span class="bd ${st === 'done' ? 'done' : st === 'prog' ? 'prog' : 'open'}">${st === 'done' ? 'Done' : st === 'prog' ? 'In progress' : 'Open'}</span></div>
    <div class="mut">${esc(t.area || '')} · by ${esc(t.by)} · ${fdt(t.at)}${st !== 'done' ? ' · open ' + ago(t.at) : ''}</div>
    ${t.note ? `<div style="margin-top:4px">${esc(t.note)}</div>` : ''}
    ${st === 'prog' && t.upd ? `<div class="mut">Started by ${esc(t.upd.by)} · ${fdt(t.upd.at)}</div>` : ''}
    ${st === 'done' ? `<div class="mut" style="margin-top:4px">✔ Completed by ${esc(dn.by || '')} · ${fdt(dn.at)}${dn.note ? ' — ' + esc(dn.note) : ''}</div>${dn.photo ? `<img class="tp" style="margin-top:6px" src="${dn.photo.thumb}" data-a="photo" data-pid="${dn.photo.id}" data-title="Completed: ${esc(t.title)}" alt="">` : ''}` : ''}
    </div></div>
    <div class="row wrap" style="margin-top:8px;gap:8px">
    ${st === 'open' && ok ? `<button class="btn nv sm" data-a="tstart" data-id="${t.id}">▶ Start</button>` : ''}
    ${st !== 'done' && ok ? `<button class="btn ok sm" data-a="tdone" data-id="${t.id}">✔ Mark done</button>` : ''}
    ${st !== 'done' && !ok ? `<span class="mut">Assigned to ${DEPTS[t.dept]} team</span>` : ''}
    ${st === 'done' && ok ? `<button class="btn s sm" data-a="treopen" data-id="${t.id}">↩ Reopen</button>` : ''}
    ${isAdmin() ? `<button class="btn s sm" style="color:var(--bad)" data-a="tdel" data-id="${t.id}">🗑</button>` : ''}</div></div>`;
}
A.tdept = t => { S.tdept = t.dataset.id; render(); };
A.tstat = t => { S.tstat = t.dataset.id; render(); };
A.tstart = t => db.updateFields('ks_tasks', t.dataset.id, { status: 'prog', upd: { by: S.who, at: Date.now() } }).catch(fail);
A.treopen = t => db.updateFields('ks_tasks', t.dataset.id, { status: 'open', done: DEL }).catch(fail);
A.tdel = t => { if (confirm('Delete this task permanently?')) db.delDocData('ks_tasks', t.dataset.id).catch(fail); };
A.tdone = t => showMV({ t: 'tdone', id: t.dataset.id, form: true });
MV.tdone = m => { const t = S.tasks.find(x => x.id === m.id); return `<h2>Mark as done</h2><div class="mut" style="margin:-4px 0 6px">${esc(t ? t.title : '')}</div><span class="lbl">What was done? (optional)</span><textarea id="td-n" placeholder="e.g. Replaced door seal, tested OK"></textarea>${photoField()}<div class="row" style="margin-top:12px"><button class="btn s w" data-a="mx">Cancel</button><button class="btn ok w" data-a="tdonesave" data-id="${m.id}">✔ Done</button></div>`; };
A.tdonesave = async t => {
  t.disabled = true;
  try { let photo = null; if (S.pph) photo = await uploadPhoto(S.pph); await db.updateFields('ks_tasks', t.dataset.id, { status: 'done', done: { by: S.who, at: Date.now(), note: $('#td-n').value.trim(), photo } }); modal(); toast('Task completed'); }
  catch (e) { t.disabled = false; fail(e); }
};

/* hygiene log */
function viewHLog() {
  if (!S.hl.length) return '<div class="empty">No walk-throughs recorded yet.</div>';
  return S.hl.filter(d => d.checks || d.temps || d.signoff).map(d => {
    const ch = d.checks || {}, n = Object.keys(ch).filter(k => ITEM[k]).length, iss = Object.values(ch).filter(c => c.s === 'issue').length, so = Object.keys(d.signoff || {}).length;
    return `<div class="card hl" data-a="hday" data-id="${d.id}"><div class="grow"><div class="nm">${new Date(d.id + 'T12:00').toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })}</div><div class="mut">${n}/${TOTAL_CHECKS} checks · ${so}/3 signed off</div></div>${iss ? `<span class="bd urgent">${iss} issue${iss > 1 ? 's' : ''}</span>` : ''}<span class="bd ${n === TOTAL_CHECKS ? 'conf' : 'draft'}">${Math.round(n / (TOTAL_CHECKS || 1) * 100)}%</span></div>`;
  }).join('');
}
A.hday = t => showMV({ t: 'hday', id: t.dataset.id });
MV.hday = m => {
  const d = S.hl.find(x => x.id === m.id) || {}, ch = d.checks || {}, tm = d.temps || {};
  const issues = Object.entries(ch).filter(([, c]) => c.s === 'issue').map(([k, c]) => `<div class="card"><div class="nm">⚠ ${esc((ITEM[k] || {}).txt || k)}</div><div class="mut">${esc(c.by)} · ${hm(c.at)}</div></div>`).join('');
  const temps = Object.entries(tm).map(([k, r]) => { const u = TEMP_UNITS.find(x => x.id === k.slice(2)); return `<tr><td>${k[0] === 'o' ? 'Open' : 'Close'} · ${esc(u ? u.name : k)}</td><td class="q" style="${u && r.v > u.max ? 'color:var(--bad)' : ''}">${r.v} °C</td></tr>`; }).join('');
  return `<h2>${new Date(m.id + 'T12:00').toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
  <div class="card">${ROUNDS.map(r => { const s = (d.signoff || {})[r.id]; return `<div class="row" style="padding:4px 0"><div class="grow">${r.icon} ${r.name}</div><span class="mut">${s ? '✔ ' + esc(s.by) + ' ' + hm(s.at) : 'not signed off'}</span></div>`; }).join('')}</div>
  ${issues ? '<div class="nm" style="margin:8px 0 4px">Issues</div>' + issues : '<div class="empty">No issues logged</div>'}${temps ? `<div class="card"><div class="nm">Temperatures</div><table class="tb">${temps}</table></div>` : ''}`;
};

/* ═══════════════════════════════ ADMIN ═══════════════════════════════ */
function viewAdmin() {
  if (!isAdmin()) return '';
  const hidden = Object.values(S.recOv).filter(o => o.hidden).length, delN = Object.keys(bdoc().del || {}).length;
  return `<h2>Admin</h2>
  <div class="card"><div class="row"><div class="nm grow">Accounts &amp; PINs</div><button class="btn sm" data-a="uedit" data-id="">＋ Add</button></div>
  ${S.users.map(u => `<div class="row" style="padding:8px 0;border-top:1px solid var(--line)"><div class="av" style="--ag:var(--brand);width:40px;height:40px;font-size:18px;margin:0;box-shadow:none"><span>${esc(u.name[0] || '?')}</span></div><div class="grow"><div class="nm">${esc(u.name)}</div><div class="mut">${ROLES[u.role]} · PIN ••••</div></div><button class="btn s sm" data-a="uedit" data-id="${u.id}">Edit</button></div>`).join('')}
  <div class="mut" style="margin-top:6px">Change the default PINs before sharing the link with the team.</div></div>
  <div class="card"><div class="nm" style="margin-bottom:6px">Prep list &amp; order board</div><div class="row wrap" style="gap:8px"><button class="btn sm" data-a="closeday">✅ Close prep day &amp; save</button><button class="btn s sm" data-a="restoredel">Restore deleted prep items (${delN})</button><button class="btn s sm" data-a="orestore">Restore deleted order items (${Object.keys(odoc().del || {}).length})</button></div></div>
  <div class="card"><div class="nm" style="margin-bottom:6px">Recipes</div><button class="btn s sm" data-a="restorerec">Restore hidden recipes (${hidden})</button></div>
  <div class="card"><div class="nm" style="margin-bottom:6px">Reports &amp; housekeeping</div><div class="row wrap" style="gap:8px"><button class="btn s sm" data-a="csvh">⬇ Hygiene log (CSV)</button><button class="btn s sm" data-a="csvt">⬇ Tasks (CSV)</button><button class="btn s sm" data-a="purge">🧹 Purge old records</button></div><div class="mut" style="margin-top:6px">Purge removes closed days older than 30 days, completed tasks older than 60 days and hygiene logs older than 90 days.</div></div>
  <div class="card"><div class="nm">System</div><div class="mut">Mode: <b>${S.mode === 'firebase' ? 'Live — Firebase (' + esc(FIREBASE_CONFIG.projectId) + ')' : 'Local demo (this device only)'}</b></div>${S.mode === 'local' ? '<div class="row" style="margin-top:8px"><button class="btn d sm" data-a="resetlocal">Reset demo data</button></div>' : ''}</div>`;
}
A.restoredel = () => wb({ del: {} });
A.restorerec = async () => { for (const o of Object.values(S.recOv).filter(x => x.hidden)) await db.setDocData('ks_recipes', o.id, { hidden: false }, true).catch(fail); toast('Recipes restored'); };
A.resetlocal = () => { if (confirm('Erase all demo data on this device?')) db.resetLocal(); };
A.uedit = t => showMV({ t: 'uedit', id: t.dataset.id, form: true });
MV.uedit = m => {
  const u = S.users.find(x => x.id === m.id) || { name: '', role: 'kitchen', pin: '' };
  return `<h2>${m.id ? 'Edit account' : 'New account'}</h2><span class="lbl">Name</span><input id="ue-n" value="${esc(u.name)}"><span class="lbl">Role</span><select id="ue-r">${Object.entries(ROLES).map(([k, v]) => `<option value="${k}" ${u.role === k ? 'selected' : ''}>${v}</option>`).join('')}</select><span class="lbl">4-digit PIN</span><input id="ue-p" inputmode="numeric" maxlength="4" value="${esc(u.pin)}">
  <div class="row" style="margin-top:12px">${m.id ? `<button class="btn d w" data-a="udel" data-id="${m.id}">Delete</button>` : ''}<button class="btn s w" data-a="mx">Cancel</button><button class="btn w" data-a="usave" data-id="${m.id || ''}">Save</button></div>`;
};
const saveUsers = list => db.setDocData('ks_config', 'users', { list }).then(() => modal()).catch(fail);
A.usave = t => {
  const n = $('#ue-n').value.trim(), role = $('#ue-r').value, pin = $('#ue-p').value.trim();
  if (!n) return toast('Enter a name'); if (!/^\d{4}$/.test(pin)) return toast('PIN must be exactly 4 digits');
  let list = S.users.slice();
  if (t.dataset.id) list = list.map(u => u.id === t.dataset.id ? { ...u, name: n, role, pin } : u); else list.push({ id: 'u' + uid(), name: n, role, pin });
  if (!list.some(u => u.role === 'admin')) return toast('Keep at least one Admin account');
  saveUsers(list);
};
A.udel = t => { const list = S.users.filter(u => u.id !== t.dataset.id); if (!list.some(u => u.role === 'admin')) return toast('Keep at least one Admin account'); if (confirm('Delete this account?')) saveUsers(list); };
const download = (name, rows) => {
  const cell = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\n')], { type: 'text/csv' })); a.download = name; a.click();
};
A.csvh = () => {
  const rows = [['Date', 'Round', 'Area', 'Check', 'Status', 'By', 'Time']];
  S.hl.slice().reverse().forEach(d => Object.entries(d.checks || {}).forEach(([k, c]) => { const it = ITEM[k] || {}; rows.push([d.id, it.round || '', it.area || '', it.txt || k, c.s, c.by, hm(c.at)]); }));
  S.hl.slice().reverse().forEach(d => Object.entries(d.temps || {}).forEach(([k, r]) => { const u = TEMP_UNITS.find(x => x.id === k.slice(2)); rows.push([d.id, k[0] === 'o' ? 'open' : 'close', 'Temperature', u ? u.name : k, r.v + ' °C', r.by, hm(r.at)]); }));
  download('ciao-hygiene-' + ymd() + '.csv', rows);
};
A.csvt = () => download('ciao-tasks-' + ymd() + '.csv', [['Title', 'Department', 'Area', 'Priority', 'Status', 'Logged by', 'Logged at', 'Completed by', 'Completed at', 'Note']].concat(S.tasks.map(t => [t.title, DEPTS[t.dept], t.area, t.pri, t.status, t.by, fdt(t.at), (t.done || {}).by, fdt((t.done || {}).at), (t.done || {}).note])));
A.purge = async () => {
  if (!confirm('Delete closed days > 30 days, completed tasks > 60 days and hygiene logs > 90 days old?')) return;
  const day = 864e5, now = Date.now(); let n = 0;
  try {
    for (const h of await db.getColData('ks_history')) if (now - h.closedAt > 30 * day) { await db.delDocData('ks_history', h.id); n++; }
    for (const t of S.tasks) if (t.status === 'done' && (t.done || {}).at && now - t.done.at > 60 * day) { await db.delDocData('ks_tasks', t.id); n++; }
    for (const d of await db.getColData('ks_hygiene')) if (now - new Date(d.id + 'T12:00').getTime() > 90 * day) { await db.delDocData('ks_hygiene', d.id); n++; }
    toast(n + ' old record(s) removed');
  } catch (e) { fail(e); }
};

/* ═══════════════════════════════ ORDER BOARD (chillers & stores) ═══════════════════════════════ */
const odoc = () => S.ord || {};
const wo = f => db.updateFields('ks_orders', 'current', f).catch(fail);
const oItems = () => {
  const o = odoc(), cu = (o.custom && o.custom.items) || {};
  return [...ORDER_ITEMS, ...Object.entries(cu).map(([id, v]) => ({ id, cat: v.cat, n: v.n, custom: true }))].filter(i => !(o.del && o.del[i.id]));
};
const oqty = id => (odoc().qty || {})[id] || 0;
const CAT_CLS = ['c-shared', 'c-starters', 'c-pasta', 'c-pizza', 'c-dessert', 'c-kids'];
const catCls = c => CAT_CLS[ORDER_CATS.indexOf(c) % 6];
function orderRow(i) {
  const q = oqty(i.id), note = (odoc().notes || {})[i.id] || '', m = (odoc().meta || {})[i.id], open = S.oexp[i.id];
  return `<div class="dish ${q ? 'act' : ''}"><div class="dh" data-a="oexp" data-id="${i.id}"><div class="grow"><div class="dn">${esc(i.n)}</div></div>
    <span class="step"><button data-a="opar" data-id="${i.id}" data-d="-1" aria-label="Less">−</button><b>${q}</b><button data-a="opar" data-id="${i.id}" data-d="1" aria-label="More">+</button></span></div>
    ${q || open ? `<input class="note" id="on-${i.id}" data-i="onote" data-id="${i.id}" placeholder="Size / brand / note (optional)" value="${esc(note)}">` : ''}
    ${q && m ? `<div class="meta">added by ${esc(m.by)} · ${hm(m.at)}</div>` : ''}
    ${open && isAdmin() ? `<button class="lk" style="color:var(--bad)" data-a="odel" data-id="${i.id}">🗑 Delete item</button>` : ''}</div>`;
}
function viewOrder() {
  const q = S.oq.trim().toLowerCase(), items = oItems(), ord = items.filter(i => oqty(i.id));
  const cats = ORDER_CATS.filter(c => S.ocat === 'all' || S.ocat === c);
  return `<h2>Order Board</h2><div class="mut" style="margin:-4px 0 8px">Chillers &amp; stores — set a quantity with + / − for what you need to order. Anyone can add items; only the Head Chef can delete.</div>
  <div class="bar1"><input class="grow" id="oq" data-i="oq" placeholder="Search items…" value="${esc(S.oq)}" autocomplete="off"><button class="btn s sm" data-a="osum">🛒 Order sheet</button><button class="btn s sm" data-a="ohist">🕘 Sent orders</button></div>
  <div class="kp"><div><b>${ord.length}</b>items to order</div><div><b>${new Set(ord.map(i => i.cat)).size}</b>categories</div><div><b>${items.length}</b>items listed</div></div>
  <div class="chips"><span class="chip ${S.ocat === 'all' ? 'on' : ''}" data-a="ocat" data-id="all">All</span>${ORDER_CATS.map(c => `<span class="chip ${S.ocat === c ? 'on' : ''}" data-a="ocat" data-id="${esc(c)}">${esc(c)}</span>`).join('')}</div>
  <div class="board">${cats.map(c => {
    const list = items.filter(i => i.cat === c && (!q || i.n.toLowerCase().includes(q))), act = list.filter(i => oqty(i.id)).length;
    return `<section class="col ${catCls(c)}"><div class="col-h"><span class="col-t">${esc(c)}</span><span class="col-n">${act} to order</span></div>${list.map(orderRow).join('') || '<div class="mut" style="padding:8px">No matches</div>'}<button class="btn s sm w" data-a="oadd" data-id="${esc(c)}" style="margin-top:4px">＋ Add item</button></section>`;
  }).join('')}</div>`;
}
I.oq = t => { S.oq = t.value; render(); };
A.ocat = t => { S.ocat = t.dataset.id; render(); };
A.oexp = t => { S.oexp[t.dataset.id] = !S.oexp[t.dataset.id]; render(); };
A.opar = t => {
  const id = t.dataset.id, cur = oqty(id), nx = Math.max(0, Math.min(99, cur + (+t.dataset.d))); if (nx === cur) return;
  wo(nx > 0 ? { ['qty.' + id]: nx, ['meta.' + id]: { by: S.who, at: Date.now() } } : { ['qty.' + id]: DEL, ['meta.' + id]: DEL, ['notes.' + id]: DEL });
};
const oNoteT = {};
I.onote = t => { clearTimeout(oNoteT[t.dataset.id]); const id = t.dataset.id, v = t.value; oNoteT[id] = setTimeout(() => wo({ ['notes.' + id]: v || DEL }), 450); };
A.oadd = t => { const cat = t.dataset.id; ask('Add item to ' + cat, 'Item name', n => wo({ ['custom.items.x' + Date.now().toString(36)]: { n, cat } })); };
A.odel = t => { if (!isAdmin() || !confirm('Delete this item from the order list for everyone?')) return; const id = t.dataset.id; wo({ ['del.' + id]: true, ['qty.' + id]: DEL, ['meta.' + id]: DEL, ['notes.' + id]: DEL }); };
A.orestore = () => wo({ del: {} });
const orderLines = () => oItems().filter(i => oqty(i.id)).map(i => ({ cat: i.cat, n: i.n, q: oqty(i.id), note: (odoc().notes || {})[i.id] || '' }));
MV.osum = () => {
  const ls = orderLines(); let h = `<h2>Order sheet</h2><div class="mut" style="margin:-4px 0 8px">${new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}</div>`;
  if (!ls.length) return h + '<div class="empty">Nothing to order yet.<br>Use + / − on the Order Board.</div>';
  for (const c of ORDER_CATS) {
    const r = ls.filter(l => l.cat === c); if (!r.length) continue;
    h += `<div class="sec-h ${catCls(c)}">${esc(c)} (${r.length})</div><div class="card">${r.map(l => `<div class="cm"><div class="grow"><b>${esc(l.n)}</b>${l.note ? `<div class="mut">${esc(l.note)}</div>` : ''}</div><span class="bd s">× ${l.q}</span></div>`).join('')}</div>`;
  }
  return h + `<div class="row wrap no-print" style="gap:8px;margin-top:10px"><button class="btn s grow" data-a="ocopy">📋 Copy</button><button class="btn s grow" data-a="print">🖨 Print</button><button class="btn ok w" data-a="osend">✔ Mark as sent &amp; clear</button></div>`;
};
A.osum = () => showMV({ t: 'osum' });
A.ocopy = async () => {
  const ls = orderLines(); let txt = 'Ciao Pizza order — ' + new Date().toLocaleDateString([], { day: 'numeric', month: 'short' }) + '\n';
  for (const c of ORDER_CATS) { const r = ls.filter(l => l.cat === c); if (r.length) txt += '\n' + c.toUpperCase() + '\n' + r.map(l => `• ${l.n} × ${l.q}${l.note ? ' (' + l.note + ')' : ''}`).join('\n') + '\n'; }
  try { await navigator.clipboard.writeText(txt); toast('Order copied'); } catch (e) { prompt('Copy the order:', txt); }
};
A.osend = async () => {
  const ls = orderLines(); if (!ls.length) return;
  if (!confirm('Mark this order as sent? It is saved to “Sent orders” and the quantities are cleared.')) return;
  const now = Date.now();
  try {
    await db.setDocData('ks_orders_hist', ymd(now) + '-' + pad2(new Date(now).getHours()) + pad2(new Date(now).getMinutes()), { sentAt: now, sentBy: S.who, items: ls });
    await wo({ qty: {}, notes: {}, meta: {} }); modal(); toast('Order saved to Sent orders');
  } catch (e) { fail(e); }
};
MV.ohist = () => `<h2>Sent orders</h2>${S.ohist.length ? S.ohist.map(h => `<div class="card hl" data-a="ohistd" data-id="${h.id}"><div class="grow"><div class="nm">${fdt(h.sentAt)}</div><div class="mut">${(h.items || []).length} items · sent by ${esc(h.sentBy)}</div></div></div>`).join('') : '<div class="empty">No orders sent yet.</div>'}`;
MV.ohistd = m => {
  const h = S.ohist.find(x => x.id === m.id); if (!h) return '<div class="empty">Not found</div>';
  return `<button class="btn s sm" data-a="ohist">← Back</button><h2 style="margin-top:10px">${fdt(h.sentAt)}</h2><div class="mut">Sent by ${esc(h.sentBy)}</div>` +
    ORDER_CATS.map(c => { const r = (h.items || []).filter(l => l.cat === c); return r.length ? `<div class="sec-h ${catCls(c)}">${esc(c)}</div><div class="card">${r.map(l => `<div class="cm"><div class="grow"><b>${esc(l.n)}</b>${l.note ? `<div class="mut">${esc(l.note)}</div>` : ''}</div><span class="bd s">× ${l.q}</span></div>`).join('')}</div>` : ''; }).join('');
};
A.ohist = () => showMV({ t: 'ohist' });
A.ohistd = t => showMV({ t: 'ohistd', id: t.dataset.id });

/* ═══════════════════════════════ CHECKLIST EDITOR (Hygiene, admin) ═══════════════════════════════ */
const saveChecks = fn => { const c = JSON.parse(JSON.stringify(getChecks())); fn(c); return db.setDocData('ks_config', 'checklists', { rounds: c, by: S.who, at: Date.now() }).catch(fail); };
const mv2 = (arr, i, d) => { const j = i + d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; };
MV.cked = m => {
  const c = getChecks(), areas = c[m.r] || [];
  return `<h2>Edit checklists</h2><div class="mut" style="margin:-4px 0 8px">Changes apply to everyone straight away. Past days keep their records.</div>
  <div class="chips">${ROUNDS.map(r => `<span class="chip nvc ${m.r === r.id ? 'on' : ''}" data-a="ckr" data-id="${r.id}">${r.icon} ${r.name}</span>`).join('')}</div>
  ${areas.map((a, ai) => `<div class="card"><div class="row"><div class="nm grow">${esc(a.area)}</div>
    <button class="btn s sm" data-a="ckar" data-ai="${ai}">✎</button><button class="btn s sm" data-a="ckam" data-ai="${ai}" data-d="-1">↑</button><button class="btn s sm" data-a="ckam" data-ai="${ai}" data-d="1">↓</button><button class="btn s sm" style="color:var(--bad)" data-a="ckad" data-ai="${ai}">🗑</button></div>
    ${(a.items || []).map((it, ii) => `<div class="row" style="padding:6px 0;border-top:1px solid var(--line)"><div class="grow" style="font-size:14px">${it.t === '__DEEP__' ? '<i>Deep clean of the day (changes by weekday)</i>' : esc(it.t)}</div>
      ${it.t === '__DEEP__' ? '' : `<button class="btn s sm" data-a="ckir" data-ai="${ai}" data-ii="${ii}">✎</button>`}<button class="btn s sm" data-a="ckim" data-ai="${ai}" data-ii="${ii}" data-d="-1">↑</button><button class="btn s sm" data-a="ckim" data-ai="${ai}" data-ii="${ii}" data-d="1">↓</button><button class="btn s sm" style="color:var(--bad)" data-a="ckid" data-ai="${ai}" data-ii="${ii}">✕</button></div>`).join('')}
    <button class="btn s sm w" style="margin-top:8px" data-a="ckia" data-ai="${ai}">＋ Add check to this area</button></div>`).join('') || '<div class="empty">No areas in this round yet.</div>'}
  <div class="row wrap" style="gap:8px"><button class="btn w" data-a="ckan">＋ Add area</button><button class="btn s w" data-a="ckreset">Reset all to default</button></div>`;
};
const reopenCk = r => showMV({ t: 'cked', r }, true);
A.ckedit = () => showMV({ t: 'cked', r: S.round });
A.ckr = t => showMV({ t: 'cked', r: t.dataset.id }, true);
A.ckan = () => { const r = S.mv.r; ask('New area name', 'e.g. Bar & drinks', n => saveChecks(c => { (c[r] = c[r] || []).push({ area: n, items: [] }); }).then(() => reopenCk(r))); };
A.ckar = t => { const r = S.mv.r, ai = +t.dataset.ai; ask('Rename area', '', n => saveChecks(c => { c[r][ai].area = n; }).then(() => reopenCk(r)), getChecks()[r][ai].area); };
A.ckam = t => { const r = S.mv.r; saveChecks(c => mv2(c[r], +t.dataset.ai, +t.dataset.d)); };
A.ckad = t => { const r = S.mv.r, ai = +t.dataset.ai; if (confirm('Delete this whole area and its checks?')) saveChecks(c => { c[r].splice(ai, 1); }); };
A.ckia = t => { const r = S.mv.r, ai = +t.dataset.ai; ask('New check', 'e.g. Pizza oven door seal intact', n => saveChecks(c => { c[r][ai].items.push({ id: 'x' + uid(), t: n }); }).then(() => reopenCk(r))); };
A.ckir = t => { const r = S.mv.r, ai = +t.dataset.ai, ii = +t.dataset.ii; ask('Edit check', '', n => saveChecks(c => { c[r][ai].items[ii].t = n; }).then(() => reopenCk(r)), getChecks()[r][ai].items[ii].t); };
A.ckim = t => { const r = S.mv.r; saveChecks(c => mv2(c[r][+t.dataset.ai].items, +t.dataset.ii, +t.dataset.d)); };
A.ckid = t => { const r = S.mv.r; if (confirm('Remove this check?')) saveChecks(c => { c[r][+t.dataset.ai].items.splice(+t.dataset.ii, 1); }); };
A.ckreset = () => { if (confirm('Reset all three checklists to the original Ciao Pizza defaults? Your edits will be lost.')) db.delDocData('ks_config', 'checklists').then(() => toast('Checklists reset')).catch(fail); };


/* ═══════════════════════════════ SHELL + WIRING ═══════════════════════════════ */
const VIEW = { order: viewOrder, prep: viewBoard, rec: viewRec, hyg: viewHyg, admin: viewAdmin };
A.tab = t => { S.tab = t.dataset.id; render(); window.scrollTo(0, 0); };
function shellHTML() {
  const u = S.user, tabs = [...TABS, ...(isAdmin() ? [['admin', '⚙️', 'Admin']] : [])];
  if (!tabs.find(t => t[0] === S.tab)) S.tab = 'order';
  rebuildItems();
  const badge = { hyg: pendingTasks().length };
  return `<header><div class="lgm"><img src="assets/logo.png" alt="Ciao Pizza"></div><div class="brand">${esc(S.who || u.name)}<small><span class="dot ${S.live ? '' : 'off'}"></span>${ROLES[u.role]} · ${S.mode === 'firebase' ? 'Live' : 'Demo'}</small></div><button class="btn s sm" data-a="theme">${isDark() ? '☀️' : '🌙'}</button><button class="btn s sm" data-a="out">Log out</button></header>
  ${S.mode === 'local' ? '<div class="demo">Demo mode — data stays on this device. Add your Firebase keys in <b>js/firebase-config.js</b> to share live between phones.</div>' : ''}
  ${S.err ? `<div class="demo" style="background:#fde0dc;color:#7a1f14">${esc(S.err)}</div>` : ''}
  ${VIEW[S.tab]()}
  <nav>${tabs.map(t => `<button class="${S.tab === t[0] ? 'on' : ''}" data-a="tab" data-id="${t[0]}"><b>${t[1]}</b>${t[2]}${badge[t[0]] ? `<i>${badge[t[0]]}</i>` : ''}</button>`).join('')}</nav>`;
}
function render() {
  const f = document.activeElement, fid = f && f.id, ss = f && f.selectionStart, se = f && f.selectionEnd;
  document.body.classList.toggle('lp-on', !S.user);
  $('#app').innerHTML = S.user ? shellHTML() : loginHTML();
  const e = fid && $('#app #' + fid); if (e) { e.focus(); try { e.setSelectionRange(ss, se); } catch (x) { /* number inputs */ } }
  if (S.mv && !S.mv.form) showMV(S.mv, true);
}
window.addEventListener('error', e => { const a = $('#app'); if (a && !a.innerHTML.trim()) a.innerHTML = `<div class="card" style="margin:16px"><b>App error</b><p class="mut">${esc(e.message)}</p></div>`; });
document.addEventListener('click', e => { const t = e.target.closest('[data-a]'); if (t && A[t.dataset.a]) A[t.dataset.a](t, e); });
document.addEventListener('input', e => { const t = e.target.closest('[data-i]'); if (t && I[t.dataset.i]) I[t.dataset.i](t, e); });
document.addEventListener('change', e => { const t = e.target.closest('[data-ch]'); if (t && C[t.dataset.ch]) C[t.dataset.ch](t, e); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.enter) { const b = $(e.target.dataset.enter); b && b.click(); } });
setInterval(() => { if (S.user && !document.hidden) render(); }, 60000);
boot();

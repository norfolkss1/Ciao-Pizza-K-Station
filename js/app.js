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
const er = label => e => { S.live = false; S.err = label + ' → ' + (e && e.code || 'error') + ': ' + (e && e.message || e) + (e && e.code === 'permission-denied' ? ' — publish the latest firestore.rules in the Firebase console (Firestore → Rules → Publish).' : ''); console.error(label, e); render(); };
const isDark = () => document.documentElement.dataset.theme === 'dark';

/* ───────── constants ───────── */
const ROLES = { admin: 'Admin 1 (Head Chef)', admin2: 'Admin 2', kitchen: 'Kitchen Team', steward: 'Stewarding', engineer: 'Engineering' };
const RI = { admin: '👨‍🍳', admin2: '🧑‍🍳', kitchen: '🍕', steward: '🧽', engineer: '🔧' };
const ROLE_DEPT = { engineer: 'engineering', steward: 'stewarding', kitchen: 'kitchen' };
// Default accounts — change the PINs in Admin → Accounts straight after first login.
const DEFAULT_USERS = [
  { id: 'u1', name: 'Head Chef', role: 'admin', pin: '2222' },
  { id: 'u2', name: 'Kitchen Team', role: 'kitchen', pin: '1111' },
  { id: 'u3', name: 'Stewarding', role: 'steward', pin: '3333' },
  { id: 'u4', name: 'Engineering', role: 'engineer', pin: '4444' },
  { id: 'u5', name: 'Admin 2', role: 'admin2', pin: '5555' }
];
const TABS = [['order', '🛒', 'Order Board'], ['prep', '📋', 'Prep List'], ['rec', '📖', 'Use Records'], ['hyg', '🧼', 'Hygiene']];
const SESSION_MS = 14 * 3600 * 1000;
const greet = () => { const h = new Date().getHours(); return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };

/* ───────── state ───────── */
const S = {
  user: null, who: '', users: [], usersLoaded: false, err: '', live: false, tab: 'order', mode: 'local', rreq: [], cd: {}, tmore: 100, rtab: 0, cfg: null, ord: {}, ohist: [], oq: '', ocat: 'all', oexp: {},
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

function pickFile(cb, cam) { const f = $(cam ? '#filecam' : '#file'); f.value = ''; f.onchange = () => { const x = f.files && f.files[0]; if (x) cb(x); }; f.click(); }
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
function formPhotoPick(cam) {
  pickFile(async f => {
    try { toast('Preparing photo…'); S.pph = await makePhoto(f); const pv = $('#pv'); if (pv) pv.innerHTML = `<img src="${S.pph.thumb}" alt=""><button class="btn s sm" data-a="pclr">Remove</button>`; }
    catch (e) { toast(e.message); }
  }, cam);
}
A.ppick = t => formPhotoPick(t.dataset.m === 'cam');
A.pclr = () => { S.pph = null; const pv = $('#pv'); if (pv) pv.innerHTML = ''; };
const photoField = () => `<span class="lbl">Photo (optional)</span><div class="row wrap" style="gap:8px"><button class="btn s sm" data-a="ppick" data-m="cam">📷 Camera</button><button class="btn s sm" data-a="ppick" data-m="gal">🖼 Gallery</button></div><div class="pv" id="pv"></div>`;

/* ───────── generic small forms ───────── */
MV.ask = m => `<h2>${esc(m.title)}</h2><input id="ask-in" placeholder="${esc(m.ph || '')}" value="${esc(m.val || '')}" autocomplete="off" data-enter="#ask-ok"><div class="row" style="margin-top:12px"><button class="btn s w" data-a="mx">Cancel</button><button class="btn w" id="ask-ok" data-a="askok">Save</button></div>`;
function ask(title, ph, cb, val) { S.askcb = cb; showMV({ t: 'ask', title, ph, val, form: true }); setTimeout(() => { const i = $('#ask-in'); i && i.focus(); }, 60); }
A.askok = () => { const v = ($('#ask-in').value || '').trim(); if (!v) return; const cb = S.askcb; modal(); cb && cb(v); };

/* ───────── auth + boot ───────── */
const readSession = () => { try { const s = JSON.parse(localStorage.getItem('ks-session')); return s && Date.now() - s.t < SESSION_MS ? s : null; } catch (e) { return null; } };
function login(u, name) {
  S.user = u; S.who = name; S.pend = null; S.pin = ''; S.tab = 'order';
  localStorage.setItem('ks-session', JSON.stringify({ id: u.id, t: Date.now() }));
  startListeners(); render();
}
A.out = () => { localStorage.removeItem('ks-session'); S.user = null; S.pend = null; S.pin = ''; modal(); render(); };
A.theme = () => { const d = isDark() ? 'light' : 'dark'; document.documentElement.dataset.theme = d; localStorage.setItem('ks-theme', d); render(); };
A.pick = t => { S.pend = S.users.find(u => u.id === t.dataset.id); S.pin = ''; render(); };
A.pcancel = () => { S.pend = null; S.pin = ''; render(); };
A.pk = t => {
  if (S.pin.length >= 4) return; S.pin += t.dataset.d; render();
  if (S.pin.length === 4) {
    if (S.pin === S.pend.pin) login(S.pend, S.pend.name);
    else { S.shake = true; render(); setTimeout(() => { S.pin = ''; S.shake = false; render(); }, 350); }
  }
};
A.pb = () => { S.pin = S.pin.slice(0, -1); render(); };

function loginHTML() {
  const head = `<header class="lh"><div class="grow"></div><button class="btn s sm" data-a="theme">${isDark() ? '☀️ Bright' : '🌙 Dark'}</button></header>`;
  const hero = `<div class="hero"><img src="assets/logo.png" alt="Ciao Pizza"><div class="wm"><b>Ciao Pizza</b> <span>K-Station</span></div><div class="tag">Kitchen Hub</div></div>`;
  if (S.pend) {
    const u = S.pend;
    return head + hero + `<div class="greet">${esc(u.name)}</div><div class="gsub">${ROLES[u.role]} · enter your 4-digit PIN</div>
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
  db.watchCol('ks_recipe_requests', a => { S.rreq = a.sort((x, y) => y.at - x.at); render(); }, er('recipe requests'));
  db.watchCol('ks_tasks', a => { S.tasks = a; render(); }, er('tasks'));
  db.watchCol('ks_hygiene', a => { S.hl = a.sort((x, y) => y.id.localeCompare(x.id)); render(); }, er('hygiene'), { limit: 400 });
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
    if (!d) { if (!S.seeded) { S.seeded = 1; db.setDocData('ks_config', 'users', { list: DEFAULT_USERS, a2: true }).catch(fail); } return; }
    S.users = d.list || [];
    if (!d.a2 && !S.a2try) { S.a2try = 1; const list = S.users.slice(); if (!list.some(u => u.role === 'admin2')) list.push({ id: 'u5', name: 'Admin 2', role: 'admin2', pin: '5555' }); db.setDocData('ks_config', 'users', { list, a2: true }).catch(fail); }
    const ses = readSession();
    if (ses && !S.user) { const u = S.users.find(x => x.id === ses.id); if (u) { S.user = u; S.who = u.name; startListeners(); } }
    else if (S.user) { S.user = S.users.find(x => x.id === S.user.id) || S.user; S.who = S.user.name; }
    render();
  }, er('accounts'));
  setTimeout(() => { if (!S.users.length && !S.err) { S.err = 'No response after 12 s — the network may be blocking Firebase (try mobile data).'; render(); } }, 12000);
  render();
}

/* ═══════════════════════════════ PREP LIST ═══════════════════════════════ */
const isOwner = () => S.user && S.user.role === 'admin';                         // Admin 1
const isAdmin = () => S.user && (S.user.role === 'admin' || S.user.role === 'admin2'); // Admin 1 + Admin 2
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
const skey = (d, c) => d + '__' + c;
const selOf = (d, c) => (bdoc().sel || {})[skey(d, c)];
const holdOf = (d, c) => (bdoc().hold || {})[skey(d, c)];
const isSel = (d, c) => !!selOf(d, c);
const isDone = (d, c) => !!(bdoc().done || {})[skey(d, c)];
const wb = f => db.updateFields('ks_board', 'current', f).catch(fail);
const dishById = id => allDishes().find(d => d.id === id);
const secName = id => (SECTIONS.find(s => s.id === id) || {}).name || '';
const uniq = a => [...new Set(a)];
function demand() {
  const m = {};
  for (const d of allDishes()) for (const c of compsOf(d)) if (isSel(d.id, c.id) && c.s) (m[c.s] = m[c.s] || []).push(d.n);
  return m;
}
const selList = () => allDishes().map(d => ({ d, cs: compsOf(d).filter(c => isSel(d.id, c.id)) })).filter(x => x.cs.length);
const badges = c => `${c.s ? '<span class="bd s">S</span>' : ''}${c.t ? `<span class="bd t">${c.t}</span>` : ''}`;

function dishCard(d, dem) {
  const cs = compsOf(d), open = S.exp[d.id], need = dem[d.id];
  const sel = cs.filter(c => isSel(d.id, c.id)), dn = sel.filter(c => isDone(d.id, c.id)).length;
  const note = (bdoc().notes || {})[d.id] || '';
  let body = '';
  if (open) {
    body = `<div style="margin-top:6px">${cs.map(c => {
      const on = isSel(d.id, c.id), held = holdOf(d.id, c.id), done = isDone(d.id, c.id), so = selOf(d.id, c.id);
      const btn = held ? `<button class="selb held" data-a="unhold" data-id="${d.id}" data-c="${c.id}">⏸ Parked · restore</button>`
        : `<button class="selb ${on ? 'on' : ''}" data-a="sel" data-id="${d.id}" data-c="${c.id}">${on ? (done ? '✔ Done' : '✓ On sheet') : '＋ Prep'}</button>`;
      return `<div class="cm"><div class="grow"><span class="cn">${esc(c.n)}</span> ${badges(c)}${so && so.carried ? '<span class="bd draft">↩ carried</span>' : ''}</div>${btn}${isAdmin() ? `<button class="lk" data-a="delc" data-id="${d.id}" data-c="${c.id}" title="Remove item">✕</button>` : ''}</div>`;
    }).join('') || '<div class="mut">No items yet</div>'}</div>`;
    body += `<div class="row wrap" style="gap:12px;margin-top:2px"><button class="lk" data-a="selall" data-id="${d.id}">Select all</button><button class="lk" data-a="selclr" data-id="${d.id}">Clear</button>${d.rid ? `<button class="lk" data-a="rview" data-id="${d.rid}">📖 Recipe</button>` : ''}${isAdmin() ? `<button class="lk" style="color:var(--bad)" data-a="deld" data-id="${d.id}">🗑 Delete dish</button>` : ''}</div>`;
    if (need) body += `<div class="meta">Needed by: ${esc(uniq(need).join(', '))}</div>`;
    if (sel.length) body += `<input class="note" id="nt-${d.id}" data-i="note" data-id="${d.id}" placeholder="Note for the team (optional)" value="${esc(note)}">`;
    body += `<div class="addc"><input id="ac-${d.id}" placeholder="Add item to this dish" data-enter="#acb-${d.id}" autocomplete="off"><button class="btn sm" id="acb-${d.id}" data-a="addc" data-id="${d.id}">＋</button></div>`;
  }
  return `<div class="dish ${sel.length ? 'act' : ''} ${sel.length && dn === sel.length ? 'fin' : ''}">
    <div class="dh" data-a="exp" data-id="${d.id}"><div class="grow"><div class="dn">${esc(d.n)}</div>${need ? `<span class="need">needed ×${need.length}</span> ` : ''}${sel.length ? `<span class="bd s">${sel.length} on sheet</span>` : ''}</div><span class="chev">${open ? '▾' : '▸'}</span></div>
    ${sel.length ? `<div class="pg"><i style="width:${Math.round(dn / sel.length * 100)}%"></i></div><div class="meta">${dn}/${sel.length} prepped${note && !open ? ' · 💬 ' + esc(note) : ''}</div>` : ''}${body}</div>`;
}
function colHTML(sec, ds, dem) {
  const act = ds.reduce((a, d) => a + compsOf(d).filter(c => isSel(d.id, c.id)).length, 0); let last = null;
  const rows = ds.map(d => { let h = ''; if (d.sub && d.sub !== last) h = `<div class="sub">${esc(d.sub)}</div>`; last = d.sub || last; return h + dishCard(d, dem); }).join('');
  return `<section class="col ${sec.cls}" id="col-${sec.id}"><div class="col-h"><span class="col-t">${sec.name}</span><span class="col-n">${act} on sheet</span></div>${sec.note ? `<div class="meta" style="margin:-4px 2px 6px">${sec.note} — open a dish and pick what to prep today</div>` : ''}${rows || '<div class="mut" style="padding:8px">No matches</div>'}<button class="btn s sm w" data-a="adddish" data-id="${sec.id}" style="margin-top:4px">＋ Add dish</button></section>`;
}
const sbox = (id, key, ph) => `<div class="sw grow"><input id="${id}" data-i="${id}" placeholder="${ph}" value="${esc(S[key])}" autocomplete="off" autocapitalize="off" enterkeyhint="search"><button class="sx ${S[key] ? '' : 'hid'}" data-a="sclr" data-k="${key}" data-f="${id}" aria-label="Clear search">✕</button></div>`;
A.sclr = t => { S[t.dataset.k] = ''; render(); const e = $('#' + t.dataset.f); e && e.focus(); };

function viewBoard() {
  const q = S.bq.trim().toLowerCase(), dem = demand(), ds = allDishes(), sl = selList();
  const match = d => !q || d.n.toLowerCase().includes(q) || compsOf(d).some(c => c.n.toLowerCase().includes(q));
  const tot = sl.reduce((a, x) => a + x.cs.length, 0), dn = sl.reduce((a, x) => a + x.cs.filter(c => isDone(x.d.id, c.id)).length, 0);
  const shNeed = Object.keys(dem).filter(k => !isSel(k, 'made') && !holdOf(k, 'made')).length, held = Object.keys(bdoc().hold || {}).length;
  const secs = SECTIONS.filter(s => S.bsec === 'all' || S.bsec === s.id);
  return `<h2>Prep List</h2><div class="mut" style="margin:-4px 0 8px">Open a dish and pick only the items to prep today — they go to the Prep Sheet, grouped by dish.</div>
  <div class="bar1">${sbox('bq', 'bq', 'Search dishes or items…')}
    <button class="btn s sm" data-a="sum">📋 Prep sheet</button><button class="btn s sm" data-a="hist">🕘 History</button>${isAdmin() ? '<button class="btn sm" data-a="closeday">✅ Close day</button>' : ''}</div>
  <div class="kp"><div><b>${tot}</b>items on sheet</div><div><b>${tot ? Math.round(dn / tot * 100) : 0}%</b>prepped (${dn}/${tot})</div><div><b>${shNeed}</b>shared preps to add</div><div><b>${held}</b>parked</div></div>
  <div class="chips"><span class="chip ${S.bsec === 'all' ? 'on' : ''}" data-a="bsec" data-id="all">All</span>${SECTIONS.map(s => `<span class="chip ${S.bsec === s.id ? 'on' : ''}" data-a="bsec" data-id="${s.id}">${s.name}</span>`).join('')}</div>
  <div class="board">${secs.map(s => colHTML(s, ds.filter(d => d.sec === s.id && match(d)), dem)).join('')}</div>`;
}
A.bsec = t => { S.bsec = t.dataset.id; render(); };
A.exp = t => { S.exp[t.dataset.id] = !S.exp[t.dataset.id]; render(); };
I.bq = t => { S.bq = t.value; render(); };
A.sel = t => {
  const d = t.dataset.id, c = t.dataset.c, k = skey(d, c);
  if (holdOf(d, c)) return A.unhold(t);
  wb(isSel(d, c) ? { ['sel.' + k]: DEL, ['done.' + k]: DEL } : { ['sel.' + k]: { by: S.who, at: Date.now() } });
};
A.selall = t => { const d = dishById(t.dataset.id), f = {}; compsOf(d).forEach(c => { if (!isSel(d.id, c.id) && !holdOf(d.id, c.id)) f['sel.' + skey(d.id, c.id)] = { by: S.who, at: Date.now() }; }); if (Object.keys(f).length) wb(f); };
A.selclr = t => { const d = dishById(t.dataset.id), f = {}; compsOf(d).forEach(c => { f['sel.' + skey(d.id, c.id)] = DEL; f['done.' + skey(d.id, c.id)] = DEL; }); f['notes.' + d.id] = DEL; wb(f); };
A.tick = t => { const k = 'done.' + skey(t.dataset.id, t.dataset.c); wb({ [k]: isDone(t.dataset.id, t.dataset.c) ? DEL : { by: S.who, at: Date.now() } }); };
const noteT = {};
I.note = t => { clearTimeout(noteT[t.dataset.id]); const id = t.dataset.id, v = t.value; noteT[id] = setTimeout(() => wb({ ['notes.' + id]: v || DEL }), 450); };
A.addc = t => { const id = t.dataset.id, inp = $('#ac-' + id), v = (inp.value || '').trim(); if (!v) return; wb({ ['custom.comps.' + id + '.x' + Date.now().toString(36)]: { n: v } }); inp.value = ''; };
A.adddish = t => {
  const sec = t.dataset.id;
  ask('Add a dish to ' + secName(sec), 'Dish name', n => { const id = 'x' + Date.now().toString(36); wb({ ['custom.dishes.' + id]: { n, sec }, ['custom.comps.' + id + '.main']: { n: 'Whole dish' } }); S.exp[id] = true; });
};
A.deld = t => { if (!isAdmin() || !confirm('Delete this dish from the prep list for everyone?')) return; wb({ ['del.' + t.dataset.id]: true }); };
A.delc = t => { if (!isAdmin() || !confirm('Remove this item from the dish?')) return; const k = skey(t.dataset.id, t.dataset.c); wb({ ['del.' + k]: true, ['sel.' + k]: DEL, ['done.' + k]: DEL }); };
A.hold = t => { const k = skey(t.dataset.id, t.dataset.c), so = selOf(t.dataset.id, t.dataset.c) || {}; wb({ ['hold.' + k]: { by: so.by || S.who, at: so.at || Date.now(), heldBy: S.who, heldAt: Date.now() }, ['sel.' + k]: DEL, ['done.' + k]: DEL }); toast('Parked — restore it from the prep sheet'); };
A.unhold = t => { const k = skey(t.dataset.id, t.dataset.c), h = (bdoc().hold || {})[k]; if (!h) return; wb({ ['sel.' + k]: { by: h.by, at: h.at }, ['hold.' + k]: DEL }); };

/* prep sheet (live) — selected items grouped by parent dish */
MV.sum = m => {
  const dem = demand(), sl = selList();
  const chips = `<div class="chips"><span class="chip ${m.f === 'all' ? 'on' : ''}" data-a="sumf" data-id="all">All</span>${SECTIONS.map(s => `<span class="chip ${m.f === s.id ? 'on' : ''}" data-a="sumf" data-id="${s.id}">${s.name}</span>`).join('')}</div>`;
  let h = `<h2>Prep sheet</h2><div class="mut" style="margin:-4px 0 8px">${esc(new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' }))} · PM shift · ticks sync live</div>${chips}`;
  const sug = Object.keys(dem).filter(k => !isSel(k, 'made') && !holdOf(k, 'made')).map(dishById).filter(Boolean);
  if (sug.length && (m.f === 'all' || m.f === 'shared')) h += `<div class="card" style="border-left:5px solid var(--warn)"><div class="nm">Shared preps needed — not on the sheet yet</div>${sug.map(d => `<div class="cm"><div class="grow"><b>${esc(d.n)}</b><div class="mut">needed by ${esc(uniq(dem[d.id]).join(', '))}</div></div><button class="selb" data-a="sel" data-id="${d.id}" data-c="made">＋ Add</button></div>`).join('')}</div>`;
  for (const s of SECTIONS) {
    if (m.f !== 'all' && m.f !== s.id) continue;
    const rows = sl.filter(x => x.d.sec === s.id); if (!rows.length) continue;
    h += `<div class="sec-h ${s.cls}">${s.name} (${rows.reduce((a, x) => a + x.cs.length, 0)})</div>` + rows.map(x => sumGroup(x, dem)).join('');
  }
  if (!sl.length) h += '<div class="empty">Nothing on the sheet yet.<br>Open a dish on the Prep List and tap <b>＋ Prep</b> on the items you need today.</div>';
  const held = Object.entries(bdoc().hold || {}).map(([k, v]) => { const [di, ci] = k.split('__'), d = dishById(di); const c = d && compsOf(d).find(x => x.id === ci); return d && c ? { d, c, v } : null; }).filter(Boolean);
  if (held.length) h += `<div class="hold"><div class="nm">⏸ Parked — not being prepped today (${held.length})</div>${held.map(x => `<div class="card row" style="margin:6px 0"><div class="grow"><div class="nm">${esc(x.c.n)}</div><div class="mut">${esc(x.d.n)} · parked by ${esc(x.v.heldBy || '')}</div></div><button class="btn s sm" data-a="unhold" data-id="${x.d.id}" data-c="${x.c.id}">Restore</button></div>`).join('')}</div>`;
  return h + `<div class="row no-print" style="margin-top:12px"><button class="btn s w" data-a="print">🖨 Print</button></div>`;
};
function sumGroup({ d, cs }, dem) {
  const note = (bdoc().notes || {})[d.id], need = dem[d.id], dn = cs.filter(c => isDone(d.id, c.id)).length;
  return `<div class="card"><div class="row"><div class="grow"><div class="nm">${esc(d.n)}</div><div class="mut">${esc(secName(d.sec))}${need ? ' · needed by ' + esc(uniq(need).join(', ')) : ''}</div></div><span class="bd s">${dn}/${cs.length}</span></div>
  ${note ? `<div class="mut" style="color:var(--bad);font-style:italic">💬 ${esc(note)}</div>` : ''}
  ${cs.map(c => { const on = isDone(d.id, c.id), so = selOf(d.id, c.id); return `<div class="cm ${on ? 'dn2' : ''}"><button class="tick ${on ? 'on' : ''}" data-a="tick" data-id="${d.id}" data-c="${c.id}" aria-label="Done">${on ? '✓' : ''}</button><div class="grow"><span class="cn">${esc(c.n)}</span> ${badges(c)}${so && so.carried ? '<span class="bd draft">↩ carried</span>' : ''}</div><button class="btn s sm no-print" data-a="hold" data-id="${d.id}" data-c="${c.id}">⏸ Park</button></div>`; }).join('')}</div>`;
}
A.sum = () => showMV({ t: 'sum', f: 'all', wide: true });
A.sumf = t => showMV({ t: 'sum', f: t.dataset.id, wide: true }, true);
A.print = () => { document.body.classList.add('pm-on'); window.print(); setTimeout(() => document.body.classList.remove('pm-on'), 500); };

/* history */
const hGroups = h => (h.items || []).some(x => x.items) ? h.items : [];
const hCount = h => { const g = hGroups(h); if (g.length) return { t: g.reduce((a, x) => a + x.items.length, 0), n: g.reduce((a, x) => a + x.items.filter(i => i.done).length, 0) }; return { t: (h.items || []).reduce((a, x) => a + (x.t || 0), 0), n: (h.items || []).reduce((a, x) => a + (x.n || 0), 0) }; };
MV.hist = () => `<h2>Closed days</h2>${S.hist.length ? S.hist.map(h => {
  const c = hCount(h);
  return `<div class="card hl" data-a="histd" data-id="${h.id}"><div class="grow"><div class="nm">${fdt(h.closedAt)}</div><div class="mut">${c.t} items · closed by ${esc(h.closedBy)}${h.carried ? ` · ${h.carried} carried` : ''}${h.deleted ? ` · ${h.deleted} deleted` : ''}</div></div><span class="bd ${c.t && c.n === c.t ? 'conf' : 'draft'}">${c.t ? Math.round(c.n / c.t * 100) : 0}% prepped</span></div>`;
}).join('') : '<div class="empty">No closed days yet. The Head Chef closes the day from the Prep List.</div>'}`;
MV.histd = m => {
  const h = S.hist.find(x => x.id === m.id); if (!h) return '<div class="empty">Not found</div>';
  const g = hGroups(h);
  return `<button class="btn s sm" data-a="hist">← Back</button><h2 style="margin-top:10px">${fdt(h.closedAt)}</h2><div class="mut">Closed by ${esc(h.closedBy)}</div>` + (g.length
    ? g.map(x => `<div class="card"><div class="nm">${esc(x.name)}</div><div class="mut">${esc(x.sec)}</div>${x.note ? `<div class="mut" style="font-style:italic">💬 ${esc(x.note)}</div>` : ''}${x.items.map(i => `<div class="cm"><span>${i.done ? '✅' : '⬜'}</span><div class="grow">${esc(i.n)}${i.carried ? ' <span class="bd draft">carried in</span>' : ''}</div></div>`).join('')}</div>`).join('')
    : (h.items || []).map(x => `<div class="card"><div class="nm">${esc(x.name)}</div><div class="mut">${esc(x.sec || '')} · ${x.n}/${x.t}</div></div>`).join(''));
};
A.hist = () => showMV({ t: 'hist' }, false);
A.histd = t => showMV({ t: 'histd', id: t.dataset.id });

/* close day — carry forward or delete unfinished items */
const openItems = () => selList().flatMap(x => x.cs.filter(c => !isDone(x.d.id, c.id)).map(c => ({ d: x.d, c, key: skey(x.d.id, c.id) })));
MV.cday = () => {
  const sl = selList(), tot = sl.reduce((a, x) => a + x.cs.length, 0), op = openItems();
  let h = `<h2>Close the day</h2><div class="mut" style="margin:-4px 0 8px">${tot - op.length} of ${tot} items prepped · ${op.length} still open</div>`;
  if (op.length) {
    h += `<div class="card"><div class="nm">What should happen to the open items?</div><div class="row" style="gap:8px;margin-top:8px"><button class="btn s grow" data-a="cdall" data-v="carry">↩ Carry all forward</button><button class="btn s grow" data-a="cdall" data-v="del">🗑 Delete all</button></div></div>`;
    for (const d of uniq(op.map(o => o.d.id))) {
      const rows = op.filter(o => o.d.id === d);
      h += `<div class="card"><div class="nm">${esc(rows[0].d.n)} <span class="mut">${esc(secName(rows[0].d.sec))}</span></div>${rows.map(o => `<div class="cm"><div class="grow">${esc(o.c.n)}</div><div class="seg" style="margin:0;width:190px"><button class="${S.cd[o.key] !== 'del' ? 'on' : ''}" data-a="cdset" data-k="${o.key}" data-v="carry">↩ Carry</button><button class="${S.cd[o.key] === 'del' ? 'on' : ''}" data-a="cdset" data-k="${o.key}" data-v="del">🗑 Delete</button></div></div>`).join('')}</div>`;
    }
  }
  return h + `<div class="row" style="margin-top:12px"><button class="btn s w" data-a="mx">Cancel</button><button class="btn ok w" data-a="cdgo">✅ Close day &amp; save</button></div>`;
};
A.closeday = () => {
  if (!isAdmin()) return;
  if (!selList().length) { toast('Nothing on the prep sheet to close.'); return; }
  S.cd = {}; openItems().forEach(o => S.cd[o.key] = 'carry'); showMV({ t: 'cday' });
};
A.cdset = t => { S.cd[t.dataset.k] = t.dataset.v; showMV(S.mv, true); };
A.cdall = t => { openItems().forEach(o => S.cd[o.key] = t.dataset.v); showMV(S.mv, true); };
A.cdgo = async t => {
  t.disabled = true;
  const now = Date.now(), notes = bdoc().notes || {}, op = openItems(), carry = op.filter(o => S.cd[o.key] !== 'del'), del = op.length - carry.length;
  const items = selList().map(x => ({ name: x.d.n, sec: secName(x.d.sec), note: notes[x.d.id] || '', items: x.cs.map(c => ({ n: c.n, done: isDone(x.d.id, c.id), carried: !!(selOf(x.d.id, c.id) || {}).carried })) }));
  const newSel = {}, newNotes = {};
  carry.forEach(o => { const so = selOf(o.d.id, o.c.id) || {}; newSel[o.key] = { by: so.by || S.who, at: now, carried: true }; if (notes[o.d.id]) newNotes[o.d.id] = notes[o.d.id]; });
  try {
    await db.setDocData('ks_history', ymd(now) + '-' + pad2(new Date(now).getHours()) + pad2(new Date(now).getMinutes()), { closedAt: now, closedBy: S.who, items, carried: carry.length, deleted: del });
    await wb({ sel: newSel, done: {}, notes: newNotes }); modal(); toast(`Day closed · ${carry.length} carried forward, ${del} deleted`);
  } catch (e) { t.disabled = false; fail(e); }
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
  rest = rest.replace(/\((XL: )?(\d+(?:\.\d+)?)\s?(g|ml|kg|L)\b/g, (x, p, a, b) => '(' + (p || '') + fmtN(parseFloat(a) * k) + ' ' + b);
  return fmtN(v) + m[2] + rest;
}
const ytId = u => { const m = String(u || '').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/); return m ? m[1] : ''; };
const videoHTML = u => {
  if (!u) return ''; const id = ytId(u);
  return id ? `<div class="vid"><iframe src="https://www.youtube.com/embed/${id}" title="Recipe video" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`
    : `<a class="lk" href="${esc(u)}" target="_blank" rel="noopener">▶ Watch video</a>`;
};
const ingTable = (lines, k) => `<table class="tb">${(lines || []).map(l => {
  if (l.startsWith('#')) return `<tr class="hd"><td colspan="2">${esc(l.slice(1).trim())}</td></tr>`;
  const s = scaleLine(l, k), mm = s.match(/^(\d+(?:\.\d+)?(?:\s?(?:kg|g|ml|L|tsp|tbsp))?)\s+(.*)$/);
  return mm ? `<tr><td class="q">${esc(mm[1])}</td><td>${esc(mm[2])}</td></tr>` : `<tr><td colspan="2">${esc(s)}</td></tr>`;
}).join('')}</table>`;
const stepsHTML = st => (st || []).map((s, i) => `<div class="st"><b>${i + 1}</b><div>${esc(s)}</div></div>`).join('');

function viewRec() {
  const q = S.rq.trim().toLowerCase(), all = allRecipes();
  const txt = r => (r.n + ' ' + (r.ing || []).join(' ') + ' ' + (r.subs || []).map(s => s.n + ' ' + (s.ing || []).join(' ')).join(' ')).toLowerCase();
  const list = all.filter(r => (S.rcat === 'All' || r.cat === S.rcat) && (!q || txt(r).includes(q)));
  const nDraft = all.filter(r => r.draft).length;
  return `<h2>Use Records · Recipe Book</h2>
  <div class="bar1">${sbox('rq', 'rq', 'Search recipes or ingredients…')}${isOwner() ? '<button class="btn sm" data-a="rnew">＋ New recipe</button>' : ''}</div>
  <div class="chips">${['All', ...REC_CATS].map(c => `<span class="chip ${S.rcat === c ? 'on' : ''}" data-a="rcat" data-id="${esc(c)}">${esc(c)}</span>`).join('')}</div>
  <div class="mut" style="margin:-4px 0 8px">${list.length} recipe${list.length === 1 ? '' : 's'} · ${nDraft} draft${nDraft === 1 ? '' : 's'} awaiting confirmation</div>
  ${list.length ? `<div class="rg">${list.map(r => `<div class="card rc" data-a="ropen" data-id="${esc(r.id)}"><div class="th">${r.photo ? `<img src="${r.photo.thumb}" alt="">` : r.imgt ? `<img src="${r.imgt}" alt="" loading="lazy">` : REC_EMO[r.cat] || '🍽️'}</div><div class="grow"><div class="nm">${esc(r.n)}</div><div class="mut">${esc(r.cat)}${(r.subs || []).length ? ` · ${r.subs.length} sub-recipe${r.subs.length > 1 ? 's' : ''}` : ''}</div><div style="margin-top:3px">${alTags(r.al)}${r.draft ? '<span class="bd draft">Draft</span>' : '<span class="bd conf">Confirmed</span>'}</div></div></div>`).join('')}</div>` : '<div class="empty">No recipes match.</div>'}
  <div class="legend">${Object.entries(ALLERGENS).map(([k, v]) => `(${k}) ${v}`).join(' · ')}<br>Recipes marked <b>Draft</b> still need kitchen confirmation by the Head Chef. Spotted something wrong? Open the recipe and tap <b>Request change</b>.</div>`;
}
I.rq = t => { S.rq = t.value; render(); };
A.rcat = t => { S.rcat = t.dataset.id; render(); };
function openRecipe(id) { S.scale = 1; S.rtab = 0; showMV({ t: 'rec', id }); }
A.ropen = t => openRecipe(t.dataset.id);
A.scl = t => { S.scale = +t.dataset.k; showMV(S.mv, true); };
const elsOf = r => [{ main: true, n: r.cat === 'Shared Preps' ? 'Recipe' : 'Main', ing: r.ing, steps: r.steps, video: r.video, yield: r.yield, store: r.store, note: r.note, draft: false }, ...(r.subs || []).map((x, i) => ({ ...x, i }))];
const tabLabel = e => e.n.length > 24 ? e.n.slice(0, 23) + '…' : e.n;
MV.rec = m => {
  const r = recById(m.id); if (!r) return '<div class="empty">Recipe not found</div>';
  const k = S.scale, els = elsOf(r), tab = Math.min(S.rtab, els.length - 1), el = els[tab];
  const reqs = S.rreq.filter(x => x.rid === r.id && x.status === 'pending'), mine = reqs.filter(x => x.by === S.who).length;
  const img = r.photo ? `<img src="${r.photo.thumb}" data-a="photo" data-pid="${r.photo.id}" data-title="${esc(r.n)}" alt="">` : r.img ? `<img src="${r.img}" data-a="photo" data-pid="" data-title="${esc(r.n)}" alt="${esc(r.n)}">` : '';
  const kv = [['Yield', el.yield], ['Storage', el.store]].filter(x => x[1]);
  return `<div class="ph">${img || `<div>📷 No photo yet${isOwner() ? '<br>Use “Camera / Gallery” below' : ''}</div>`}</div>
  <h2 style="margin-top:0">${esc(r.n)}</h2>
  <div style="margin-bottom:6px">${alTags(r.al)}<span class="bd s">${esc(r.cat)}</span> ${r.draft ? '<span class="bd draft">Draft — to be confirmed</span>' : `<span class="bd conf">Confirmed${r.src ? ' · ' + esc(r.src) : r.confirmedBy ? ' by ' + esc(r.confirmedBy) : ''}</span>`}</div>
  <span class="lbl">Scale quantities</span><div class="sc">${[[.5, '½×'], [1, '1×'], [2, '2×'], [3, '3×'], [4, '4×']].map(([v, l]) => `<button class="${k === v ? 'on' : ''}" data-a="scl" data-k="${v}">${l}</button>`).join('')}</div>
  <div class="chips etabs">${els.map((e, i) => `<span class="chip ${i === tab ? 'on' : ''}" data-a="etab" data-i="${i}">${i ? '🧪 ' : '🍽 '}${esc(tabLabel(e))}${e.draft ? ' ·draft' : ''}</span>`).join('')}${isOwner() ? '<span class="chip add" data-a="eadd">＋ Add element</span>' : ''}</div>
  <div class="el-body">
  ${!el.main ? `<div class="nm" style="margin:0 2px 6px">${esc(el.n)} ${el.draft ? '<span class="bd draft">Draft — not in Use Record</span>' : ''}</div>` : ''}
  ${kv.length ? `<div class="card"><table class="tb">${kv.map(([a, b]) => `<tr><td class="q">${a}</td><td>${esc(b)}</td></tr>`).join('')}</table></div>` : ''}
  <div class="card"><div class="nm" style="margin-bottom:4px">Ingredients</div>${(el.ing || []).length ? ingTable(el.ing, k) : '<div class="mut">None yet</div>'}</div>
  <div class="card"><div class="nm" style="margin-bottom:4px">Method</div>${(el.steps || []).length ? stepsHTML(el.steps) : '<div class="mut">No method yet</div>'}${videoHTML(el.video)}</div>
  ${el.note ? `<div class="card"><div class="nm">Notes</div><div>${esc(el.note)}</div></div>` : ''}
  ${isOwner() ? `<button class="btn s sm" data-a="${el.main ? 'redit' : 'sedit'}" data-id="${esc(r.id)}" data-i="${el.i ?? ''}">✏️ Edit ${el.main ? 'main recipe' : 'this element'}</button>` : ''}</div>
  ${isOwner() && reqs.length ? `<div class="card" style="border-left:5px solid var(--warn);margin-top:10px"><div class="nm">Change requests (${reqs.length})</div>${reqs.map(reqRow).join('')}</div>` : ''}
  ${!isOwner() && mine ? `<div class="mut">You have ${mine} change request${mine > 1 ? 's' : ''} waiting for Admin 1 approval.</div>` : ''}
  <div class="row wrap no-print" style="gap:8px;margin-top:10px"><button class="btn s sm" data-a="print">🖨 Print</button>
  ${isOwner() ? `<button class="btn s sm" data-a="rphoto" data-id="${esc(r.id)}" data-m="cam">📷 Camera</button><button class="btn s sm" data-a="rphoto" data-id="${esc(r.id)}" data-m="gal">🖼 Gallery</button><button class="btn ${r.draft ? 'ok' : 's'} sm" data-a="rconf" data-id="${esc(r.id)}">${r.draft ? '✔ Mark confirmed' : 'Back to draft'}</button><button class="btn d sm" data-a="rhide" data-id="${esc(r.id)}">Hide</button>` : `<button class="btn sm" data-a="rreq" data-id="${esc(r.id)}" data-el="${esc(el.n)}">✏️ Request change</button>`}</div>`;
};
A.etab = t => { S.rtab = +t.dataset.i; showMV(S.mv, true); };
const reqRow = x => `<div style="padding:8px 0;border-top:1px solid var(--line)"><div class="mut">${esc(x.by)} · ${fdt(x.at)}${x.rn ? ' · ' + esc(x.rn) : ''}${x.el ? ' › ' + esc(x.el) : ''}</div><div style="margin:3px 0">${esc(x.text)}</div><div class="row wrap" style="gap:8px"><button class="btn ok sm" data-a="rqok" data-id="${x.id}">✔ Approve &amp; edit</button><button class="btn s sm" data-a="rqno" data-id="${x.id}">✕ Reject</button></div></div>`;
A.rphoto = t => pickFile(async f => {
  try { toast('Uploading photo…'); const p = await uploadPhoto(await makePhoto(f)); await db.setDocData('ks_recipes', t.dataset.id, { photo: p }, true); toast('Photo saved'); } catch (e) { fail(e); }
}, t.dataset.m === 'cam');
A.rconf = t => { if (!isOwner()) return; const r = recById(t.dataset.id); db.setDocData('ks_recipes', t.dataset.id, r.draft ? { draft: false, confirmedBy: S.who, confirmedAt: Date.now() } : { draft: true, confirmedBy: '' }, true).catch(fail); };
A.rhide = t => { if (isOwner() && confirm('Hide this recipe from the book? (Admin → Restore hidden recipes brings it back)')) db.setDocData('ks_recipes', t.dataset.id, { hidden: true }, true).then(() => modal()).catch(fail); };

/* change requests (kitchen team → Admin 1) */
A.rreq = t => showMV({ t: 'rreq', id: t.dataset.id, el: t.dataset.el || '', form: true });
MV.rreq = m => { const r = recById(m.id); return `<h2>Request a recipe change</h2><div class="mut" style="margin:-4px 0 6px">${esc(r ? r.n : '')}${m.el ? ' › ' + esc(m.el) : ''} — Admin 1 will review and approve or reject.</div><span class="lbl">What should change, and why?</span><textarea id="rq-t" placeholder="e.g. Pecorino should be 50 g, and add 30 s to the cooking time"></textarea><div class="row" style="margin-top:12px"><button class="btn s w" data-a="mx">Cancel</button><button class="btn w" data-a="rreqsave" data-id="${esc(m.id)}">Send request</button></div>`; };
A.rreqsave = t => {
  const text = $('#rq-t').value.trim(); if (!text) { toast('Describe the change first'); return; }
  const r = recById(t.dataset.id);
  db.addDocData('ks_recipe_requests', { rid: t.dataset.id, rn: r ? r.n : '', el: (S.mv && S.mv.el) || '', text, by: S.who, role: S.user.role, at: Date.now(), status: 'pending' }).then(() => { modal(); toast('Request sent to Admin 1'); }).catch(fail);
};
A.rqok = t => { if (!isOwner()) return; const x = S.rreq.find(y => y.id === t.dataset.id); db.updateFields('ks_recipe_requests', t.dataset.id, { status: 'approved', by2: S.who, at2: Date.now() }).then(() => { if (x && recById(x.rid)) showMV({ t: 'redit', id: x.rid, form: true }); }).catch(fail); };
A.rqno = t => { if (isOwner() && confirm('Reject this request?')) db.updateFields('ks_recipe_requests', t.dataset.id, { status: 'rejected', by2: S.who, at2: Date.now() }).catch(fail); };

/* editors (Admin 1 only) — the main recipe and every sub-recipe use the same format */
const fieldsHTML = (o, p) => `<span class="lbl">Name</span><input id="${p}-n" value="${esc(o.n || '')}">
  <div class="row"><div class="grow"><span class="lbl">Yield</span><input id="${p}-y" value="${esc(o.yield || '')}"></div><div class="grow"><span class="lbl">Storage / shelf life</span><input id="${p}-s" value="${esc(o.store || '')}"></div></div>
  <span class="lbl">Ingredients — one per line (quantity first, e.g. “230 g pizza dough”)</span><textarea id="${p}-ing" style="min-height:130px">${esc((o.ing || []).join('\n'))}</textarea>
  <span class="lbl">Method — one step per line</span><textarea id="${p}-st" style="min-height:130px">${esc((o.steps || []).join('\n'))}</textarea>
  <span class="lbl">YouTube link for the method (optional)</span><input id="${p}-v" inputmode="url" placeholder="https://youtu.be/…" value="${esc(o.video || '')}">
  <span class="lbl">Notes</span><textarea id="${p}-nt">${esc(o.note || '')}</textarea>`;
const lines = v => v.split('\n').map(x => x.trim()).filter(Boolean);
const readFields = p => ({ n: $('#' + p + '-n').value.trim(), yield: $('#' + p + '-y').value.trim(), store: $('#' + p + '-s').value.trim(), ing: lines($('#' + p + '-ing').value), steps: lines($('#' + p + '-st').value), video: $('#' + p + '-v').value.trim(), note: $('#' + p + '-nt').value.trim() });
A.rnew = () => { if (isOwner()) showMV({ t: 'redit', id: null, form: true }); };
A.redit = t => { if (isOwner()) showMV({ t: 'redit', id: t.dataset.id, form: true }); };
MV.redit = m => {
  const r = m.id ? recById(m.id) : { n: '', cat: REC_CATS[0], yield: '', store: '', al: [], ing: [], steps: [], note: '', video: '' };
  return `<h2>${m.id ? 'Edit main recipe' : 'New recipe'}</h2>
  ${fieldsHTML(r, 're')}
  <span class="lbl">Category</span><select id="re-cat">${REC_CATS.map(c => `<option ${r.cat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
  <span class="lbl">Allergens</span><div class="chips" style="flex-wrap:wrap;overflow:visible">${Object.entries(ALLERGENS).map(([k, v]) => `<span class="chip alc ${(r.al || []).includes(k) ? 'on' : ''}" data-a="altog" data-k="${k}">${k} · ${v}</span>`).join('')}</div>
  ${m.id ? '<div class="mut" style="margin-top:8px">Sub-recipes are edited from their own tab on the recipe page.</div>' : ''}
  <div class="row" style="margin-top:12px"><button class="btn s w" data-a="mx">Cancel</button><button class="btn w" data-a="rsave" data-id="${esc(m.id || '')}">Save recipe</button></div>`;
};
A.altog = t => t.classList.toggle('on');
A.rsave = t => {
  if (!isOwner()) return;
  const f = readFields('re'); if (!f.n) { toast('Give the recipe a name'); return; }
  const id = t.dataset.id || 'r-' + uid();
  const data = { ...f, cat: $('#re-cat').value, al: [...document.querySelectorAll('.alc.on')].map(e => e.dataset.k) };
  if (!t.dataset.id) data.draft = true;
  db.setDocData('ks_recipes', id, data, true).then(() => { toast('Recipe saved'); S.rtab = 0; showMV({ t: 'rec', id }); }).catch(fail);
};
/* sub-recipe (element) tabs */
A.eadd = () => {
  const id = S.mv.id, r = recById(id); if (!isOwner() || !r) return;
  ask('New element for ' + r.n, 'e.g. Basil oil, Sauce, Garnish', n => {
    const subs = [...(r.subs || []), { n, yield: '', store: '', ing: [], steps: [], video: '', note: '', draft: true }];
    db.setDocData('ks_recipes', id, { subs }, true).then(() => { S.rtab = subs.length; showMV({ t: 'sedit', id, i: subs.length - 1, form: true }); }).catch(fail);
  });
};
A.sedit = t => { if (isOwner()) showMV({ t: 'sedit', id: t.dataset.id, i: +t.dataset.i, form: true }); };
MV.sedit = m => {
  const r = recById(m.id), o = (r && r.subs && r.subs[m.i]) || {};
  return `<h2>Edit element</h2><div class="mut" style="margin:-4px 0 6px">${esc(r ? r.n : '')} › ${esc(o.n || '')}</div>${fieldsHTML(o, 'se')}
  <span class="lbl">Status</span><div class="chips"><span class="chip alc2 ${o.draft ? 'on' : ''}" data-a="altog">Draft — tick when confirmed against the real recipe</span></div>
  <div class="row" style="margin-top:12px"><button class="btn d w" data-a="sdel" data-id="${esc(m.id)}" data-i="${m.i}">Delete</button><button class="btn s w" data-a="mx">Cancel</button><button class="btn w" data-a="ssave" data-id="${esc(m.id)}" data-i="${m.i}">Save</button></div>`;
};
A.ssave = t => {
  if (!isOwner()) return;
  const r = recById(t.dataset.id), i = +t.dataset.i, f = readFields('se'); if (!f.n) { toast('Give the element a name'); return; }
  const subs = [...(r.subs || [])]; subs[i] = { ...f, draft: !!document.querySelector('.alc2.on') };
  db.setDocData('ks_recipes', t.dataset.id, { subs }, true).then(() => { toast('Saved'); S.rtab = i + 1; showMV({ t: 'rec', id: t.dataset.id }); }).catch(fail);
};
A.sdel = t => {
  if (!isOwner() || !confirm('Delete this element and its method?')) return;
  const r = recById(t.dataset.id), subs = (r.subs || []).filter((_, i) => i !== +t.dataset.i);
  db.setDocData('ks_recipes', t.dataset.id, { subs }, true).then(() => { S.rtab = 0; showMV({ t: 'rec', id: t.dataset.id }); }).catch(fail);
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
A.round = t => { S.round = t.dataset.id; render(); };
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
  list = S.tstat === 'pending' ? list.sort((a, b) => (pr[a.pri] - pr[b.pri]) || a.at - b.at) : list.sort((a, b) => ((b.done || {}).at || 0) - ((a.done || {}).at || 0));
  return `<div class="bar1"><div class="grow mut">Pending engineering work, stewarding tasks and kitchen jobs</div><button class="btn sm" data-a="tnew">＋ New task</button></div>${chipsD}${stat}` +
    (list.length ? list.slice(0, S.tmore).map(taskCard).join('') + (list.length > S.tmore ? `<button class="btn s w" data-a="tmore">Show older (${list.length - S.tmore} more)</button>` : '') : `<div class="empty">${S.tstat === 'pending' ? '🎉 Nothing pending here.' : 'No completed tasks yet.'}</div>`) + (S.tstat === 'done' ? '<div class="mut" style="text-align:center;margin-top:8px">Completed tasks are kept for 1 year.</div>' : '');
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
A.tmore = () => { S.tmore += 100; render(); };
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
  const owner = isOwner(), hidden = Object.values(S.recOv).filter(o => o.hidden).length, delN = Object.keys(bdoc().del || {}).length, odelN = Object.keys(odoc().del || {}).length;
  const pend = S.rreq.filter(x => x.status === 'pending'), done = S.rreq.filter(x => x.status !== 'pending').slice(0, 6);
  const accts = owner ? S.users : S.users.filter(u => u.role === 'kitchen');
  return `<h2>Admin</h2>
  <div class="card"><div class="row"><div class="nm grow">${owner ? 'Accounts &amp; PINs' : 'Kitchen team accounts'}</div><button class="btn sm" data-a="uedit" data-id="">＋ Add${owner ? '' : ' kitchen account'}</button></div>
  ${accts.map(u => `<div class="row" style="padding:8px 0;border-top:1px solid var(--line)"><div class="av" style="--ag:var(--brand);width:40px;height:40px;font-size:18px;margin:0;box-shadow:none"><span>${esc(u.name[0] || '?')}</span></div><div class="grow"><div class="nm">${esc(u.name)}</div><div class="mut">${ROLES[u.role]}${owner ? ' · PIN ••••' : ''}</div></div>${owner ? `<button class="btn s sm" data-a="uedit" data-id="${u.id}">Edit</button>` : ''}</div>`).join('') || '<div class="mut">No kitchen accounts yet.</div>'}
  <div class="mut" style="margin-top:6px">${owner ? 'Each person gets their own account — their name is shown on everything they tick or log. Change the default PINs before sharing the link.' : 'You can add basic kitchen team accounts. Admin 1 manages PINs and other accounts.'}</div></div>
  ${owner ? `<div class="card"><div class="nm" style="margin-bottom:6px">Recipe change requests ${pend.length ? `<span class="bd urgent">${pend.length} pending</span>` : ''}</div>${pend.length ? pend.map(reqRow).join('') : '<div class="mut">No pending requests.</div>'}${done.length ? `<div class="mut" style="margin-top:8px;font-weight:700">Recently decided</div>${done.map(x => `<div class="mut" style="padding:3px 0">${x.status === 'approved' ? '✅' : '❌'} ${esc(x.rn)} — ${esc(x.text.slice(0, 60))}${x.text.length > 60 ? '…' : ''} (${esc(x.by)})</div>`).join('')}` : ''}</div>` : ''}
  <div class="card"><div class="nm" style="margin-bottom:6px">Prep list &amp; order board</div><div class="row wrap" style="gap:8px"><button class="btn sm" data-a="closeday">✅ Close prep day</button><button class="btn s sm" data-a="restoredel">Restore deleted prep items (${delN})</button><button class="btn s sm" data-a="orestore">Restore deleted order items (${odelN})</button></div></div>
  ${owner ? `<div class="card"><div class="nm" style="margin-bottom:6px">Recipes</div><button class="btn s sm" data-a="restorerec">Restore hidden recipes (${hidden})</button></div>` : ''}
  <div class="card"><div class="nm" style="margin-bottom:6px">Reports &amp; housekeeping</div><div class="row wrap" style="gap:8px"><button class="btn s sm" data-a="csvh">⬇ Hygiene log (CSV)</button><button class="btn s sm" data-a="csvt">⬇ Tasks (CSV)</button><button class="btn s sm" data-a="purge">🧹 Purge old records</button></div><div class="mut" style="margin-top:6px">Completed hygiene tasks and walk-through logs are kept for <b>1 year</b>. Purge removes anything older than that, plus closed prep days and sent orders older than 90 days.</div></div>
  <div class="card"><div class="nm">System</div><div class="mut">Mode: <b>${S.mode === 'firebase' ? 'Live — Firebase (' + esc(FIREBASE_CONFIG.projectId) + ')' : 'Local demo (this device only)'}</b></div>${S.mode === 'local' ? '<div class="row" style="margin-top:8px"><button class="btn d sm" data-a="resetlocal">Reset demo data</button></div>' : ''}</div>`;
}
A.restoredel = () => wb({ del: {} });
A.restorerec = async () => { if (!isOwner()) return; for (const o of Object.values(S.recOv).filter(x => x.hidden)) await db.setDocData('ks_recipes', o.id, { hidden: false }, true).catch(fail); toast('Recipes restored'); };
A.resetlocal = () => { if (confirm('Erase all demo data on this device?')) db.resetLocal(); };
A.uedit = t => { if (!isAdmin()) return; if (!isOwner() && t.dataset.id) return; showMV({ t: 'uedit', id: t.dataset.id, form: true }); };
MV.uedit = m => {
  const u = S.users.find(x => x.id === m.id) || { name: '', role: 'kitchen', pin: '' }, owner = isOwner();
  return `<h2>${m.id ? 'Edit account' : owner ? 'New account' : 'New kitchen account'}</h2><span class="lbl">Name (shown on everything this person does)</span><input id="ue-n" value="${esc(u.name)}" autocomplete="off">
  <span class="lbl">Role</span>${owner ? `<select id="ue-r">${Object.entries(ROLES).map(([k, v]) => `<option value="${k}" ${u.role === k ? 'selected' : ''}>${v}</option>`).join('')}</select>` : `<select id="ue-r" disabled><option value="kitchen">${ROLES.kitchen}</option></select>`}
  <span class="lbl">4-digit PIN</span><input id="ue-p" inputmode="numeric" pattern="[0-9]*" maxlength="4" value="${esc(u.pin)}">
  <div class="row" style="margin-top:12px">${m.id ? `<button class="btn d w" data-a="udel" data-id="${m.id}">Delete</button>` : ''}<button class="btn s w" data-a="mx">Cancel</button><button class="btn w" data-a="usave" data-id="${m.id || ''}">Save</button></div>`;
};
const saveUsers = list => db.setDocData('ks_config', 'users', { list, a2: true }).then(() => modal()).catch(fail);
A.usave = t => {
  const owner = isOwner(); if (!isAdmin()) return;
  const n = $('#ue-n').value.trim(), role = owner ? $('#ue-r').value : 'kitchen', pin = $('#ue-p').value.trim();
  if (!n) return toast('Enter a name'); if (!/^\d{4}$/.test(pin)) return toast('PIN must be exactly 4 digits');
  if (!owner && t.dataset.id) return toast('Only Admin 1 can edit accounts');
  let list = S.users.slice();
  if (t.dataset.id) list = list.map(u => u.id === t.dataset.id ? { ...u, name: n, role, pin } : u); else list.push({ id: 'u' + uid(), name: n, role, pin });
  if (!list.some(u => u.role === 'admin')) return toast('Keep at least one Admin 1 account');
  saveUsers(list);
};
A.udel = t => { if (!isOwner()) return; const list = S.users.filter(u => u.id !== t.dataset.id); if (!list.some(u => u.role === 'admin')) return toast('Keep at least one Admin 1 account'); if (confirm('Delete this account?')) saveUsers(list); };
const download = (name, rows) => {
  const cell = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\n')], { type: 'text/csv' })); a.download = name; document.body.appendChild(a); a.click(); a.remove();
};
A.csvh = () => {
  const rows = [['Date', 'Round', 'Area', 'Check', 'Status', 'By', 'Time']];
  S.hl.slice().reverse().forEach(d => Object.entries(d.checks || {}).forEach(([k, c]) => { const it = ITEM[k] || {}; rows.push([d.id, it.round || '', it.area || '', it.txt || k, c.s, c.by, hm(c.at)]); }));
  S.hl.slice().reverse().forEach(d => Object.entries(d.temps || {}).forEach(([k, r]) => { const u = TEMP_UNITS.find(x => x.id === k.slice(2)); rows.push([d.id, k[0] === 'o' ? 'open' : 'close', 'Temperature', u ? u.name : k, r.v + ' °C', r.by, hm(r.at)]); }));
  download('ciao-hygiene-' + ymd() + '.csv', rows);
};
A.csvt = () => download('ciao-tasks-' + ymd() + '.csv', [['Title', 'Department', 'Area', 'Priority', 'Status', 'Logged by', 'Logged at', 'Completed by', 'Completed at', 'Note']].concat(S.tasks.map(t => [t.title, DEPTS[t.dept], t.area, t.pri, t.status, t.by, fdt(t.at), (t.done || {}).by, fdt((t.done || {}).at), (t.done || {}).note])));
A.purge = async () => {
  if (!confirm('Delete completed tasks and hygiene logs older than 1 year, and closed prep days / sent orders older than 90 days?')) return;
  const day = 864e5, now = Date.now(); let n = 0;
  try {
    for (const h of await db.getColData('ks_history')) if (now - h.closedAt > 90 * day) { await db.delDocData('ks_history', h.id); n++; }
    for (const h of await db.getColData('ks_orders_hist')) if (now - h.sentAt > 90 * day) { await db.delDocData('ks_orders_hist', h.id); n++; }
    for (const t of S.tasks) if (t.status === 'done' && (t.done || {}).at && now - t.done.at > 365 * day) { await db.delDocData('ks_tasks', t.id); n++; }
    for (const d of await db.getColData('ks_hygiene')) if (now - new Date(d.id + 'T12:00').getTime() > 365 * day) { await db.delDocData('ks_hygiene', d.id); n++; }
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
const oheld = id => !!(odoc().hold || {})[id];
const ocm = id => (odoc().cm || {})[id];
const CAT_CLS = ['c-shared', 'c-starters', 'c-pasta', 'c-pizza', 'c-dessert', 'c-kids'];
const catCls = c => CAT_CLS[ORDER_CATS.indexOf(c) % 6];
function orderRow(i) {
  const q = oqty(i.id), cm = ocm(i.id), open = S.oexp[i.id], held = oheld(i.id), m = (odoc().meta || {})[i.id];
  return `<div class="dish ${q ? 'act' : ''} ${held ? 'held' : ''}"><div class="dh" data-a="oexp" data-id="${i.id}"><div class="grow"><div class="dn">${esc(i.n)}</div>${held ? '<span class="bd draft">⏸ on hold</span> ' : ''}${cm ? '<span class="bd t">💬</span>' : ''}</div>
    <span class="step"><button data-a="opar" data-id="${i.id}" data-d="-1" aria-label="Less">−</button><b>${q}</b><button data-a="opar" data-id="${i.id}" data-d="1" aria-label="More">+</button></span></div>
    ${open || cm ? `<input class="note" id="on-${i.id}" data-i="onote" data-id="${i.id}" placeholder="💬 Comment (size, brand, supplier…)" value="${esc(cm ? cm.t : '')}">${cm ? `<div class="meta">${esc(cm.by)} · ${fdt(cm.at)}</div>` : ''}` : ''}
    ${q && m && !open ? `<div class="meta">added by ${esc(m.by)} · ${hm(m.at)}</div>` : ''}
    ${open ? `<div class="row wrap" style="gap:12px">${q ? `<button class="lk" data-a="ohold" data-id="${i.id}">${held ? '▶ Release hold' : '⏸ Put on hold'}</button>` : ''}${isAdmin() ? `<button class="lk" style="color:var(--bad)" data-a="odel" data-id="${i.id}">🗑 Delete item</button>` : ''}</div>` : ''}</div>`;
}
function viewOrder() {
  const q = S.oq.trim().toLowerCase(), items = oItems(), ord = items.filter(i => oqty(i.id) && !oheld(i.id)), hd = items.filter(i => oqty(i.id) && oheld(i.id));
  const cats = ORDER_CATS.filter(c => S.ocat === 'all' || S.ocat === c);
  return `<h2>Order Board</h2><div class="mut" style="margin:-4px 0 8px">Chillers &amp; stores — set a quantity with + / −. Tap an item to add a comment. Anyone can add items; only admins can delete.</div>
  <div class="bar1">${sbox('oq', 'oq', 'Search items…')}<button class="btn s sm" data-a="osum">🛒 Order sheet</button><button class="btn s sm" data-a="ohist">🕘 Sent orders</button></div>
  <div class="kp"><div><b>${ord.length}</b>to order</div><div><b>${hd.length}</b>on hold</div><div><b>${new Set(ord.map(i => i.cat)).size}</b>categories</div><div><b>${items.length}</b>items listed</div></div>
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
  wo(nx > 0 ? { ['qty.' + id]: nx, ['meta.' + id]: { by: S.who, at: Date.now() } } : { ['qty.' + id]: DEL, ['meta.' + id]: DEL, ['hold.' + id]: DEL, ['chk.' + id]: DEL });
};
const oNoteT = {};
I.onote = t => { clearTimeout(oNoteT[t.dataset.id]); const id = t.dataset.id, v = t.value.trim(); oNoteT[id] = setTimeout(() => wo({ ['cm.' + id]: v ? { t: v, by: S.who, at: Date.now() } : DEL }), 500); };
A.oadd = t => { const cat = t.dataset.id; ask('Add item to ' + cat, 'Item name', n => wo({ ['custom.items.x' + Date.now().toString(36)]: { n, cat } })); };
A.odel = t => { if (!isAdmin() || !confirm('Delete this item from the order list for everyone?')) return; const id = t.dataset.id; wo({ ['del.' + id]: true, ['qty.' + id]: DEL, ['meta.' + id]: DEL, ['cm.' + id]: DEL, ['hold.' + id]: DEL, ['chk.' + id]: DEL }); };
A.orestore = () => wo({ del: {} });
A.ohold = t => { const id = t.dataset.id; wo({ ['hold.' + id]: oheld(id) ? DEL : { by: S.who, at: Date.now() } }); };
A.ochk = t => { const id = t.dataset.id; wo({ ['chk.' + id]: (odoc().chk || {})[id] ? DEL : { by: S.who, at: Date.now() } }); };
const orderLines = held => oItems().filter(i => oqty(i.id) && oheld(i.id) === held).map(i => ({ id: i.id, cat: i.cat, n: i.n, q: oqty(i.id), note: (ocm(i.id) || {}).t || '', chk: !!(odoc().chk || {})[i.id] }));
const oLine = (l, held) => `<div class="cm ${l.chk && !held ? 'dn2' : ''}">${held ? '' : `<button class="tick ${l.chk ? 'on' : ''}" data-a="ochk" data-id="${l.id}" aria-label="Checked">${l.chk ? '✓' : ''}</button>`}<div class="grow"><b class="cn">${esc(l.n)}</b>${l.note ? `<div class="mut">💬 ${esc(l.note)}</div>` : ''}</div><span class="bd s">× ${l.q}</span><button class="btn s sm no-print" data-a="ohold" data-id="${l.id}">${held ? '▶ Release' : '⏸ Hold'}</button></div>`;
MV.osum = () => {
  const ls = orderLines(false), hd = orderLines(true);
  let h = `<h2>Order sheet</h2><div class="mut" style="margin:-4px 0 8px">${new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })} · tick items as you check them · ⏸ Hold keeps an item on the board after the order is sent</div>`;
  if (!ls.length && !hd.length) return h + '<div class="empty">Nothing to order yet.<br>Use + / − on the Order Board.</div>';
  for (const c of ORDER_CATS) { const r = ls.filter(l => l.cat === c); if (r.length) h += `<div class="sec-h ${catCls(c)}">${esc(c)} (${r.length})</div><div class="card">${r.map(l => oLine(l, false)).join('')}</div>`; }
  if (hd.length) h += `<div class="hold"><div class="nm">⏸ On hold — stays on the board (${hd.length})</div><div class="card">${hd.map(l => `<div style="font-size:11px;color:var(--soft);margin-top:4px">${esc(l.cat)}</div>${oLine(l, true)}`).join('')}</div></div>`;
  return h + `<div class="row wrap no-print" style="gap:8px;margin-top:10px"><button class="btn s grow" data-a="ocopy">📋 Copy</button><button class="btn s grow" data-a="print">🖨 Print</button></div>${ls.length ? '<button class="btn ok w no-print" style="margin-top:8px" data-a="osend">✔ Mark as ordered</button>' : ''}`;
};
A.osum = () => showMV({ t: 'osum' });
A.ocopy = async () => {
  const ls = orderLines(false); let txt = 'Ciao Pizza order — ' + new Date().toLocaleDateString([], { day: 'numeric', month: 'short' }) + '\n';
  for (const c of ORDER_CATS) { const r = ls.filter(l => l.cat === c); if (r.length) txt += '\n' + c.toUpperCase() + '\n' + r.map(l => `• ${l.n} × ${l.q}${l.note ? ' (' + l.note + ')' : ''}`).join('\n') + '\n'; }
  try { await navigator.clipboard.writeText(txt); toast('Order copied'); } catch (e) { prompt('Copy the order:', txt); }
};
A.osend = async () => {
  const ls = orderLines(false), hd = orderLines(true); if (!ls.length) return;
  const un = ls.filter(l => !l.chk).length;
  if (!confirm(`Mark ${ls.length} item(s) as ordered?${un ? `\n${un} not ticked yet.` : ''}${hd.length ? `\n${hd.length} item(s) on hold stay on the board.` : ''}`)) return;
  const now = Date.now(), f = {};
  ls.forEach(l => { f['qty.' + l.id] = DEL; f['meta.' + l.id] = DEL; f['cm.' + l.id] = DEL; f['chk.' + l.id] = DEL; });
  try {
    await db.setDocData('ks_orders_hist', ymd(now) + '-' + pad2(new Date(now).getHours()) + pad2(new Date(now).getMinutes()), { sentAt: now, sentBy: S.who, items: ls.map(({ cat, n, q, note, chk }) => ({ cat, n, q, note, chk })), onHold: hd.length });
    await wo(f); modal(); toast(hd.length ? `Ordered · ${hd.length} on hold kept` : 'Order saved to Sent orders');
  } catch (e) { fail(e); }
};
MV.ohist = () => `<h2>Sent orders</h2>${S.ohist.length ? S.ohist.map(h => `<div class="card hl" data-a="ohistd" data-id="${h.id}"><div class="grow"><div class="nm">${fdt(h.sentAt)}</div><div class="mut">${(h.items || []).length} items · by ${esc(h.sentBy)}${h.onHold ? ` · ${h.onHold} held` : ''}</div></div></div>`).join('') : '<div class="empty">No orders sent yet.</div>'}`;
MV.ohistd = m => {
  const h = S.ohist.find(x => x.id === m.id); if (!h) return '<div class="empty">Not found</div>';
  return `<button class="btn s sm" data-a="ohist">← Back</button><h2 style="margin-top:10px">${fdt(h.sentAt)}</h2><div class="mut">Ordered by ${esc(h.sentBy)}</div>` +
    ORDER_CATS.map(c => { const r = (h.items || []).filter(l => l.cat === c); return r.length ? `<div class="sec-h ${catCls(c)}">${esc(c)}</div><div class="card">${r.map(l => `<div class="cm"><span>${l.chk ? '✅' : '⬜'}</span><div class="grow"><b>${esc(l.n)}</b>${l.note ? `<div class="mut">💬 ${esc(l.note)}</div>` : ''}</div><span class="bd s">× ${l.q}</span></div>`).join('')}</div>` : ''; }).join('');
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
A.errx = () => { S.err = ''; render(); };
A.tab = t => { S.tab = t.dataset.id; render(); };
function shellHTML() {
  const u = S.user, tabs = [...TABS, ...(isAdmin() ? [['admin', '⚙️', 'Admin']] : [])];
  if (!tabs.find(t => t[0] === S.tab)) S.tab = 'order';
  rebuildItems();
  const badge = { hyg: pendingTasks().length, admin: isOwner() ? S.rreq.filter(x => x.status === 'pending').length : 0 };
  return `<header><div class="lgm"><img src="assets/logo.png" alt="Ciao Pizza"></div><div class="brand">${esc(S.who || u.name)}<small><span class="dot ${S.live ? '' : 'off'}"></span>${ROLES[u.role]} · ${S.mode === 'firebase' ? 'Live' : 'Demo'}</small></div><button class="btn s sm" data-a="theme">${isDark() ? '☀️' : '🌙'}</button><button class="btn s sm" data-a="out">Log out</button></header>
  ${S.mode === 'local' ? '<div class="demo">Demo mode — data stays on this device. Add your Firebase keys in <b>js/firebase-config.js</b> to share live between phones.</div>' : ''}
  ${S.err ? `<div class="demo" style="background:#fde0dc;color:#7a1f14" data-a="errx">${esc(S.err)} <b>✕</b></div>` : ''}
  ${VIEW[S.tab]()}
  <nav>${tabs.map(t => `<button class="${S.tab === t[0] ? 'on' : ''}" data-a="tab" data-id="${t[0]}"><b>${t[1]}</b>${t[2]}${badge[t[0]] ? `<i>${badge[t[0]]}</i>` : ''}</button>`).join('')}</nav>`;
}
const scrollY = {}, scrollX = {};
let lastKey = '';
const keyOf = () => S.user ? (S.tab === 'hyg' ? 'hyg:' + S.hsub : S.tab) : 'login';
function render() {
  const f = document.activeElement, fid = f && f.id, ss = f && f.selectionStart, se = f && f.selectionEnd;
  const app = $('#app'), key = keyOf(), same = key === lastKey;
  // remember where we were on the screen we are leaving (vertical + sideways scroll of boards/chip rows)
  if (lastKey) { scrollY[lastKey] = window.scrollY; scrollX[lastKey] = [...app.querySelectorAll('.board,.chips')].map(e => e.scrollLeft); }
  if (same) app.style.minHeight = app.offsetHeight + 'px';   // stop the page collapsing (and jumping up) while we redraw
  document.body.classList.toggle('lp-on', !S.user);
  app.innerHTML = S.user ? shellHTML() : loginHTML();
  (scrollX[key] || []).forEach((x, i) => { const e = app.querySelectorAll('.board,.chips')[i]; if (e && x) e.scrollLeft = x; });
  window.scrollTo(0, scrollY[key] || 0); app.style.minHeight = ''; lastKey = key;
  const e = fid && $('#app #' + fid); if (e) { try { e.focus({ preventScroll: true }); e.setSelectionRange(ss, se); } catch (x) { /* number inputs */ } }
  if (S.mv && !S.mv.form) showMV(S.mv, true);
}
window.addEventListener('error', e => { const a = $('#app'); if (a && !a.innerHTML.trim()) a.innerHTML = `<div class="card" style="margin:16px"><b>App error</b><p class="mut">${esc(e.message)}</p></div>`; });
document.addEventListener('click', e => { const t = e.target.closest('[data-a]'); if (t && A[t.dataset.a]) A[t.dataset.a](t, e); });
document.addEventListener('input', e => { const t = e.target.closest('[data-i]'); if (t && I[t.dataset.i]) I[t.dataset.i](t, e); });
document.addEventListener('change', e => { const t = e.target.closest('[data-ch]'); if (t && C[t.dataset.ch]) C[t.dataset.ch](t, e); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.enter) { const b = $(e.target.dataset.enter); b && b.click(); } });
setInterval(() => { if (S.user && !document.hidden) render(); }, 60000);
boot();

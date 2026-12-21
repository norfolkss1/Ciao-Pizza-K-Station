// Data layer: Firestore (live, shared) or a local-only demo backend with the same API.
import { FIREBASE_CONFIG, isConfigured } from './firebase-config.js';

export const DEL = { __del: true };           // sentinel: delete this field
export let mode = 'local';
let fs, db;

export async function initStore() {
  if (isConfigured()) {
    try {
      const [{ initializeApp }, f] = await Promise.all([
        import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js'),
        import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js')
      ]);
      fs = f;
      const app = initializeApp(FIREBASE_CONFIG);
      try {
        db = f.initializeFirestore(app, {
          experimentalAutoDetectLongPolling: true,
          localCache: f.persistentLocalCache({ tabManager: f.persistentMultipleTabManager() })
        });
      } catch (e) {
        db = f.initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
      }
      mode = 'firebase';
    } catch (e) { console.error('Firebase failed, using local mode', e); mode = 'local'; }
  }
  return mode;
}

/* ───────── local demo backend ───────── */
const LKEY = 'ks-local-db-v1';
const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('ks-local') : null;
const subs = new Set();
const ldb = () => { try { return JSON.parse(localStorage.getItem(LKEY)) || {}; } catch (e) { return {}; } };
const lsave = d => { localStorage.setItem(LKEY, JSON.stringify(d)); subs.forEach(f => f()); bc && bc.postMessage(1); };
if (bc) bc.onmessage = () => subs.forEach(f => f());
const clone = o => o == null ? o : JSON.parse(JSON.stringify(o));
function setPath(obj, path, val) {
  const k = path.split('.'); let o = obj;
  for (let i = 0; i < k.length - 1; i++) { if (typeof o[k[i]] !== 'object' || o[k[i]] === null) o[k[i]] = {}; o = o[k[i]]; }
  if (val && val.__del) delete o[k[k.length - 1]]; else o[k[k.length - 1]] = val;
}
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ───────── public API ───────── */
export function watchDoc(col, id, cb, err) {
  if (mode === 'firebase') return fs.onSnapshot(fs.doc(db, col, id), s => cb(s.exists() ? s.data() : null), err);
  const f = () => cb(clone((ldb()[col] || {})[id]) || null);
  subs.add(f); setTimeout(f, 0); return () => subs.delete(f);
}
export function watchCol(col, cb, err, opt = {}) {
  if (mode === 'firebase') {
    const q = opt.limit ? fs.query(fs.collection(db, col), fs.orderBy(fs.documentId(), 'desc'), fs.limit(opt.limit)) : fs.collection(db, col);
    return fs.onSnapshot(q, s => cb(s.docs.map(d => ({ id: d.id, ...d.data() }))), err);
  }
  const f = () => {
    let a = Object.entries(ldb()[col] || {}).map(([id, v]) => ({ id, ...clone(v) }));
    if (opt.limit) a = a.sort((x, y) => y.id.localeCompare(x.id)).slice(0, opt.limit);
    cb(a);
  };
  subs.add(f); setTimeout(f, 0); return () => subs.delete(f);
}
export async function getDocData(col, id) {
  if (mode === 'firebase') { const s = await fs.getDoc(fs.doc(db, col, id)); return s.exists() ? s.data() : null; }
  return clone((ldb()[col] || {})[id]) || null;
}
export async function setDocData(col, id, data, merge = false) {
  if (mode === 'firebase') return fs.setDoc(fs.doc(db, col, id), data, { merge });
  const d = ldb(); d[col] = d[col] || {};
  d[col][id] = merge ? { ...(d[col][id] || {}), ...clone(data) } : clone(data); lsave(d);
}
// fields may use dotted paths ("par.dish-1") and DEL to remove a field
export async function updateFields(col, id, fields) {
  if (mode === 'firebase') {
    const m = {}; for (const k in fields) m[k] = fields[k] && fields[k].__del ? fs.deleteField() : fields[k];
    return fs.updateDoc(fs.doc(db, col, id), m);
  }
  const d = ldb(); d[col] = d[col] || {}; const o = d[col][id] || (d[col][id] = {});
  for (const k in fields) setPath(o, k, clone(fields[k])); lsave(d);
}
export async function addDocData(col, data) {
  if (mode === 'firebase') { const r = await fs.addDoc(fs.collection(db, col), data); return r.id; }
  const id = uid(); await setDocData(col, id, data); return id;
}
export async function delDocData(col, id) {
  if (mode === 'firebase') return fs.deleteDoc(fs.doc(db, col, id));
  const d = ldb(); if (d[col]) delete d[col][id]; lsave(d);
}
export async function getColData(col) {
  if (mode === 'firebase') { const s = await fs.getDocs(fs.collection(db, col)); return s.docs.map(d => ({ id: d.id, ...d.data() })); }
  return Object.entries(ldb()[col] || {}).map(([id, v]) => ({ id, ...clone(v) }));
}
export function resetLocal() { localStorage.removeItem(LKEY); location.reload(); }

import { FIREBASE_CONFIG } from './config.js?v=41';

const FB_VERSION = '10.12.2';
const LOCAL_KEY = 'amelie-scrapbook-entries';

export const LIMITS = { name: 40, message: Infinity, photos: 3, photoBytes: 290000 };
export const STYLES = ['stamp', 'lace', 'stars', 'burst', 'horses'];
export const INKS = ['black', 'red', 'pink', 'blue'];

const PHOTO_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;

/** Normalise any stored record into a safe entry, or null if unusable. */
const B64_RE = /^[A-Za-z0-9+/=]+$/;

export function cleanEntry(id, raw) {
  if (!raw || typeof raw.name !== 'string') return null;
  // a locked letter: only the sealed bytes, opened in the reader's browser with the writer's code
  const isSealed = ['sealed', 'salt', 'iv'].every((k) => typeof raw[k] === 'string' && B64_RE.test(raw[k]));
  if (!isSealed && typeof raw.message !== 'string') return null;
  const name = raw.name.trim().slice(0, LIMITS.name);
  const message = isSealed ? '' : raw.message.trim().slice(0, LIMITS.message);
  if (!name || (!isSealed && !message)) return null;
  let createdAt = raw.createdAt;
  if (createdAt && typeof createdAt.toMillis === 'function') createdAt = createdAt.toMillis();
  if (typeof createdAt !== 'number') createdAt = Date.now();
  const list = !isSealed && Array.isArray(raw.photos) ? [...raw.photos] : [];
  if (typeof raw.photo === 'string') list.unshift(raw.photo);
  const photos = list.filter((p) => typeof p === 'string' && PHOTO_RE.test(p)).slice(0, LIMITS.photos);
  return {
    id: String(id),
    name,
    message,
    photos,
    sealed: isSealed ? { sealed: raw.sealed, salt: raw.salt, iv: raw.iv } : null,
    style: STYLES.includes(raw.style) ? raw.style : 'stamp',
    ink: INKS.includes(raw.ink) ? raw.ink : 'black',
    createdAt,
  };
}

const byDate = (a, b) => a.createdAt - b.createdAt;

export async function createStore({ onChange, onError }) {
  const params = new URLSearchParams(location.search);
  if (params.has('demo')) return demoStore(onChange);
  const cfg = FIREBASE_CONFIG;
  if (cfg && cfg.apiKey && cfg.projectId) {
    try {
      return await firebaseStore(cfg, onChange, onError);
    } catch (err) {
      onError?.(err);
    }
  }
  return localStore(onChange);
}

async function firebaseStore(cfg, onChange, onError) {
  const base = `https://www.gstatic.com/firebasejs/${FB_VERSION}`;
  const [{ initializeApp }, fs] = await Promise.all([
    import(`${base}/firebase-app.js`),
    import(`${base}/firebase-firestore.js`),
  ]);
  const app = initializeApp(cfg);
  const db = fs.getFirestore(app);
  const col = fs.collection(db, 'entries');

  fs.onSnapshot(
    fs.query(col, fs.orderBy('createdAt', 'asc')),
    (snap) => {
      const list = snap.docs
        .map((d) => cleanEntry(d.id, d.data({ serverTimestamps: 'estimate' })))
        .filter(Boolean)
        .sort(byDate);
      onChange(list);
    },
    (err) => onError?.(err),
  );

  return {
    mode: 'firebase',
    async add(entry) {
      const ref = fs.doc(col);
      const data = {
        name: entry.name,
        style: entry.style,
        ink: entry.ink,
        createdAt: fs.serverTimestamp(),
      };
      if (entry.sealed) Object.assign(data, entry.sealed);
      else {
        data.message = entry.message;
        if (entry.photos?.length) data.photos = entry.photos.slice(0, LIMITS.photos);
      }
      const write = fs.setDoc(ref, data);
      return { id: ref.id, done: write };
    },
  };
}

function readLocal() {
  try {
    const raw = JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function localStore(onChange) {
  let list = readLocal().map((r) => cleanEntry(r.id, { ...r, ...(r.sealed || {}) })).filter(Boolean).sort(byDate);
  queueMicrotask(() => onChange(list));
  return {
    mode: 'local',
    async add(entry) {
      const id = (crypto.randomUUID?.() || String(Date.now()));
      const rec = cleanEntry(id, { ...entry, ...(entry.sealed || {}), createdAt: Date.now() });
      list = [...list, rec];
      try {
        localStorage.setItem(LOCAL_KEY, JSON.stringify(list));
      } catch {
        /* storage full or blocked: keep it in memory for this visit */
      }
      onChange(list);
      return { id, done: Promise.resolve() };
    },
  };
}

/* ── ?demo: sample pages for previewing the design, never saved ── */

function demoStore(onChange) {
  // starts empty: the demo is only for trying the book out, nothing is saved
  const list = [];
  queueMicrotask(() => onChange(list));
  return {
    mode: 'demo',
    async add(entry) {
      const id = `demo-${list.length}-${Date.now()}`;
      list.push(cleanEntry(id, { ...entry, ...(entry.sealed || {}), createdAt: Date.now() }));
      onChange([...list]);
      return { id, done: Promise.resolve() };
    },
  };
}

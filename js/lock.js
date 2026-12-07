/*
 * Locked letters. The words and photos are encrypted in the writer's browser with their
 * 4-digit code (PBKDF2 → AES-GCM), so the database only ever holds the sealed bytes.
 * Four digits keep out a curious reader, not a determined one with a computer.
 */

const ITERATIONS = 250000;
const enc = new TextEncoder();
const dec = new TextDecoder();

export const PIN_RE = /^\d{4}$/;

function toB64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function fromB64(b64) {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

const JPEG_PREFIX = 'data:image/jpeg;base64,';

/** Words and photos in one byte string: [header length][header JSON][jpeg bytes…]. Photos go in as raw bytes, a third smaller than base64. */
function pack({ message, photos = [] }) {
  const pics = photos.map((p) => fromB64(p.slice(JPEG_PREFIX.length)));
  const head = enc.encode(JSON.stringify({ m: message, p: pics.map((b) => b.length) }));
  const out = new Uint8Array(4 + head.length + pics.reduce((n, b) => n + b.length, 0));
  new DataView(out.buffer).setUint32(0, head.length);
  out.set(head, 4);
  let at = 4 + head.length;
  for (const b of pics) { out.set(b, at); at += b.length; }
  return out;
}
function unpack(bytes) {
  const len = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0);
  const head = JSON.parse(dec.decode(bytes.subarray(4, 4 + len)));
  let at = 4 + len;
  const photos = (head.p || []).slice(0, 3).map((n) => {
    const b = bytes.subarray(at, at + n);
    at += n;
    return JPEG_PREFIX + toB64(b);
  });
  return { message: String(head.m || ''), photos };
}

async function keyFor(pin, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

/** Seal a letter with a 4-digit code: { sealed, salt, iv }, all base64 strings. */
export async function seal(letter, pin) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await keyFor(pin, salt);
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, pack(letter)));
  return { sealed: toB64(data), salt: toB64(salt), iv: toB64(iv) };
}

/** Open a sealed letter. Throws when the code is wrong. */
export async function open({ sealed, salt, iv }, pin) {
  const key = await keyFor(pin, fromB64(salt));
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(iv) }, key, fromB64(sealed));
  return unpack(new Uint8Array(plain));
}

import { OWNER } from './config.js?v=41';
import { SYMBOLS, use, doily, rng, dotBorder, ovalWindow, coverGlitter, envelopeScene } from './art.js?v=41';
import { createStore, LIMITS } from './store.js?v=41';
import { seal, open as openSeal, PIN_RE } from './lock.js?v=41';

/* ───────────────────────── helpers ───────────────────────── */

const $ = (s, r = document) => r.querySelector(s);
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

$('#artDefs').insertAdjacentHTML('beforeend', SYMBOLS);

/** A standalone little SVG that shows one symbol. */
const sym = (id, cls = '') => `<svg class="sym ${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;

const longDate = (ms) => {
  const s = new Date(ms).toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return s.toLocaleLowerCase('vi-VN');
};

/* Cream stars scattered at random, never in a visible grid. */
function scatter(w, h, count, seed, minGap, sizes) {
  const R = rng(seed);
  const pts = [];
  for (let i = 0; i < count; i++) {
    for (let t = 0; t < 30; t++) {
      const x = R() * w; const y = R() * h;
      if (pts.every((p) => (p[0] - x) ** 2 + (p[1] - y) ** 2 > minGap * minGap)) {
        pts.push([x, y, sizes[0] + R() * (sizes[1] - sizes[0]), Math.round(R() * 72)]);
        break;
      }
    }
  }
  return pts.map(([x, y, s, r]) => `<use href="#s-star" x="${(x - s / 2).toFixed(1)}" y="${(y - s / 2).toFixed(1)}" width="${s.toFixed(1)}" height="${s.toFixed(1)}" transform="rotate(${r} ${x.toFixed(1)} ${y.toFixed(1)})"/>`).join('');
}

/* Amelie's own sequin stars, cut out of her scan. s6 is a little heap of several stars. */
const SEQUINS = [['s0', 43, 42], ['s1', 44, 42], ['s2', 41, 42], ['s3', 57, 65], ['s4', 73, 50], ['s5', 42, 41], ['s7', 43, 43], ['s8', 41, 43], ['s9', 52, 54], ['s10', 56, 53]];
const HEAP = ['s6', 109, 117];

/**
 * Two or three loose handfuls of sequins dropped in the empty space around the book:
 * beside it on wide screens, above and below it on phones. Positions scatter around each
 * handful's centre with a few strays, every star turned a different way.
 */
function paintSky() {
  const sky = $('#sky');
  const book = wrap.getBoundingClientRect();
  if (!book.width) return;
  const vw = document.documentElement.clientWidth;
  const top = book.top + window.scrollY;
  const leftGap = book.left;
  const rightGap = vw - book.right;
  const R = rng(1203);
  const groups = [];
  if (Math.min(leftGap, rightGap) > 110) {
    groups.push({ x: leftGap * (0.45 + R() * 0.12), y: top + book.height * (0.2 + R() * 0.08), n: 5, rx: Math.min(leftGap * 0.28, 70), ry: 110, heap: true });
    groups.push({ x: vw - rightGap * (0.45 + R() * 0.12), y: top + book.height * (0.8 + R() * 0.05), n: 5, rx: Math.min(rightGap * 0.28, 70), ry: 70 });
    groups.push({ x: leftGap * (0.55 + R() * 0.15), y: top + book.height * (0.9 + R() * 0.04), n: 2, rx: 28, ry: 22 });
  } else {
    const below = $('.controls').getBoundingClientRect().top + window.scrollY - (top + book.height);
    groups.push({ x: vw * (0.2 + R() * 0.08), y: top * 0.5, n: 4, rx: 48, ry: Math.max(16, top * 0.22), heap: true });
    groups.push({ x: vw * (0.76 + R() * 0.08), y: top + book.height + below * 0.5, n: 3, rx: 40, ry: Math.max(12, below * 0.2) });
  }

  const pool = [...SEQUINS].sort(() => R() - 0.5);
  let next = 0;
  const out = [];
  for (const g of groups) {
    const placed = [];
    const pieces = [];
    if (g.heap) pieces.push(HEAP);
    while (pieces.length < g.n) pieces.push(pool[next++ % pool.length]);
    for (const [name, w] of pieces) {
      const k = name === 's6' ? 0.62 : 0.56 + R() * 0.2;
      let x = g.x; let y = g.y;
      for (let t = 0; t < 25; t++) {
        // clumped around the centre, now and then a stray further out
        const spread = R() < 0.18 ? 1.6 : 1;
        x = g.x + (R() + R() + R() - 1.5) * g.rx * spread;
        y = g.y + (R() + R() + R() - 1.5) * g.ry * spread;
        if (placed.every(([px, py]) => Math.hypot(px - x, py - y) > 26)) break;
      }
      // keep every sequin fully on screen
      x = Math.min(vw - 18, Math.max(18, x));
      y = Math.max(18, y);
      placed.push([x, y]);
      const flip = R() < 0.35 ? ' scaleX(-1)' : '';
      out.push(`<img src="assets/sequins/${name}.webp" alt="" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;width:${(w * k).toFixed(0)}px;transform:translate(-50%,-50%) rotate(${Math.round((R() - 0.5) * 80)}deg)${flip}">`);
    }
  }
  sky.innerHTML = out.join('');
}

/* ───────────────────────── state ───────────────────────── */

const state = {
  entries: [],
  flip: null,
  root: null,
  bookmark: 0,
  pendingId: null,
  dirty: false,
  store: null,
  landscape: null,
  wrapWidth: 0,
  opened: new Map(), // id → { message, photos } of locked letters opened in this visit
};

/* ── locked letters ── */

const isLocked = (e) => Boolean(e.sealed) && !state.opened.has(e.id);
/** The letter as this reader may see it: a locked one opened with its code shows its words and photos. */
const shown = (e) => (state.opened.has(e.id) ? { ...e, ...state.opened.get(e.id), sealed: null } : e);

const PIN_KEY = 'amelie-scrapbook-pins';
function savedPins() {
  try { return JSON.parse(sessionStorage.getItem(PIN_KEY) || '{}'); } catch { return {}; }
}
function rememberPin(id, pin) {
  try { sessionStorage.setItem(PIN_KEY, JSON.stringify({ ...savedPins(), [id]: pin })); } catch { /* private mode */ }
}
/** Letters already opened in this tab stay open after a reload. */
async function reopenSaved(list) {
  const pins = savedPins();
  await Promise.all(list.filter((e) => e.sealed && !state.opened.has(e.id) && pins[e.id]).map(async (e) => {
    try { state.opened.set(e.id, await openSeal(e.sealed, pins[e.id])); } catch { /* code changed or wrong */ }
  }));
}

const TOC_ROWS = 11;

/* ───────────────────────── covers ───────────────────────── */

/* Front cover: a powder-blue pressed board, blind-embossed frame, cream lettering raised out of it. */
function coverPage() {
  return `
  <div class="cloth">
    <i class="hinge" aria-hidden="true"></i>
    <svg class="cover-art" viewBox="0 0 600 800" role="img" aria-label="Bìa sổ: ${esc(OWNER.name)} ${esc(OWNER.coverSub)}">
      ${dotBorder()}
      <g class="press">
        <text x="300" y="246" text-anchor="middle" class="cv-name"><tspan class="cv-swash">${esc(OWNER.name.charAt(0))}</tspan>${esc(OWNER.name.slice(1).toUpperCase())}</text>
        <text x="300" y="276" text-anchor="middle" class="cv-sub">${esc(OWNER.coverSub)}</text>
      </g>
      ${ovalWindow()}
      ${coverGlitter(1226, { avoid: [{ x0: 196, x1: 404, y0: 196, y1: 286 }, { cx: 300, cy: 492, rx: 124, ry: 166 }] })}
    </svg>
  </div>`;
}

function backCoverPage() {
  return `
  <div class="cloth back">
    <i class="hinge" aria-hidden="true"></i>
    <svg class="cover-art" viewBox="0 0 600 800" aria-hidden="true">
      ${dotBorder()}
      <g class="press hand"><text x="300" y="410" text-anchor="middle">${esc(OWNER.backNote)}</text></g>
    </svg>
  </div>`;
}

function endpaperFront() {
  return `
  <div class="endpaper">
    <div class="bookplate">
      ${OWNER.plate[0] ? `<p class="bp-small">${esc(OWNER.plate[0])}</p>` : ''}
      <p class="bp-name">${esc(OWNER.plate[1])}</p>
      <p class="bp-small">${esc(OWNER.plate[2])}</p>
    </div>
  </div>`;
}

const endpaperBack = () => `<div class="endpaper back"></div>`;

/* ───────────────────────── paper pages ───────────────────────── */

function introPage() {
  const paras = OWNER.intro.map((p) => `<p>${esc(p)}</p>`).join('');
  return `
  <div class="paper intro">
    <p class="greet">${esc(OWNER.greeting)}</p>
    <div class="letter">${paras}</div>
    <p class="sig"><span>${esc(OWNER.signoff)}</span> ${esc(OWNER.name)}</p>
    <svg class="page-glitter" viewBox="0 0 600 800" aria-hidden="true">${coverGlitter(512, { id: 'glx', count: 30, drifts: 3 })}</svg>
    ${envelopeScene({ photos: (OWNER.letterPhotos || []).map((src) => ({ src: esc(src), alt: `Ảnh của ${esc(OWNER.name)}` })) })}
  </div>`;
}

function tocPage(rows, part, total) {
  const items = rows.map((r) => `
      <li><button type="button" data-goto="${r.page}" class="${r.cls || ''}">
        <span class="toc-name">${esc(r.label)}${r.lock ? '<img class="toc-lock" src="assets/lock/heart-lock.webp" alt=" (đã khóa)">' : ''}</span><span class="toc-dots"></span><span class="toc-no">${r.page - 1}</span>
      </button></li>`).join('');
  const hasNext = rows.some((r) => r.cls === 'toc-next');
  return `
  <div class="paper toc-page">
    <svg class="page-stars" viewBox="0 0 480 640" aria-hidden="true">${scatter(480, 640, 16, 7 + part, 70, [10, 16])}</svg>
    ${doily(`lace-toc-${part}`, 28, 30, 424, 574, 10)}
    <div class="lace-content">
      <h2 class="toc-title">Mục lục${total > 1 && part > 0 ? ' <small>(tiếp)</small>' : ''}</h2>
      <p class="toc-head"><span>người viết</span><span>trang</span></p>
      <ol class="toc-list">${items}</ol>
    </div>
  </div>`;
}

function msgSize(len, photo) {
  const steps = photo ? [[90, 4.2], [200, 3.8], [340, 3.45], [480, 3.15], [Infinity, 2.9]]
                      : [[90, 5.2], [200, 4.6], [340, 4.1], [480, 3.7], [700, 3.4], [Infinity, 3.15]];
  return steps.find(([n]) => len <= n)[1];
}

const photoImg = (src, name, cls = '') => `<img class="${cls}" src="${src}" alt="Ảnh ${esc(name)} gửi kèm" draggable="false">`;

/* A stable number from the entry id, so each page keeps the same stars every time. */
function hashOf(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

const shortDate = (ms) => {
  const d = new Date(ms);
  const two = (n) => String(n).padStart(2, '0');
  return `${two(d.getDate())}.${two(d.getMonth() + 1)}.${two(d.getFullYear() % 100)}`;
};

/**
 * One page of a guest's letter. A long letter runs over several of these pages:
 * the photos and the signature go on its last page, after the last words.
 */
function entryPage(e, part = { text: e.message, size: msgSize([...e.message].length, e.photos.length > 0), last: true, first: true }) {
  const R = rng(hashOf(e.id));
  const n = part.last ? e.photos.length : 0;
  const tools = `
    <p class="jdate">${shortDate(e.createdAt)}</p>
    <button type="button" class="zoom" data-read="${esc(e.id)}" aria-label="Phóng to thư của ${esc(e.name)}">${sym('s-twinkle')}</button>`;
  const prints = e.photos.map((src, i) => `<figure class="print n${n} p${i}" style="rotate:${((R() - 0.5) * 6).toFixed(1)}deg">${photoImg(src, e.name)}</figure>`).join('');
  const body = `
      <div class="paper journal ${n ? 'has-photo' : ''}">
        <div class="jtext">
          <div class="msg"><p>${esc(part.text)}</p></div>
          ${part.last ? `<button type="button" class="more" data-read="${esc(e.id)}">đọc tiếp…</button>` : ''}
          ${n ? `<div class="jphotos">${prints}</div>` : ''}
          ${part.last ? `<p class="sig"><span>từ</span> ${esc(e.name)}</p>` : `<p class="next-page">còn tiếp ›</p>`}
        </div>
        ${part.first ? '<i class="sticker" aria-hidden="true"></i>' : ''}
      </div>`;
  return `<article class="entry ink-${e.ink} ${n ? 'has-photo' : 'no-photo'}${part.first ? '' : ' cont'}" style="--msg:${part.size}cqw">${body}${tools}</article>`;
}

/* ── splitting a long letter into pages ── */

const PAGED_SIZE = 3.7; // handwriting size (cqw) for letters that run over several pages
const pageCache = new Map();
let meter;

/** Does this page's text fit? Pages are sized in cqw, so a 480×640 stand-in measures every screen. */
function fits(e, part) {
  if (!meter) {
    meter = document.createElement('div');
    meter.className = 'page page-entry';
    meter.setAttribute('aria-hidden', 'true');
    meter.style.cssText = 'position:fixed;left:-10000px;top:0;width:480px;height:640px;visibility:hidden;pointer-events:none';
    meter.innerHTML = '<div class="page-in"></div>';
    document.body.appendChild(meter);
  }
  meter.firstChild.innerHTML = entryPage(e, part);
  const m = meter.firstChild.querySelector('.msg');
  return m.scrollHeight <= m.clientHeight + 1;
}

/** The largest cut (from the sorted candidates) whose text still fits on a page. */
function largestFit(e, text, cuts, first) {
  let lo = 0, hi = cuts.length - 1, best = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (fits(e, { text: text.slice(0, cuts[mid]), size: PAGED_SIZE, last: false, first })) { best = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return best < 0 ? 0 : cuts[best];
}

/** A letter's pages: [{ text, size, first, last }]. One page when it fits, as many as it needs otherwise. */
function pagesOf(e) {
  const key = `${e.id}|${e.message.length}|${e.photos.length}`;
  if (pageCache.has(key)) return pageCache.get(key);
  const one = { text: e.message, size: msgSize([...e.message].length, e.photos.length > 0), first: true, last: true };
  let out = [one];
  if (!fits(e, one)) {
    out = [];
    let rest = e.message;
    for (let guard = 0; rest && guard < 400; guard++) {
      const first = out.length === 0;
      const end = { text: rest, size: PAGED_SIZE, first, last: true };
      if (fits(e, end)) { out.push(end); rest = ''; break; }
      const words = [];
      for (const m of rest.matchAll(/\s+/g)) if (m.index > 0) words.push(m.index);
      words.push(rest.length);
      let cut = largestFit(e, rest, words, first);
      // a single word longer than a page: cut it by characters
      if (!cut) cut = largestFit(e, rest, Array.from({ length: Math.min(rest.length, 4000) }, (_, i) => i + 1), first) || 1;
      out.push({ text: rest.slice(0, cut), size: PAGED_SIZE, first, last: false });
      rest = rest.slice(cut).replace(/^\s+/, '');
    }
    // all the words fit, but not together with the photos and signature: those get a page of their own
    if (!out[out.length - 1]?.last) out.push({ text: '', size: PAGED_SIZE, first: false, last: true });
  }
  pageCache.set(key, out);
  return out;
}

/* Words to blur on a locked page. The real letter never reaches the page until it is opened. */
const BLUR_WORDS = 'năm nay có những ngày thật vui và những điều muốn nói mà chưa kịp nói nên mình viết vào đây cho Amelie đọc nhé cảm ơn vì đã ở cạnh'.split(' ');

function lockedPage(e) {
  const R = rng(hashOf(e.id));
  let filler = '';
  while (filler.length < 560) filler += `${BLUR_WORDS[Math.floor(R() * BLUR_WORDS.length)]} `;
  return `
  <article class="entry ink-${e.ink} no-photo locked" style="--msg:${PAGED_SIZE}cqw">
    <div class="paper journal">
      <div class="jtext">
        <div class="msg" aria-hidden="true"><p>${esc(filler)}</p></div>
        <p class="sig"><span>từ</span> ${esc(e.name)}</p>
      </div>
      <i class="sticker" aria-hidden="true"></i>
      <button type="button" class="lock-seal" data-unlock="${esc(e.id)}" aria-label="Mở khóa thư của ${esc(e.name)}">
        <img src="assets/lock/heart-lock.webp" alt="" draggable="false">
        <span class="lock-title">thư đã khóa</span>
        <span class="lock-hint">bấm vào ổ khóa để nhập mã</span>
      </button>
    </div>
    <p class="jdate">${shortDate(e.createdAt)}</p>
  </article>`;
}

function blankPage() {
  return `
  <div class="paper ruled blank">
    <p class="date-top">hôm nay, ${esc(longDate(Date.now()))}</p>
    <p class="blank-title">trang này còn trống</p>
    <p class="blank-text">Viết gì cũng được.</p>
    <button type="button" class="seal-btn" data-write>viết vào trang này</button>
  </div>`;
}

function fillerPage() {
  return `
  <div class="paper filler">
    ${sym('s-tree', 'sprig')}
    <p>để dành cho năm sau</p>
  </div>`;
}

/* Amelie's page: her photo printed on wine-red paper, small plain yellow stars around it, a small note underneath. */
const CHROME = (cls) => `<svg class="chrome ${cls}" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 3 L62 37 L98 38 L69 60 L80 95 L50 74 L20 95 L31 60 L2 38 L38 37 Z"/></svg>`;

function albumPage() {
  const a = OWNER.album || {};
  const src = typeof a.photo === 'string' ? a.photo.trim() : '';
  const pic = src
    ? `<img src="${esc(src)}" alt="Ảnh của ${esc(OWNER.name)}" draggable="false">`
    : `<span class="slot-empty">${sym('s-star')}<span>chỗ dán ảnh</span></span>`;
  return `
  <div class="paper album">
    ${CHROME('c1')}
    <figure class="album-print ${src ? '' : 'is-empty'}">${pic}</figure>
    ${CHROME('c2')}${CHROME('c3')}${CHROME('c4')}
    <p class="album-note">${esc(a.caption || '')}</p>
  </div>`;
}

/** Where everything sits in the book; recomputed whenever entries change. */
function layout() {
  const n = state.entries.length;
  const albumCount = OWNER.album ? 1 : 0;
  const albumStart = 3;
  const tocStart = albumStart + albumCount;
  const tocCount = Math.max(1, Math.ceil((n + 2 + (albumCount ? 1 : 0)) / TOC_ROWS));
  const entryStart = tocStart + tocCount;
  // where each letter starts: a long letter takes several pages
  const starts = [];
  let at = entryStart;
  for (const e of state.entries) { starts.push(at); at += isLocked(e) ? 1 : pagesOf(shown(e)).length; }
  return { albumStart, albumCount, tocStart, tocCount, entryStart, starts, blank: at };
}

function buildPages() {
  const L = layout();
  const { tocCount, blank } = L;
  state.bookmark = blank;

  const rows = [
    { label: 'Lời mở đầu', page: 2 },
    ...(L.albumCount ? [{ label: OWNER.album.title, page: L.albumStart }] : []),
    ...state.entries.map((e, i) => ({ label: e.name, page: L.starts[i], lock: isLocked(e) })),
    { label: 'Trang trống tiếp theo', page: blank, cls: 'toc-next' },
  ];

  const pages = [
    { kind: 'cover', hard: true, html: coverPage() },
    { kind: 'endpaper', hard: true, html: endpaperFront() },
    { kind: 'intro', html: introPage() },
  ];
  if (L.albumCount) pages.push({ kind: 'album', html: albumPage() });
  for (let t = 0; t < tocCount; t++) {
    pages.push({ kind: 'toc', html: tocPage(rows.slice(t * TOC_ROWS, (t + 1) * TOC_ROWS), t, tocCount) });
  }
  state.entries.forEach((e) => {
    if (isLocked(e)) pages.push({ kind: 'entry', html: lockedPage(e) });
    else { const v = shown(e); pagesOf(v).forEach((part) => pages.push({ kind: 'entry', html: entryPage(v, part) })); }
  });
  pages.push({ kind: 'blank', html: blankPage() });
  if ((pages.length + 2) % 2 === 1) pages.push({ kind: 'filler', html: fillerPage() });
  pages.push({ kind: 'endpaper', hard: true, html: endpaperBack() });
  pages.push({ kind: 'cover back', hard: true, html: backCoverPage() });

  return pages.map((p, i) => {
    const plain = p.kind === 'cover' || p.kind === 'endpaper' || p.kind === 'cover back';
    const num = plain ? '' : `<span class="pno">${i - 1}</span>`;
    const cls = p.kind.split(' ').map((k) => `page-${k}`).join(' ');
    return `<div class="page ${cls}" data-index="${i}"${p.hard ? ' data-density="hard"' : ''}><div class="page-in">${p.html}${num}</div></div>`;
  });
}

/* ───────────────────────── book ───────────────────────── */

const wrap = $('#bookWrap');
const shift = $('#shift');
const PAGE_W = 480;
const PAGE_H = 640;

/* Two pages side by side only when each page can be at least ~300px wide. */
function sizeWrap() {
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const availH = Math.max(360, vh - 170);
  const spread = Math.floor(Math.min(vw - 2 * 74, ((availH * PAGE_W) / PAGE_H) * 2, 1080));
  const landscape = vw >= 740 && spread >= 600;
  const width = landscape ? spread : Math.floor(Math.min(vw - 44, (Math.max(360, vh - 175) * PAGE_W) / PAGE_H, 520));
  wrap.style.width = `${width}px`;
  state.landscape = landscape;
  state.wrapWidth = width;
  // page-flip picks portrait when the block is narrower than two minimum pages
  state.minPage = landscape ? Math.floor(width / 2) - 20 : Math.ceil(width / 2) + 10;
}

function mount(startPage = 0) {
  if (state.flip) {
    try { state.flip.destroy(); } catch { /* already gone */ }
    state.flip = null;
  }
  sizeWrap();
  const root = document.createElement('div');
  root.className = 'book';
  shift.prepend(root);
  root.innerHTML = buildPages().join('');
  state.root = root;

  const last = root.children.length - 1;
  const start = Math.max(0, Math.min(startPage, last));
  const pf = new St.PageFlip(root, {
    width: PAGE_W,
    height: PAGE_H,
    size: 'stretch',
    minWidth: state.minPage,
    maxWidth: 560,
    minHeight: Math.round((state.minPage * PAGE_H) / PAGE_W),
    maxHeight: 747,
    showCover: true,
    usePortrait: true,
    mobileScrollSupport: false,
    maxShadowOpacity: 0.35,
    flippingTime: reduceMotion ? 250 : 950,
    startPage: start,
    autoSize: true,
    clickEventForward: true,
    swipeDistance: 24,
    showPageCorners: true,
    disableFlipByClick: false,
  });

  wrap.classList.add('no-anim');
  pf.on('init', () => {
    settle();
    requestAnimationFrame(paintSky);
    requestAnimationFrame(() => requestAnimationFrame(() => wrap.classList.remove('no-anim')));
  });
  pf.on('flip', () => settle());
  pf.on('changeState', (e) => {
    wrap.dataset.state = e.data;
    if (e.data === 'read') {
      settle();
      if (state.dirty) rebuild();
    } else {
      if (e.data === 'flipping' || e.data === 'user_fold') shift.classList.remove('is-front', 'is-back');
    }
  });
  pf.loadFromHTML(root.querySelectorAll('.page'));
  state.flip = pf;
}

function visiblePages() {
  const pf = state.flip;
  if (!pf) return [];
  const c = pf.getCurrentPageIndex();
  const count = pf.getPageCount();
  if (pf.getOrientation() === 'portrait') return [c];
  if (c === 0) return [0];
  const left = c % 2 === 1 ? c : c - 1;
  return left + 1 < count ? [left, left + 1] : [left];
}

/* A long letter can run past its page: fade the last lines and offer the full letter. */
function markLong() {
  wrap.querySelectorAll('.entry .msg').forEach((m) => {
    if (!m.clientHeight) return; // page not on screen, measure it when it is
    m.closest('.entry').classList.toggle('long', m.scrollHeight > m.clientHeight + 2);
  });
}

function settle() {
  // page-flip updates its index after the current task, so read it on the next frame
  requestAnimationFrame(markLong);
  requestAnimationFrame(() => {
    const pf = state.flip;
    if (!pf) return;
    const c = pf.getCurrentPageIndex();
    const count = pf.getPageCount();
    const landscape = pf.getOrientation() === 'landscape';
    shift.classList.toggle('is-front', landscape && c === 0);
    shift.classList.toggle('is-back', landscape && c === count - 1 && count % 2 === 0);
    $('#prevBtn').disabled = c === 0;
    $('#nextBtn').disabled = c >= count - 1;
    fitVisible();
    placeChrome();
  });
}

/** Shrink long messages until they fit their page. */
function fitVisible() {
  if (!state.root) return;
  state.root.querySelectorAll('.entry').forEach((art) => {
    const msg = art.querySelector('.msg');
    if (!msg || !msg.offsetParent || msg.dataset.fitted === '1') return;
    let size = parseFloat(art.style.getPropertyValue('--msg')) || 4;
    let guard = 0;
    while (msg.scrollHeight > msg.clientHeight + 1 && size > 2.3 && guard++ < 30) {
      size -= 0.12;
      art.style.setProperty('--msg', `${size.toFixed(2)}cqw`);
    }
    msg.dataset.fitted = '1';
  });
}

/** Board, page-block edges, spine and headband around whatever is on screen. */
function placeChrome() {
  const pf = state.flip;
  if (!pf || !state.root) return;
  const b = pf.getBoundsRect();
  const landscape = pf.getOrientation() === 'landscape';
  const c = pf.getCurrentPageIndex();
  const count = pf.getPageCount();
  const pw = b.pageWidth;
  const ph = b.height;
  const ox = state.root.offsetLeft;
  const oy = state.root.offsetTop + b.top;

  let mode;
  let L;
  if (landscape) {
    if (c === 0) { mode = 'front'; L = ox + b.left + pw; }
    else if (c === count - 1 && count % 2 === 0) { mode = 'back'; L = ox + b.left; }
    else { mode = 'open'; L = ox + b.left; }
  } else {
    L = ox + (b.left < 0 ? b.left + pw : b.left);
    mode = c === 0 ? 'front' : c === count - 1 ? 'back' : 'single';
  }
  const W = mode === 'open' ? 2 * pw : pw;

  const leftSheets = Math.ceil(c / 2);
  const rightSheets = Math.ceil((count - 1 - c) / 2);
  const thick = (n) => Math.round(Math.min(10, 2 + n * 0.6));
  const tl = mode === 'front' ? 0 : thick(leftSheets);
  const tr = mode === 'back' ? 0 : thick(rightSheets);

  const s = shift.style;
  shift.dataset.mode = mode;
  s.setProperty('--L', `${L}px`);
  s.setProperty('--T', `${oy}px`);
  s.setProperty('--W', `${W}px`);
  s.setProperty('--H', `${ph}px`);
  s.setProperty('--pw', `${pw}px`);
  s.setProperty('--tl', `${tl}px`);
  s.setProperty('--tr', `${tr}px`);

  // stacked sheets: alternating paper tones, each one nudged outward and down
  const layers = (n, dir, board) => {
    const out = [];
    for (let i = 1; i <= n; i++) out.push(`${dir * i}px ${(i * 0.55).toFixed(2)}px 0 ${i % 2 ? '#efe6dc' : '#d6cabd'}`);
    if (board) for (let j = 1; j <= 3; j++) out.push(`${dir * (n + j)}px ${((n + j) * 0.55).toFixed(2)}px 0 #CFC6B3`);
    out.push(`${dir * (n + 2)}px ${n * 0.55 + 10}px 18px rgba(25,35,75,.35)`);
    return out.join(',');
  };
  $('.sheets-l', shift).style.boxShadow = tl ? layers(tl, -1, mode === 'back') : 'none';
  $('.sheets-r', shift).style.boxShadow = tr ? layers(tr, 1, mode === 'front') : 'none';
}


function rebuild() {
  if (!window.St) return;
  const pf = state.flip;
  if (pf && wrap.dataset.state && wrap.dataset.state !== 'read') {
    state.dirty = true;
    return;
  }
  state.dirty = false;
  let start = pf ? pf.getCurrentPageIndex() : 0;
  if (state.pendingId) {
    const idx = state.entries.findIndex((e) => e.id === state.pendingId);
    if (idx >= 0) {
      start = layout().starts[idx];
      state.pendingId = null;
    }
  }
  mount(start);
}

function goTo(page) {
  const pf = state.flip;
  if (!pf) return;
  const c = pf.getCurrentPageIndex();
  if (page === c || visiblePages().includes(page)) return;
  if (reduceMotion || Math.abs(page - c) > 6) {
    pf.turnToPage(page);
    settle();
  } else {
    pf.flip(page);
  }
}

/* ───────────────────────── interactions ───────────────────────── */

$('#prevBtn').addEventListener('click', () => state.flip?.flipPrev());
$('#nextBtn').addEventListener('click', () => state.flip?.flipNext());
$('#tocBtn').addEventListener('click', () => goTo(layout().tocStart));
$('#markBtn').addEventListener('click', () => goTo(state.bookmark));
$('#writeBtn').addEventListener('click', () => openComposer());

document.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return;
  if (/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  if (e.key === 'ArrowRight') state.flip?.flipNext();
  if (e.key === 'ArrowLeft') state.flip?.flipPrev();
});

// Buttons inside pages (portrait mode clones pages, so delegate from the wrap)
function pressPageButton(btn) {
  if (btn.dataset.goto) goTo(Number(btn.dataset.goto));
  else if (btn.hasAttribute('data-write')) openComposer();
  else if (btn.dataset.unlock) openUnlock(btn.dataset.unlock);
  else if (btn.dataset.read) openReader(btn.dataset.read);
}
wrap.addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (btn && wrap.contains(btn)) pressPageButton(btn);
});

// On phones the page-flip library takes every touch on the book, so the browser never turns a tap
// into a click. Catch taps on in-page buttons first, before the book sees them.
let tap = null;
wrap.addEventListener('touchstart', (e) => {
  const btn = e.target.closest('button');
  tap = null;
  if (!btn || !wrap.contains(btn) || e.touches.length !== 1) return;
  tap = { btn, x: e.touches[0].clientX, y: e.touches[0].clientY };
  e.stopPropagation(); // don't start turning the page under a button
}, { capture: true, passive: true });
wrap.addEventListener('touchend', (e) => {
  if (!tap) return;
  const t = e.changedTouches[0];
  const { btn, x, y } = tap;
  tap = null;
  if (Math.hypot(t.clientX - x, t.clientY - y) > 12) return;
  e.stopPropagation();
  e.preventDefault(); // no second, synthetic click afterwards
  pressPageButton(btn);
}, { capture: true });

// page-flip keeps the layout it chose at start, so rebuild the book when the window changes size
let resizeT;
let lastVW = document.documentElement.clientWidth;
let lastVH = window.innerHeight;
window.addEventListener('resize', () => {
  clearTimeout(resizeT);
  resizeT = setTimeout(() => {
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    if (Math.abs(vw - lastVW) < 6 && Math.abs(vh - lastVH) < 60) return;
    paintSky();
    lastVW = vw; lastVH = vh;
    if (!state.flip) return;
    if (wrap.dataset.state && wrap.dataset.state !== 'read') { state.dirty = true; return; }
    mount(state.flip.getCurrentPageIndex());
  }, 180);
});

/* ───────────────────────── reader ───────────────────────── */

const reader = $('#reader');

function openReader(id) {
  const found = state.entries.find((x) => x.id === id);
  if (!found) return;
  if (isLocked(found)) { openUnlock(id); return; }
  const e = shown(found);
  $('#readerCard').innerHTML = `
    ${e.photos.map((src) => `<img src="${src}" alt="Ảnh ${esc(e.name)} gửi kèm">`).join('')}
    <div class="reader-text ink-${e.ink}">
      <p class="reader-msg">${esc(e.message)}</p>
      <p class="sig"><span>từ</span> ${esc(e.name)}</p>
      <p class="reader-date">${new Date(e.createdAt).toLocaleDateString('vi-VN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
    </div>`;
  reader.showModal();
}

document.querySelectorAll('dialog').forEach((d) => {
  d.addEventListener('click', (e) => {
    if (e.target === d || e.target.closest('[data-close]')) d.close();
  });
});

/* ───────────────────────── unlock ───────────────────────── */

const unlockDlg = $('#unlock');
const unlockPin = $('#unlockPin');
let unlockId = null;

function openUnlock(id) {
  const e = state.entries.find((x) => x.id === id);
  if (!e?.sealed) return;
  unlockId = id;
  $('#unlockWho').textContent = `Thư của ${e.name}. Nhập mã 4 số mà ${e.name} gửi cho bạn.`;
  $('#unlockError').textContent = '';
  unlockPin.value = '';
  unlockDlg.classList.remove('is-wrong');
  unlockDlg.showModal();
  unlockPin.focus();
}

unlockPin.addEventListener('input', () => {
  unlockPin.value = unlockPin.value.replace(/\D/g, '').slice(0, 4);
  $('#unlockError').textContent = '';
  if (unlockPin.value.length === 4) $('#unlockForm').requestSubmit();
});

$('#unlockForm').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const e = state.entries.find((x) => x.id === unlockId);
  if (!e?.sealed) { unlockDlg.close(); return; }
  const pin = unlockPin.value.trim();
  if (!PIN_RE.test(pin)) { $('#unlockError').textContent = 'Mã gồm đúng 4 chữ số.'; return; }
  const btn = $('#unlockBtn');
  btn.disabled = true;
  unlockDlg.classList.remove('is-wrong');
  try {
    state.opened.set(e.id, await openSeal(e.sealed, pin));
    rememberPin(e.id, pin);
    unlockDlg.close();
    state.pendingId = e.id;
    rebuild();
    toast(`Đã mở thư của ${e.name}`);
  } catch {
    $('#unlockError').textContent = 'Sai mã rồi. Hỏi lại người viết thư nhé.';
    void unlockDlg.offsetWidth;
    unlockDlg.classList.add('is-wrong');
    unlockPin.select();
  } finally {
    btn.disabled = false;
  }
});

/* ───────────────────────── composer ───────────────────────── */

const composer = $('#composer');
const form = $('#composeForm');
const errorEl = $('#formError');
const DRAFT_KEY = 'amelie-scrapbook-draft';
let photoData = [];

function readDraft() {
  try { return JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null'); } catch { return null; }
}
function saveDraft() {
  const d = { name: form.name.value, message: form.message.value, ink: form.ink.value };
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify(d)); } catch { /* private mode */ }
}
function clearDraft() {
  try { localStorage.removeItem(DRAFT_KEY); } catch { /* private mode */ }
}

function updateCount() {
  $('#count').textContent = `${[...form.message.value].length} ký tự`;
}

function openComposer() {
  const d = readDraft();
  if (d) {
    form.name.value = d.name || '';
    form.message.value = d.message || '';
    if (d.ink) form.querySelector(`input[name=ink][value="${d.ink}"]`)?.click();
  }
  updateCount();
  syncLock();
  errorEl.textContent = '';
  composer.showModal();
  (form.name.value ? form.message : form.name).focus();
}

form.addEventListener('input', () => { updateCount(); saveDraft(); errorEl.textContent = ''; });

function syncLock() { $('.pin-field').hidden = !form.lock.checked; }
form.lock.addEventListener('change', () => { syncLock(); if (form.lock.checked) form.pin.focus(); });
form.pin.addEventListener('input', () => { form.pin.value = form.pin.value.replace(/\D/g, '').slice(0, 4); });

function renderThumbs() {
  $('#photoThumbs').innerHTML = photoData.map((src, i) => `
    <figure class="thumb">
      <img src="${src}" alt="Ảnh ${i + 1} bạn vừa chọn">
      <button type="button" class="thumb-x" data-remove="${i}" aria-label="Bỏ ảnh ${i + 1}">×</button>
    </figure>`).join('');
  $('#photoSlot').hidden = photoData.length >= LIMITS.photos;
}
function setPhotos(list) {
  photoData = list.slice(0, LIMITS.photos);
  renderThumbs();
}
$('#photoThumbs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-remove]');
  if (b) setPhotos(photoData.filter((_, i) => i !== Number(b.dataset.remove)));
});

async function compressImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    let max = 1100;
    let q = 0.82;
    let out = '';
    for (let i = 0; i < 7; i++) {
      const sc = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.naturalWidth * sc);
      cv.height = Math.round(img.naturalHeight * sc);
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      out = cv.toDataURL('image/jpeg', q);
      if (out.length < LIMITS.photoBytes) break;
      max *= 0.82;
      q = Math.max(0.55, q - 0.06);
    }
    return out;
  } finally {
    URL.revokeObjectURL(url);
  }
}

$('#photoInput').addEventListener('change', async (e) => {
  const files = [...(e.target.files || [])];
  e.target.value = '';
  if (!files.length) return;
  errorEl.textContent = '';
  const room = LIMITS.photos - photoData.length;
  if (files.length > room) errorEl.textContent = `Mỗi trang dán được tối đa ${LIMITS.photos} ảnh, mình lấy ${room} ảnh đầu.`;
  const btn = $('#submitBtn');
  btn.disabled = true;
  btn.textContent = 'đang xử lý ảnh…';
  try {
    const out = [];
    for (const f of files.slice(0, room)) out.push(await compressImage(f));
    setPhotos([...photoData, ...out]);
  } catch {
    errorEl.textContent = 'Không đọc được ảnh này. Thử một ảnh JPG hoặc PNG khác nhé.';
  } finally {
    btn.disabled = false;
    btn.textContent = 'dán vào sổ';
  }
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = form.name.value.trim();
  const message = form.message.value.trim();
  if (!name) { errorEl.textContent = 'Ghi tên vào để Amelie biết ai viết nhé.'; form.name.focus(); return; }
  if (!message) { errorEl.textContent = 'Trang này đang trống. Viết vài dòng cho Amelie rồi dán vào sổ.'; form.message.focus(); return; }
  if (!state.store) { errorEl.textContent = 'Sổ chưa mở xong. Chờ vài giây rồi bấm lại.'; return; }
  const lock = form.lock.checked;
  const pin = form.pin.value.trim();
  if (lock && !PIN_RE.test(pin)) { errorEl.textContent = 'Đặt mã khóa gồm đúng 4 chữ số, hoặc bỏ chọn khóa thư.'; form.pin.focus(); return; }
  // a Firebase page holds about 1 MB: only a letter of several hundred thousand characters plus 3 photos gets near it
  if (new Blob([message, ...photoData]).size > 1000000) { errorEl.textContent = 'Thư và ảnh nặng quá một trang sổ. Bớt một ảnh rồi dán lại nhé.'; return; }

  const btn = $('#submitBtn');
  btn.disabled = true;
  btn.textContent = 'đang dán…';
  try {
    const photos = photoData.slice();
    let entry = { name, message, photos, style: 'stamp', ink: form.ink.value };
    if (lock) {
      btn.textContent = 'đang khóa thư…';
      entry = { name, style: 'stamp', ink: form.ink.value, sealed: await seal({ message, photos }, pin) };
    }
    const { id, done } = await state.store.add(entry);
    if (lock) {
      // the writer reads their own letter without typing the code again
      state.opened.set(id, { message, photos });
      rememberPin(id, pin);
    }
    state.pendingId = id;
    done.then(() => toast('Đã dán vào sổ của Amelie')).catch((err) => {
      toast(`Trang chưa lưu được: ${explain(err)}`, true);
    });
    composer.close();
    form.reset();
    setPhotos([]);
    clearDraft();
    updateCount();
    syncLock();
    if (state.entries.some((x) => x.id === id)) rebuild();
  } catch (err) {
    errorEl.textContent = `Chưa dán được: ${explain(err)}`;
  } finally {
    btn.disabled = false;
    btn.textContent = 'dán vào sổ';
  }
});

function explain(err) {
  const code = err?.code || '';
  if (code.includes('permission')) return 'sổ từ chối trang này (ảnh quá lớn hoặc nội dung quá dài).';
  if (code.includes('unavailable') || !navigator.onLine) return 'mất kết nối mạng. Kiểm tra mạng rồi thử lại.';
  return 'có lỗi lạ xảy ra. Thử lại sau ít phút.';
}

/* ───────────────────────── status & toast ───────────────────────── */

let toastT;
function toast(text, warn = false) {
  const t = $('#toast');
  t.textContent = text;
  t.classList.toggle('is-warn', warn);
  t.classList.add('is-on');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('is-on'), warn ? 7000 : 3200);
}

function renderStatus() {
  const n = state.entries.length;
  const mode = state.store?.mode;
  const count = n === 0 ? 'Chưa có trang nào được viết' : `${n} trang đã được viết`;
  const note = mode === 'local' ? '. Chế độ thử: lời nhắn chỉ lưu trên máy này.'
    : mode === 'demo' ? '. Đây là bản mẫu, không lưu gì cả.' : '';
  $('#status').textContent = count + note;
}

/* ───────────────────────── boot ───────────────────────── */

/**
 * Google Fonts sends the Vietnamese letters of the handwriting as a separate file, fetched only once
 * such text is drawn. Long letters are split into pages by measuring them, so load it first.
 */
async function penReady(list) {
  const text = list.map((e) => `${e.name} ${e.message}`).join(' ').slice(0, 20000) || 'Amelie';
  try {
    await Promise.race([
      Promise.all(['Grape Nuts', 'Ms Madi'].map((f) => document.fonts?.load(`400 16px "${f}"`, text))),
      new Promise((r) => setTimeout(r, 4000)),
    ]);
  } catch { /* measure with whatever font is there */ }
}

// if the handwriting arrives after the pages were split, split them again with the right letter widths
document.fonts?.addEventListener?.('loadingdone', (ev) => {
  if (!ev.fontfaces?.some((f) => /Grape Nuts/.test(f.family))) return;
  pageCache.clear();
  if (state.flip) rebuild();
});

async function boot() {
  paintSky();
  const fontWait = Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 2500))]);
  const libWait = new Promise((resolve) => {
    if (window.St) return resolve();
    const iv = setInterval(() => { if (window.St) { clearInterval(iv); resolve(); } }, 40);
  });

  state.store = await createStore({
    onChange: async (list) => {
      state.entries = list;
      renderStatus();
      await Promise.all([fontWait, libWait, penReady(list), reopenSaved(list)]);
      rebuild();
    },
    onError: () => {
      toast('Không kết nối được tới sổ chung. Đang hiện bản lưu trên máy này.', true);
    },
  });
  renderStatus();
}

boot();

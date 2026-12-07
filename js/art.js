// Silhouettes and paper-craft generators (stamps, lace) drawn as SVG.
import { ICONS } from './icons.js?v=41';

const P = (name) => ICONS[name].d;

/* A bow: two loops, a knot and two tails, drawn in a 100×70 box. */
const BOW = `
  <path d="M50 20 C38 2 10 0 8 15 C6 30 34 32 50 20 Z"/>
  <path d="M50 20 C62 2 90 0 92 15 C94 30 66 32 50 20 Z"/>
  <path d="M43 23 L28 64 L37 59 L41 68 L50 26 Z"/>
  <path d="M57 23 L72 64 L63 59 L59 68 L50 26 Z"/>
  <ellipse cx="50" cy="21" rx="8" ry="7"/>`;

/* A six-armed snowflake, stroked. */
const FLAKE = (() => {
  let arms = '';
  for (let i = 0; i < 6; i++) {
    arms += `<g transform="rotate(${i * 60})"><path d="M0 0 V-44 M0 -26 L-11 -37 M0 -26 L11 -37 M0 -12 L-8 -20 M0 -12 L8 -20"/></g>`;
  }
  return `<g fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round">${arms}</g><circle r="7" fill="currentColor"/>`;
})();

/* Candles + flames sitting on the tips of the pine. */
const CANDLES = [[56, 186], [392, 186], [24, 298], [424, 298]].map(([x, y]) => `
  <rect x="${x - 8}" y="${y - 46}" width="16" height="48" rx="3"/>
  <path d="M${x} ${y - 86} C${x + 12} ${y - 68} ${x + 9} ${y - 54} ${x} ${y - 52} C${x - 9} ${y - 54} ${x - 12} ${y - 68} ${x} ${y - 86} Z"/>`).join('');

export const SYMBOLS = `
<symbol id="s-moon" viewBox="0 0 256 256"><path d="${P('moon')}"/></symbol>
<symbol id="s-bells" viewBox="0 0 200 200">
  <g transform="translate(2 34) rotate(-18 72 72) scale(.56)"><path d="${P('bell')}"/></g>
  <g transform="translate(62 44) rotate(15 72 72) scale(.56)"><path d="${P('bell')}"/></g>
  <g transform="translate(44 4) scale(1.1)">${BOW}</g>
</symbol>
<symbol id="s-tree" viewBox="-40 -110 528 640">
  <path d="${P('tree')}"/>
  ${CANDLES}
  <g transform="translate(169 -48) scale(.86)">${BOW}</g>
</symbol>
<symbol id="s-rocker" viewBox="0 0 576 600">
  <path d="${P('horse')}"/>
  <path d="M-4 452 Q288 586 580 452 L580 482 Q288 618 -4 482 Z"/>
</symbol>
<symbol id="s-horse" viewBox="0 0 576 512"><path d="${P('horse')}"/></symbol>
<symbol id="s-holly" viewBox="0 0 512 512"><path d="${P('holly')}"/></symbol>
<symbol id="s-flake" viewBox="-50 -50 100 100">${FLAKE}</symbol>
<symbol id="s-twinkle" viewBox="0 0 256 256"><path d="${P('twinkle')}"/></symbol>
<symbol id="s-star" viewBox="0 0 100 100"><path d="M50 3 L62 37 L98 38 L69 60 L80 95 L50 74 L20 95 L31 60 L2 38 L38 37 Z"/></symbol>
`;

export const use = (id, x, y, w, h = w, extra = '') =>
  `<use href="#${id}" x="${x}" y="${y}" width="${w}" height="${h}" ${extra}/>`;

/* Holes punched around a rectangle, for a postage-stamp edge (used inside an SVG <mask>). */
export function perforation(x, y, w, h, r, step) {
  const out = [];
  const nx = Math.max(2, Math.round(w / step));
  const ny = Math.max(2, Math.round(h / step));
  for (let i = 0; i <= nx; i++) {
    const cx = x + (w * i) / nx;
    out.push(`<circle cx="${cx.toFixed(1)}" cy="${y}" r="${r}"/>`, `<circle cx="${cx.toFixed(1)}" cy="${y + h}" r="${r}"/>`);
  }
  for (let j = 1; j < ny; j++) {
    const cy = y + (h * j) / ny;
    out.push(`<circle cx="${x}" cy="${cy.toFixed(1)}" r="${r}"/>`, `<circle cx="${x + w}" cy="${cy.toFixed(1)}" r="${r}"/>`);
  }
  return out.join('');
}

/* Points evenly spaced around a rectangle's outline. */
function around(x, y, w, h, step) {
  const pts = [];
  const nx = Math.max(2, Math.round(w / step));
  const ny = Math.max(2, Math.round(h / step));
  for (let i = 0; i < nx; i++) pts.push([x + (w * i) / nx, y]);
  for (let j = 0; j < ny; j++) pts.push([x + w, y + (h * j) / ny]);
  for (let i = nx; i > 0; i--) pts.push([x + (w * i) / nx, y + h]);
  for (let j = ny; j > 0; j--) pts.push([x, y + (h * j) / ny]);
  return pts;
}

/**
 * A paper doily: scalloped edge, an eyelet in every scallop, a band of net,
 * a ring of cut-work flowers and a solid centre. Drawn over a 480×640 page.
 */
export function doily(id, x, y, w, h, s = 11) {
  const r0 = { x: x + s, y: y + s, w: w - 2 * s, h: h - 2 * s };
  const scallops = around(r0.x, r0.y, r0.w, r0.h, s * 1.72)
    .map(([cx, cy]) => `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(s * 1.02).toFixed(1)}"/>`).join('');
  const eyelets = around(r0.x, r0.y, r0.w, r0.h, s * 1.72)
    .map(([cx, cy]) => `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(s * 0.3).toFixed(1)}"/>`).join('');
  const ring = s * 2.75;
  const flowers = around(r0.x + ring - s, r0.y + ring - s, r0.w - 2 * (ring - s), r0.h - 2 * (ring - s), s * 2.6)
    .map(([cx, cy]) => {
      let f = `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)})">`;
      for (let k = 0; k < 6; k++) f += `<ellipse rx="${(s * 0.16).toFixed(1)}" ry="${(s * 0.42).toFixed(1)}" cy="${(-s * 0.5).toFixed(1)}" transform="rotate(${k * 60})"/>`;
      return `${f}<circle r="${(s * 0.14).toFixed(1)}"/></g>`;
    }).join('');
  const inner = s * 3.9;
  return `
  <svg class="doily" viewBox="0 0 480 640" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <pattern id="${id}-net" width="4.6" height="4" patternUnits="userSpaceOnUse">
        <rect width="4.6" height="4" fill="#fff"/>
        <circle cx="0" cy="0" r=".95" fill="#000"/><circle cx="4.6" cy="0" r=".95" fill="#000"/>
        <circle cx="2.3" cy="2" r=".95" fill="#000"/>
        <circle cx="0" cy="4" r=".95" fill="#000"/><circle cx="4.6" cy="4" r=".95" fill="#000"/>
      </pattern>
      <mask id="${id}-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="480" height="640">
        <g fill="#fff">
          <rect x="${r0.x}" y="${r0.y}" width="${r0.w}" height="${r0.h}"/>
          ${scallops}
        </g>
        <path fill="url(#${id}-net)" fill-rule="evenodd" d="
          M${r0.x + s * 0.75} ${r0.y + s * 0.75} h${r0.w - s * 1.5} v${r0.h - s * 1.5} h${-(r0.w - s * 1.5)} Z
          M${r0.x + s * 1.85} ${r0.y + s * 1.85} v${r0.h - s * 3.7} h${r0.w - s * 3.7} v${-(r0.h - s * 3.7)} Z"/>
        <g fill="#000">${eyelets}${flowers}</g>
        <rect x="${x + inner}" y="${y + inner}" width="${w - 2 * inner}" height="${h - 2 * inner}" fill="none" stroke="#000" stroke-width="${(s * 0.14).toFixed(2)}"/>
      </mask>
    </defs>
    <rect x="0" y="0" width="480" height="640" fill="currentColor" mask="url(#${id}-mask)"/>
  </svg>`;
}

/* ── Blind-embossed board frame (cover) ── */

/**
 * The ornament of a pressed paper card: a double rule, rows of beads, a cartouche with
 * concave corners and curls, and a small motif in each corner. Everything is drawn in the
 * board's own colour; the #blind filter supplies the light and shadow. 600×800 units.
 */
export function boardFrame({ corners = true } = {}) {
  const beads = (cx, cy, n, dx, dy) => Array.from({ length: n }, (_, i) =>
    `<circle cx="${cx + (i - (n - 1) / 2) * dx}" cy="${cy + (i - (n - 1) / 2) * dy}" r="3.4"/>`).join('');
  const X0 = 96; const Y0 = 128; const X1 = 504; const Y1 = 672; const r = 46;
  const cartouche = `M${X0 + r} ${Y0} H${X1 - r} A${r} ${r} 0 0 0 ${X1} ${Y0 + r} V${Y1 - r} A${r} ${r} 0 0 0 ${X1 - r} ${Y1} H${X0 + r} A${r} ${r} 0 0 0 ${X0} ${Y1 - r} V${Y0 + r} A${r} ${r} 0 0 0 ${X0 + r} ${Y0} Z`;
  // little scrolls where each concave corner meets the straight edges
  const curl = (x, y, sx, sy) => `<path d="M${x} ${y} c${6 * sx} ${-1 * sy} ${10 * sx} ${4 * sy} ${8 * sx} ${9 * sy} c${-2 * sx} ${4 * sy} ${-8 * sx} ${4 * sy} ${-8 * sx} ${0}" fill="none" stroke-width="2.6"/>`;
  const curls = [
    curl(X0 + r, Y0, -1, 1), curl(X0, Y0 + r, 1, -1),
    curl(X1 - r, Y0, 1, 1), curl(X1, Y0 + r, -1, -1),
    curl(X0 + r, Y1, -1, -1), curl(X0, Y1 - r, 1, 1),
    curl(X1 - r, Y1, 1, -1), curl(X1, Y1 - r, -1, 1),
  ].join('');
  // a little pressed spray of blossoms and leaves, drawn in outline so the relief reads clearly
  const flower = (x, y, k) => {
    let f = `<g transform="translate(${x} ${y}) scale(${k})">`;
    for (let i = 0; i < 5; i++) f += `<ellipse rx="4.6" ry="7.4" cy="-7.6" transform="rotate(${i * 72 + 10})"/>`;
    return `${f}<circle r="2.6" stroke="none"/></g>`;
  };
  const spray = `
    <g fill="none" stroke-width="1.5">
      <path d="M26 26 C34 30 44 40 48 54 C38 50 30 40 26 26 Z M28 30 L46 51"/>
      <path d="M24 26 C18 36 18 48 22 58 C28 48 28 36 24 26 Z M24 30 L22 55"/>
      <path d="M44 16 C52 14 60 16 64 22 C56 24 48 22 44 16 Z"/>
      ${flower(24, 24, 1)}${flower(46, 12, 0.72)}${flower(12, 46, 0.68)}
    </g>
    <g stroke="none"><circle cx="58" cy="34" r="1.8"/><circle cx="36" cy="56" r="1.6"/><circle cx="62" cy="44" r="1.3"/></g>`;
  const motifs = corners ? `
    <g transform="translate(52 52)">${spray}</g>
    <g transform="translate(548 52) scale(-1 1)">${spray}</g>
    <g transform="translate(52 748) scale(1 -1)">${spray}</g>
    <g transform="translate(548 748) scale(-1 -1)">${spray}</g>` : '';
  return `
  <g class="blind" filter="url(#blind)">
    <rect x="28" y="28" width="544" height="744" fill="none" stroke-width="3.2"/>
    <rect x="42" y="42" width="516" height="716" rx="12" fill="none" stroke-width="1.8"/>
    <path d="${cartouche}" fill="none" stroke-width="3"/>
    <path d="${cartouche}" fill="none" stroke-width="1.2" transform="translate(300 400) scale(.965) translate(-300 -400)"/>
    ${curls}
    <g stroke="none">
      ${beads(300, 35, 9, 11, 0)}${beads(300, 765, 9, 11, 0)}
      ${beads(35, 400, 7, 0, 11)}${beads(565, 400, 7, 0, 11)}
    </g>
    ${motifs}
  </g>`;
}

/* ── Glitter confetti on navy paper (endpapers) ── */

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function confetti(seed = 1) {
  const R = rng(seed);
  const gauss = () => (R() + R() + R() - 1.5) / 1.5;
  const colours = ['#F5F0E6', '#F5F0E6', '#E7C46A', '#D9B45A', '#E85AA8', '#B677E8', '#6FA3E8', '#E8835A', '#7ED0C0', '#F2E27A'];
  let out = '';
  for (let i = 0; i < 190; i++) {
    const x = R() * 480;
    const y = 300 + gauss() * 150 + Math.sin(x / 60) * 30;
    const s = 2.4 + R() * 4.2;
    const c = colours[Math.floor(R() * colours.length)];
    const rot = Math.round(R() * 90);
    out += `<rect x="${(x - s / 2).toFixed(1)}" y="${(y - s / 2).toFixed(1)}" width="${s.toFixed(1)}" height="${s.toFixed(1)}" fill="${c}" opacity="${(0.75 + R() * 0.25).toFixed(2)}" transform="rotate(${rot} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
  }
  for (let i = 0; i < 9; i++) {
    const x = 30 + R() * 420;
    const y = 300 + gauss() * 170;
    const rr = 5 + R() * 4;
    const pts = Array.from({ length: 6 }, (_, k) => {
      const a = (Math.PI / 3) * k + 0.3;
      return `${(x + rr * Math.cos(a)).toFixed(1)},${(y + rr * Math.sin(a)).toFixed(1)}`;
    }).join(' ');
    out += `<polygon points="${pts}" fill="url(#foil-${R() < 0.5 ? 'gold' : 'pearl'})"/>`;
  }
  return `
  <svg class="confetti" viewBox="0 0 480 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="foil-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F4DDA0"/><stop offset=".5" stop-color="#B8934A"/><stop offset="1" stop-color="#E9CF8A"/></linearGradient>
      <linearGradient id="foil-pearl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".6" stop-color="#D9D6E4"/><stop offset="1" stop-color="#FFFFFF"/></linearGradient>
    </defs>
    ${out}
  </svg>`;
}

/* ── Cream letterpress cover: a blind-embossed border of dots and little flowers ── */

const rosette = (x, y, k = 1) => {
  let g = `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k})">`;
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI / 4) * i;
    g += `<circle cx="${(5.2 * Math.cos(a)).toFixed(2)}" cy="${(5.2 * Math.sin(a)).toFixed(2)}" r="2.5"/>`;
  }
  return `${g}<circle r="2.8"/></g>`;
};
const floweret = (x, y) => {
  let g = `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">`;
  for (let i = 0; i < 5; i++) g += `<ellipse rx="1.7" ry="3.2" cy="-3.4" transform="rotate(${i * 72})"/>`;
  return `${g}<circle r="1.5"/></g>`;
};

/** Dotted border with rosettes at the corners and flowers along the sides, 600×800 units. */
export function dotBorder(x0 = 66, y0 = 66, x1 = 534, y1 = 734) {
  const marks = [];
  const edge = (ax, ay, bx, by, stops) => {
    stops.forEach(([t, kind]) => marks.push([ax + (bx - ax) * t, ay + (by - ay) * t, kind]));
  };
  const across = [[0, 'R'], [0.25, 'f'], [0.5, 'R'], [0.75, 'f'], [1, 'R']];
  const down = [[1 / 6, 'f'], [2 / 6, 'R'], [3 / 6, 'f'], [4 / 6, 'R'], [5 / 6, 'f']];
  edge(x0, y0, x1, y0, across);
  edge(x0, y1, x1, y1, across);
  edge(x0, y0, x0, y1, down);
  edge(x1, y0, x1, y1, down);
  const near = (x, y) => marks.some(([mx, my]) => Math.hypot(mx - x, my - y) < 12);
  const dots = [];
  const line = (ax, ay, bx, by) => {
    const n = Math.round(Math.hypot(bx - ax, by - ay) / 13);
    for (let i = 0; i <= n; i++) {
      const x = ax + ((bx - ax) * i) / n;
      const y = ay + ((by - ay) * i) / n;
      if (!near(x, y)) dots.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i % 2 ? 1.9 : 2.6}"/>`);
    }
  };
  line(x0, y0, x1, y0); line(x0, y1, x1, y1); line(x0, y0, x0, y1); line(x1, y0, x1, y1);
  const shapes = marks.map(([x, y, kind]) => (kind === 'R' ? rosette(x, y) : floweret(x, y))).join('');
  return `<g class="blind" filter="url(#blind)">${dots.join('')}${shapes}</g>`;
}

/** An oval window cut through the board, showing striped blue paper behind it. */
export function ovalWindow(cx = 300, cy = 492, rx = 120, ry = 162, { words = ['House', 'of', 'Memories'] } = {}) {
  // the blue canvas paper from Amelie's reference behind the cut, a soft fold across the
  // middle, and big cream copperplate words running off the edges
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  return `
  <defs>
    <clipPath id="ov-cut"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/></clipPath>
    <filter id="ov-soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="4"/></filter>
    <pattern id="ov-canvas" width="96" height="96" patternUnits="userSpaceOnUse">
      <image href="assets/house-canvas.webp" width="96" height="96" preserveAspectRatio="none"/>
    </pattern>
    <radialGradient id="ov-light" cx=".3" cy=".25" r=".8">
      <stop offset="0" stop-color="#fff" stop-opacity=".12"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <g clip-path="url(#ov-cut)">
    <rect x="${cx - rx}" y="${cy - ry}" width="${rx * 2}" height="${ry * 2}" fill="#76909A"/>
    <rect x="${cx - rx}" y="${cy - ry}" width="${rx * 2}" height="${ry * 2}" fill="url(#ov-canvas)"/>
    <rect x="${cx - rx}" y="${cy - ry}" width="${rx * 2}" height="${ry * 2}" fill="url(#ov-light)"/>
    <line x1="${cx - rx}" y1="${cy + 2}" x2="${cx + rx}" y2="${cy + 2}" stroke="#2C3E48" stroke-opacity=".22" stroke-width="1"/>
    <line x1="${cx - rx}" y1="${cy + 3.2}" x2="${cx + rx}" y2="${cy + 3.2}" stroke="#fff" stroke-opacity=".12" stroke-width="1"/>
    <g class="ov-words">
      <text x="${cx}" y="${cy - 52}" text-anchor="middle">${esc(words[0])}</text>
      <text x="${cx + 6}" y="${cy + 2}" text-anchor="middle">${esc(words[1])}</text>
      <text x="${cx}" y="${cy + 56}" text-anchor="middle">${esc(words[2])}</text>
    </g>
    <ellipse cx="${cx + 2}" cy="${cy + 4}" rx="${rx}" ry="${ry}" fill="none" stroke="rgba(35,40,55,.38)" stroke-width="10" filter="url(#ov-soft)"/>
  </g>
  <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="#FBF8F1" stroke-width="2.2"/>
  <ellipse cx="${cx}" cy="${cy}" rx="${rx + 1.6}" ry="${ry + 1.6}" fill="none" stroke="rgba(120,105,80,.35)" stroke-width="1"/>`;
}

/* ── Glitter on the cover: tiny foil stars and round sequins in four metallic colours ── */

const GLITTER = {
  gold: ['#F8E7A8', '#C99A3A', '#F1D27C'],
  silver: ['#FFFFFF', '#AEB4BD', '#E8EBEF'],
  pink: ['#FFD6E6', '#D16F98', '#F5B3CD'],
  blue: ['#DCE9FF', '#6B90CB', '#B6CDF1'],
};
const STAR5 = 'M50 3 L62 37 L98 38 L69 60 L80 95 L50 74 L20 95 L31 60 L2 38 L38 37 Z';

/**
 * Scattered like glitter shaken out of a pot: a few loose drifts plus strays across the
 * board, never on the name or inside the oval window. 600×800 units.
 */
export function coverGlitter(seed = 2026, { avoid = [], id = 'gl', count = 90, drifts: driftCount = 4 } = {}) {
  const R = rng(seed);
  const colours = Object.keys(GLITTER);
  const blocked = (x, y, pad) => avoid.some((a) => (a.rx
    ? ((x - a.cx) / (a.rx + pad)) ** 2 + ((y - a.cy) / (a.ry + pad)) ** 2 < 1
    : x > a.x0 - pad && x < a.x1 + pad && y > a.y0 - pad && y < a.y1 + pad));
  const drifts = Array.from({ length: driftCount }, () => [40 + R() * 520, 40 + R() * 720]);
  const placed = [];
  const out = [];
  for (let i = 0; i < count; i++) {
    const star = R() < 0.45;
    const size = star ? 6 + R() * 7 : 1.5 + R() * 2.4;
    let x; let y; let ok = false;
    for (let t = 0; t < 40 && !ok; t++) {
      if (R() < 0.62) {
        const [dx, dy] = drifts[Math.floor(R() * drifts.length)];
        x = dx + (R() + R() + R() - 1.5) * 70;
        y = dy + (R() + R() + R() - 1.5) * 85;
      } else {
        x = 18 + R() * 564;
        y = 18 + R() * 764;
      }
      ok = x > 14 && x < 586 && y > 14 && y < 786 && !blocked(x, y, 8)
        && placed.every(([px, py, ps]) => Math.hypot(px - x, py - y) > (ps + size) * 0.9 + 4);
    }
    if (!ok) continue;
    placed.push([x, y, star ? size / 2 : size]);
    const c = colours[Math.floor(R() * colours.length)];
    if (star) {
      const rot = Math.round(R() * 72);
      out.push(`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot}) scale(${(size / 100).toFixed(3)}) translate(-50 -50)"><path d="${STAR5}" fill="url(#${id}-${c})"/></g>`);
    } else {
      out.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${size.toFixed(1)}" fill="url(#${id}-${c}-dot)"/><circle cx="${(x - size * 0.3).toFixed(1)}" cy="${(y - size * 0.35).toFixed(1)}" r="${(size * 0.28).toFixed(2)}" fill="#fff" opacity=".75"/>`);
    }
  }
  const grads = colours.map((c) => {
    const [a, b, d] = GLITTER[c];
    return `<linearGradient id="${id}-${c}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${d}"/></linearGradient>
      <radialGradient id="${id}-${c}-dot" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="${a}"/><stop offset=".6" stop-color="${b}"/><stop offset="1" stop-color="${d}"/></radialGradient>`;
  }).join('');
  return `
  <defs>
    ${grads}
    <filter id="${id}-lift" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx=".6" dy=".9" stdDeviation=".55" flood-color="#5A4A30" flood-opacity=".35"/></filter>
  </defs>
  <g class="glitter" filter="url(#${id}-lift)">${out.join('')}</g>`;
}

/* ── Letter page: an open blue envelope with heart cards, two of Amelie's prints and a label ── */

/* A heart outline with its point at the origin and its cleft pointing up, `s` = scale. */
function heartPoint(t, s) {
  const x = 16 * Math.sin(t) ** 3;
  const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
  return [x * s * 1.26, (y - 17) * s];
}
function heartPath(s, n = 90) {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const [x, y] = heartPoint((Math.PI * 2 * i) / n, s);
    d += `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  return `${d}Z`;
}
/* Pull a point of the outline towards the middle of the heart, so inner rings stay evenly inset. */
function inset(t, s, k) {
  const [x, y] = heartPoint(t, s);
  const cy = -15.5 * s;
  return [x * k, cy + (y - cy) * k];
}
/** The scalloped line inside each card: little arcs strung along a smaller heart. */
function scallopPath(s, k = 0.8, bumps = 26) {
  const pts = [];
  for (let i = 0; i <= bumps; i++) pts.push(inset((Math.PI * 2 * i) / bumps + 0.0001, s, k));
  let d = `M${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 1; i < pts.length; i++) {
    const [x, y] = pts[i];
    const r = Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]) * 0.56;
    d += `A${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  return d;
}

/**
 * Four heart cards meeting point to point in a clover, like a folded tracklist card:
 * plain outer edge, a ring of dots, a scalloped inner line, a numbered heart tab in each
 * cleft and a few lines of text turned with each card.
 */
function heartClover(cx, cy, s, lines) {
  const outer = heartPath(s);
  const inner = scallopPath(s, 0.78);
  const dots = [0.42, 0.78, 1.14, 1.5, 1.86].flatMap((t) => [t, Math.PI * 2 - t]).map((t) => {
    const [x, y] = inset(t, s, 0.92);
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r=".85"/>`;
  }).join('');
  const card = (rot, n) => {
    const [title, ...rest] = lines[n - 1] || ['House of Memories'];
    return `
    <g transform="rotate(${rot})">
      <path d="${outer}" fill="#EEE8DA" stroke="#5B5446" stroke-width=".55"/>
      <g fill="#5B5446">${dots}</g>
      <path d="${inner}" fill="none" stroke="#5B5446" stroke-width=".55"/>
      <g transform="translate(0 ${(-20.2 * s).toFixed(1)})">
        <path d="M0 4.6 C-2.4 2.8 -4 1.4 -4 -.4 C-4 -1.8 -3 -2.8 -1.8 -2.8 C-1 -2.8 -.3 -2.3 0 -1.6 C.3 -2.3 1 -2.8 1.8 -2.8 C3 -2.8 4 -1.8 4 -.4 C4 1.4 2.4 2.8 0 4.6Z" fill="#EEE8DA" stroke="#5B5446" stroke-width=".5"/>
        <text y="1.4" text-anchor="middle" class="env-num">${n}</text>
      </g>
      <text y="${(-15.6 * s).toFixed(1)}" text-anchor="middle" class="env-ttl">${title}</text>
      ${rest.map((l, i) => `<text y="${(-12.6 * s + i * 2.3 * s).toFixed(1)}" text-anchor="middle" class="env-tiny">${l}</text>`).join('')}
    </g>`;
  };
  return `
  <g transform="translate(${cx} ${cy})" filter="url(#env-shadow)">
    <rect x="${(-11.5 * s).toFixed(1)}" y="${(-11.5 * s).toFixed(1)}" width="${(23 * s).toFixed(1)}" height="${(23 * s).toFixed(1)}" fill="#EEE8DA" stroke="#5B5446" stroke-width=".5"/>
    ${card(0, 1)}${card(90, 2)}${card(180, 3)}${card(270, 4)}
    <path d="M${(-11.5 * s).toFixed(1)} ${(-11.5 * s).toFixed(1)} L${(11.5 * s).toFixed(1)} ${(11.5 * s).toFixed(1)} M${(-11.5 * s).toFixed(1)} ${(11.5 * s).toFixed(1)} L${(11.5 * s).toFixed(1)} ${(-11.5 * s).toFixed(1)}" stroke="#5B5446" stroke-width=".5"/>
    <circle cx="${(-6 * s).toFixed(1)}" cy="0" r="${(1.3 * s).toFixed(1)}" fill="url(#env-glit-pink-dot)"/>
    <circle cx="${(6 * s).toFixed(1)}" cy="0" r="${(1.3 * s).toFixed(1)}" fill="url(#env-glit-blue-dot)"/>
  </g>`;
}

const HEART_LINES = [
  ['House of Memories', 'những trang viết', 'những tấm ảnh', 'những lời chúc'],
  ['House of Memories', 'mùa xuân', 'mùa hè'],
  ['House of Memories', 'mùa thu', 'mùa đông'],
  ['House of Memories', 'thank you', '2026'],
];

function print(x, y, rot, w, h, src, alt, pad = 6, bottom = 18) {
  return `
  <g transform="translate(${x} ${y}) rotate(${rot})" filter="url(#env-shadow)">
    <rect width="${w}" height="${h}" fill="#FBFAF7"/>
    <image href="${src}" x="${pad}" y="${pad}" width="${w - pad * 2}" height="${h - pad - bottom}" preserveAspectRatio="xMidYMid slice"><title>${alt}</title></image>
  </g>`;
}

export function envelopeScene({ photos = [], title = 'House of Memories', by = 'by amelie', foot = '2026' } = {}) {
  const [a, b] = photos;
  return `
  <svg class="envelope" viewBox="0 0 400 282" role="img" aria-label="Phong bì đựng thiệp và ảnh của Amelie">
    <defs>
      <radialGradient id="env-glit-pink-dot" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#FFD6E6"/><stop offset=".6" stop-color="#D16F98"/><stop offset="1" stop-color="#F5B3CD"/></radialGradient>
      <radialGradient id="env-glit-blue-dot" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#DCE9FF"/><stop offset=".6" stop-color="#6B90CB"/><stop offset="1" stop-color="#B6CDF1"/></radialGradient>
      <filter id="env-shadow" x="-15%" y="-15%" width="130%" height="130%"><feDropShadow dx=".8" dy="1.6" stdDeviation="1.4" flood-color="#2A2A35" flood-opacity=".28"/></filter>
      <clipPath id="env-body"><path d="M52 116 L188 20 Q200 12 212 20 L348 116 L348 254 L52 254 Z"/></clipPath>
      <clipPath id="env-pocket"><path d="M52 140 L190 206 Q200 212 210 206 L348 134 L348 254 L52 254 Z"/></clipPath>
      <mask id="env-perf" maskUnits="userSpaceOnUse" x="-10" y="-10" width="150" height="100">
        <rect x="0" y="0" width="122" height="74" fill="#fff"/>
        <g fill="#000">${perforation(0, 0, 122, 74, 2.6, 7.6)}</g>
      </mask>
    </defs>
    <!-- the envelope, squared up and turned a touch as one piece -->
    <g transform="rotate(-2.5 200 160)">
      <g filter="url(#env-shadow)">
        <path d="M52 116 L188 20 Q200 12 212 20 L348 116 Z" fill="#2F5A7A"/>
        <rect x="52" y="116" width="296" height="138" fill="#3B6787"/>
      </g>
      <path d="M66 116 L193 28 Q200 23 207 28 L334 116 Z" fill="#33607F"/>
      <g clip-path="url(#env-body)"><rect x="40" y="0" width="320" height="270" fill="#000" opacity=".07" filter="url(#grain)"/></g>
      <!-- the clover card, centred in the envelope -->
      ${heartClover(200, 136, 2.8, HEART_LINES)}
      <!-- prints tucked in on the right -->
      ${a ? print(240, 84, -5, 86, 100, a.src, a.alt) : ''}
      ${b ? print(212, 160, 3, 74, 60, b.src, b.alt, 4, 11) : ''}
      <!-- translucent front pocket: what sits inside shows through, softened -->
      <path d="M52 140 L190 206 Q200 212 210 206 L348 134 L348 254 L52 254 Z" fill="#A9C6E0" opacity=".86"/>
      <g clip-path="url(#env-pocket)"><rect x="40" y="130" width="320" height="130" fill="#000" opacity=".06" filter="url(#grain)"/></g>
      <path d="M52 140 L190 206 Q200 212 210 206 L348 134" fill="none" stroke="#DCE8F4" stroke-width=".9" opacity=".9"/>
    </g>
    <!-- the little perforated label over the lower-left corner -->
    <g transform="translate(30 200) rotate(-1.5)" filter="url(#env-shadow)">
      <g mask="url(#env-perf)"><rect x="-4" y="-4" width="130" height="82" fill="#EFE9DB"/><rect x="-4" y="-4" width="130" height="82" fill="#000" opacity=".05" filter="url(#grain)"/></g>
      <text x="61" y="27" text-anchor="middle" class="env-title">${title}</text>
      <text x="61" y="44" text-anchor="middle" class="env-by">${by}</text>
      <circle cx="61" cy="52" r="3.2" fill="none" stroke="#3A342B" stroke-width=".7"/><circle cx="61" cy="52" r="1.4" fill="#3A342B"/>
      <text x="61" y="66" text-anchor="middle" class="env-by">${foot}</text>
    </g>
  </svg>`;
}

// Renders the festival app icons from SVG with headless Chrome.
//   node scripts/festival-icons/render.mjs            -> all icons
//   node scripts/festival-icons/render.mjs diwali     -> one icon
// Writes assets/images/festival-icons/<key>-ios.png (1024, opaque, full bleed)
// and <key>-android.png (1024 adaptive foreground: same art, content shrunk into the safe zone).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const OUT = path.join(ROOT, 'assets/images/festival-icons');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const FONTS = `${ROOT}/node_modules/@expo-google-fonts`;
// Adaptive icons show the middle 2/3 (72 of 108 dp), masked to the launcher's shape.
// The whole picture shrinks a little past that, so its edges just fill the visible area.
const ANDROID_SCALE = 0.68;

const BRAND = { m: '#E51382', w: '#FFFFFF', b: '#4C62C7', o: '#F05312', l: '#CEDF1E' };

// ─── Building blocks ────────────────────────────────────────────────────────
// The DigiTag "X": [gridX, gridY, size, colourKey] on an 8x8 grid.
const LOGO = [
  [0, 0, 2, 'm'], [6, 0, 2, 'w1'], [2, 2, 2, 'b'], [5, 2, 1, 'w2'],
  [4, 4, 2, 'o'], [2, 5, 1, 'w3'], [0, 6, 2, 'w4'], [6, 6, 2, 'l'],
];
const BASE = { m: BRAND.m, w1: BRAND.w, b: BRAND.b, w2: BRAND.w, o: BRAND.o, w3: BRAND.w, w4: BRAND.w, l: BRAND.l };
const f = (n) => Number(n).toFixed(1);

/** Logo centred at (cx, cy); 612 px wide at scale 1, like the real icon. */
function logo(cx, cy, s, colours = {}, { shadow = true, glow = null } = {}) {
  const u = 76.5 * s, x0 = cx - 4 * u, y0 = cy - 4 * u;
  const c = { ...BASE, ...colours };
  const squares = LOGO.map(([gx, gy, n, k]) =>
    `<rect x="${f(x0 + gx * u)}" y="${f(y0 + gy * u)}" width="${f(n * u)}" height="${f(n * u)}" fill="${c[k]}"/>`).join('');
  const halo = glow ? `<g filter="url(#blur40)" opacity="0.55">${LOGO.map(([gx, gy, n]) =>
    `<rect x="${f(x0 + gx * u)}" y="${f(y0 + gy * u)}" width="${f(n * u)}" height="${f(n * u)}" fill="${glow}"/>`).join('')}</g>` : '';
  return `${halo}<g ${shadow ? 'filter="url(#drop)"' : ''}>${squares}</g>`;
}
/** A logo grid cell's top-left corner and the cell size. */
const cell = (cx, cy, s, gx, gy) => ({ x: cx - 4 * 76.5 * s + gx * 76.5 * s, y: cy - 4 * 76.5 * s + gy * 76.5 * s, u: 76.5 * s });

const spark = (x, y, r, fill, op = 1) => `<path opacity="${op}" transform="translate(${f(x)} ${f(y)}) scale(${f(r / 20)})" d="M0 -20 C1.6 -5 5 -1.6 20 0 C5 1.6 1.6 5 0 20 C-1.6 5 -5 1.6 -20 0 C-5 -1.6 -1.6 -5 0 -20Z" fill="${fill}"/>`;

function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
/** Deterministic scatter (same picture on every render), skipping `avoid` boxes. */
function scatter(seed, n, box, avoid, make) {
  const r = rng(seed); const out = []; let tries = 0;
  while (out.length < n && tries++ < 5000) {
    const x = box[0] + r() * (box[2] - box[0]), y = box[1] + r() * (box[3] - box[1]);
    if ((avoid || []).some((a) => x > a[0] && x < a[2] && y > a[1] && y < a[3])) continue;
    out.push(make(x, y, r));
  }
  return out.join('');
}

const text = (x, y, str, { size, font = 'Rubik', weight = 900, fill, spacing = 0, anchor = 'middle', extra = '' }) =>
  `<text x="${x}" y="${y}" font-family="${font}" font-weight="${weight}" font-size="${size}" letter-spacing="${spacing}" text-anchor="${anchor}" fill="${fill}" ${extra}>${str}</text>`;

function firework(x, y, r, colA, colB, rays = 18, seed = 1) {
  const rnd = rng(seed); let out = `<circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="${colA}" opacity="0.18" filter="url(#blur20)"/>`;
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2 + rnd() * 0.08, r0 = r * 0.22, r1 = r * (0.78 + rnd() * 0.22);
    const x0 = x + Math.cos(a) * r0, y0 = y + Math.sin(a) * r0, x1 = x + Math.cos(a) * r1, y1 = y + Math.sin(a) * r1;
    const col = i % 2 ? colA : colB;
    out += `<line x1="${f(x0)}" y1="${f(y0)}" x2="${f(x1)}" y2="${f(y1)}" stroke="${col}" stroke-width="${f(r * 0.045)}" stroke-linecap="round" opacity="0.9"/>`;
    out += `<circle cx="${f(x + Math.cos(a) * (r1 + r * 0.1))}" cy="${f(y + Math.sin(a) * (r1 + r * 0.1))}" r="${f(r * 0.04)}" fill="${col}"/>`;
  }
  return out + `<circle cx="${x}" cy="${y}" r="${r * 0.07}" fill="#FFFFFF"/>`;
}

function kite(x, y, w, colL, colR, rot = 0) {
  const h = w * 1.25;
  return `<g transform="translate(${x} ${y}) rotate(${rot})" filter="url(#dropSoft)">
    <path d="M0 ${-h / 2} L${w / 2} ${-h * 0.08} L0 ${h / 2} Z" fill="${colR}"/>
    <path d="M0 ${-h / 2} L${-w / 2} ${-h * 0.08} L0 ${h / 2} Z" fill="${colL}"/>
    <path d="M0 ${-h / 2} L${w / 2} ${-h * 0.08} L0 ${h * 0.05} L${-w / 2} ${-h * 0.08} Z" fill="#FFFFFF" opacity="0.14"/>
    <line x1="0" y1="${-h / 2}" x2="0" y2="${h / 2}" stroke="#5A3A1A" stroke-width="${w * 0.03}"/>
    <path d="M${-w / 2} ${-h * 0.08} Q0 ${-h * 0.2} ${w / 2} ${-h * 0.08}" stroke="#5A3A1A" stroke-width="${w * 0.025}" fill="none"/>
    <path d="M0 ${h / 2} l${-w * 0.14} ${w * 0.2} h${w * 0.28} z" fill="${colL}"/>
  </g>`;
}

function leaf(x, y, len, rot, colA = '#4CC35E', colB = '#1F8A35') {
  const id = `lf${Math.round(x)}${Math.round(y)}`;
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${colA}"/><stop offset="1" stop-color="${colB}"/></linearGradient></defs>
  <g transform="translate(${f(x)} ${f(y)}) rotate(${rot})">
    <path d="M0 0 C${len * 0.36} ${len * 0.22} ${len * 0.3} ${len * 0.75} 0 ${len} C${-len * 0.3} ${len * 0.75} ${-len * 0.36} ${len * 0.22} 0 0Z" fill="url(#${id})"/>
    <path d="M0 ${len * 0.06} V${len * 0.92}" stroke="#16682A" stroke-width="${len * 0.035}" stroke-linecap="round"/>
    ${[0.3, 0.5, 0.7].map((t) => `<path d="M0 ${len * t} l${len * 0.16} ${-len * 0.09} M0 ${len * t} l${-len * 0.16} ${-len * 0.09}" stroke="#16682A" stroke-width="${len * 0.02}" opacity="0.7"/>`).join('')}
  </g>`;
}

function marigold(x, y, r, outer = '#FF8A00', inner = '#FFC21A') {
  let petals = '';
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 360; petals += `<ellipse cx="0" cy="${-r * 0.62}" rx="${r * 0.3}" ry="${r * 0.42}" fill="${outer}" transform="rotate(${a})"/>`; }
  let petals2 = '';
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 360 + 18; petals2 += `<ellipse cx="0" cy="${-r * 0.36}" rx="${r * 0.22}" ry="${r * 0.3}" fill="${inner}" transform="rotate(${a})"/>`; }
  return `<g transform="translate(${f(x)} ${f(y)})">${petals}${petals2}<circle r="${r * 0.2}" fill="#E06A00"/></g>`;
}

function diya(x, y, w, seed = 1) {
  const rnd = rng(seed);
  const flame = `<g filter="url(#blur20)"><ellipse cx="${x}" cy="${y - w * 0.55}" rx="${w * 0.32}" ry="${w * 0.42}" fill="#FFB43A" opacity="0.55"/></g>
    <path d="M${x} ${y - w * 0.95} C${x + w * 0.17} ${y - w * 0.66} ${x + w * 0.13} ${y - w * 0.44} ${x} ${y - w * 0.39} C${x - w * 0.13} ${y - w * 0.44} ${x - w * 0.17} ${y - w * 0.66} ${x} ${y - w * 0.95}Z" fill="url(#flame)"/>
    <path d="M${x} ${y - w * 0.74} C${x + w * 0.07} ${y - w * 0.6} ${x + w * 0.05} ${y - w * 0.47} ${x} ${y - w * 0.45} C${x - w * 0.05} ${y - w * 0.47} ${x - w * 0.07} ${y - w * 0.6} ${x} ${y - w * 0.74}Z" fill="#FFF7D6"/>`;
  let dots = '';
  for (let i = 0; i < 7; i++) { const t = (i + 0.5) / 7; dots += `<circle cx="${f(x - w * 0.36 + t * w * 0.72)}" cy="${f(y - w * 0.2 + Math.sin(t * Math.PI) * w * 0.1)}" r="${f(w * 0.028)}" fill="#FFD36B"/>`; }
  void rnd;
  return `${flame}
    <path d="M${x - w / 2} ${y - w * 0.37} H${x + w / 2} C${x + w * 0.46} ${y - w * 0.04} ${x + w * 0.22} ${y + w * 0.1} ${x} ${y + w * 0.1} C${x - w * 0.22} ${y + w * 0.1} ${x - w * 0.46} ${y - w * 0.04} ${x - w / 2} ${y - w * 0.37}Z" fill="url(#clay)"/>
    <ellipse cx="${x}" cy="${y - w * 0.37}" rx="${w / 2}" ry="${w * 0.07}" fill="#7A2A0C"/>
    <ellipse cx="${x}" cy="${y - w * 0.385}" rx="${w * 0.44}" ry="${w * 0.045}" fill="#FFB347" opacity="0.8"/>
    ${dots}
    <path d="M${x - w * 0.47} ${y - w * 0.3} C${x - w * 0.3} ${y - w * 0.27} ${x + w * 0.3} ${y - w * 0.27} ${x + w * 0.47} ${y - w * 0.3}" stroke="#FFD36B" stroke-width="${w * 0.02}" fill="none"/>`;
}

function chakra(x, y, r, col, width = 0.1) {
  let spokes = '';
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    spokes += `<line x1="${f(x + r * 0.14 * Math.cos(a))}" y1="${f(y + r * 0.14 * Math.sin(a))}" x2="${f(x + r * 0.92 * Math.cos(a))}" y2="${f(y + r * 0.92 * Math.sin(a))}" stroke="${col}" stroke-width="${f(r * 0.045)}"/>`;
  }
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${col}" stroke-width="${f(r * width)}"/>${spokes}<circle cx="${x}" cy="${y}" r="${f(r * 0.15)}" fill="${col}"/>`;
}

function lantern(x, y, w, string) {
  const h = w * 1.5;
  return `<line x1="${x}" y1="${y - string}" x2="${x}" y2="${y - h / 2}" stroke="#E8C66A" stroke-width="3"/>
  <g filter="url(#blur20)"><ellipse cx="${x}" cy="${y}" rx="${w * 0.6}" ry="${h * 0.5}" fill="#FFC857" opacity="0.4"/></g>
  <path d="M${x - w * 0.18} ${y - h / 2} h${w * 0.36} l${w * 0.1} ${h * 0.12} h${-w * 0.56} z" fill="#D9A93A"/>
  <path d="M${x - w * 0.42} ${y - h * 0.36} L${x + w * 0.42} ${y - h * 0.36} L${x + w * 0.5} ${y + h * 0.18} L${x} ${y + h * 0.42} L${x - w * 0.5} ${y + h * 0.18} Z" fill="#FFD36B"/>
  <path d="M${x - w * 0.28} ${y - h * 0.3} L${x + w * 0.28} ${y - h * 0.3} L${x + w * 0.33} ${y + h * 0.14} L${x} ${y + h * 0.32} L${x - w * 0.33} ${y + h * 0.14} Z" fill="#FFF2C4"/>
  <path d="M${x} ${y - h * 0.36} V${y + h * 0.42} M${x - w * 0.46} ${y - h * 0.08} H${x + w * 0.46}" stroke="#C98F25" stroke-width="${w * 0.05}"/>
  <path d="M${x - w * 0.42} ${y - h * 0.36} L${x + w * 0.42} ${y - h * 0.36} L${x + w * 0.5} ${y + h * 0.18} L${x} ${y + h * 0.42} L${x - w * 0.5} ${y + h * 0.18} Z" fill="none" stroke="#B5801C" stroke-width="${w * 0.05}" stroke-linejoin="round"/>
  <line x1="${x}" y1="${y + h * 0.42}" x2="${x}" y2="${y + h * 0.58}" stroke="#D9A93A" stroke-width="${w * 0.06}" stroke-linecap="round"/>`;
}

function modak(x, y, w) {
  const h = w * 1.05;
  let ridges = '';
  for (let i = -2; i <= 2; i++) ridges += `<path d="M${x} ${y - h * 0.48} Q${x + i * w * 0.2} ${y - h * 0.1} ${x + i * w * 0.17} ${y + h * 0.35}" stroke="#E7CFA0" stroke-width="${w * 0.04}" fill="none"/>`;
  return `<path d="M${x} ${y - h * 0.55} C${x + w * 0.08} ${y - h * 0.38} ${x + w * 0.52} ${y - h * 0.1} ${x + w * 0.5} ${y + h * 0.2} C${x + w * 0.48} ${y + h * 0.42} ${x + w * 0.25} ${y + h * 0.45} ${x} ${y + h * 0.45} C${x - w * 0.25} ${y + h * 0.45} ${x - w * 0.48} ${y + h * 0.42} ${x - w * 0.5} ${y + h * 0.2} C${x - w * 0.52} ${y - h * 0.1} ${x - w * 0.08} ${y - h * 0.38} ${x} ${y - h * 0.55}Z" fill="url(#modak)"/>${ridges}
  <ellipse cx="${x - w * 0.18}" cy="${y - h * 0.05}" rx="${w * 0.07}" ry="${h * 0.16}" fill="#FFFFFF" opacity="0.5"/>`;
}

function snowflake(x, y, r, op) {
  let arms = '';
  for (let i = 0; i < 6; i++) {
    arms += `<g transform="rotate(${i * 60})"><line x1="0" y1="0" x2="0" y2="${-r}" /><line x1="0" y1="${-r * 0.55}" x2="${r * 0.25}" y2="${-r * 0.78}"/><line x1="0" y1="${-r * 0.55}" x2="${-r * 0.25}" y2="${-r * 0.78}"/></g>`;
  }
  return `<g transform="translate(${f(x)} ${f(y)})" stroke="#FFFFFF" stroke-width="${f(r * 0.14)}" stroke-linecap="round" opacity="${op}">${arms}</g>`;
}

function pine(x, y, h) {
  const w = h * 0.62;
  return `<path d="M${x} ${y - h} L${x + w * 0.32} ${y - h * 0.62} H${x + w * 0.16} L${x + w * 0.42} ${y - h * 0.3} H${x + w * 0.22} L${x + w / 2} ${y} H${x - w / 2} L${x - w * 0.22} ${y - h * 0.3} H${x - w * 0.42} L${x - w * 0.16} ${y - h * 0.62} H${x - w * 0.32} Z" fill="#0B5A33"/>
  <path d="M${x} ${y - h} L${x + w * 0.32} ${y - h * 0.62} H${x} Z M${x} ${y - h * 0.62} L${x + w * 0.42} ${y - h * 0.3} H${x} Z M${x} ${y - h * 0.3} L${x + w / 2} ${y} H${x} Z" fill="#083F24" opacity="0.6"/>
  <path d="M${x - w * 0.3} ${y - h * 0.62} Q${x} ${y - h * 0.56} ${x + w * 0.3} ${y - h * 0.62} M${x - w * 0.4} ${y - h * 0.3} Q${x} ${y - h * 0.24} ${x + w * 0.4} ${y - h * 0.3}" stroke="#FFFFFF" stroke-width="${h * 0.035}" fill="none" stroke-linecap="round" opacity="0.85"/>`;
}

const DEFS = `
  <filter id="drop" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#000" flood-opacity="0.35"/></filter>
  <filter id="dropSoft" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#000" flood-opacity="0.22"/></filter>
  <filter id="blur20" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="20"/></filter>
  <filter id="blur40" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="40"/></filter>
  <filter id="blur70" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="70"/></filter>
  <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF1B8"/><stop offset="0.45" stop-color="#FFC93C"/><stop offset="1" stop-color="#E08A12"/></linearGradient>
  <linearGradient id="flame" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE36B"/><stop offset="1" stop-color="#FF8A1F"/></linearGradient>
  <linearGradient id="clay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E5622A"/><stop offset="1" stop-color="#9C3510"/></linearGradient>
  <linearGradient id="modak" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFDF5"/><stop offset="1" stop-color="#F0DDB4"/></linearGradient>
  <linearGradient id="brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD66B"/><stop offset="1" stop-color="#B9801A"/></linearGradient>`;

// ─── Designs ────────────────────────────────────────────────────────────────
// bg: Android adaptive background colour. back: full-bleed background art.
// content: everything else, scaled down for Android's safe zone.
const DESIGNS = {
  newyear: () => ({
    bg: '#120C2C',
    back: `<radialGradient id="bgNY" cx="0.5" cy="0.38" r="0.75"><stop offset="0" stop-color="#3A2A7A"/><stop offset="0.55" stop-color="#1C1245"/><stop offset="1" stop-color="#0B0720"/></radialGradient>
      <rect width="1024" height="1024" fill="url(#bgNY)"/>`,
    content: [
      firework(205, 215, 140, BRAND.m, '#FF8CC6', 20, 3),
      firework(825, 190, 120, '#FFC93C', '#FFF1B8', 18, 5),
      firework(870, 545, 70, '#5BC0FF', '#FFFFFF', 14, 9),
      firework(150, 560, 62, BRAND.l, '#FFFFFF', 12, 13),
      scatter(7, 26, [60, 600, 964, 990], [[220, 640, 804, 940]], (x, y, r) => {
        const cols = [BRAND.m, BRAND.l, '#FFC93C', '#5BC0FF', BRAND.o];
        const s = 12 + r() * 14;
        return `<rect x="${f(x)}" y="${f(y)}" width="${f(s)}" height="${f(s * 0.6)}" fill="${cols[Math.floor(r() * cols.length)]}" transform="rotate(${Math.floor(r() * 180)} ${f(x)} ${f(y)})"/>`;
      }),
      logo(512, 395, 0.6, {}, { glow: '#8C7BFF' }),
      `<g filter="url(#drop)">${text(512, 862, '2027', { size: 232, fill: 'url(#gold)', spacing: 6 })}</g>`,
      `<rect x="402" y="884" width="220" height="10" rx="5" fill="#FFC93C" opacity="0.85"/>`,
      spark(705, 690, 26, '#FFF1B8'), spark(300, 655, 18, '#FFFFFF'), spark(560, 140, 16, '#FFFFFF', 0.8),
    ].join(''),
  }),

  sankranti: () => ({
    bg: '#55A9F2',
    back: `<linearGradient id="bgSK" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2E86E6"/><stop offset="0.55" stop-color="#8FCBFF"/><stop offset="1" stop-color="#FFD7A1"/></linearGradient>
      <rect width="1024" height="1024" fill="url(#bgSK)"/>
      <g filter="url(#blur70)"><circle cx="512" cy="820" r="300" fill="#FFB547" opacity="0.75"/></g>
      <circle cx="512" cy="880" r="190" fill="#FFC75A"/><circle cx="512" cy="880" r="150" fill="#FFD978"/>
      <path d="M0 930 Q256 880 512 930 T1024 930 V1024 H0Z" fill="#F7A24A" opacity="0.55"/>
      <g fill="#FFFFFF" opacity="0.75"><ellipse cx="180" cy="610" rx="120" ry="26"/><ellipse cx="250" cy="590" rx="70" ry="30"/><ellipse cx="860" cy="660" rx="110" ry="22"/><ellipse cx="800" cy="642" rx="60" ry="26"/></g>`,
    content: [
      `<path d="M752 318 C690 430 640 470 600 560" stroke="#FFFFFF" stroke-width="4" fill="none" opacity="0.95"/>`,
      `<path d="M300 300 C330 420 380 470 430 545" stroke="#FFFFFF" stroke-width="4" fill="none" opacity="0.95"/>`,
      `<path d="M545 175 C560 300 540 380 515 470" stroke="#FFFFFF" stroke-width="3" fill="none" opacity="0.85"/>`,
      kite(760, 200, 190, BRAND.m, '#FF6FB4', 12),
      kite(285, 200, 160, BRAND.b, '#7F92F0', -14),
      kite(540, 115, 110, BRAND.o, '#FFB03A', 4),
      logo(512, 690, 0.5, { w1: '#1B2A5C', w2: '#1B2A5C', w3: '#1B2A5C', w4: '#1B2A5C' }),
    ].join(''),
  }),

  republicday: () => {
    const s = 0.62, cx = 512, cy = 420, c = cell(cx, cy, s, 4, 4);
    return {
      bg: '#0C1C45',
      back: `<radialGradient id="bgRD" cx="0.5" cy="0.4" r="0.75"><stop offset="0" stop-color="#1D3778"/><stop offset="1" stop-color="#081430"/></radialGradient>
        <rect width="1024" height="1024" fill="url(#bgRD)"/>
        <g opacity="0.07">${chakra(512, 420, 400, '#FFFFFF', 0.05)}</g>`,
      content: [
        firework(175, 190, 95, '#FF9933', '#FFC27A', 16, 21),
        firework(850, 190, 95, '#1FAE3A', '#8BE29B', 16, 22),
        logo(cx, cy, s, { m: '#FF9933', w1: '#FF9933', b: '#FFFFFF', w2: '#FFFFFF', o: '#FFFFFF', w3: '#FFFFFF', w4: '#138808', l: '#138808' }),
        chakra(c.x + c.u, c.y + c.u, c.u * 0.8, '#0C1C45'),
        `<g filter="url(#drop)">${text(512, 870, '26 JAN', { size: 150, fill: '#FFFFFF', spacing: 4 })}</g>`,
        `<rect x="332" y="900" width="120" height="14" fill="#FF9933"/><rect x="452" y="900" width="120" height="14" fill="#FFFFFF"/><rect x="572" y="900" width="120" height="14" fill="#138808"/>`,
      ].join(''),
    };
  },

  holi: () => {
    const clouds = [[140, 160, '#FF3D9A', 210], [880, 170, '#FFC400', 200], [130, 880, '#22C55E', 210], [890, 870, '#3B82F6', 210], [512, 40, '#A855F7', 150], [512, 1000, '#FF7A1A', 150]];
    return {
      bg: '#FFF8F0',
      back: `<rect width="1024" height="1024" fill="#FFF8F0"/>
        <g filter="url(#blur70)">${clouds.map(([x, y, c, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="0.8"/>`).join('')}</g>`,
      content: [
        ...clouds.map(([x, y, c, r], i) => scatter(40 + i * 17, 60, [x - r * 1.3, y - r * 1.3, x + r * 1.3, y + r * 1.3], null, (px, py, rr) => {
          const d = Math.hypot(px - x, py - y); if (d > r * 1.3) return '';
          return `<circle cx="${f(px)}" cy="${f(py)}" r="${f(3 + rr() * 9 * (1 - d / (r * 1.4)))}" fill="${c}" opacity="${f(0.5 + rr() * 0.5)}"/>`;
        })),
        `<g filter="url(#blur20)" opacity="0.6"><circle cx="512" cy="512" r="250" fill="#FFFFFF"/></g>`,
        logo(512, 512, 0.68, { w1: '#2C2C2C', w2: '#2C2C2C', w3: '#2C2C2C', w4: '#2C2C2C' }, { shadow: false }),
        `<circle cx="745" cy="300" r="20" fill="#FF3D9A"/><circle cx="778" cy="268" r="9" fill="#FF3D9A"/><circle cx="280" cy="740" r="18" fill="#22C55E"/><circle cx="250" cy="772" r="8" fill="#22C55E"/>`,
      ].join(''),
    };
  },

  ugadi: () => {
    let toran = `<path d="M-10 92 Q512 200 1034 92" stroke="#C7262E" stroke-width="12" fill="none"/>
      <path d="M-10 92 Q512 200 1034 92" stroke="#FFC93C" stroke-width="4" fill="none" stroke-dasharray="14 12"/>`;
    const n = 11;
    for (let i = 0; i < n; i++) {
      const x = 46 + i * (932 / (n - 1)); const t = (x + 10) / 1044; const y = 92 + 4 * 54 * t * (1 - t);
      if (i % 2) toran += marigold(x, y + 26, 30);
      else toran += leaf(x, y + 4, 170, 0) ;
    }
    return {
      bg: '#1E1A10',
      back: `<radialGradient id="bgUG" cx="0.5" cy="0.6" r="0.75"><stop offset="0" stop-color="#3D3015"/><stop offset="1" stop-color="#15110A"/></radialGradient>
        <rect width="1024" height="1024" fill="url(#bgUG)"/>`,
      content: [
        toran,
        logo(512, 590, 0.66, {}, { glow: '#FFB547' }),
      ].join(''),
    };
  },

  eid: () => {
    const mosque = `<path d="M0 1024 V880 H120 V830 Q160 770 200 830 V880 H330 V790 Q330 700 420 660 Q512 610 604 660 Q694 700 694 790 V880 H824 V830 Q864 770 904 830 V880 H1024 V1024Z" fill="#05282A"/>
      <rect x="250" y="700" width="34" height="200" fill="#05282A"/><path d="M250 700 L267 650 L284 700Z" fill="#05282A"/>
      <rect x="740" y="700" width="34" height="200" fill="#05282A"/><path d="M740 700 L757 650 L774 700Z" fill="#05282A"/>
      <path d="M512 612 V578" stroke="#E8C66A" stroke-width="5"/><path d="M512 556 a14 14 0 1 0 10 24 a11 11 0 1 1 -10 -24z" fill="#E8C66A"/>
      ${[[440, 800], [512, 790], [584, 800]].map(([x, y]) => `<path d="M${x - 16} ${y + 50} V${y} Q${x} ${y - 30} ${x + 16} ${y} V${y + 50}Z" fill="#FFD36B" opacity="0.85"/>`).join('')}`;
    return {
      bg: '#0B3D40',
      back: `<linearGradient id="bgEID" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0A2F33"/><stop offset="1" stop-color="#11625F"/></linearGradient>
        <rect width="1024" height="1024" fill="url(#bgEID)"/>`,
      content: [
        `<g filter="url(#blur40)"><circle cx="790" cy="220" r="150" fill="#FFD36B" opacity="0.45"/></g>`,
        `<path d="M790 80 a140 140 0 1 0 120 220 a118 118 0 1 1 -120 -220z" fill="url(#gold)"/>`,
        spark(640, 120, 26, '#FFE7A3'), spark(900, 400, 18, '#FFE7A3'), spark(120, 380, 16, '#FFFFFF', 0.8), spark(560, 260, 12, '#FFFFFF', 0.7),
        lantern(160, 270, 90, 270), lantern(300, 190, 64, 190),
        logo(480, 400, 0.5),
        mosque,
      ].join(''),
    };
  },

  independenceday: () => ({
    bg: '#FBF7EF',
    back: `<rect width="1024" height="1024" fill="#FBF7EF"/>
      <linearGradient id="saff" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FF8A1F"/><stop offset="1" stop-color="#FFB15A"/></linearGradient>
      <linearGradient id="grn" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0E7A2A"/><stop offset="1" stop-color="#22A447"/></linearGradient>
      <path d="M0 0 H1024 V170 Q768 260 512 190 T0 200Z" fill="url(#saff)"/>
      <path d="M0 230 Q256 220 512 230 T1024 210 V200 Q768 290 512 220 T0 230Z" fill="#FF9933" opacity="0.35"/>
      <path d="M0 1024 H1024 V840 Q768 760 512 830 T0 820Z" fill="url(#grn)"/>
      <path d="M0 790 Q256 800 512 800 T1024 810 V820 Q768 740 512 810 T0 790Z" fill="#138808" opacity="0.3"/>`,
    content: [
      logo(512, 440, 0.5, { m: '#FF9933', w1: '#0B1E7A', b: '#0B1E7A', w2: '#0B1E7A', o: '#0B1E7A', w3: '#0B1E7A', w4: '#0B1E7A', l: '#138808' }, { shadow: false }),
      text(512, 740, '15 AUG', { size: 136, fill: '#0B1E7A', spacing: 4 }),
    ].join(''),
  }),

  ganeshchaturthi: () => {
    let garland = '';
    const swag = (x1, x2, sag, n) => {
      garland += `<path d="M${x1} 40 Q${(x1 + x2) / 2} ${40 + sag * 2} ${x2} 40" stroke="#1F8A35" stroke-width="5" fill="none"/>`;
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = x1 + (x2 - x1) * t, y = 40 + sag * 4 * t * (1 - t);
        garland += marigold(x, y, 30, i % 2 ? '#FF7A00' : '#FFB000', i % 2 ? '#FFB000' : '#FFE066');
      }
    };
    swag(-20, 512, 120, 8); swag(512, 1044, 120, 8);
    garland += [10, 512, 1014].map((x) => `<path d="M${x} 50 V150" stroke="#FFB000" stroke-width="6"/>${marigold(x, 165, 22, '#FF7A00', '#FFB000')}`).join('');
    return {
      bg: '#B32A18',
      back: `<radialGradient id="bgGC" cx="0.5" cy="0.55" r="0.75"><stop offset="0" stop-color="#E9562E"/><stop offset="0.6" stop-color="#B3301C"/><stop offset="1" stop-color="#7A170D"/></radialGradient>
        <rect width="1024" height="1024" fill="url(#bgGC)"/>
        <g opacity="0.08" fill="#FFE066">${[...Array(16)].map((_, i) => `<path d="M512 470 L${512 + 900 * Math.cos(i * Math.PI / 8 - 0.06)} ${470 + 900 * Math.sin(i * Math.PI / 8 - 0.06)} L${512 + 900 * Math.cos(i * Math.PI / 8 + 0.06)} ${470 + 900 * Math.sin(i * Math.PI / 8 + 0.06)}Z"/>`).join('')}</g>`,
      content: [
        garland,
        logo(512, 470, 0.5, { w1: '#FFE066', w4: '#FFE066' }, { glow: '#FFD36B' }),
        `<ellipse cx="512" cy="905" rx="330" ry="52" fill="#7A4A0A" opacity="0.5"/>`,
        `<ellipse cx="512" cy="890" rx="320" ry="50" fill="url(#brass)"/><ellipse cx="512" cy="880" rx="270" ry="34" fill="#E8B23A"/>`,
        modak(360, 815, 120), modak(664, 815, 120), modak(512, 790, 150),
      ].join(''),
    };
  },

  dussehra: () => {
    // Bathukamma: rounded flower tiers, widest at the bottom, with the Gauramma on top.
    const tiers = [['#E5177F', '#FF5FAE'], ['#FFC21A', '#FFE066'], ['#8E44AD', '#B97FD6'], ['#FF7A00', '#FFB15A'], ['#22A447', '#6FD68A'], ['#E5177F', '#FF5FAE'], ['#FFC21A', '#FFE066']];
    const cx = 512, base = 905; let tower = '';
    const th = 62;
    tiers.forEach(([a, b], i) => {
      const w = 470 - i * 58, y = base - (i + 1) * th;
      tower += `<rect x="${cx - w / 2}" y="${y}" width="${w}" height="${th + 6}" rx="${th / 2}" fill="${a}"/>`;
      tower += scatter(100 + i, Math.round(w / 22), [cx - w / 2 + 16, y + 10, cx + w / 2 - 16, y + th - 6], null, (x, yy, r) => `<circle cx="${f(x)}" cy="${f(yy)}" r="${f(5 + r() * 6)}" fill="${b}" opacity="0.9"/>`);
    });
    const top = base - tiers.length * th;
    tower += `<path d="M${cx - 40} ${top + 8} Q${cx} ${top - 90} ${cx + 40} ${top + 8}Z" fill="#FFD23F"/><circle cx="${cx}" cy="${top - 40}" r="14" fill="#FF7A00"/>`;
    tower += `<ellipse cx="${cx}" cy="${base + 18}" rx="290" ry="34" fill="url(#brass)"/>`;
    return {
      bg: '#341048',
      back: `<radialGradient id="bgDS" cx="0.5" cy="0.6" r="0.75"><stop offset="0" stop-color="#5B1F7A"/><stop offset="1" stop-color="#220833"/></radialGradient>
        <rect width="1024" height="1024" fill="url(#bgDS)"/>`,
      content: [
        `<g filter="url(#blur70)"><ellipse cx="512" cy="700" rx="330" ry="230" fill="#FF5FAE" opacity="0.35"/></g>`,
        logo(512, 230, 0.4, { w1: '#FFC93C', w4: '#FFC93C' }),
        tower,
        spark(140, 220, 30, '#FFC93C'), spark(890, 250, 26, '#FFC93C'), spark(110, 620, 16, '#FFFFFF', 0.8), spark(920, 640, 18, '#FFFFFF', 0.8),
      ].join(''),
    };
  },

  diwali: () => ({
    bg: '#1C0A2A',
    back: `<radialGradient id="bgDW" cx="0.5" cy="0.9" r="0.85"><stop offset="0" stop-color="#7A2E2A"/><stop offset="0.45" stop-color="#3A1240"/><stop offset="1" stop-color="#14061F"/></radialGradient>
      <rect width="1024" height="1024" fill="url(#bgDW)"/>
      <g filter="url(#blur20)">${scatter(51, 16, [40, 40, 984, 600], [[250, 120, 774, 560]], (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(10 + r() * 18)}" fill="#FFC857" opacity="${f(0.25 + r() * 0.35)}"/>`)}</g>`,
    content: [
      // rangoli arc behind the diyas
      `<g opacity="0.9">${[...Array(13)].map((_, i) => { const a = Math.PI + (i / 12) * Math.PI; return `<circle cx="${f(512 + 400 * Math.cos(a))}" cy="${f(930 + 230 * Math.sin(a))}" r="14" fill="${[BRAND.m, '#FFC93C', BRAND.o, BRAND.l][i % 4]}"/>`; }).join('')}</g>`,
      logo(512, 330, 0.56, { w1: '#FFE7A3', w4: '#FFE7A3' }, { glow: '#FFB43A' }),
      diya(270, 905, 200, 1), diya(754, 905, 200, 2), diya(512, 890, 260, 3),
      spark(130, 150, 34, '#FFD23F'), spark(890, 130, 28, '#FFD23F'), spark(905, 520, 18, '#FFFFFF'), spark(120, 520, 16, '#FFFFFF'),
    ].join(''),
  }),

  christmas: () => {
    const s = 0.6, cx = 512, cy = 520, c = cell(cx, cy, s, 6, 0);
    const hx = c.x, hy = c.y, u = c.u; // top-left of the top-right white square (2u x 2u)
    const hat = `<g filter="url(#dropSoft)">
      <path d="M${hx - u * 0.05} ${hy + u * 0.12} C${hx + u * 0.3} ${hy - u * 1.5} ${hx + u * 1.7} ${hy - u * 2.3} ${hx + u * 3.0} ${hy - u * 1.15} C${hx + u * 2.25} ${hy - u * 1.25} ${hx + u * 2.05} ${hy - u * 0.6} ${hx + u * 2.1} ${hy + u * 0.12}Z" fill="#E0262B"/>
      <path d="M${hx + u * 1.0} ${hy - u * 1.35} C${hx + u * 1.7} ${hy - u * 2.0} ${hx + u * 2.4} ${hy - u * 1.8} ${hx + u * 3.0} ${hy - u * 1.15} C${hx + u * 2.3} ${hy - u * 1.3} ${hx + u * 2.0} ${hy - u * 0.9} ${hx + u * 2.05} ${hy - u * 0.2}Z" fill="#A9161B" opacity="0.6"/>
      <rect x="${hx - u * 0.3}" y="${hy - u * 0.14}" width="${u * 2.6}" height="${u * 0.6}" rx="${u * 0.3}" fill="#FFFFFF"/>
      <circle cx="${hx + u * 3.05}" cy="${hy - u * 1.1}" r="${u * 0.38}" fill="#FFFFFF"/></g>`;
    return {
      bg: '#0D4A2D',
      back: `<linearGradient id="bgCH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#082F1D"/><stop offset="1" stop-color="#157046"/></linearGradient>
        <rect width="1024" height="1024" fill="url(#bgCH)"/>`,
      content: [
        scatter(11, 22, [40, 40, 984, 800], [[250, 200, 790, 760]], (x, y, r) => snowflake(x, y, 10 + r() * 16, f(0.5 + r() * 0.5))),
        scatter(12, 40, [20, 20, 1004, 820], [[240, 190, 800, 770]], (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(3 + r() * 5)}" fill="#FFFFFF" opacity="${f(0.4 + r() * 0.6)}"/>`),
        `<path d="M0 880 Q260 800 520 870 T1024 850 V1024 H0Z" fill="#EAF4FF"/><path d="M0 930 Q300 880 600 930 T1024 920 V1024 H0Z" fill="#FFFFFF"/>`,
        pine(150, 890, 230), pine(880, 880, 260),
        spark(880, 560, 20, '#FFE066'), spark(140, 600, 16, '#FFE066'),
        logo(cx, cy, s), hat,
      ].join(''),
    };
  },
};

function svg(design, mode) {
  const d = DESIGNS[design]();
  const k = mode === 'android' ? ANDROID_SCALE : 1;
  const t = (1 - k) * 512;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
    <defs>${DEFS}</defs>
    <rect width="1024" height="1024" fill="${d.bg}"/>
    <g transform="translate(${t} ${t}) scale(${k})">${d.back}${d.content}</g></svg>`;
}

const page = (body) => `<!doctype html><html><head><style>
  @font-face { font-family: Rubik; font-weight: 900; src: url(file://${FONTS}/rubik/900Black/Rubik_900Black.ttf); }
  @font-face { font-family: Poppins; font-weight: 800; src: url(file://${FONTS}/poppins/800ExtraBold/Poppins_800ExtraBold.ttf); }
  html, body { margin: 0; background: #000; }
</style></head><body>${body}</body></html>`;

fs.mkdirSync(OUT, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'icons-'));
const only = process.argv.slice(2);
const keys = only.length ? only : Object.keys(DESIGNS);
for (const key of keys) {
  for (const mode of ['ios', 'android']) {
    const html = path.join(tmp, `${key}-${mode}.html`);
    fs.writeFileSync(html, page(svg(key, mode)));
    const png = path.join(OUT, `${key}-${mode}.png`);
    execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
      '--force-device-scale-factor=1', '--window-size=1024,1024', '--virtual-time-budget=3000', `--screenshot=${png}`, `file://${html}`], { stdio: 'ignore' });
  }
  console.log('rendered', key);
}
fs.rmSync(tmp, { recursive: true, force: true });
const bgs = Object.fromEntries(Object.keys(DESIGNS).map((k) => [k, DESIGNS[k]().bg]));
fs.writeFileSync(path.join(OUT, 'backgrounds.json'), JSON.stringify(bgs, null, 2) + '\n');

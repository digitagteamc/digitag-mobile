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
const ANDROID_SCALE = 0.62; // adaptive icons show the middle 2/3, masked to the launcher's shape

const BRAND = { bg: '#2C2C2C', m: '#E51382', w: '#FFFFFF', b: '#4C62C7', o: '#F05312', l: '#CEDF1E' };

// The DigiTag "X": [gridX, gridY, size, colourKey] on an 8x8 grid.
const LOGO = [
  [0, 0, 2, 'm'], [6, 0, 2, 'w1'], [2, 2, 2, 'b'], [5, 2, 1, 'w2'],
  [4, 4, 2, 'o'], [2, 5, 1, 'w3'], [0, 6, 2, 'w4'], [6, 6, 2, 'l'],
];
const BASE_COLOURS = { m: BRAND.m, w1: BRAND.w, b: BRAND.b, w2: BRAND.w, o: BRAND.o, w3: BRAND.w, w4: BRAND.w, l: BRAND.l };

const rect = (x, y, w, h, fill, extra = '') => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${fill}" ${extra}/>`;

/** Logo centred at (cx, cy); 612 px wide at scale 1, like the real icon. */
function logo(cx, cy, s, colours = {}) {
  const u = 76.5 * s;
  const x0 = cx - 4 * u, y0 = cy - 4 * u;
  const c = { ...BASE_COLOURS, ...colours };
  return LOGO.map(([gx, gy, n, k]) => rect(x0 + gx * u, y0 + gy * u, n * u, n * u, c[k])).join('');
}
/** Corner of a logo grid cell, to hang decorations on the logo. */
const cell = (cx, cy, s, gx, gy) => ({ x: cx - 4 * 76.5 * s + gx * 76.5 * s, y: cy - 4 * 76.5 * s + gy * 76.5 * s, u: 76.5 * s });

const spark = (x, y, r, fill) => `<path transform="translate(${x} ${y}) scale(${r / 20})" d="M0 -20 C2 -6 6 -2 20 0 C6 2 2 6 0 20 C-2 6 -6 2 -20 0 C-6 -2 -2 -6 0 -20Z" fill="${fill}"/>`;

// Deterministic scatter, so re-renders give the same picture.
function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
function scatter(seed, n, box, avoid, make) {
  const r = rng(seed); const out = []; let tries = 0;
  while (out.length < n && tries++ < 4000) {
    const x = box[0] + r() * (box[2] - box[0]), y = box[1] + r() * (box[3] - box[1]);
    if (avoid && x > avoid[0] && x < avoid[2] && y > avoid[1] && y < avoid[3]) continue;
    out.push(make(x, y, r));
  }
  return out.join('');
}

const kite = (x, y, size, fill, line) => {
  const h = size / 2;
  return `<g transform="translate(${x} ${y}) rotate(45)">${rect(-h, -h, size, size, fill)}
    <line x1="${-h}" y1="${-h}" x2="${h}" y2="${h}" stroke="${line}" stroke-width="${size * 0.05}"/>
    <line x1="${h}" y1="${-h}" x2="${-h}" y2="${h}" stroke="${line}" stroke-width="${size * 0.05}"/></g>
    <path d="M${x} ${y + h * 1.41} l${-size * 0.16} ${size * 0.22} h${size * 0.32}z" fill="${fill}"/>`;
};
const leaf = (x, y, len, fill) => `<path d="M${x} ${y} C${x + len * 0.42} ${y + len * 0.3} ${x + len * 0.22} ${y + len * 0.8} ${x} ${y + len} C${x - len * 0.22} ${y + len * 0.8} ${x - len * 0.42} ${y + len * 0.3} ${x} ${y}Z" fill="${fill}"/><line x1="${x}" y1="${y + len * 0.1}" x2="${x}" y2="${y + len * 0.85}" stroke="#1E6B2E" stroke-width="${len * 0.05}"/>`;
const marigold = (x, y, r, a = '#FF9F1C', b = '#FFC93C') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${a}"/><circle cx="${x}" cy="${y}" r="${r * 0.62}" fill="${b}"/><circle cx="${x}" cy="${y}" r="${r * 0.22}" fill="${a}"/>`;
const diya = (x, y, w) => `
  <ellipse cx="${x}" cy="${y - w * 0.62}" rx="${w * 0.34}" ry="${w * 0.34}" fill="#FFB347" opacity="0.28"/>
  <path d="M${x} ${y - w * 0.9} C${x + w * 0.16} ${y - w * 0.62} ${x + w * 0.12} ${y - w * 0.42} ${x} ${y - w * 0.38} C${x - w * 0.12} ${y - w * 0.42} ${x - w * 0.16} ${y - w * 0.62} ${x} ${y - w * 0.9}Z" fill="#FFD23F"/>
  <path d="M${x} ${y - w * 0.74} C${x + w * 0.07} ${y - w * 0.6} ${x + w * 0.05} ${y - w * 0.46} ${x} ${y - w * 0.44} C${x - w * 0.05} ${y - w * 0.46} ${x - w * 0.07} ${y - w * 0.6} ${x} ${y - w * 0.74}Z" fill="#FFF4C2"/>
  <path d="M${x - w / 2} ${y - w * 0.36} H${x + w / 2} C${x + w * 0.44} ${y - w * 0.02} ${x + w * 0.2} ${y + w * 0.08} ${x} ${y + w * 0.08} C${x - w * 0.2} ${y + w * 0.08} ${x - w * 0.44} ${y - w * 0.02} ${x - w / 2} ${y - w * 0.36}Z" fill="#E8561A"/>
  <path d="M${x - w / 2} ${y - w * 0.36} H${x + w / 2}" stroke="#FFC93C" stroke-width="${w * 0.07}" stroke-linecap="round"/>`;
const chakra = (x, y, r, col) => {
  let spokes = '';
  for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12; spokes += `<line x1="${x}" y1="${y}" x2="${x + r * Math.cos(a)}" y2="${y + r * Math.sin(a)}" stroke="${col}" stroke-width="${r * 0.06}"/>`; }
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${col}" stroke-width="${r * 0.14}"/>${spokes}<circle cx="${x}" cy="${y}" r="${r * 0.16}" fill="${col}"/>`;
};

// Each design: background (full bleed) + content (scaled for Android).
const DESIGNS = {
  newyear: () => ({
    bg: '#17112B',
    bgArt: `<radialGradient id="g" cx="0.5" cy="0.45" r="0.6"><stop offset="0" stop-color="#3B2A6E"/><stop offset="1" stop-color="#17112B"/></radialGradient><rect width="1024" height="1024" fill="url(#g)"/>`,
    content: [
      scatter(7, 46, [70, 70, 954, 954], [250, 250, 774, 774], (x, y, r) => {
        const cols = [BRAND.m, BRAND.l, '#FFC93C', '#5BC0FF', BRAND.o, '#FFFFFF'];
        const s = 16 + r() * 18;
        return rect(x, y, s, s, cols[Math.floor(r() * cols.length)], `transform="rotate(${Math.floor(r() * 90)} ${x} ${y})"`);
      }),
      logo(512, 512, 0.78, { w1: '#FFC93C', w4: '#FFC93C' }),
      spark(805, 205, 62, '#FFE08A'), spark(214, 820, 46, '#FFE08A'), spark(860, 690, 30, '#FFFFFF'), spark(170, 300, 28, '#FFFFFF'),
    ].join(''),
  }),

  sankranti: () => ({
    bg: '#5BB8FF',
    bgArt: `<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3FA2F7"/><stop offset="1" stop-color="#A9DEFF"/></linearGradient><rect width="1024" height="1024" fill="url(#g)"/>`,
    content: [
      `<circle cx="210" cy="200" r="88" fill="#FFD54A" opacity="0.95"/>`,
      `<path d="M760 335 C700 470 560 470 470 560" stroke="#FFFFFF" stroke-width="5" fill="none" opacity="0.9"/>`,
      `<path d="M590 225 C560 360 470 420 400 520" stroke="#FFFFFF" stroke-width="4" fill="none" opacity="0.8"/>`,
      kite(760, 215, 170, BRAND.m, '#FFFFFF'), kite(590, 150, 104, BRAND.o, '#FFFFFF'),
      logo(400, 640, 0.6, { w1: '#FFFFFF' }),
    ].join(''),
  }),

  republicday: () => {
    const s = 0.84, c = cell(512, 512, s, 4, 4);
    return {
      bg: '#0D1B3E',
      content: [
        logo(512, 512, s, { m: '#FF9933', w1: '#FF9933', b: '#FFFFFF', w2: '#FFFFFF', o: '#FFFFFF', w3: '#FFFFFF', w4: '#138808', l: '#138808' }),
        chakra(c.x + c.u, c.y + c.u, c.u * 0.78, '#0D1B3E'),
        spark(840, 520, 26, '#FFFFFF'), spark(180, 512, 22, '#FFFFFF'),
      ].join(''),
    };
  },

  holi: () => ({
    bg: '#FFF6EC',
    content: [
      ...[[180, 190, '#FF3D9A', 1], [850, 200, '#FFC400', 2], [175, 845, '#2ECC71', 3], [845, 835, '#4C8DFF', 4], [512, 110, '#9B51E0', 5]].map(([x, y, col, seed]) =>
        scatter(seed * 31, 24, [x - 140, y - 140, x + 140, y + 140], null, (px, py, r) => {
          const d = Math.hypot(px - x, py - y); if (d > 140) return '';
          const sz = 44 - d * 0.24 + r() * 10;
          return rect(px - sz / 2, py - sz / 2, sz, sz, col, `opacity="${(0.95 - d / 220).toFixed(2)}"`);
        })),
      logo(512, 520, 0.74, { w1: '#9B51E0', w2: '#FFC400', w3: '#2ECC71', w4: '#4C8DFF' }),
    ].join(''),
  }),

  ugadi: () => {
    let toran = `<path d="M40 110 Q512 190 984 110" stroke="#C98A2B" stroke-width="10" fill="none"/>`;
    for (let i = 0; i < 9; i++) {
      const x = 92 + i * 105, y = 110 + 80 * (1 - Math.pow((x - 512) / 472, 2));
      toran += i % 2 ? marigold(x, y + 8, 30) : leaf(x, y, 150, i % 4 ? '#3DAA4F' : '#2E9444');
    }
    return { bg: BRAND.bg, content: toran + logo(512, 610, 0.68) };
  },

  eid: () => ({
    bg: '#0B3B3C',
    bgArt: `<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0F5257"/><stop offset="1" stop-color="#082A2C"/></linearGradient><rect width="1024" height="1024" fill="url(#g)"/>`,
    content: [
      `<circle cx="790" cy="230" r="150" fill="#FFD36B"/><circle cx="850" cy="185" r="135" fill="#0D4649"/>`,
      spark(620, 140, 34, '#FFE7A3'), spark(905, 420, 24, '#FFE7A3'), spark(150, 200, 20, '#FFE7A3'), spark(240, 120, 14, '#FFFFFF'),
      logo(450, 600, 0.66, { w1: '#FFD36B', w4: '#FFD36B' }),
    ].join(''),
  }),

  independenceday: () => ({
    bg: '#FFFFFF',
    bgArt: `${rect(0, 0, 1024, 342, '#FF9933')}${rect(0, 342, 1024, 340, '#FFFFFF')}${rect(0, 682, 1024, 342, '#138808')}`,
    content: [
      logo(512, 512, 0.84, { m: '#0B1E5B', w1: '#0B1E5B', b: '#0B1E5B', w2: '#0B1E5B', o: '#0B1E5B', w3: '#0B1E5B', w4: '#0B1E5B', l: '#0B1E5B' }),
    ].join(''),
  }),

  ganeshchaturthi: () => {
    let garland = '';
    const swag = (x1, x2, sag, n) => {
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = x1 + (x2 - x1) * t, y = 70 + sag * 4 * t * (1 - t);
        garland += marigold(x, y, 34, i % 2 ? '#FF7A00' : '#FFB000', i % 2 ? '#FFB000' : '#FFE066');
      }
    };
    swag(40, 512, 150, 7); swag(512, 984, 150, 7);
    return {
      bg: '#B52A1C',
      bgArt: `<radialGradient id="g" cx="0.5" cy="0.6" r="0.7"><stop offset="0" stop-color="#D9452B"/><stop offset="1" stop-color="#8A1C12"/></radialGradient><rect width="1024" height="1024" fill="url(#g)"/>`,
      content: garland + logo(512, 610, 0.68, { m: '#FFD23F', l: '#FFD23F', b: '#FFFFFF' }) + `<path d="M512 230 v40" stroke="#FFB000" stroke-width="0"/>`,
    };
  },

  dussehra: () => {
    // Bathukamma-style flower tower in pixel rows.
    const rows = ['#E5177F', '#FFC93C', '#8E44AD', '#FF7A00', '#2ECC71', '#E5177F', '#FFC93C', '#8E44AD'];
    let tower = ''; const p = 30, baseY = 900, cx = 735;
    rows.forEach((col, i) => {
      const n = 9 - i; const w = n * p; const y = baseY - (i + 1) * p * 1.15;
      for (let k = 0; k < n; k++) tower += rect(cx - w / 2 + k * p + 2, y, p - 4, p * 1.15 - 4, col);
    });
    tower += `<circle cx="${cx}" cy="${baseY - rows.length * p * 1.15 - 24}" r="24" fill="#FFE066"/>`;
    tower += rect(cx - 170, baseY + 4, 340, 22, '#C98A2B');
    return { bg: '#3B1452', content: logo(345, 380, 0.6, { w1: '#FFC93C' }) + tower + spark(860, 190, 34, '#FFC93C') + spark(160, 820, 26, '#FFC93C') };
  },

  diwali: () => ({
    bg: '#1A0F2E',
    bgArt: `<radialGradient id="g" cx="0.5" cy="0.85" r="0.75"><stop offset="0" stop-color="#5A2A3A"/><stop offset="1" stop-color="#160C27"/></radialGradient><rect width="1024" height="1024" fill="url(#g)"/>`,
    content: [
      logo(512, 410, 0.66, { w1: '#FFC93C', w4: '#FFC93C' }),
      diya(290, 880, 190), diya(512, 860, 220), diya(734, 880, 190),
      spark(170, 170, 38, '#FFD23F'), spark(860, 150, 30, '#FFD23F'), spark(880, 560, 22, '#FFFFFF'), spark(140, 590, 20, '#FFFFFF'),
    ].join(''),
  }),

  christmas: () => {
    const s = 0.72, cx = 512, cy = 570, c = cell(cx, cy, s, 6, 0);
    const hx = c.x, hy = c.y, u = c.u; // top-left of the top-right white square (2u x 2u)
    const hat = `<path d="M${hx - u * 0.1} ${hy + u * 0.1} C${hx + u * 0.4} ${hy - u * 1.6} ${hx + u * 1.6} ${hy - u * 2.2} ${hx + u * 2.9} ${hy - u * 1.1} C${hx + u * 2.2} ${hy - u * 1.2} ${hx + u * 2.0} ${hy - u * 0.6} ${hx + u * 2.1} ${hy + u * 0.1}Z" fill="#E53935"/>
      <rect x="${hx - u * 0.25}" y="${hy - u * 0.12}" width="${u * 2.5}" height="${u * 0.55}" rx="${u * 0.27}" fill="#FFFFFF"/>
      <circle cx="${hx + u * 2.95}" cy="${hy - u * 1.05}" r="${u * 0.36}" fill="#FFFFFF"/>`;
    return {
      bg: '#0E4A2C',
      bgArt: `<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B3D25"/><stop offset="1" stop-color="#14663D"/></linearGradient><rect width="1024" height="1024" fill="url(#g)"/>`,
      content: [
        scatter(11, 34, [50, 50, 974, 974], [220, 260, 820, 860], (x, y, r) => `<circle cx="${x}" cy="${y}" r="${6 + r() * 9}" fill="#FFFFFF" opacity="${(0.55 + r() * 0.45).toFixed(2)}"/>`),
        logo(cx, cy, s), hat,
      ].join(''),
    };
  },
};

function svg(design, mode) {
  const d = DESIGNS[design]();
  const k = mode === 'android' ? ANDROID_SCALE : 1;
  const t = (1 - k) * 512;
  const back = d.bgArt ? `<defs>${d.bgArt.match(/<(linear|radial)Gradient[\s\S]*?<\/\1Gradient>/)?.[0] ?? ''}</defs>${d.bgArt.replace(/<(linear|radial)Gradient[\s\S]*?<\/\1Gradient>/, '')}` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
    <rect width="1024" height="1024" fill="${d.bg}"/>${back}
    <g transform="translate(${t} ${t}) scale(${k})">${d.content}</g></svg>`;
}

fs.mkdirSync(OUT, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'icons-'));
const only = process.argv.slice(2);
const keys = only.length ? only : Object.keys(DESIGNS);
const manifest = {};
for (const key of keys) {
  for (const mode of ['ios', 'android']) {
    const html = path.join(tmp, `${key}-${mode}.html`);
    fs.writeFileSync(html, `<!doctype html><html><body style="margin:0;background:#000">${svg(key, mode)}</body></html>`);
    const png = path.join(OUT, `${key}-${mode}.png`);
    execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
      '--window-size=1024,1024', `--screenshot=${png}`, `file://${html}`], { stdio: 'ignore' });
  }
  manifest[key] = DESIGNS[key]().bg;
  console.log('rendered', key);
}
fs.rmSync(tmp, { recursive: true, force: true });
if (!only.length) fs.writeFileSync(path.join(OUT, 'backgrounds.json'), JSON.stringify(manifest, null, 2) + '\n');

// Festival Home theme: banner art + header decoration per festival, and the app's theme data.
//   node scripts/festival-theme/render.mjs            → all festivals
//   node scripts/festival-theme/render.mjs diwali     → one
// Writes assets/images/festival-theme/<key>-banner.png (400x200pt @3x, art only — the
// title / button are drawn natively), <key>-deco.png (440x110pt @3x, transparent) and
// services/festivalThemeData.ts (colours + copy + requires). Keys match the app-icon keys,
// so the /app-icons schedule turns the theme on and off together with the icon.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const OUT = path.join(ROOT, 'assets/images/festival-theme');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const FONTS = `${ROOT}/node_modules/@expo-google-fonts`;

// Drawing helpers (diya, kite, marigold, …) shared with the app-icon renderer.
const iconSrc = fs.readFileSync(path.join(ROOT, 'scripts/festival-icons/render.mjs'), 'utf8');
const helperSrc = iconSrc.slice(iconSrc.indexOf('const BRAND'), iconSrc.indexOf('// ─── Designs'));
const { spark, rng, scatter, firework, kite, leaf, marigold, diya, chakra, lantern, modak, snowflake, pine, DEFS, f } =
  new Function(`${helperSrc}; return { spark, rng, scatter, firework, kite, leaf, marigold, diya, chakra, lantern, modak, snowflake, pine, DEFS, f };`)();

const BW = 400, BH = 200, DW = 440, DH = 110;
// Header text rows the decoration must stay clear of (design pt, header canvas).
const HEADER_AVOID = [[70, 50, 330, 110]];

// Bunting / garland along a sagging rope across the top of the header.
const rope = (n, depth, top, make) => {
  let s = '';
  for (let i = 0; i < n; i++) { const x = 6 + (i * (DW - 12)) / (n - 1); const y = top + depth * Math.sin((x / DW) * Math.PI); s += make(x, y, i); }
  return s;
};
const ropeLine = (depth, top, col, w = 1.4) => `<path d="M-10 ${top} Q${DW / 2} ${top + depth * 2} ${DW + 10} ${top}" stroke="${col}" stroke-width="${w}" fill="none"/>`;
const blob = (x, y, r, c, op = 0.85) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${op}" filter="url(#blur20)"/><circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="${c}"/>`;

function bathukamma(cx, base, scale) {
  const tiers = [['#E5177F', '#FF5FAE'], ['#FFC21A', '#FFE066'], ['#8E44AD', '#B97FD6'], ['#FF7A00', '#FFB15A'], ['#22A447', '#6FD68A'], ['#E5177F', '#FF5FAE']];
  const th = 17 * scale; let s = '';
  tiers.forEach(([a, b], i) => {
    const w = (120 - i * 15) * scale, y = base - (i + 1) * th;
    s += `<rect x="${f(cx - w / 2)}" y="${f(y)}" width="${f(w)}" height="${f(th + 2)}" rx="${f(th / 2)}" fill="${a}"/>`;
    s += scatter(300 + i, Math.round(w / 9), [cx - w / 2 + 5, y + 3, cx + w / 2 - 5, y + th - 2], null, (x, yy, r) => `<circle cx="${f(x)}" cy="${f(yy)}" r="${f((1.4 + r() * 1.8) * scale)}" fill="${b}" opacity="0.9"/>`);
  });
  const top = base - tiers.length * th;
  return `${s}<path d="M${f(cx - 11 * scale)} ${f(top + 2)} Q${cx} ${f(top - 26 * scale)} ${f(cx + 11 * scale)} ${f(top + 2)}Z" fill="#FFD23F"/><circle cx="${cx}" cy="${f(top - 11 * scale)}" r="${f(4 * scale)}" fill="#FF7A00"/>
    <ellipse cx="${cx}" cy="${f(base + 5 * scale)}" rx="${f(78 * scale)}" ry="${f(9 * scale)}" fill="url(#brass)"/>`;
}

function sugarcane(x, y, h, rot) {
  let nodes = '';
  for (let i = 1; i < 6; i++) nodes += `<rect x="-4.5" y="${f(-h * i / 6)}" width="9" height="2.2" rx="1" fill="#5A2E14" opacity="0.7"/>`;
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-4" y="${-h}" width="8" height="${h}" rx="3" fill="#7A3B2A"/><rect x="-4" y="${-h}" width="3" height="${h}" rx="1.5" fill="#A0584A"/>${nodes}
    ${leaf(0, -h, 34, 150, '#5CC35E', '#1F8A35')}${leaf(0, -h, 30, 210, '#4CB34E', '#1F7A30')}</g>`;
}

function pongalPot(x, y, w) {
  return `<g transform="translate(${x} ${y})">
    <ellipse cx="0" cy="${w * 0.08}" rx="${w * 0.62}" ry="${w * 0.1}" fill="#000" opacity="0.25"/>
    <path d="M${-w * 0.45} ${-w * 0.42} C${-w * 0.62} ${-w * 0.1} ${-w * 0.4} ${w * 0.08} 0 ${w * 0.08} C${w * 0.4} ${w * 0.08} ${w * 0.62} ${-w * 0.1} ${w * 0.45} ${-w * 0.42}Z" fill="url(#clay)"/>
    <path d="M${-w * 0.5} ${-w * 0.27} Q0 ${-w * 0.17} ${w * 0.5} ${-w * 0.27}" stroke="#FFD36B" stroke-width="${w * 0.05}" fill="none"/>
    <path d="M${-w * 0.5} ${-w * 0.2} Q0 ${-w * 0.1} ${w * 0.5} ${-w * 0.2}" stroke="#FFFFFF" stroke-width="${w * 0.02}" fill="none" stroke-dasharray="2 4"/>
    <rect x="${-w * 0.34}" y="${-w * 0.5}" width="${w * 0.68}" height="${w * 0.1}" rx="${w * 0.04}" fill="#7A2A0C"/>
    <path d="M${-w * 0.34} ${-w * 0.5} C${-w * 0.36} ${-w * 0.66} ${-w * 0.16} ${-w * 0.82} 0 ${-w * 0.72} C${w * 0.16} ${-w * 0.84} ${w * 0.38} ${-w * 0.66} ${w * 0.34} ${-w * 0.5}Z" fill="#FFF8E6"/>
    <path d="M${w * 0.28} ${-w * 0.52} q${w * 0.12} ${w * 0.08} ${w * 0.08} ${w * 0.22}" stroke="#FFF8E6" stroke-width="${w * 0.07}" fill="none" stroke-linecap="round"/>
    ${[[-0.12, -0.66], [0.06, -0.7], [0.18, -0.6], [-0.22, -0.56]].map(([a, b]) => `<circle cx="${a * w}" cy="${b * w}" r="${w * 0.025}" fill="#E8C06A"/>`).join('')}
  </g>`;
}

function muggu(cx, cy, r) {
  let dots = '', loops = '';
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (Math.abs(i) + Math.abs(j) <= 3) dots += `<circle cx="${f(cx + i * r)}" cy="${f(cy + j * r * 0.5)}" r="1.4" fill="#FFFFFF" opacity="0.9"/>`;
  for (let k = 0; k < 4; k++) loops += `<ellipse cx="${cx}" cy="${cy}" rx="${f(r * (1.2 + k * 0.7))}" ry="${f(r * (0.6 + k * 0.35))}" fill="none" stroke="#FFFFFF" stroke-width="1" opacity="${f(0.75 - k * 0.15)}"/>`;
  return loops + dots;
}

function flagPole(x, y, h, w) {
  const fh = w * 0.62;
  const wave = (dy, c) => `<path d="M${x} ${y - h + dy} C${x + w * 0.3} ${y - h + dy - 7} ${x + w * 0.6} ${y - h + dy + 7} ${x + w} ${y - h + dy} V${y - h + dy + fh / 3} C${x + w * 0.6} ${y - h + dy + fh / 3 + 7} ${x + w * 0.3} ${y - h + dy + fh / 3 - 7} ${x} ${y - h + dy + fh / 3}Z" fill="${c}"/>`;
  return `<rect x="${x - 2.5}" y="${y - h - 6}" width="5" height="${h + 6}" rx="2" fill="#D9D9E0"/><circle cx="${x}" cy="${y - h - 7}" r="4" fill="#FFD36B"/>
    ${wave(0, '#FF9933')}${wave(fh / 3, '#FFFFFF')}${wave((2 * fh) / 3, '#138808')}${chakra(x + w * 0.5, y - h + fh / 2, fh * 0.13, '#0A2A8A', 0.12)}`;
}

function crescent(cx, cy, r, col, bg) {
  return `<g filter="url(#dropSoft)"><circle cx="${cx}" cy="${cy}" r="${r}" fill="${col}"/><circle cx="${cx + r * 0.42}" cy="${cy - r * 0.18}" r="${r * 0.86}" fill="${bg}"/></g>`;
}

function mosque(x, base, w, col) {
  const dome = (cx, r) => `<path d="M${cx - r} ${base - w * 0.28} Q${cx - r} ${base - w * 0.28 - r * 1.5} ${cx} ${base - w * 0.28 - r * 1.9} Q${cx + r} ${base - w * 0.28 - r * 1.5} ${cx + r} ${base - w * 0.28}Z" fill="${col}"/>`;
  const minaret = (mx, h) => `<rect x="${mx - 4}" y="${base - h}" width="8" height="${h}" fill="${col}"/><path d="M${mx - 6} ${base - h} L${mx} ${base - h - 16} L${mx + 6} ${base - h}Z" fill="${col}"/><rect x="${mx - 7}" y="${base - h * 0.62}" width="14" height="3" fill="${col}"/>`;
  return `<rect x="${x}" y="${base - w * 0.28}" width="${w}" height="${w * 0.28}" fill="${col}"/>${dome(x + w / 2, w * 0.22)}${dome(x + w * 0.18, w * 0.09)}${dome(x + w * 0.82, w * 0.09)}${minaret(x - 6, w * 0.62)}${minaret(x + w + 6, w * 0.62)}
    ${[0.3, 0.5, 0.7].map((t) => `<path d="M${x + w * t - 5} ${base} V${base - 12} a5 5 0 0 1 10 0 V${base}Z" fill="#FFD36B" opacity="0.8"/>`).join('')}`;
}

// ─── Themes ───────────────────────────────────────────────────────────────────
// bg: banner gradient. art(): banner art in a 400x200 card (keep x < 190 clear for the title).
// deco(): 440x110 header decoration. accent: kicker / italic word / dots / pill. tint: header glow.
const THEMES = {
  newyear: {
    greeting: 'Happy New Year', accent: '#FFC93C', accent2: '#FFE7A0', tint: '#2A2380',
    kicker: 'NEW YEAR 2027', title: ['NEW YEAR,', 'NEW COLLABS'], sub: 'Refresh your profile for 2027.', cta: 'Update profile', action: 'profile', ctaBg: '#FFC93C', ctaFg: '#1A1040',
    bg: ['#0B0B2E', '#241B6B', '#4A2A9A'],
    art: () => `${firework(340, 56, 46, '#FFC93C', '#FF6FB5', 18, 3)}${firework(262, 38, 26, '#5CC8FF', '#FFFFFF', 14, 5)}${firework(232, 150, 18, '#B07CFF', '#FFC93C', 12, 9)}
      <text x="318" y="174" font-family="Rubik" font-weight="900" font-size="50" fill="url(#gold)" text-anchor="middle" filter="url(#dropSoft)">2027</text>`,
    deco: () => scatter(7, 30, [0, 0, DW, DH], HEADER_AVOID, (x, y, r) => {
      const c = ['#FFC93C', '#FF5CA8', '#5CC8FF', '#B07CFF'][Math.floor(r() * 4)];
      return r() > 0.5 ? `<rect x="${f(x)}" y="${f(y)}" width="5" height="9" rx="1.5" fill="${c}" opacity="0.8" transform="rotate(${f(r() * 180)} ${f(x)} ${f(y)})"/>` : spark(x, y, 3 + r() * 3, c, 0.85);
    }),
  },
  sankranti: {
    greeting: 'Happy Sankranti', accent: '#FFB000', accent2: '#FFD873', tint: '#7A2A1A',
    kicker: 'BHOGI · SANKRANTI · KANUMA', title: ['HAPPY', 'SANKRANTI'], sub: 'Kites, muggulu and pongal.', cta: 'Share a post', action: 'post', ctaBg: '#FFB000', ctaFg: '#3A1206',
    bg: ['#3A0F2E', '#B8401A', '#FFB347'],
    art: () => `<circle cx="300" cy="150" r="46" fill="#FFE08A"/><circle cx="300" cy="150" r="70" fill="#FFD25A" opacity="0.25"/>
      ${muggu(300, 186, 9)}
      ${sugarcane(372, 200, 150, 8)}${sugarcane(384, 204, 130, 18)}
      ${pongalPot(300, 184, 64)}
      ${kite(238, 46, 34, '#FF3D7F', '#FFB000', -14)}<path d="M238 67 q-10 40 18 70" stroke="#3A1206" stroke-width="0.8" fill="none" opacity="0.5"/>
      ${kite(296, 30, 26, '#2ED3A0', '#1A8CFF', 8)}
      ${kite(352, 48, 22, '#7B5CFF', '#FF6A3D', 16)}
      ${scatter(31, 10, [210, 6, 395, 80], [], (x, y, r) => spark(x, y, 1.5 + r() * 2.5, '#FFF2C4', 0.8))}`,
    deco: () => `${kite(392, 40, 26, '#FF3D7F', '#FFB000', 14)}<path d="M392 56 q-24 30 -6 54" stroke="#FFFFFF" stroke-width="0.8" fill="none" opacity="0.35"/>
      ${kite(30, 30, 18, '#36C2FF', '#7B5CFF', -12)}<path d="M30 41 q16 24 4 46" stroke="#FFFFFF" stroke-width="0.8" fill="none" opacity="0.3"/>
      ${kite(352, 16, 12, '#2ED3A0', '#FFB000', 6)}`,
  },
  republicday: {
    greeting: 'Happy Republic Day', accent: '#FF9933', accent2: '#7CD68A', tint: '#16297A',
    kicker: '26 JANUARY', title: ['HAPPY', 'REPUBLIC DAY'], sub: 'Celebrate with a tricolor post.', cta: 'Share a post', action: 'post', ctaBg: '#FF9933', ctaFg: '#0B1A48',
    bg: ['#0B1A48', '#16307A', '#20409A'],
    art: () => `<path d="M262 0 C300 30 350 8 400 30 V82 C350 60 300 82 262 52Z" fill="#FF9933"/>
      <path d="M262 52 C300 82 350 60 400 82 V134 C350 112 300 134 262 104Z" fill="#FFFFFF"/>
      <path d="M262 104 C300 134 350 112 400 134 V200 H262Z" fill="#138808"/>
      ${chakra(332, 94, 20, '#0A2A8A', 0.1)}
      <text x="332" y="184" font-family="Rubik" font-weight="900" font-size="22" fill="#FFFFFF" text-anchor="middle" letter-spacing="2">26 JAN</text>`,
    deco: () => ropeLine(12, 4, '#DDE3F5', 0.8) + rope(14, 12, 4, (x, y, i) => `<path d="M${f(x - 6.5)} ${f(y)} h13 l-6.5 12 z" fill="${['#FF9933', '#FFFFFF', '#138808'][i % 3]}" opacity="0.9"/>`),
  },
  holi: {
    greeting: 'Happy Holi', accent: '#FF3EA5', accent2: '#FFD23F', tint: '#5A1680',
    kicker: 'FESTIVAL OF COLOURS', title: ['HAPPY', 'HOLI'], sub: 'Your most colourful reel wins.', cta: 'Share a post', action: 'post', ctaBg: '#FFD23F', ctaFg: '#3B0B5E',
    bg: ['#3B0B5E', '#8A1FA0', '#FF3EA5'],
    art: () => [['#FFD23F', 290, 58, 46], ['#2EC4FF', 360, 120, 50], ['#7CFF6B', 280, 160, 34], ['#FF6A3D', 375, 38, 30]].map(([c, x, y, r]) => blob(x, y, r, c)).join('')
      + scatter(4, 40, [230, 8, 398, 196], [], (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(1 + r() * 2.5)}" fill="#FFFFFF" opacity="${f(0.4 + r() * 0.5)}"/>`),
    deco: () => [['#FF3EA5', 40, 20, 44], ['#FFD23F', 400, 30, 40], ['#2EC4FF', 220, -16, 36], ['#9B5CFF', 360, 100, 22]].map(([c, x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="0.25" filter="url(#blur20)"/>`).join('')
      + scatter(11, 34, [0, 0, DW, DH], HEADER_AVOID, (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(1.5 + r() * 3)}" fill="${['#FF3EA5', '#FFD23F', '#2EC4FF', '#7CFF6B'][Math.floor(r() * 4)]}" opacity="0.85"/>`),
  },
  ugadi: {
    greeting: 'Ugadi Subhakankshalu', accent: '#FFB81C', accent2: '#8BE37A', tint: '#1E6A34',
    kicker: 'TELUGU NEW YEAR', title: ['UGADI', 'SUBHAKANKSHALU'], sub: 'Start the year with a new post.', cta: 'Share a post', action: 'post', ctaBg: '#FFB81C', ctaFg: '#12401F',
    bg: ['#12401F', '#2E7A3A', '#E0A21C'],
    art: () => {
      let s = '<path d="M222 4 Q310 32 400 4" stroke="#8B5A2B" stroke-width="2.5" fill="none"/>';
      for (let i = 0; i < 8; i++) { const x = 228 + i * 24, y = 4 + 24 * Math.sin(((x - 222) / 178) * Math.PI); s += i % 2 ? marigold(x, y + 12, 11) : leaf(x, y, 46, 0); }
      return s + `<g transform="translate(322 150)"><ellipse rx="54" ry="14" cy="26" fill="#8A5A1A"/><path d="M-50 20 Q0 60 50 20Z" fill="url(#brass)"/>
        <circle cx="-16" cy="8" r="13" fill="#FFB81C"/><circle cx="12" cy="4" r="15" fill="#8BC34A"/><circle cx="30" cy="14" r="10" fill="#E0451C"/><path d="M12 -11 q4 -10 12 -12" stroke="#2E7A3A" stroke-width="3" fill="none"/></g>`;
    },
    deco: () => ropeLine(14, 2, '#8B5A2B', 1.6) + rope(18, 14, 2, (x, y, i) => (i % 3 === 1 ? marigold(x, y + 8, 7) : leaf(x, y, 22, i % 2 ? 8 : -8))),
  },
  eid: {
    greeting: 'Eid Mubarak', accent: '#E8C66A', accent2: '#7FE0C0', tint: '#0B5A4A',
    kicker: 'EID UL-FITR', title: ['EID', 'MUBARAK'], sub: 'Share the joy of Eid.', cta: 'Share a post', action: 'post', ctaBg: '#E8C66A', ctaFg: '#062E26',
    bg: ['#04201C', '#0B4A3E', '#137A62'],
    art: () => `${crescent(330, 52, 30, '#FFE08A', '#0B4A3E')}
      ${lantern(250, 66, 22, 66)}${lantern(388, 92, 18, 92)}
      ${mosque(270, 200, 96, '#062E26')}
      ${scatter(17, 22, [205, 6, 398, 140], [[300, 20, 365, 85]], (x, y, r) => spark(x, y, 1.2 + r() * 2.4, '#FFF2C4', 0.5 + r() * 0.5))}`,
    deco: () => `${lantern(40, 40, 14, 40)}${lantern(400, 52, 16, 52)}${lantern(360, 26, 10, 26)}`
      + scatter(19, 16, [0, 0, DW, DH], HEADER_AVOID, (x, y, r) => spark(x, y, 1.5 + r() * 2.5, '#FFE7A0', 0.5 + r() * 0.5)),
  },
  independenceday: {
    greeting: 'Happy Independence Day', accent: '#FF9933', accent2: '#7CD68A', tint: '#123A6A',
    kicker: '15 AUGUST', title: ['HAPPY', 'INDEPENDENCE DAY'], sub: 'Fly the tricolor high today.', cta: 'Share a post', action: 'post', ctaBg: '#FFFFFF', ctaFg: '#0B2A55',
    bg: ['#08203F', '#0F3A6E', '#1B5A9A'],
    art: () => `<path d="M200 170 C260 150 320 190 400 160 V200 H200Z" fill="#138808" opacity="0.9"/><path d="M200 150 C260 130 320 170 400 140 V162 C320 190 260 152 200 172Z" fill="#FFFFFF" opacity="0.9"/><path d="M200 130 C260 110 320 150 400 120 V142 C320 170 260 132 200 152Z" fill="#FF9933" opacity="0.9"/>
      ${flagPole(280, 132, 112, 62)}
      ${kite(246, 50, 26, '#FF9933', '#138808', -12)}<path d="M246 66 q-12 30 6 56" stroke="#FFFFFF" stroke-width="0.8" fill="none" opacity="0.4"/>
      ${kite(388, 34, 20, '#FFFFFF', '#FF9933', 14)}
      <text x="364" y="112" font-family="Rubik" font-weight="900" font-size="16" fill="#FFFFFF" text-anchor="middle" letter-spacing="1">15 AUG</text>`,
    deco: () => `${kite(400, 36, 22, '#FF9933', '#138808', 14)}<path d="M400 50 q-20 26 -4 50" stroke="#FFFFFF" stroke-width="0.8" fill="none" opacity="0.35"/>
      ${kite(34, 28, 16, '#FFFFFF', '#FF9933', -10)}${kite(360, 14, 11, '#138808', '#FFFFFF', 6)}`,
  },
  ganeshchaturthi: {
    greeting: 'Happy Ganesh Chaturthi', accent: '#FF8A1F', accent2: '#FFD36B', tint: '#7A1A0A',
    kicker: 'GANPATI BAPPA MORYA', title: ['HAPPY GANESH', 'CHATURTHI'], sub: 'Share your pandal moments.', cta: 'Share a post', action: 'post', ctaBg: '#FFD36B', ctaFg: '#4A0E04',
    bg: ['#3A0804', '#8A1A08', '#E0561A'],
    art: () => {
      let g = '<path d="M210 2 Q305 46 400 2" stroke="#8B5A2B" stroke-width="2" fill="none"/>';
      for (let i = 0; i < 9; i++) { const x = 214 + i * 23, y = 2 + 22 * Math.sin(((x - 210) / 190) * Math.PI); g += marigold(x, y + 6, 9, i % 2 ? '#FF8A00' : '#FFC21A', i % 2 ? '#FFC21A' : '#FF8A00'); }
      return `${g}<g filter="url(#blur20)"><ellipse cx="310" cy="150" rx="80" ry="40" fill="#FFB43A" opacity="0.4"/></g>
        <ellipse cx="310" cy="178" rx="74" ry="14" fill="url(#brass)"/><ellipse cx="310" cy="174" rx="66" ry="9" fill="#FFE08A" opacity="0.6"/>
        ${modak(282, 156, 30)}${modak(338, 156, 30)}${modak(310, 136, 34)}${diya(380, 176, 26, 4)}${diya(240, 176, 26, 5)}
        ${scatter(23, 10, [210, 40, 398, 110], [], (x, y, r) => spark(x, y, 1.5 + r() * 2.5, '#FFE08A', 0.8))}`;
    },
    deco: () => ropeLine(12, 2, '#8B5A2B', 1.4) + rope(19, 12, 2, (x, y, i) => marigold(x, y + 6, 7, i % 2 ? '#FF8A00' : '#FFC21A', i % 2 ? '#FFC21A' : '#FF8A00')),
  },
  dussehra: {
    greeting: 'Happy Dussehra', accent: '#FF5FAE', accent2: '#FFE066', tint: '#5B1F7A',
    kicker: 'BATHUKAMMA & DUSSEHRA', title: ['HAPPY', 'DUSSEHRA'], sub: 'Celebrate with your best reel.', cta: 'Share a post', action: 'post', ctaBg: '#FFE066', ctaFg: '#341048',
    bg: ['#220833', '#4A1866', '#8A2A8A'],
    art: () => `<g filter="url(#blur20)"><ellipse cx="312" cy="130" rx="80" ry="60" fill="#FF5FAE" opacity="0.35"/></g>
      ${bathukamma(312, 178, 1.15)}${bathukamma(236, 186, 0.6)}${bathukamma(386, 186, 0.6)}
      ${scatter(29, 14, [205, 6, 398, 90], [[270, 30, 355, 100]], (x, y, r) => spark(x, y, 1.5 + r() * 2.5, '#FFE066', 0.8))}`,
    deco: () => scatter(37, 26, [0, 0, DW, DH], HEADER_AVOID, (x, y, r) => {
      const c = ['#FF5FAE', '#FFE066', '#B97FD6', '#FFB15A', '#6FD68A'][Math.floor(r() * 5)];
      return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(2.5 + r() * 2)}" ry="${f(4 + r() * 2.5)}" fill="${c}" opacity="0.8" transform="rotate(${f(r() * 180)} ${f(x)} ${f(y)})"/>`;
    }),
  },
  diwali: {
    greeting: 'Happy Diwali', accent: '#FFB43A', accent2: '#FFE08A', tint: '#6A2406',
    kicker: 'FESTIVAL OF LIGHTS', title: ['HAPPY', 'DIWALI'], sub: 'Light up your feed this Diwali.', cta: 'Share a post', action: 'post', ctaBg: '#FFB43A', ctaFg: '#2A0A02',
    bg: ['#2A0A02', '#6A1E06', '#B8430E'],
    art: () => {
      let r = '';
      for (let i = 0; i < 12; i++) r += `<ellipse cx="322" cy="184" rx="10" ry="30" fill="${['#FF3D7F', '#FFB43A', '#7B5CFF'][i % 3]}" opacity="0.85" transform="rotate(${i * 30} 322 184)"/>`;
      return `<g opacity="0.9">${r}<circle cx="322" cy="184" r="14" fill="#FFE08A"/></g>${diya(270, 148, 50, 1)}${diya(322, 128, 62, 2)}${diya(376, 148, 50, 3)}`
        + scatter(8, 14, [230, 8, 398, 90], [], (x, y, rr) => spark(x, y, 2 + rr() * 4, '#FFE08A', 0.8));
    },
    deco: () => ropeLine(18, 4, '#3A2414', 1.2) + rope(20, 18, 4, (x, y, i) => {
      const c = ['#FFD36B', '#FF7A3D', '#FFF2B0'][i % 3];
      return `<circle cx="${f(x)}" cy="${f(y + 5)}" r="7" fill="${c}" opacity="0.4" filter="url(#blur20)"/><circle cx="${f(x)}" cy="${f(y + 5)}" r="3.2" fill="${c}"/>`;
    }),
  },
  christmas: {
    greeting: 'Merry Christmas', accent: '#FF4D5A', accent2: '#7FE0A0', tint: '#6A101C',
    kicker: 'SEASON OF GIVING', title: ['MERRY', 'CHRISTMAS'], sub: 'Share your festive collab.', cta: 'Share a post', action: 'post', ctaBg: '#FFFFFF', ctaFg: '#7A0E1A',
    bg: ['#2A0508', '#7A0E1A', '#C21E2E'],
    art: () => `${pine(280, 198, 120)}${pine(352, 198, 150)}${pine(396, 198, 90)}<path d="M200 192 Q300 172 400 192 V200 H200Z" fill="#FFFFFF"/>`
      + scatter(13, 30, [210, 6, 398, 190], [], (x, y, r) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(1 + r() * 2.2)}" fill="#FFFFFF" opacity="${f(0.5 + r() * 0.5)}"/>`)
      + `<g transform="translate(352 44)"><path d="M0 -12 L3.5 -3.8 L12.4 -3.8 L5.2 1.6 L7.8 10 L0 5 L-7.8 10 L-5.2 1.6 L-12.4 -3.8 L-3.5 -3.8Z" fill="#FFD23F"/></g>`,
    deco: () => scatter(21, 36, [0, 0, DW, DH], HEADER_AVOID, (x, y, r) => snowflake(x, y, 2.5 + r() * 4, 0.35 + r() * 0.45)),
  },
};

// ─── Render ───────────────────────────────────────────────────────────────────
const bannerSvg = (k, T) => `<svg xmlns="http://www.w3.org/2000/svg" width="${BW}" height="${BH}" viewBox="0 0 ${BW} ${BH}"><defs>${DEFS}
  <linearGradient id="bn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${T.bg[0]}"/><stop offset="0.55" stop-color="${T.bg[1]}"/><stop offset="1" stop-color="${T.bg[2]}"/></linearGradient>
  <linearGradient id="shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity="0.45"/><stop offset="0.45" stop-color="#000" stop-opacity="0.12"/><stop offset="0.62" stop-color="#000" stop-opacity="0"/></linearGradient></defs>
  <rect width="${BW}" height="${BH}" fill="url(#bn)"/>${T.art()}<rect width="${BW}" height="${BH}" fill="url(#shade)"/></svg>`;
const decoSvg = (k, T) => `<svg xmlns="http://www.w3.org/2000/svg" width="${DW}" height="${DH}" viewBox="0 0 ${DW} ${DH}"><defs>${DEFS}</defs>${T.deco()}</svg>`;

const ff = (name, file, weight) => `@font-face{font-family:'${name}';src:url('file://${file}');font-weight:${weight}}`;
const page = (svg, transparent) => `<!doctype html><html><head><meta charset="utf-8"><style>${ff('Rubik', `${FONTS}/rubik/900Black/Rubik_900Black.ttf`, 900)}
  html,body{margin:0;background:${transparent ? 'transparent' : '#000'}}svg{display:block}</style></head><body>${svg}</body></html>`;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'festival-theme-'));
const shoot = (html, file, w, h, transparent) => {
  const p = path.join(tmp, path.basename(file) + '.html'); fs.writeFileSync(p, html);
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=3', '--virtual-time-budget=3000',
    ...(transparent ? ['--default-background-color=00000000'] : []), `--window-size=${w},${h}`, `--screenshot=${file}`, `file://${p}`], { stdio: 'ignore' });
};

fs.mkdirSync(OUT, { recursive: true });
const only = process.argv.slice(2);
for (const k of only.length ? only : Object.keys(THEMES)) {
  const T = THEMES[k];
  if (!T) throw new Error(`unknown festival ${k}`);
  shoot(page(bannerSvg(k, T), false), path.join(OUT, `${k}-banner.png`), BW, BH, false);
  shoot(page(decoSvg(k, T), true), path.join(OUT, `${k}-deco.png`), DW, DH, true);
  console.log('rendered', k);
}

// Theme data for the app (always written for every festival).
const keys = Object.keys(THEMES);
const data = `// Generated by scripts/festival-theme/render.mjs — edit the script, not this file.
import type { ImageSourcePropType } from 'react-native';

export type FestivalTheme = {
    greeting: string;
    accent: string;
    accent2: string;
    tint: string;
    kicker: string;
    title: [string, string];
    sub: string;
    cta: string;
    action: 'post' | 'profile';
    ctaBg: string;
    ctaFg: string;
    banner: ImageSourcePropType;
    deco: ImageSourcePropType;
};

export const FESTIVAL_THEMES: Record<string, FestivalTheme> = {
${keys.map((k) => {
  const T = THEMES[k];
  const pick = { greeting: T.greeting, accent: T.accent, accent2: T.accent2, tint: T.tint, kicker: T.kicker, title: T.title, sub: T.sub, cta: T.cta, action: T.action, ctaBg: T.ctaBg, ctaFg: T.ctaFg };
  const body = Object.entries(pick).map(([a, b]) => `        ${a}: ${JSON.stringify(b).replace(/"/g, "'")},`).join('\n');
  return `    ${k}: {\n${body}\n        banner: require('../assets/images/festival-theme/${k}-banner.png'),\n        deco: require('../assets/images/festival-theme/${k}-deco.png'),\n    },`;
}).join('\n')}
};
`;
fs.writeFileSync(path.join(ROOT, 'services/festivalThemeData.ts'), data);
console.log('wrote services/festivalThemeData.ts');

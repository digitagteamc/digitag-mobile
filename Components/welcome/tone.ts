// Brand / Agency tones for the Brand home sections. Agency has no Figma design yet: its home is the
// Brand home with the blues and violets hue-shifted to gold (greens, lime, reds, greys and white kept).
// Sections built per tone (`buildX(tone)`) wrap every colour in `tone.c(...)` and pick their
// role-tinted images with `tone.agency`.

export type Tone = {
  key: 'brand' | 'agency';
  agency: boolean;
  /** Recolours every #hex / rgb() / rgba() colour inside a string. */
  c: (s: string) => string;
};

const hexToRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
const toHex = (n: number) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0');

/** Blue / violet hues (190°–290°) → gold (about 32°–52°), keeping saturation and lightness. */
function toGold([r, g, b]: [number, number, number]): [number, number, number] {
  const rf = r / 255, gf = g / 255, bf = b / 255;
  const max = Math.max(rf, gf, bf), min = Math.min(rf, gf, bf), l = (max + min) / 2, d = max - min;
  if (d < 0.08) return [r, g, b];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = max === rf ? ((gf - bf) / d) % 6 : max === gf ? (bf - rf) / d + 2 : (rf - gf) / d + 4;
  h = (h * 60 + 360) % 360;
  if (h < 190 || h > 290) return [r, g, b];
  const nh = 32 + ((h - 190) / 100) * 20;
  const C = (1 - Math.abs(2 * l - 1)) * s, X = C * (1 - Math.abs(((nh / 60) % 2) - 1)), m = l - C / 2;
  const [r1, g1, b1] = nh < 60 ? [C, X, 0] : [X, C, 0];
  return [(r1 + m) * 255, (g1 + m) * 255, (b1 + m) * 255];
}

/** Recolours every colour in a style string from Brand blue to Agency gold. */
export function goldPaint(str: string): string {
  return str
    .replace(/#[0-9a-fA-F]{6}\b/g, (hex) => {
      const [r, g, b] = toGold(hexToRgb(hex));
      return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
    })
    .replace(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(,\s*[\d.]+\s*)?\)/g, (_m, r, g, b, a) => {
      const [nr, ng, nb] = toGold([Number(r), Number(g), Number(b)]).map(Math.round);
      return a ? `rgba(${nr},${ng},${nb}${a.replace(/\s+/g, '')})` : `rgb(${nr},${ng},${nb})`;
    });
}

export const BRAND_TONE: Tone = { key: 'brand', agency: false, c: (s) => s };
export const AGENCY_TONE: Tone = { key: 'agency', agency: true, c: goldPaint };

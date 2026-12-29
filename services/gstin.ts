// GSTIN checks done on the phone. There is no GST-portal lookup, so "valid" means
// the number has the official shape and its check digit adds up: the same thing
// the backend accepts (and stricter), so a number shown as valid also saves.
const CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
// 2-digit state code, 10-char PAN (5 letters, 4 digits, 1 letter), entity number,
// 'Z', check character.
const SHAPE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

/** Spaces removed, upper case: the form the backend stores. */
export const normalizeGstin = (raw: string) => raw.replace(/\s+/g, '').toUpperCase();

function checkChar(first14: string): string {
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const prod = CHARS.indexOf(first14[i]) * (i % 2 === 0 ? 1 : 2);
    sum += Math.floor(prod / 36) + (prod % 36);
  }
  return CHARS[(36 - (sum % 36)) % 36];
}

/** Why the GSTIN is not valid, or null when it is. */
export function gstinProblem(raw: string): string | null {
  const g = normalizeGstin(raw);
  if (!g) return 'Please enter your GST number.';
  if (g.length !== 15) return `A GSTIN has 15 characters; this one has ${g.length}. Example: 22AAAAA0000A1ZC`;
  if (!SHAPE.test(g)) return 'This doesn\'t look like a GSTIN. It should be: 2-digit state code, 10-character PAN, 1 digit/letter, "Z", 1 check character. Example: 22AAAAA0000A1ZC';
  if (checkChar(g.slice(0, 14)) !== g[14]) return 'The last character of this GSTIN doesn\'t match. Please check the number for a typo.';
  return null;
}

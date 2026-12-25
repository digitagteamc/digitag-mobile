// Shared matching rules for the app's list filters (category results, Explore, All creators,
// search, YouTube channels), so every screen reads prices, cities and categories the same way.

const AMOUNT_UNITS: Record<string, number> = { k: 1e3, l: 1e5, lakh: 1e5, lakhs: 1e5, cr: 1e7, crore: 1e7 };

/**
 * Whole rupees from a free-text amount: "5k" → 5000, "1.5L" → 150000, "₹10,000 - ₹25,000" → 10000
 * (the low end), 2500 → 2500. Same rules as the backend's src/utils/budget.js. Unparseable → null.
 */
export function parseAmount(raw: unknown): number | null {
    if (raw === null || raw === undefined || raw === '') return null;
    if (typeof raw === 'number') return Number.isFinite(raw) && raw > 0 ? raw : null;
    const low = String(raw).split(/\s*[-–—]\s*|\s+to\s+/i)[0];
    const m = low.toLowerCase().replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(k|lakhs?|l|crore|cr)?/);
    if (!m) return null;
    const value = Math.round(Number(m[1]) * (m[2] ? AMOUNT_UNITS[m[2]] : 1));
    return Number.isFinite(value) && value > 0 ? value : null;
}

// Other spellings people use for the same city in their free-text profile location.
const CITY_ALIASES: Record<string, string[]> = {
    mumbai: ['mumbai', 'bombay'],
    bangalore: ['bangalore', 'bengaluru', 'banglore'],
    bengaluru: ['bangalore', 'bengaluru', 'banglore'],
    hyderabad: ['hyderabad', 'secunderabad'],
    chennai: ['chennai', 'madras'],
    pune: ['pune', 'poona'],
    kolkata: ['kolkata', 'calcutta'],
    gurgaon: ['gurgaon', 'gurugram'],
    gurugram: ['gurgaon', 'gurugram'],
    mysore: ['mysore', 'mysuru'],
    vizag: ['vizag', 'visakhapatnam', 'vishakhapatnam'],
    visakhapatnam: ['vizag', 'visakhapatnam', 'vishakhapatnam'],
};

/** Every spelling to look for when filtering by `city` (the city itself if it has no aliases). */
export function cityTerms(city: string): string[] {
    const key = city.trim().toLowerCase();
    return CITY_ALIASES[key] || (key ? [key] : []);
}

/** True when a free-text location ("Bengaluru, Karnataka, India") is in `city` ("Bangalore"). */
export function locationMatches(location: string | null | undefined, city: string): boolean {
    const loc = (location || '').toLowerCase();
    return cityTerms(city).some((t) => loc.includes(t));
}

// Older Creator categories that mean the same thing as a current one, by name. Mirrors the
// backend's src/constants/categoryAliases.js (by slug), which widens GET /follows/by-category the
// same way: someone who picked "Lifestyle" still shows up under "Lifestyle & Living".
const RELATED_CATEGORY_NAMES: Record<string, string[]> = {
    'lifestyle & living': ['lifestyle', 'fashion & lifestyle'],
    fashion: ['fashion & lifestyle'],
    beauty: ['beauty & skincare'],
    'business & startups': ['business & finance'],
    'finance & investments': ['business & finance'],
    fitness: ['fitness & health'],
    health: ['fitness & health'],
    food: ['food & cooking'],
    'gaming & anime': ['gaming'],
    'home & decor': ['home & garden'],
    'family, kids & pets': ['parenting'],
    entertainment: ['art & creativity', 'arts', 'music'],
};

/** True when any of a profile's category names is `selected` or an older category meaning the same. */
export function categoryMatches(categoryNames: readonly (string | null | undefined)[], selected: string): boolean {
    const key = selected.trim().toLowerCase();
    const wanted = new Set([key, ...(RELATED_CATEGORY_NAMES[key] || [])]);
    return categoryNames.some((n) => !!n && wanted.has(n.trim().toLowerCase()));
}

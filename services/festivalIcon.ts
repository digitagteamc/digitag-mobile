import AsyncStorage from '@react-native-async-storage/async-storage';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { useSyncExternalStore } from 'react';
import { AppState, type AppStateStatus, Platform } from 'react-native';

/**
 * Festival app icons. The icons are built into the app (Apple and Google only
 * allow that); the backend's /app-icons schedule decides which one shows when,
 * so dates change without a store release.
 *
 * The schedule is cached, so the icon still changes on the right day offline.
 * iOS shows a system "You have changed the icon" alert, so the switch happens
 * once at the start and once at the end of a festival, while the app is open.
 * Android switches when the app goes to the background: changing the launcher
 * alias while the app is on screen can close it on some phones.
 *
 * The same schedule drives the Home festival theme (banner, greeting, colours):
 * useFestivalKey() gives the festival that's on now, or null.
 */

// Schedule key -> native icon name, as listed in app.json's
// expo-alternate-app-icons plugin. Keys the app doesn't know are ignored.
const ICONS: Record<string, string> = {
    newyear: 'NewYear',
    sankranti: 'Sankranti',
    republicday: 'RepublicDay',
    holi: 'Holi',
    ugadi: 'Ugadi',
    eid: 'Eid',
    independenceday: 'IndependenceDay',
    ganeshchaturthi: 'GaneshChaturthi',
    dussehra: 'Dussehra',
    diwali: 'Diwali',
    christmas: 'Christmas',
};

type Entry = { iconKey: string; startsAt: string; endsAt: string };
type NativeIcons = {
    supportsAlternateIcons: boolean;
    setAlternateAppIcon(name: string | null): Promise<string | null>;
    getAppIconName(): string | null;
};

const CACHE_KEY = '@festival_icon_schedule';
// Dev: refetch on every foreground so a schedule edit on the dev server shows at once.
const REFRESH_MS = __DEV__ ? 0 : 60 * 60 * 1000;
const API_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL || '').trim().replace(/\/+$/, '');

// Optional: a build without the native module (an old dev client) just keeps its icon.
const native = requireOptionalNativeModule<NativeIcons>('ExpoAlternateAppIcons');

let schedule: Entry[] = [];
let fetchedAt = 0;
let started = false;
let busy = false;

/** The festival key on at `now` (e.g. 'diwali'), or null. */
export function festivalFor(entries: Entry[], now = Date.now()): string | null {
    let best: Entry | null = null;
    for (const e of entries) {
        const start = Date.parse(e.startsAt), end = Date.parse(e.endsAt);
        if (!ICONS[e.iconKey] || !(start <= now && now < end)) continue;
        if (!best || start > Date.parse(best.startsAt)) best = e; // overlap: the later one wins
    }
    return best ? best.iconKey : null;
}

/** The native icon name that should show at `now`, or null for the normal icon. */
export function iconFor(entries: Entry[], now = Date.now()): string | null {
    const key = festivalFor(entries, now);
    return key ? ICONS[key] : null;
}

// ─── Current festival, for the Home theme ───
let currentKey: string | null = null;
// Test builds only: Settings → Festival themes picks a theme to look at (icon unchanged).
// undefined = follow the schedule, null = force the normal look.
let previewKey: string | null | undefined;
const listeners = new Set<() => void>();
function publish() {
    const next = previewKey !== undefined ? previewKey : festivalFor(schedule);
    if (next === currentKey) return;
    currentKey = next;
    listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** Dev builds and APKs pointed at the dev API, never a store build. */
export const FESTIVAL_PREVIEW_ENABLED = __DEV__ || /dev-api/.test(API_BASE_URL);

export function setFestivalPreview(key: string | null | undefined) {
    if (!FESTIVAL_PREVIEW_ENABLED) return;
    previewKey = key;
    publish();
}
export const getFestivalPreview = () => previewKey;

/** The festival that's on now (a FESTIVAL_THEMES key), or null on a normal day. */
export function useFestivalKey(): string | null {
    return useSyncExternalStore(subscribe, () => currentKey, () => currentKey);
}

async function loadCached() {
    try {
        const raw = await AsyncStorage.getItem(CACHE_KEY);
        if (raw) ({ schedule, fetchedAt } = JSON.parse(raw));
    } catch { }
}

async function refresh() {
    if (!API_BASE_URL || Date.now() - fetchedAt < REFRESH_MS) return;
    try {
        const res = await fetch(`${API_BASE_URL}/app-icons`);
        if (!res.ok) return;
        const json = await res.json();
        const list = json?.data?.schedule;
        if (!Array.isArray(list)) return;
        schedule = list;
        fetchedAt = Date.now();
        await AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ schedule, fetchedAt }));
    } catch { } // offline: keep the cached schedule
}

async function apply() {
    if (!native?.supportsAlternateIcons || busy) return;
    // iOS refuses the change (and its alert) unless the app is on screen.
    if (Platform.OS === 'ios' && AppState.currentState !== 'active') return;
    busy = true;
    try {
        const want = iconFor(schedule);
        const current = native.getAppIconName() || null;
        if (want !== current) await native.setAlternateAppIcon(want);
    } catch { } finally {
        busy = false;
    }
}

/** Call once at app start: the Home theme and (where supported) the app icon. */
export function startFestivalIcons() {
    if (started || Platform.OS === 'web') return;
    started = true;

    const sync = async (applyNow: boolean) => {
        await refresh();
        publish();
        if (applyNow) await apply();
    };

    // Theme from the cache straight away. The icon waits a little: iOS can cancel an
    // icon change made while the app is still launching.
    loadCached().then(() => {
        publish();
        setTimeout(() => sync(Platform.OS === 'ios'), 2500);
    });
    // A festival can start or end while the app stays open.
    setInterval(publish, 60 * 1000);

    AppState.addEventListener('change', (state: AppStateStatus) => {
        if (state === 'active') sync(Platform.OS === 'ios');
        else if (Platform.OS === 'android' && state === 'background') apply();
    });
}

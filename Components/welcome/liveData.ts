// Live data for the new home's sections. Each hook loads once per mount and keeps
// whatever the API returns: no dummy fallback. Calls that need an account
// (celebrities, YouTube channels, brand deals) return nothing when logged out.
import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { checklistPercent, hasRateCard, profileChecklist } from '../../services/profileChecklist';
import { isCompanyRole } from '../../services/roles';
import {
    getBrandDirectory,
    getCelebrities,
    getMyBrandProfile,
    getMyBrandRequirements,
    getMyCreatorProfile,
    getMyFreelancerProfile,
    getOpenRequirements,
    getTopUsers,
    getUserCities,
    getYoutubeChannels,
} from '../../services/userService';

/** 1234 → "1.2K", 2500000 → "2.5M". */
export function compact(n: number | null | undefined): string {
    const v = Number(n) || 0;
    if (v < 1000) return String(v);
    const fmt = (x: number) => (x >= 100 || Number.isInteger(x) ? String(Math.round(x)) : x.toFixed(1).replace(/\.0$/, ''));
    if (v < 1_000_000) return `${fmt(v / 1000)}K`;
    if (v < 1_000_000_000) return `${fmt(v / 1_000_000)}M`;
    return `${fmt(v / 1_000_000_000)}B`;
}

type Loadable<T> = { data: T; loading: boolean };

/** Runs `load` when the token changes; `enabled` false skips the call. */
function useLoad<T>(empty: T, load: (token: string | null) => Promise<T>, deps: unknown[], enabled = true): Loadable<T> {
    const { token } = useAuth();
    const [state, setState] = useState<Loadable<T>>({ data: empty, loading: enabled });
    useEffect(() => {
        if (!enabled) { setState({ data: empty, loading: false }); return; }
        let alive = true;
        setState((s) => ({ ...s, loading: true }));
        load(token)
            .then((data) => { if (alive) setState({ data, loading: false }); })
            .catch(() => { if (alive) setState({ data: empty, loading: false }); });
        return () => { alive = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token, enabled, ...deps]);
    return state;
}

export type TopUser = {
    id: string;
    name: string | null;
    profilePicture: string | null;
    categoryNames: string[];
    location: string | null;
    followerCount: number;
    postCount: number;
    isVerified: boolean;
    isPremium: boolean;
    instagramHandle: string | null;
    facebookHandle: string | null;
    /** Entered on the profile (or filled after Instagram verification); null when not set. */
    instagramFollowers?: number | null;
    youtubeFollowers?: number | null;
    youtubeHandle?: string | null;
    /** Platforms whose account ownership was verified (YouTube / Facebook via Google / Meta login). */
    instagramVerified?: boolean;
    youtubeVerified?: boolean;
    facebookVerified?: boolean;
    /** Collab rating (null until someone rates them). */
    rating?: { average: number | null; count: number } | null;
    /** Finished collaborations (COMPLETED), and freelancer experience / hourly rate. */
    completedCollabs?: number;
    experienceLevel?: string | null;
    hourlyRate?: number | null;
    /** Public numbers from their biggest verified Instagram account; null when Instagram gave none. */
    instagram?: {
        username: string;
        followers: number | null;
        engagementRate: number | null;
        avgReelViews: number | null;
    } | null;
};

/**
 * The follower number a creator card shows: their Instagram followers when they have entered them,
 * otherwise how many people follow them on Digitag. The label says which one it is, so a small
 * Digitag count isn't mistaken for (or passed off as) an Instagram following.
 */
export function followerStat(u: { followerCount?: number | null; instagramFollowers?: number | null }): { value: number; label: string } {
    const ig = Number(u.instagramFollowers) || 0;
    return ig > 0 ? { value: ig, label: 'Instagram' } : { value: Number(u.followerCount) || 0, label: 'On DigiTag' };
}

export function useTopUsers(role: 'CREATOR' | 'FREELANCER', featured = false, limit = 10, sort?: 'followers' | 'instagram') {
    return useLoad<TopUser[]>([], async (token) => {
        const res = await getTopUsers(token, { role, featured, limit, sort });
        return res.success ? res.data : [];
    }, [role, featured, limit, sort]);
}

/** Creators ranked by verified Instagram followers (Brand home Top Creators). */
export const useTopInstagramCreators = (limit = 10) => useTopUsers('CREATOR', false, limit, 'instagram');

export const useTopCreators = (featured = false, limit = 10) => useTopUsers('CREATOR', featured, limit);

export type CityStat = { city: string; count: number; categoryCount: number };

export function useCreatorCities(limit = 12) {
    return useLoad<{ total: number; near: CityStat | null; cities: CityStat[] }>({ total: 0, near: null, cities: [] }, async (token) => {
        const res = await getUserCities(token, { role: 'CREATOR', limit });
        return res.data;
    }, [limit]);
}

export type Celebrity = {
    id: string;
    name: string;
    photoUrl: string | null;
    role: string | null;
    followerCount: number;
    isVerified: boolean;
    instagramHandle?: string | null;
    instagramFollowers?: number | null;
    youtubeUrl?: string | null;
    youtubeSubscribers?: number | null;
    brandIntegrations?: unknown;
};

export function useCelebrities() {
    const { token } = useAuth();
    return useLoad<Celebrity[]>([], async (t) => {
        const res = await getCelebrities(t as string);
        return res.success && Array.isArray(res.data) ? res.data : [];
    }, [], Boolean(token));
}

export type YoutubeChannel = {
    id: string;
    name: string;
    logoUrl: string | null;
    subscriberCount: number | null;
    category: string | null;
    isVerified?: boolean;
};

export function useYoutubeChannels() {
    const { token } = useAuth();
    return useLoad<YoutubeChannel[]>([], async (t) => {
        const res = await getYoutubeChannels(t as string);
        return res.success && Array.isArray(res.data) ? res.data : [];
    }, [], Boolean(token));
}

export type BrandDeal = {
    id: string;
    title: string | null;
    budget: string | null;
    category: string | null;
    createdAt: string;
    brandUser?: { brandProfile?: { name?: string | null; profilePicture?: string | null } | null } | null;
};

type DealsState = { items: BrandDeal[]; total: number; summary: { liveCount: number; weekBudget: number } | null };

/**
 * Open brand requirements ("brand deals") for Creators / Freelancers, with the total open
 * and the Paid Collabs summary (live count, open budget posted this week).
 */
export function useBrandDeals(limit = 6, sort: 'newest' | 'pay' = 'newest') {
    const { token, userRole } = useAuth();
    const canSee = Boolean(token) && (userRole === 'CREATOR' || userRole === 'FREELANCER');
    const state = useLoad<DealsState>({ items: [], total: 0, summary: null }, async (t) => {
        const res = await getOpenRequirements(t as string, { sort, limit });
        if (!res.success || !Array.isArray(res.data)) return { items: [], total: 0, summary: null };
        return { items: res.data, total: Number(res.meta?.total ?? res.data.length), summary: res.meta?.summary ?? null };
    }, [limit, sort], canSee);
    return { ...state, canSee };
}

export const dealBrandName = (d: BrandDeal) => d.brandUser?.brandProfile?.name || 'Brand';

/** "₹12,000 - ₹20,000" → "₹12K–20K"; anything unparseable is shown as typed. */
export function dealBudget(d: BrandDeal): string {
    const raw = String(d.budget || '').trim();
    if (!raw) return 'Budget on request';
    const nums = raw.replace(/,/g, '').match(/\d+(\.\d+)?/g);
    if (!nums) return raw;
    const k = (n: string) => compact(Number(n));
    return nums.length >= 2 ? `₹${k(nums[0])}–${k(nums[1])}` : `₹${k(nums[0])}${raw.includes('+') ? '+' : ''}`;
}

/** Upper end of a deal's budget, "+₹25K" style (for the hero's small chips). */
export function dealTop(d: BrandDeal | undefined): string {
    const nums = String(d?.budget || '').replace(/,/g, '').match(/\d+(\.\d+)?/g);
    if (!nums) return '₹—';
    return `+₹${compact(Math.max(...nums.map(Number)))}`;
}

/**
 * Text for the Creator hero's illustrated scenes (offer inbox, payout phone), from the three newest
 * open deals and this week's open budget. Without data (logged out / nothing open) the scenes show
 * neutral labels rather than made-up brands.
 */
export function useHeroDeals() {
    const { data, canSee } = useBrandDeals(3, 'newest');
    const items = data.items;
    const offer = (i: number) => {
        const d = items[i];
        if (!d) return { initial: '₹', name: canSee ? 'New deals soon' : 'Brand deal', line: 'Paid collab', short: 'Brand', amount: '₹—' };
        const name = dealBrandName(d);
        return {
            initial: name.charAt(0).toUpperCase(),
            name,
            line: `${d.category || d.title || 'Collab'} · ${dealBudget(d)}`,
            short: name.split(' ')[0],
            amount: dealTop(d),
        };
    };
    const weekBudget = data.summary?.weekBudget ?? 0;
    return {
        offers: [offer(0), offer(1), offer(2)],
        liveLabel: canSee ? `${data.total} live` : 'Live',
        weekBudget: `₹${weekBudget.toLocaleString('en-IN')}`,
    };
}

export const isRecent = (iso: string | undefined, days = 3) =>
    Boolean(iso) && Date.now() - new Date(iso as string).getTime() < days * 86_400_000;

export type ProfileCompletion = {
    role: 'CREATOR' | 'FREELANCER';
    percent: number;
    done: number;
    total: number;
    /** What to add next ("Add your portfolio"), null when everything is filled in. */
    next: string | null;
    photo: string | null;
};

const filled = (v: unknown) => (Array.isArray(v) ? v.length > 0 : v != null && String(v).trim() !== '');

/** The signed-in Creator's / Freelancer's own profile, scored over the fields brands look at. */
export function useProfileCompletion() {
    const { token, userRole } = useAuth();
    const role = userRole === 'CREATOR' || userRole === 'FREELANCER' ? userRole : null;
    return useLoad<ProfileCompletion | null>(null, async (t) => {
        // Same tasks as the Profile tab's checklist (services/profileChecklist), so both show one number.
        const res = role === 'FREELANCER' ? await getMyFreelancerProfile(t as string) : await getMyCreatorProfile(t as string);
        const p = res.success ? (res.data?.profile ?? res.data) : null;
        if (!p) return null;
        const isFreelancer = role === 'FREELANCER';
        const items = profileChecklist({
            profilePicture: p.profilePicture,
            bio: p.bio,
            instagramVerified: Array.isArray(p.instagramAccounts) && p.instagramAccounts.length > 0,
            hasRate: isFreelancer ? Number(p.hourlyRate) > 0 : hasRateCard(p),
            skills: Array.isArray(p.skills) ? p.skills : null,
            portfolioUrl: p.portfolioUrl,
        }, isFreelancer);
        const done = items.filter((i) => i.done).length;
        return {
            role: role as 'CREATOR' | 'FREELANCER',
            percent: checklistPercent(items),
            done,
            total: items.length,
            next: items.find((i) => !i.done)?.label ?? null,
            photo: p.profilePicture || null,
        };
    }, [role], Boolean(token && role));
}

export type BrandHomeStats = {
    percent: number;
    hasLogo: boolean;
    hasCategory: boolean;
    hasCity: boolean;
    views: number;
    pitches: number;
    hired: number;
    live: number;
};

/** The signed-in Brand's own profile completeness and campaign totals (Brand hero banners). */
export function useBrandHome() {
    const { token, userRole } = useAuth();
    return useLoad<BrandHomeStats | null>(null, async (t) => {
        const [profileRes, reqRes] = await Promise.all([getMyBrandProfile(t as string), getMyBrandRequirements(t as string)]);
        const p = profileRes.success ? profileRes.data : null;
        const reqs: any[] = reqRes.success && Array.isArray(reqRes.data) ? reqRes.data : [];
        const checks = p
            ? [filled(p.profilePicture), filled(p.industry), filled(p.city), filled(p.bio), filled(p.website), filled(p.instagramHandle) || filled(p.youtubeHandle)]
            : [];
        const sum = (k: string) => reqs.reduce((n, r) => n + (Number(r?.[k]) || 0), 0);
        return {
            percent: checks.length ? Math.round((checks.filter(Boolean).length / checks.length) * 100) : 0,
            hasLogo: Boolean(p && filled(p.profilePicture)),
            hasCategory: Boolean(p && filled(p.industry)),
            hasCity: Boolean(p && filled(p.city)),
            views: sum('viewCount'),
            pitches: sum('pitchCount'),
            hired: sum('filledCount'),
            live: reqs.filter((r) => r?.status === 'ACTIVE').length,
        };
    }, [], Boolean(token) && isCompanyRole(userRole));
}

export type DirectoryBrand = {
    id: string;
    userId: string;
    name: string | null;
    profilePicture: string | null;
    industry: string | null;
    location: string | null;
    website: string | null;
};

/** Agency home "Brands on DigiTag": approved brands (GET /brands/directory, agencies only). */
export function useBrandDirectory(limit = 10) {
    const { token, userRole } = useAuth();
    return useLoad<{ items: DirectoryBrand[]; total: number }>({ items: [], total: 0 }, async (tk) => {
        const res = await getBrandDirectory(tk as string, { limit });
        return { items: res.data as DirectoryBrand[], total: res.total };
    }, [limit], Boolean(token) && userRole === 'AGENCY');
}

/**
 * A celebrity's social reach: their Instagram followers + YouTube subscribers, or the total the admin
 * entered when those aren't set. It's what they bring to a campaign, not people following them on
 * Digitag, so cards label it "Reach" (the profile shows the Digitag follower count separately).
 */
export function celebrityReach(c: { followerCount?: number | null; instagramFollowers?: number | null; youtubeSubscribers?: number | null }): number {
    const social = (Number(c.instagramFollowers) || 0) + (Number(c.youtubeSubscribers) || 0);
    return social > 0 ? social : Number(c.followerCount) || 0;
}

/** Route params celebrity-profile expects (same as app/celebrities.tsx passes). */
export function celebrityRoute(c: Celebrity & Record<string, any>) {
    return {
        pathname: '/celebrity-profile',
        params: {
            id: c.id,
            name: c.name,
            role: c.role ?? '',
            followerCount: String(c.followerCount ?? 0),
            photoUrl: c.photoUrl ?? '',
            isVerified: c.isVerified ? 'true' : 'false',
            instagramHandle: c.instagramHandle ?? '',
            instagramFollowers: String(c.instagramFollowers ?? 0),
            youtubeUrl: c.youtubeUrl ?? '',
            youtubeSubscribers: String(c.youtubeSubscribers ?? 0),
            instagramAccounts: JSON.stringify(c.instagramAccounts ?? []),
            youtubeChannels: JSON.stringify(c.youtubeChannels ?? []),
            brandIntegrations: JSON.stringify(c.brandIntegrations ?? []),
        },
    };
}

/** Route params youtube-channel-detail expects (same as app/youtube-channels.tsx passes). */
export function channelRoute(ch: YoutubeChannel) {
    return {
        pathname: '/youtube-channel-detail',
        params: {
            channelId: ch.id,
            name: ch.name,
            subscriberCount: String(ch.subscriberCount ?? 0),
            category: ch.category ?? '',
            logoUrl: ch.logoUrl ?? '',
        },
    };
}

export const creatorRoute = (userId: string) => ({ pathname: '/creator-details', params: { userId } });

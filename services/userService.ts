import type { AppRole } from './roles';
import { DeviceEventEmitter } from 'react-native';
const RAW_BASE = (process.env.EXPO_PUBLIC_API_BASE_URL || '').trim().replace(/\s+/g, '');
// const API_BASE_URL = RAW_BASE && !/\/api\/v\d+\/?$/.test(RAW_BASE)
//     ? `${RAW_BASE.replace(/\/+$/, '')}/api/v1`
//     : RAW_BASE.replace(/\/+$/, '');
const API_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL || '')
    .trim()
    .replace(/\/+$/, '');

if (!RAW_BASE) {
    console.warn('EXPO_PUBLIC_API_BASE_URL is not defined in .env');
}

// A stalled connection (flaky mobile data, a DNS hiccup, a backend that
// accepts the connection but never responds) leaves a plain fetch() pending
// forever — it never resolves and never rejects. That's fatal at startup
// specifically: AuthContext's bootstrap awaits refreshToken() inside a
// try/finally whose finally { setIsLoading(false) } never runs if the await
// never settles, so app/index.tsx's logo screen (gated on isLoading) sits
// there permanently with no error, no crash, nothing to recover from short
// of force-quitting. Aborting after a timeout turns that hang into a normal
// rejection every existing catch block already handles.
const REQUEST_TIMEOUT_MS = 20000;

type Headers = Record<string, string>;

/** Thrown from `request()` so callers can inspect structured error details
 *  (retry-after seconds, attempts remaining, etc.) — not just the message. */
export class ApiRequestError extends Error {
    status: number;
    details: any;
    constructor(message: string, status: number, details?: any) {
        super(message);
        this.status = status;
        this.details = details;
    }
}

/** Turns a validation-error response into something a user can actually read.
 *  `details` (when present) is the backend's Joi error array —
 *  [{ path, message, source }] — whose `message` fields are already
 *  human-readable ("bio length must be less than or equal to 1000 characters
 *  long"); the bug this fixes was dumping the whole array via
 *  JSON.stringify(details) into the alert text instead of just extracting
 *  those messages. Falls back to the plain error message when there are no
 *  structured details (network errors, 500s, etc). */
function describeApiError(error: any): string {
    const details = error instanceof ApiRequestError ? error.details : null;
    if (Array.isArray(details) && details.length) {
        return details.map((d: any) => d?.message).filter(Boolean).join('\n');
    }
    return error?.message || 'Something went wrong';
}

// Token refresh callback — set by AuthContext to avoid circular imports
let _refreshTokenFn: (() => Promise<string | null>) | null = null;
export function setRefreshTokenCallback(fn: () => Promise<string | null>) {
    _refreshTokenFn = fn;
}

// Fired once when the backend reports the signed-in account as suspended/deleted
// (details.code === 'ACCOUNT_SUSPENDED') — set by AuthContext to force a clean
// logout with a real message, instead of every screen just failing silently.
let _accountSuspendedFn: (() => void) | null = null;
export function setAccountSuspendedCallback(fn: () => void) {
    _accountSuspendedFn = fn;
}
let _suspendedHandledOnce = false;
/** Call after any successful login so a future suspension (on this or a
 *  different account, same app session) can trigger the callback again. */
export function resetAccountSuspendedGuard() {
    _suspendedHandledOnce = false;
}

/** Optional page request for list endpoints (backend returns meta.hasNextPage when sent). */
export type PageParams = { page: number; limit: number };
const pageQs = (paging?: PageParams) => (paging ? `page=${paging.page}&limit=${paging.limit}` : '');
const withQs = (path: string, extra: string) => (extra ? `${path}${path.includes('?') ? '&' : '?'}${extra}` : path);

async function request(path: string, options: RequestInit = {}, _retry = true) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    let res: Response;
    try {
        // React Native's fetch doesn't reliably honor AbortController.abort()
        // on every RN/Hermes version/platform combo — abort() sometimes fires
        // with nothing downstream ever checking the signal, silently doing
        // nothing while the original hang (the whole reason this exists)
        // continues (confirmed live: this exact stalled state, on a build
        // that already had the AbortController code, sat stuck for over a
        // minute). Racing a plain timer promise guarantees this await settles
        // on schedule regardless of whether abort() actually cancels anything
        // at the native layer — the in-flight request may keep running in the
        // background, but the caller is never stuck waiting on it again.
        res = await Promise.race([
            fetch(`${API_BASE_URL}${path}`, { ...options, signal: controller.signal }),
            new Promise<never>((_, reject) => {
                // Fires after the same deadline as the abort() call above —
                // this is the backstop, not a second, shorter timeout.
                setTimeout(() => reject(Object.assign(new Error('timeout'), { name: 'AbortError' })), REQUEST_TIMEOUT_MS);
            }),
        ]);
    } catch (err: any) {
        if (err?.name === 'AbortError') {
            throw new ApiRequestError('Request timed out — check your connection and try again.', 0, null);
        }
        throw err;
    } finally {
        clearTimeout(timeoutId);
    }
    let json: any = null;
    try { json = await res.json(); } catch { /* empty body */ }

    // Auto-refresh on 401 (expired access token)
    if (res.status === 401 && _retry && _refreshTokenFn) {
        const newToken = await _refreshTokenFn();
        if (newToken) {
            const newOptions = {
                ...options,
                headers: {
                    ...(options.headers as Record<string, string> || {}),
                    Authorization: `Bearer ${newToken}`,
                },
            };
            return request(path, newOptions, false);
        }
    }

    // 429s used to surface as a generic failure, so every screen just rendered
    // its empty state — the app looked like all the data had vanished (and a
    // profile that loaded fine a second ago read "Profile not found") with no
    // hint that the server was throttling. Give it a message the UI can show.
    if (res.status === 429) {
        throw new ApiRequestError(
            'Too many requests — please wait a moment and try again.',
            429,
            json?.details ?? null,
        );
    }

    if (res.status === 403 && json?.details?.code === 'ACCOUNT_SUSPENDED' && _accountSuspendedFn && !_suspendedHandledOnce) {
        _suspendedHandledOnce = true;
        _accountSuspendedFn();
    }

    if (!res.ok) {
        throw new ApiRequestError(
            json?.message || `Request failed: ${res.status}`,
            res.status,
            json?.details ?? null,
        );
    }
    return json;
}

export const authHeaders = (token: string): Headers => ({
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0'
});

// Same as authHeaders, but for endpoints a guest (no token) can also call —
// omits Authorization entirely instead of sending "Bearer null".
export const optionalAuthHeaders = (token?: string | null): Headers => {
    const { Authorization, ...rest } = authHeaders(token || '');
    return token ? { ...rest, Authorization } : rest;
};

/** GET /config — remote feature flags, no auth required. Currently just
 *  premiumEnabled: a server-side kill switch for the whole Premium surface
 *  so it can be shown/hidden without an app rebuild. */
export const getRemoteConfig = async (token?: string | null) => {
    try {
        // Authenticated so the backend can apply the Apple-reviewer override
        // (that account always sees Premium regardless of the global flag) —
        // an unauthenticated call only ever gets the global flag.
        const body = await request('/config', { method: 'GET', headers: optionalAuthHeaders(token) });
        return { success: true, data: body?.data as { premiumEnabled: boolean } };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/* ─────────────────────────── AUTH ─────────────────────────── */

/** POST /auth/send-otp — backend returns OTP policy (cooldown, expiry, length). */
export const requestOtp = async (
    phoneNumber: string,
    role: 'CREATOR' | 'FREELANCER' = 'CREATOR',
) => {
    try {
        console.log(`📱 Requesting OTP as ${role}...`);
        const body = await request('/auth/send-otp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mobileNumber: phoneNumber, role }),
        });
        return { success: true, ...(body?.data ?? {}) };
    } catch (error: any) {
        console.warn('❌ requestOtp error:', error.message);
        const details = error instanceof ApiRequestError ? error.details : null;
        return {
            success: false,
            error: error.message,
            retryAfterSeconds: details?.retryAfterSeconds ?? undefined,
        };
    }
};

/** POST /auth/verify-otp — backend returns profile map + active role. */
export const verifyOtp = async (
    phoneNumber: string,
    otp: string,
    role: 'CREATOR' | 'FREELANCER' = 'CREATOR',
) => {
    try {
        console.log(`🔐 Verifying OTP as ${role}...`);
        const body = await request('/auth/verify-otp', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mobileNumber: phoneNumber, code: otp, role }),
        });
        const data = body?.data ?? {};
        const token = data?.tokens?.accessToken ?? '';
        console.log(`✅ OTP verified. Token: ${token ? 'yes' : 'NOT PROVIDED'}`);
        return {
            success: true,
            token,
            refreshToken: data?.tokens?.refreshToken,
            user: data?.user,
            isNewUser: data?.isNewUser,
            activeRole: data?.activeRole as 'CREATOR' | 'FREELANCER' | undefined,
            profiles: data?.profiles as { CREATOR: boolean; FREELANCER: boolean } | undefined,
            availableRoles: (data?.availableRoles || []) as Array<'CREATOR' | 'FREELANCER'>,
            isProfileCompleted: data?.isProfileCompleted,
        };
    } catch (error: any) {
        console.warn('❌ verifyOtp error:', error.message);
        const details = error instanceof ApiRequestError ? error.details : null;
        return {
            success: false,
            error: error.message,
            attemptsRemaining: details?.attemptsRemaining as number | undefined,
        };
    }
};

/** POST /auth/verify-firebase — backend returns profile map + active role using Firebase idToken. */
export const verifyFirebaseToken = async (
    idToken: string,
    role: AppRole = 'CREATOR',
) => {
    try {
        console.log(`🔐 Verifying Firebase token for role ${role}...`);
        const body = await request('/auth/verify-firebase', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idToken, role }),
        });
        const data = body?.data ?? {};
        const token = data?.tokens?.accessToken ?? '';
        console.log(`✅ Firebase OTP verified. Token: ${token ? 'yes' : 'NOT PROVIDED'}`);
        return {
            success: true,
            token,
            refreshToken: data?.tokens?.refreshToken,
            user: data?.user,
            isNewUser: data?.isNewUser,
            activeRole: data?.activeRole as AppRole | undefined,
            profiles: data?.profiles as { CREATOR: boolean; FREELANCER: boolean; BRAND?: boolean; AGENCY?: boolean } | undefined,
            availableRoles: (data?.availableRoles || []) as AppRole[],
            isProfileCompleted: data?.isProfileCompleted,
        };
    } catch (error: any) {
        console.warn('❌ verifyFirebaseToken error:', error.message);
        const details = error instanceof ApiRequestError ? error.details : null;
        return {
            success: false,
            error: error.message,
            attemptsRemaining: details?.attemptsRemaining as number | undefined,
        };
    }
};

/** POST /auth/switch-role — change the active role for the current account. */
export const switchRole = async (token: string, role: AppRole) => {
    try {
        const body = await request('/auth/switch-role', {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify({ role }),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** POST /auth/refresh-token */
export const refreshToken = async (rToken: string) => {
    try {
        const body = await request('/auth/refresh-token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken: rToken }),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** POST /auth/logout */
export const logoutSession = async (rToken?: string) => {
    try {
        await request('/auth/logout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken: rToken }),
        });
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/**
 * GET /auth/me — current authenticated user with nested profile.
 * Returns shape `{ profile, role, user }` for screen compatibility; the
 * nested `profile` is the role-specific creator/freelancer profile (or the
 * raw user if no role profile exists yet).
 */
export const getFullProfile = async (token: string) => {
    try {
        const body = await request('/auth/me', {
            method: 'GET',
            headers: authHeaders(token),
        });
        const user = body?.data ?? null;
        // Pick the profile matching the active role so dual-role accounts don't
        // accidentally show the "wrong" nested profile.
        const active = user?.activeRole || user?.role;
        // Brands and Agencies keep their name and logo on brandProfile (the Home
        // header showed "Welcome to Digitag" for them because this skipped it).
        const isCompany = active === 'BRAND' || active === 'AGENCY';
        const profile =
            (isCompany ? user?.brandProfile : active === 'FREELANCER' ? user?.freelancerProfile : user?.creatorProfile)
            || user?.creatorProfile
            || user?.freelancerProfile
            || user;
        return {
            success: true,
            data: {
                profile,
                role: active,
                user,
                profiles: user?.profiles as { CREATOR: boolean; FREELANCER: boolean } | undefined,
                availableRoles: (user?.availableRoles || []) as Array<'CREATOR' | 'FREELANCER'>,
            },
        };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/* ─────────────────────────── USER ─────────────────────────── */

/** GET /users/onboarding-status */
export const getOnboardingStatus = async (token: string) => {
    try {
        const body = await request('/users/onboarding-status', {
            method: 'GET',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/**
 * Derives creator approval-style status from /users/onboarding-status so
 * existing screens that expect `{ creatorStatus: 'APPROVED' | 'PENDING' }`
 * keep working. Backend no longer has an approval flow.
 */
export const checkCreatorStatus = async (token: string) => {
    const res = await getOnboardingStatus(token);
    if (!res.success) return res;
    const status = res.data?.isProfileCompleted ? 'APPROVED' : 'PENDING';
    return { success: true, data: { ...res.data, creatorStatus: status, status } };
};

/** GET /users/:id/stats — followerCount, followingCount, collabCount */
export const getUserStats = async (token: string | null, id?: string) => {
    try {
        const path = id ? `/users/${id}/stats` : '/users/me/stats';
        const body = await request(path, {
            method: 'GET',
            headers: optionalAuthHeaders(token),
        });
        return { success: true, data: body?.data as { followerCount: number; followingCount: number; collabCount: number } | null };
    } catch (error: any) {
        return { success: false, data: null, error: error.message };
    }
};

/** GET /users/by-tag/:tagId — resolves a public tagId (share-link handle) to a userId. Works for guests too. */
export const getUserIdByTag = async (token: string | null, tagId: string) => {
    try {
        const body = await request(`/users/by-tag/${encodeURIComponent(tagId)}`, {
            method: 'GET',
            headers: optionalAuthHeaders(token),
        });
        return { success: true, data: body?.data as { userId: string } | null };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** GET /users/:id — public profile browsing, works with or without a token */
export const getUserById = async (id: string, token: string | null) => {
    try {
        const body = await request(`/users/${id}`, {
            method: 'GET',
            headers: optionalAuthHeaders(token),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/* ─────────────────────── CATEGORIES ───────────────────────── */

/** GET /categories */
export const getCategories = async (opts: { role?: string; search?: string } = {}) => {
    try {
        const qs = new URLSearchParams();
        if (opts.role) qs.set('role', opts.role);
        if (opts.search) qs.set('search', opts.search);
        const path = `/categories${qs.toString() ? `?${qs}` : ''}`;
        const body = await request(path, { method: 'GET' });
        return { success: true, data: body?.data ?? [] };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/* ──────────────────────── CREATORS ────────────────────────── */

/** GET /creators/profile/me */
export const getMyCreatorProfile = async (token: string) => {
    try {
        const body = await request('/creators/profile/me', {
            method: 'GET',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/**
 * POST /creators/profile — create creator profile for the authenticated user.
 * Accepts legacy callsite shape; maps `instagram` handle → `instagramLink` URL.
 * Note: backend expects `categoryId` (UUID). Pass it when the UI switches to
 * a category selector fed by GET /categories.
 */
export const submitCreatorApplication = async (formData: any, token: string) => {
    try {
        console.log('🚀 Submitting Creator Profile...');
        const body = await request('/creators/profile', {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify(formData),
        });
        console.log('✅ Creator profile created');
        return { success: true, data: body?.data };
    } catch (error: any) {
        console.warn('❌ submitCreatorApplication error:', error.message, error?.details);
        return { success: false, error: describeApiError(error) };
    }
};

/** PUT /creators/profile */
export const updateCreatorProfile = async (data: any, token: string) => {
    console.log('🚀 Updating Creator Profile... Payload:', JSON.stringify(data, null, 2));
    try {
        const body = await request('/creators/profile', {
            method: 'PUT',
            headers: authHeaders(token),
            body: JSON.stringify(data),
        });
        console.log('✅ Creator Profile updated successfully');
        return { success: true, data: body?.data };
    } catch (error: any) {
        console.warn('❌ updateCreatorProfile error:', error.message, error?.details);
        return { success: false, error: describeApiError(error) };
    }
};

/** GET /creators/:id */
export const getCreatorById = async (id: string, token: string) => {
    try {
        const body = await request(`/creators/${id}`, {
            method: 'GET',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/* ─────────────────────── FREELANCERS ──────────────────────── */

/** GET /freelancers/profile/me */
export const getMyFreelancerProfile = async (token: string) => {
    try {
        const body = await request('/freelancers/profile/me', {
            method: 'GET',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** POST /freelancers/profile */
export const createFreelancerProfile = async (data: any, token: string) => {
    try {
        const body = await request('/freelancers/profile', {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify(data),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: describeApiError(error) };
    }
};

/** PUT /freelancers/profile */
export const updateFreelancerProfile = async (data: any, token: string) => {
    console.log('🚀 Updating Freelancer Profile... Payload:', JSON.stringify(data, null, 2));
    try {
        const body = await request('/freelancers/profile', {
            method: 'PUT',
            headers: authHeaders(token),
            body: JSON.stringify(data),
        });
        console.log('✅ Freelancer Profile updated successfully');
        return { success: true, data: body?.data };
    } catch (error: any) {
        console.warn('❌ updateFreelancerProfile error:', error.message, error?.details);
        return { success: false, error: describeApiError(error) };
    }
};

/** GET /freelancers/:id */
export const getFreelancerById = async (id: string, token: string) => {
    try {
        const body = await request(`/freelancers/${id}`, {
            method: 'GET',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/* ─────────────────────────── BRANDS ───────────────────────── */

/** GET /brands/profile/me */
export const getMyBrandProfile = async (token: string) => {
    try {
        const body = await request('/brands/profile/me', {
            method: 'GET',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** POST /brands/profile */
export const createBrandProfile = async (data: any, token: string) => {
    try {
        const body = await request('/brands/profile', {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify(data),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: describeApiError(error) };
    }
};

/** PUT /brands/profile */
export const updateBrandProfile = async (data: any, token: string) => {
    try {
        const body = await request('/brands/profile', {
            method: 'PUT',
            headers: authHeaders(token),
            body: JSON.stringify(data),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: describeApiError(error) };
    }
};

/** GET /brands/:id */
export const getBrandById = async (id: string, token: string) => {
    try {
        const body = await request(`/brands/${id}`, {
            method: 'GET',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/**
 * GET /brands/me/status — the real approvalStatus/rejectionReason, replacing
 * the isProfileCompleted-derived fake status checkCreatorStatus uses.
 */
export const checkBrandStatus = async (token: string) => {
    try {
        const body = await request('/brands/me/status', {
            method: 'GET',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/* ──────────────────── BRAND HOME TAB CONTENT ──────────────────── */

/** GET /youtube-channels */
export const getYoutubeChannels = async (token: string, paging?: PageParams) => {
    try {
        const body = await request(withQs('/youtube-channels', pageQs(paging)), { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: body?.data ?? [], meta: body?.meta };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** GET /ad-types */
export const getAdTypes = async (token: string) => {
    try {
        const body = await request('/ad-types', { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: body?.data ?? [] };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** GET /celebrities */
export const getCelebrities = async (token: string, paging?: PageParams) => {
    try {
        const body = await request(withQs('/celebrities', pageQs(paging)), { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: body?.data ?? [], meta: body?.meta };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

export type CelebrityRequestStatus = 'PENDING' | 'CONTACTED' | 'ACCEPTED' | 'DECLINED' | 'CANCELLED';
export interface CelebrityRequest {
    id: string;
    kind: 'COLLAB' | 'MESSAGE';
    status: CelebrityRequestStatus;
    message: string;
    campaignName: string | null;
    budget: number | null;
    adminNote: string | null;
    createdAt: string;
    celebrity: { id: string; name: string; photoUrl: string | null };
}

/** GET /celebrities/:id/follow — { isFollowing, followers } (followers = app users) */
export const getCelebrityFollow = async (token: string, celebrityId: string) => {
    try {
        const body = await request(`/celebrities/${celebrityId}/follow`, { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: body?.data as { isFollowing: boolean; followers: number } };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** POST / DELETE /celebrities/:id/follow */
export const setCelebrityFollow = async (token: string, celebrityId: string, follow: boolean) => {
    try {
        const body = await request(`/celebrities/${celebrityId}/follow`, { method: follow ? 'POST' : 'DELETE', headers: authHeaders(token) });
        return { success: true, data: body?.data as { isFollowing: boolean; followers: number } };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** POST /celebrities/:id/requests — handled by the DigiTag team */
export const sendCelebrityRequest = async (
    token: string,
    celebrityId: string,
    data: { kind: 'COLLAB' | 'MESSAGE'; message: string; campaignName?: string; budget?: number | null },
) => {
    try {
        const body = await request(`/celebrities/${celebrityId}/requests`, {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify(data),
        });
        return { success: true, data: body?.data as CelebrityRequest };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** GET /celebrities/requests/mine (optionally for one celebrity) */
export const getMyCelebrityRequests = async (token: string, celebrityId?: string) => {
    try {
        const q = celebrityId ? `?celebrityId=${celebrityId}` : '';
        const body = await request(`/celebrities/requests/mine${q}`, { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: (body?.data ?? []) as CelebrityRequest[] };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** POST /brand-requirements — a Brand's "Who are you looking for?" post */
export const createBrandRequirement = async (data: {
    targetType?: 'CREATORS' | 'AGENCIES';
    /** Also show a CREATORS requirement to freelancers. */
    freelancersCanSee?: boolean;
    /** Push the campaign to creators / freelancers whose profile category matches. */
    autoInvite?: boolean;
    /** ISO time; applications close at the end of that day (IST). */
    applyBy?: string | null;
    /** Up to 3 reference images, already uploaded via uploadImage(..., 'posts'). */
    imageUrls?: string[];
    imageKeys?: string[];
    title?: string;
    category?: string;
    budget?: string;
    creatorCountMin?: number;
    creatorCountMax?: number;
    genderPreference?: string;
    deliverables?: string;
    visibility?: string;
    message?: string;
}, token: string) => {
    try {
        const body = await request('/brand-requirements', {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify(data),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: describeApiError(error) };
    }
};

/** GET /brand-requirements/mine */
export type CampaignSummary = {
    live: number;
    closingSoon: number;
    newResponses: number;
    hired: number;
    byStatus: { active: number; closed: number; done: number };
};

/** GET /brand-requirements/mine — my campaigns with response counts; meta.summary drives the dashboard header. */
export const getMyBrandRequirements = async (token: string, opts: { targetType?: 'CREATORS' | 'AGENCIES'; status?: 'active' | 'closed' | 'done' } = {}, paging?: PageParams) => {
    try {
        const qs = new URLSearchParams(paging ? { page: String(paging.page), limit: String(paging.limit) } : { limit: '100' });
        if (opts.targetType) qs.set('targetType', opts.targetType);
        if (opts.status) qs.set('status', opts.status);
        const body = await request(`/brand-requirements/mine?${qs}`, { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: body?.data ?? [], meta: body?.meta, summary: (body?.meta?.summary ?? null) as CampaignSummary | null };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

export type BrandAnalytics = {
    window: number;
    campaigns: { total: number; active: number; completed: number; closed: number };
    campaignViews: number;
    responses: {
        total: number;
        byStatus: Record<string, number>;
        accepted: number;
        responseRate: number;
        acceptRate: number;
        inWindow: number;
        previousWindow: number;
        byRole: Record<string, number>;
    };
    creatorsPartnered: number;
    followers: { total: number; newInWindow: number };
    profileViews: { total: number; inWindow: number };
    adRequests: Record<string, number>;
    celebrityRequests: Record<string, number>;
    daily: { responses: { date: string; count: number }[]; profileViews: { date: string; count: number }[] };
    topCampaigns: { id: string; title: string | null; status: string; viewCount: number; responses: number; createdAt: string }[];
};

/** GET /brands/analytics — the brand's real campaign / response / reach numbers. */
export const getBrandAnalytics = async (token: string, days: 7 | 30 = 7) => {
    try {
        const body = await request(`/brands/analytics?days=${days}`, { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: body?.data as BrandAnalytics };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** GET /follows/:userId/similar — same-role profiles sharing a category. */
export const getSimilarProfiles = async (token: string, userId: string, limit = 6) => {
    try {
        const body = await request(`/follows/${userId}/similar?limit=${limit}`, { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: (body?.data ?? []) as any[] };
    } catch (error: any) {
        return { success: false, error: error.message, data: [] as any[] };
    }
};

/** GET /brand-requirements/open — "Opportunities For You" (Creator/Freelancer only) */
export const getOpenRequirements = async (
    token: string,
    filters: {
        category?: string;
        targetType?: 'CREATORS' | 'AGENCIES';
        /** Paid Collabs niche chip, matched against title/brief/brand industry. */
        niche?: string;
        sort?: 'best' | 'newest' | 'pay';
        page?: number;
        limit?: number;
    } = {},
) => {
    try {
        const qs = new URLSearchParams(
            Object.entries(filters).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)]),
        );
        const path = `/brand-requirements/open${qs.toString() ? `?${qs}` : ''}`;
        const body = await request(path, { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: body?.data ?? [], meta: body?.meta ?? null };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** GET /brand-requirements/:id */
export const getBrandRequirementById = async (token: string, id: string) => {
    try {
        const body = await request(`/brand-requirements/${id}`, { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/* ─────────────────── CHANNELS & AD REQUESTS ─────────────────── */

export type ChannelType = 'TV' | 'YOUTUBE' | 'RADIO' | 'OTT' | 'PRINT' | 'DIGITAL' | 'OTHER';

/** GET /channels — TV / YouTube / … channels with their ad types and starting price */
export const listChannels = async (token: string, filters: { type?: ChannelType; category?: string; search?: string; limit?: number } = {}) => {
    try {
        const qs = new URLSearchParams(
            Object.entries(filters).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)]),
        );
        const body = await request(`/channels${qs.toString() ? `?${qs}` : ''}`, { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: body?.data ?? [] };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** GET /channels/:id — profile, ad types, starting price and past brand collaborations */
export const getChannelById = async (token: string, id: string) => {
    try {
        const body = await request(`/channels/${id}`, { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** GET /channels/:id/catalog — the channel's rate card */
export const getChannelCatalog = async (token: string, id: string) => {
    try {
        const body = await request(`/channels/${id}/catalog`, { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: body?.data ?? [] };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** POST /ad-requests — a brand's quotation request to a channel */
export const createAdRequest = async (token: string, data: {
    channelId: string;
    campaignName?: string;
    brief?: string;
    startDate?: string | null;
    endDate?: string | null;
    budget?: number | null;
    items: { catalogItemId: string; quantity: number; notes?: string }[];
}) => {
    try {
        const body = await request('/ad-requests', {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify(data),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: describeApiError(error) };
    }
};

/** GET /ad-requests — the brand's own requests */
export const listMyAdRequests = async (token: string, status?: string, paging?: PageParams) => {
    try {
        const body = await request(withQs(`/ad-requests${status ? `?status=${status}` : ''}`, pageQs(paging)), { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: body?.data ?? [], meta: body?.meta };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** GET /ad-requests/:id — items and the channel's status history */
export const getAdRequestById = async (token: string, id: string) => {
    try {
        const body = await request(`/ad-requests/${id}`, { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** POST /ad-requests/:id/notes — brand replies to the channel (channel gets an email). */
export const addAdRequestNote = async (token: string, id: string, note: string) => {
    try {
        const body = await request(`/ad-requests/${id}/notes`, {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify({ note }),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: describeApiError(error) };
    }
};

/** POST /ad-requests/:id/cancel */
export const cancelAdRequest = async (token: string, id: string, note?: string) => {
    try {
        const body = await request(`/ad-requests/${id}/cancel`, {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify(note ? { note } : {}),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: describeApiError(error) };
    }
};

/* ───────────────────────── POSTS ──────────────────────────── */

type PostPayload = {
    description: string;
    location?: string;
    collaborationType?: 'PAID' | 'UNPAID';
    imageUrl?: string;
    imageKey?: string;
    category?: string;
    budget?: string;
    /** Omit entirely to keep the post live forever. */
    boostHours?: 4 | 12 | 24 | 48;
};

/**
 * POST /posts — accepts up to 3 local image file URIs (portfolio-category
 * posts), sent via multipart/form-data as repeated "images" fields — the
 * backend accepts .array('images', 3), and every non-portfolio post just
 * sends one. Without any images, sends JSON.
 */
export const createPost = async (
    payload: PostPayload,
    token: string,
    imageFiles?: { uri: string; name?: string; type?: string }[],
) => {
    try {
        const url = `${API_BASE_URL}/posts`;
        let res: Response;
        if (imageFiles && imageFiles.length > 0) {
            const form = new FormData();
            form.append('description', payload.description);
            if (payload.location) form.append('location', payload.location);
            if (payload.collaborationType) form.append('collaborationType', payload.collaborationType);
            if (payload.category) form.append('category', payload.category);
            if (payload.budget) form.append('budget', payload.budget);
            if (payload.boostHours) form.append('boostHours', String(payload.boostHours));
            imageFiles.forEach((imageFile, i) => {
                form.append('images', {
                    uri: imageFile.uri,
                    name: imageFile.name || `upload-${i}.jpg`,
                    type: imageFile.type || 'image/jpeg',
                } as any);
            });
            res = await fetch(url, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
                body: form,
            });
        } else {
            res = await fetch(url, {
                method: 'POST',
                headers: authHeaders(token),
                body: JSON.stringify(payload),
            });
        }
        const body = await res.json().catch(() => null);
        if (!res.ok) throw new Error(body?.message || `Request failed: ${res.status}`);
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** PUT /posts/:id */
export const updatePost = async (
    id: string,
    payload: Partial<PostPayload> & { isActive?: boolean },
    token: string,
) => {
    try {
        const body = await request(`/posts/${id}`, {
            method: 'PUT',
            headers: authHeaders(token),
            body: JSON.stringify(payload),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** DELETE /posts/:id */
export const deletePost = async (id: string, token: string) => {
    try {
        await request(`/posts/${id}`, {
            method: 'DELETE',
            headers: authHeaders(token),
        });
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** GET /posts/user/:userId — posts authored by a specific user */
export const getUserPosts = async (
    userId: string,
    token: string | null,
    params: Record<string, string> = {},
) => {
    try {
        const qs = new URLSearchParams(params);
        const path = `/posts/user/${userId}${qs.toString() ? `?${qs}` : ''}`;
        const body = await request(path, { method: 'GET', headers: optionalAuthHeaders(token) });
        return { success: true, data: body?.data ?? [], meta: body?.meta };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** GET /posts/me */
export const getMyPosts = async (token: string, params: Record<string, string> = {}) => {
    try {
        const qs = new URLSearchParams(params);
        const path = `/posts/me${qs.toString() ? `?${qs}` : ''}`;
        const body = await request(path, { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: body?.data ?? [], meta: body?.meta };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** GET /posts/:id */
export const getPostById = async (id: string, token: string | null) => {
    try {
        const body = await request(`/posts/${id}`, {
            method: 'GET',
            headers: optionalAuthHeaders(token),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

export const toggleSavePost = async (postId: string, token: string, currentlySaved: boolean) => {
    try {
        const body = await request(`/posts/${postId}/save`, {
            method: currentlySaved ? 'DELETE' : 'POST',
            headers: authHeaders(token),
        });
        // Tell every screen holding its own saved set (Home, Explore, post cards)
        // so unsaving from Saved Posts doesn't leave a stale filled bookmark.
        DeviceEventEmitter.emit(SAVED_POST_EVENT, { postId, saved: !currentlySaved });
        return { success: true, saved: !currentlySaved, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

export const SAVED_POST_EVENT = 'savedPostChanged';
/** Subscribe to save/unsave anywhere in the app; returns an unsubscribe fn. */
export const onSavedPostChange = (cb: (e: { postId: string; saved: boolean }) => void) => {
    const sub = DeviceEventEmitter.addListener(SAVED_POST_EVENT, cb);
    return () => sub.remove();
};

/** Apply a save event to a Set held in React state. */
export const applySavedChange = (prev: Set<string>, e: { postId: string; saved: boolean }) => {
    if (prev.has(e.postId) === e.saved) return prev;
    const next = new Set(prev);
    if (e.saved) next.add(e.postId); else next.delete(e.postId);
    return next;
};

export const getSavedPostIds = async (token: string) => {
    try {
        const body = await request('/posts/saved/ids', { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: body?.data as string[] };
    } catch (error: any) {
        return { success: false, error: error.message, data: [] as string[] };
    }
};

// ── Shortlist (Brands / Agencies save creators & freelancers) ──
export const getShortlistIds = async (token: string) => {
    try {
        const body = await request('/shortlist/ids', { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: (body?.data ?? []) as string[] };
    } catch (error: any) {
        return { success: false, error: error.message, data: [] as string[] };
    }
};

export const getShortlist = async (token: string, paging?: PageParams) => {
    try {
        const body = await request(withQs('/shortlist', pageQs(paging)), { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: (body?.data ?? []) as any[], meta: body?.meta };
    } catch (error: any) {
        return { success: false, error: error.message, data: [] as any[] };
    }
};

export const setShortlisted = async (token: string, userId: string, on: boolean) => {
    try {
        await request(`/shortlist/${userId}`, { method: on ? 'POST' : 'DELETE', headers: authHeaders(token) });
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

export const getSavedPosts = async (token: string, paging?: PageParams) => {
    try {
        const body = await request(withQs('/posts/saved/list', pageQs(paging)), { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: body?.data, meta: body?.meta };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/* ───────────────────────── FEED ───────────────────────────── */

/** GET /feed */
export const getFeed = async (token: string | null, params: Record<string, string> = {}) => {
    try {
        const qs = new URLSearchParams(params);
        const path = `/feed${qs.toString() ? `?${qs}` : ''}`;
        const body = await request(path, { method: 'GET', headers: optionalAuthHeaders(token) });
        return { success: true, data: body?.data ?? [], meta: body?.meta };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/* ──────────────────────── UPLOADS ─────────────────────────── */

/** POST /uploads/image — multipart upload; returns { key, url } */
export const uploadImage = async (
    file: { uri: string; name?: string; type?: string },
    token: string,
    folder: 'profiles' | 'posts' | 'chat' = 'profiles',
) => {
    try {
        const form = new FormData();
        form.append('image', {
            uri: file.uri,
            name: file.name || 'upload.jpg',
            type: file.type || 'image/jpeg',
        } as any);
        const res = await fetch(`${API_BASE_URL}/uploads/image?folder=${folder}`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` },
            body: form,
        });
        const body = await res.json().catch(() => null);
        if (!res.ok) throw new Error(body?.message || `Upload failed: ${res.status}`);
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** POST /uploads/presigned */
export const getPresignedUpload = async (
    payload: { originalName: string; mimeType: string; prefix?: string },
    token: string,
) => {
    try {
        const body = await request('/uploads/presigned', {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify(payload),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/* ─────────────────────── COLLABORATIONS ───────────────────── */

/** POST /collaborations — send a collab request */
export const sendCollaboration = async (
    token: string,
    payload: {
        receiverId: string;
        postId?: string;
        requirementId?: string;
        message?: string;
        /** Apply to Collab — creator's quote in whole rupees. */
        quoteAmount?: number | null;
        /** Apply to Collab — links to past work (max 6). */
        sampleLinks?: string[];
    },
) => {
    try {
        const body = await request('/collaborations', {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify(payload),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** GET /collaborations?direction=incoming|outgoing&status=... */
export const listCollaborations = async (
    token: string,
    params: {
        direction?: 'incoming' | 'outgoing' | 'all';
        // One status, or a comma list like 'ACCEPTED,COMPLETED'.
        status?: string;
        requirementId?: string;
    } = {},
    paging?: PageParams,
) => {
    try {
        const qs = new URLSearchParams(params as any);
        const path = withQs(`/collaborations${qs.toString() ? `?${qs}` : ''}`, pageQs(paging));
        const body = await request(path, { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: body?.data ?? [], meta: body?.meta };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** GET /collaborations/with/:userId — collab between me and other user (or null).
 *  Pass postId when the caller cares about one specific post's collaboration
 *  state (e.g. post-detail) rather than the most recent collab overall. */
/** Collaboration state for every one of a user's posts, keyed by postId.
 *  Replaces calling getCollaborationWith once per post — that fanned out to
 *  one request per post on every profile open and was a major contributor to
 *  hitting the API rate limit while browsing. */
export const getCollaborationsWithByPost = async (token: string, userId: string) => {
    try {
        const body = await request(`/collaborations/with/${userId}/by-post`, {
            method: 'GET',
            headers: authHeaders(token),
        });
        return { success: true, data: (body?.data ?? {}) as Record<string, any> };
    } catch (error: any) {
        return { success: false, error: error.message, data: {} as Record<string, any> };
    }
};

export const getCollaborationWith = async (token: string, userId: string, postId?: string) => {
    try {
        const qs = postId ? `?postId=${encodeURIComponent(postId)}` : '';
        const body = await request(`/collaborations/with/${userId}${qs}`, {
            method: 'GET',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data ?? null };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** PATCH /collaborations/:id  { action: 'ACCEPT' | 'DECLINE' } */
export const respondCollaboration = async (
    token: string,
    id: string,
    action: 'ACCEPT' | 'DECLINE',
    note?: string,
) => {
    try {
        const body = await request(`/collaborations/${id}`, {
            method: 'PATCH',
            headers: authHeaders(token),
            body: JSON.stringify({ action, ...(action === 'DECLINE' && note?.trim() ? { note: note.trim() } : {}) }),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** DELETE /collaborations/:id — sender cancels a pending request */
export const cancelCollaboration = async (token: string, id: string) => {
    try {
        const body = await request(`/collaborations/${id}`, {
            method: 'DELETE',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** PATCH /collaborations/:id { action: 'COMPLETE' } — creator marks work done */
export const completeCollab = async (token: string, id: string) => {
    try {
        const body = await request(`/collaborations/${id}`, {
            method: 'PATCH',
            headers: authHeaders(token),
            body: JSON.stringify({ action: 'COMPLETE' }),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** PATCH /collaborations/:id { action: 'SUBMIT_CONTENT' } — the delivering side marks the work sent. */
export const submitCollabContent = async (token: string, id: string, contentLink?: string) => {
    try {
        const body = await request(`/collaborations/${id}`, {
            method: 'PATCH',
            headers: authHeaders(token),
            body: JSON.stringify({ action: 'SUBMIT_CONTENT', contentLink: contentLink?.trim() || null }),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** GET /collaborations/quota — free-tier monthly collab-request usage.
 *  limit is null for Premium (unlimited). */
export const getCollabRequestQuota = async (token: string) => {
    try {
        const body = await request('/collaborations/quota', { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: body?.data as { used: number; limit: number | null; remaining: number | null } };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/* ───────────────────── PREMIUM: BOOST ─────────────────────── */

/** POST /posts/:id/boost — Premium only, jumps the post to the top of feeds for 24h */
export const boostPost = async (token: string, postId: string) => {
    try {
        const body = await request(`/posts/${postId}/boost`, { method: 'POST', headers: authHeaders(token) });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** PATCH /posts/:id/status — owner-only. OPEN|COMPLETED|CLOSED. COMPLETED
 *  keeps the post visible but blocks new collab requests from anyone; CLOSED
 *  hides it from feeds (reversible by setting back to OPEN). */
export const updatePostStatus = async (token: string, postId: string, status: 'OPEN' | 'COMPLETED' | 'CLOSED', opts: { declinePending?: boolean } = {}) => {
    try {
        const body = await request(`/posts/${postId}/status`, {
            method: 'PATCH',
            headers: authHeaders(token),
            body: JSON.stringify({ status, ...(opts.declinePending ? { declinePending: true } : {}) }),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** GET /posts/boost/quota — Premium monthly boost allowance (3/month) */
export const getBoostQuota = async (token: string) => {
    try {
        const body = await request('/posts/boost/quota', { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: body?.data as { isPremium: boolean; used: number; limit: number; remaining: number } };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/* ─────────────────── PREMIUM: PROFILE VIEWS ───────────────── */

/** GET /users/me/profile-viewers — Premium only, most-recent-first */
export const getProfileViewers = async (token: string) => {
    try {
        const body = await request('/users/me/profile-viewers', { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: body?.data ?? [] };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/* ─────────────────────── CONVERSATIONS ────────────────────── */

/** GET /conversations — list my conversations with last message + unread count */
export const listConversations = async (token: string, paging?: PageParams) => {
    try {
        const body = await request(withQs('/conversations', pageQs(paging)), {
            method: 'GET',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data ?? [], meta: body?.meta };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** GET /conversations/:id */
export const getConversation = async (token: string, id: string) => {
    try {
        const body = await request(`/conversations/${id}`, {
            method: 'GET',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** GET /conversations/:id/messages — paginated (cursor) */
export const listMessages = async (
    token: string,
    conversationId: string,
    params: { cursor?: string; limit?: number } = {},
) => {
    try {
        const qs = new URLSearchParams();
        if (params.cursor) qs.set('cursor', params.cursor);
        if (params.limit != null) qs.set('limit', String(params.limit));
        const path = `/conversations/${conversationId}/messages${qs.toString() ? `?${qs}` : ''}`;
        const body = await request(path, { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: body?.data ?? [], meta: body?.meta };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** GET /conversations/:id/calls — call history between the two participants,
 *  rendered inline in the chat thread rather than a separate screen. */
export const getConversationCalls = async (token: string, conversationId: string) => {
    try {
        const body = await request(`/conversations/${conversationId}/calls`, {
            method: 'GET',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data ?? [] };
    } catch (error: any) {
        return { success: false, error: error.message, data: [] };
    }
};

/** POST /conversations/:id/messages */
export const sendMessage = async (
    token: string,
    conversationId: string,
    content: string,
    imageUrl?: string,
    replyToId?: string,
    location?: { lat: number; lng: number },
) => {
    try {
        const body = await request(`/conversations/${conversationId}/messages`, {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify({
                content: content || '',
                ...(imageUrl ? { imageUrl } : {}),
                ...(replyToId ? { replyToId } : {}),
                ...(location ? { locationLat: location.lat, locationLng: location.lng } : {}),
            }),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** PATCH /conversations/:convId/messages/:msgId */
export const editMessage = async (token: string, conversationId: string, messageId: string, content: string) => {
    try {
        const body = await request(`/conversations/${conversationId}/messages/${messageId}`, {
            method: 'PATCH',
            headers: authHeaders(token),
            body: JSON.stringify({ content }),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** POST /conversations/:convId/messages/:msgId/react — toggles the caller's
 *  reaction (add if not already reacted with this emoji, remove if so). */
export const reactToMessage = async (token: string, conversationId: string, messageId: string, emoji: string) => {
    try {
        const body = await request(`/conversations/${conversationId}/messages/${messageId}/react`, {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify({ emoji }),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

export const deleteMessage = async (token: string, conversationId: string, messageId: string) => {
    try {
        const body = await request(`/conversations/${conversationId}/messages/${messageId}`, {
            method: 'DELETE',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** POST /uploads/image — upload an image for use in chat messages. */
export const uploadMessageImage = async (token: string, asset: { uri: string; mimeType?: string | null; fileName?: string | null }) => {
    try {
        const formData = new FormData();
        formData.append('image', {
            uri: asset.uri,
            type: asset.mimeType || 'image/jpeg',
            name: asset.fileName || `chat_${Date.now()}.jpg`,
        } as any);
        const res = await fetch(`${(process.env.EXPO_PUBLIC_API_BASE_URL || '').trim().replace(/\/+$/, '')}/uploads/image?folder=chat`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            body: formData,
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) return { success: false, error: json?.message || 'Upload failed' };
        return { success: true, data: json?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/**
 * POST /conversations/open — open/create a conversation with another user.
 * Backend requires an accepted collaboration between the two users.
 */
export const openConversationWith = async (token: string, userId: string) => {
    try {
        const body = await request('/conversations/open', {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify({ userId }),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/* ────────────────────────── FOLLOWS ───────────────────────── */

/** POST /follows/:userId */
export const followUser = async (token: string, userId: string) => {
    try {
        const body = await request(`/follows/${userId}`, {
            method: 'POST',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** DELETE /follows/:userId */
export const unfollowUser = async (token: string, userId: string) => {
    try {
        const body = await request(`/follows/${userId}`, {
            method: 'DELETE',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** GET /follows/:userId/status */
export const getFollowStatus = async (token: string, userId: string) => {
    try {
        const body = await request(`/follows/${userId}/status`, {
            method: 'GET',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data ?? { isFollowing: false } };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/* ─────────────────────────── BLOCKS ──────────────────────── */

/** POST /blocks/:userId */
export const blockUser = async (token: string, userId: string) => {
    try {
        const body = await request(`/blocks/${userId}`, {
            method: 'POST',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** DELETE /blocks/:userId */
export const unblockUser = async (token: string, userId: string) => {
    try {
        const body = await request(`/blocks/${userId}`, {
            method: 'DELETE',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** GET /blocks/:userId/status */
export const getBlockStatus = async (token: string, userId: string) => {
    try {
        const body = await request(`/blocks/${userId}/status`, {
            method: 'GET',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data ?? { isBlocked: false } };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** GET /blocks */
export const getBlockedUsers = async (token: string, paging?: PageParams) => {
    try {
        const body = await request(withQs('/blocks', pageQs(paging)), {
            method: 'GET',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data ?? [], meta: body?.meta };
    } catch (error: any) {
        return { success: false, error: error.message, data: [] };
    }
};

/* ─────────────────────────── REPORTS ─────────────────────── */

/** POST /reports */
export const createReport = async (
    token: string,
    payload: { type: 'USER' | 'POST'; targetId: string; targetName: string; reason: string },
) => {
    try {
        const body = await request('/reports', {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify(payload),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** POST /reports/issue — app bug/feedback report (lands in the admin Reports queue). */
export const submitIssueReport = async (
    token: string,
    payload: { category: string; severity: 'low' | 'medium' | 'high'; description: string; screenshotUrl?: string },
) => {
    try {
        const body = await request('/reports/issue', {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify(payload),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** POST /waitlist — "Notify Me" launch waitlist; works for guests too. */
export const joinWaitlist = async (mobileNumber: string, token?: string | null) => {
    try {
        await request('/waitlist', {
            method: 'POST',
            headers: optionalAuthHeaders(token),
            body: JSON.stringify({ mobileNumber }),
        });
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** GET /reports/status?type=&targetId= */
export const getReportStatus = async (token: string, type: 'USER' | 'POST', targetId: string) => {
    try {
        const body = await request(`/reports/status?type=${type}&targetId=${targetId}`, {
            method: 'GET',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data ?? { reported: false } };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** GET /follows/followers (own) or /follows/:userId/followers (another user's) */
export const getFollowers = async (token: string, userId?: string, paging?: PageParams) => {
    try {
        const path = withQs(userId ? `/follows/${userId}/followers` : '/follows/followers', pageQs(paging));
        const body = await request(path, {
            method: 'GET',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data ?? [], meta: body?.meta };
    } catch (error: any) {
        return { success: false, error: error.message, data: [] };
    }
};

/** GET /follows/following (own) or /follows/:userId/following (another user's) */
export const getFollowing = async (token: string, userId?: string, paging?: PageParams) => {
    try {
        const path = withQs(userId ? `/follows/${userId}/following` : '/follows/following', pageQs(paging));
        const body = await request(path, {
            method: 'GET',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data ?? [], meta: body?.meta };
    } catch (error: any) {
        return { success: false, error: error.message, data: [] };
    }
};

/** GET /follows/suggestions?page=&limit=&role=&location=&categorySlug= —
 *  page defaults to 1, so any existing caller that only ever passed a limit
 *  keeps getting exactly the same first-page behavior as before this had
 *  real pagination. role/location/categorySlug narrow the candidate pool
 *  server-side (e.g. Brand's Home tab wanting Creators-only vs
 *  Freelancers-only sections). */
export const getFollowSuggestions = async (
    token: string,
    opts: { page?: number; limit?: number; role?: 'CREATOR' | 'FREELANCER'; location?: string; categorySlug?: string;
        /** Any of these places (a state's name and its cities). */ locations?: string[];
        /** Keep people the viewer already follows (browsing a place, not "suggestions"). */ includeFollowed?: boolean } = {},
) => {
    try {
        const qs = new URLSearchParams({
            ...(opts.page ? { page: String(opts.page) } : {}),
            limit: String(opts.limit ?? 20),
        });
        if (opts.role) qs.set('role', opts.role);
        if (opts.location) qs.set('location', opts.location);
        if (opts.categorySlug) qs.set('categorySlug', opts.categorySlug);
        if (opts.locations?.length) qs.set('locations', opts.locations.join('|'));
        if (opts.includeFollowed) qs.set('includeFollowed', 'true');
        const body = await request(`/follows/suggestions?${qs}`, {
            method: 'GET',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data ?? [], meta: body?.meta };
    } catch (error: any) {
        return { success: false, error: error.message, data: [] as any[] };
    }
};

/** GET /follows/by-category — every ACTIVE, profile-completed user assigned
 *  to categorySlug (checks both a profile's primary category and its
 *  categories[] multi-select), not just whoever happens to be recent enough
 *  to land in getFollowSuggestions' unrelated 50-user cap. Guest-browsable,
 *  same as getFeed. */
export const getUsersByCategory = async (
    token: string | null,
    categorySlug: string,
    opts: { page?: number; limit?: number } = {},
) => {
    try {
        const qs = new URLSearchParams({ categorySlug, ...(opts.page ? { page: String(opts.page) } : {}), ...(opts.limit ? { limit: String(opts.limit) } : {}) });
        const body = await request(`/follows/by-category?${qs}`, {
            method: 'GET',
            headers: optionalAuthHeaders(token),
        });
        return { success: true, data: body?.data ?? [], meta: body?.meta };
    } catch (error: any) {
        return { success: false, error: error.message, data: [] as any[] };
    }
};

/** GET /follows/top — most-followed users of a role (new home's Top / Star
 *  Creators). `featured` puts premium / verified users first. Guest-browsable. */
export const getTopUsers = async (
    token: string | null,
    opts: { role?: 'CREATOR' | 'FREELANCER'; featured?: boolean; limit?: number; sort?: 'followers' | 'instagram' } = {},
) => {
    try {
        const qs = new URLSearchParams();
        if (opts.role) qs.set('role', opts.role);
        if (opts.featured) qs.set('featured', 'true');
        if (opts.sort) qs.set('sort', opts.sort);
        if (opts.limit) qs.set('limit', String(opts.limit));
        const body = await request(`/follows/top?${qs}`, { method: 'GET', headers: optionalAuthHeaders(token) });
        return { success: true, data: (body?.data ?? []) as any[] };
    } catch (error: any) {
        return { success: false, error: error.message, data: [] as any[] };
    }
};

/** GET /brands/directory — approved brands on DigiTag, newest first (Agency home; agencies only). */
export const getBrandDirectory = async (token: string, opts: { limit?: number; search?: string } = {}) => {
    try {
        const qs = new URLSearchParams();
        if (opts.limit) qs.set('limit', String(opts.limit));
        if (opts.search) qs.set('search', opts.search);
        const body = await request(`/brands/directory?${qs}`, { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: (body?.data ?? []) as any[], total: Number(body?.meta?.total ?? 0) };
    } catch (error: any) {
        return { success: false, error: error.message, data: [] as any[], total: 0 };
    }
};

/** GET /follows/cities — users per city plus the viewer's own city (`near`).
 *  Guest-browsable. */
export const getUserCities = async (
    token: string | null,
    opts: { role?: 'CREATOR' | 'FREELANCER'; limit?: number } = {},
) => {
    type City = { city: string; count: number; categoryCount: number };
    try {
        const qs = new URLSearchParams();
        if (opts.role) qs.set('role', opts.role);
        if (opts.limit) qs.set('limit', String(opts.limit));
        const body = await request(`/follows/cities?${qs}`, { method: 'GET', headers: optionalAuthHeaders(token) });
        return { success: true, data: (body?.data ?? { total: 0, near: null, cities: [] }) as { total: number; near: City | null; cities: City[] } };
    } catch (error: any) {
        return { success: false, error: error.message, data: { total: 0, near: null, cities: [] } as { total: number; near: City | null; cities: City[] } };
    }
};

/* ───────────────────────── SEARCH ─────────────────────────── */

/** GET /search?q=<query>&limit=20 */
export const searchProfiles = async (token: string, q: string, limit: number = 20, page: number = 1) => {
    try {
        const qs = new URLSearchParams({ q, limit: String(limit), page: String(page) });
        const body = await request(`/search?${qs}`, {
            method: 'GET',
            headers: authHeaders(token),
        });
        return {
            success: true,
            data: body?.data ?? { users: [], posts: [] },
            meta: (body?.meta ?? null) as { usersHasMore?: boolean; postsHasMore?: boolean } | null,
        };
    } catch (error: any) {
        return { success: false, error: error.message, data: { users: [], posts: [] } };
    }
};

/* ───────────────────────── INSTAGRAM VERIFICATION ─────────────────────────── */

/**
 * POST /instagram/start-verification
 * Starts an Instagram DM verification session.
 * Returns { id, code, instagramUsername, expiresAt, digiTagInstagram }
 */
export const startInstagramVerification = async (token: string, instagramUrl: string) => {
    try {
        const body = await request('/instagram/start-verification', {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify({ instagramUrl }),
        });
        return { success: true, data: body?.data ?? null };
    } catch (error: any) {
        return { success: false, error: error.message, data: null };
    }
};

/**
 * GET /instagram/verification-status/:id
 * Polls the verification status. Returns { id, status, verifiedAt, instagramUsername }
 * status is one of: PENDING | VERIFIED | EXPIRED | FAILED
 */
export const getInstagramVerificationStatus = async (token: string, id: string) => {
    try {
        const body = await request(`/instagram/verification-status/${id}`, {
            method: 'GET',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data ?? null };
    } catch (error: any) {
        return { success: false, error: error.message, data: null };
    }
};

export interface InstagramAccount {
    id: string;
    instagramUsername: string;
    followers: number | null;
    verifiedAt: string;
    // The first account ever verified (usually at signup) — permanent, can't be removed.
    isPrimary?: boolean;
}

/**
 * GET /instagram/reusable-account
 * Checks whether a sibling role-profile of this same account (e.g. this
 * person's Creator profile, if they're now signing up as Freelancer) has
 * already verified an Instagram account this user could reuse instantly.
 * Returns { instagramUsername, followers } or null if there's nothing to reuse.
 */
export const getReusableInstagramAccount = async (token: string) => {
    try {
        const body = await request('/instagram/reusable-account', {
            method: 'GET',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data ?? null };
    } catch (error: any) {
        return { success: false, error: error.message, data: null };
    }
};

/**
 * POST /instagram/reuse-account
 * Instantly links an already-verified Instagram account from a sibling
 * role-profile to this user — no new DM round-trip needed.
 */
export const reuseInstagramAccount = async (token: string, instagramUsername: string) => {
    try {
        const body = await request('/instagram/reuse-account', {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify({ instagramUsername }),
        });
        return { success: true, data: body?.data ?? null };
    } catch (error: any) {
        return { success: false, error: error.message, data: null };
    }
};

/**
 * GET /instagram/accounts
 * Lists every Instagram account this user has connected/verified.
 */
export const listInstagramAccounts = async (token: string) => {
    try {
        const body = await request('/instagram/accounts', {
            method: 'GET',
            headers: authHeaders(token),
        });
        return { success: true, data: (body?.data ?? []) as InstagramAccount[] };
    } catch (error: any) {
        return { success: false, error: error.message, data: [] as InstagramAccount[] };
    }
};

/**
 * DELETE /instagram/accounts/:id
 * Disconnects a previously verified Instagram account.
 */
export const removeInstagramAccount = async (token: string, id: string) => {
    try {
        await request(`/instagram/accounts/${id}`, {
            method: 'DELETE',
            headers: authHeaders(token),
        });
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/* ───────────────────────── EMAIL VERIFICATION ─────────────────────────── */

/**
 * POST /email-verifications/start
 * Sends a 6-digit code to the given email address. Returns { id, email, expiresAt }.
 */
export const startEmailVerification = async (token: string, email: string) => {
    try {
        const body = await request('/email-verifications/start', {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify({ email }),
        });
        return { success: true, data: body?.data ?? null };
    } catch (error: any) {
        return { success: false, error: describeApiError(error), data: null };
    }
};

/**
 * POST /email-verifications/verify
 * Confirms the code sent above. Returns { verified: true, email } on success.
 */
export const verifyEmailCode = async (token: string, id: string, code: string) => {
    try {
        const body = await request('/email-verifications/verify', {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify({ id, code }),
        });
        return { success: true, data: body?.data ?? null };
    } catch (error: any) {
        return { success: false, error: describeApiError(error), data: null };
    }
};

/* ───────────────────────── SOCIAL (YOUTUBE / FACEBOOK) VERIFICATION ─────────────────────────── */

/**
 * POST /social-verifications/start
 * Starts an OAuth verification session for YouTube or Facebook.
 * Returns { id, platform, authorizationUrl, expiresAt }
 */
export const startSocialVerification = async (token: string, platform: 'YOUTUBE' | 'FACEBOOK') => {
    try {
        const body = await request('/social-verifications/start', {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify({ platform }),
        });
        return { success: true, data: body?.data ?? null };
    } catch (error: any) {
        return { success: false, error: error.message, data: null };
    }
};

/**
 * GET /social-verifications/status/:id
 * Polls the verification status. Returns { id, status, socialAccountId, accountName, failureReason }
 * status is one of: PENDING | VERIFIED | EXPIRED | FAILED
 * failureReason is only set when status is FAILED (e.g. "No YouTube channel was found for this Google account")
 */
export const getSocialVerificationStatus = async (token: string, id: string) => {
    try {
        const body = await request(`/social-verifications/status/${id}`, {
            method: 'GET',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data ?? null };
    } catch (error: any) {
        return { success: false, error: error.message, data: null };
    }
};

/**
 * GET /social-verifications/mine
 * The caller's verified YouTube / Facebook accounts: { YOUTUBE: {accountName,…} | null, FACEBOOK: … | null }.
 */
export const getMySocialVerifications = async (token: string) => {
    try {
        const body = await request('/social-verifications/mine', { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: body?.data ?? null };
    } catch (error: any) {
        return { success: false, error: error.message, data: null };
    }
};

/* ───────────────────────── CALLS ─────────────────────────── */

export const registerFcmToken = async (token: string, fcmToken: string, platform?: string) => {
    try {
        await request('/calls/fcm-token', {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify({ fcmToken, platform }),
        });
    } catch {}
};

/** iOS only — registers this device's PushKit VoIP token so incoming calls
 *  can wake the app and ring via CallKit even when fully backgrounded/killed. */
export const registerVoipToken = async (token: string, voipToken: string) => {
    try {
        await request('/calls/voip-token', {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify({ voipToken }),
        });
    } catch {}
};

/** Remove this device's push token so calls/messages stop after logout. */
export const unregisterFcmToken = async (token: string, fcmToken: string) => {
    try {
        await request('/calls/fcm-token', {
            method: 'DELETE',
            headers: authHeaders(token),
            body: JSON.stringify({ fcmToken }),
        });
    } catch {}
};

export const initiateCall = async (token: string, calleeId: string) => {
    try {
        const body = await request('/calls/initiate', {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify({ calleeId }),
        });
        return { success: true, data: body?.data ?? null };
    } catch (error: any) {
        return { success: false, error: error.message, data: null };
    }
};

/** GET /calls/:id — check a call's current status (e.g. still RINGING?). */
export const getCall = async (token: string, callId: string) => {
    try {
        const body = await request(`/calls/${callId}`, { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: body?.data ?? null };
    } catch (error: any) {
        return { success: false, error: error.message, data: null };
    }
};

export const acceptCall = async (token: string, callId: string) => {
    try {
        const body = await request(`/calls/${callId}/accept`, {
            method: 'POST',
            headers: authHeaders(token),
        });
        return { success: true, data: body?.data ?? null };
    } catch (error: any) {
        return { success: false, error: error.message, data: null };
    }
};

export const declineCall = async (token: string, callId: string) => {
    try {
        await request(`/calls/${callId}/decline`, { method: 'POST', headers: authHeaders(token) });
    } catch {}
};

export const endCall = async (token: string, callId: string) => {
    try {
        await request(`/calls/${callId}/end`, { method: 'POST', headers: authHeaders(token) });
    } catch {}
};

export const deleteAccount = async (token: string) => {
    try {
        await request('/auth/account', { method: 'DELETE', headers: authHeaders(token) });
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/* ─────────────────────── PRIVACY SETTINGS ─────────────────────── */

export interface PrivacySettings {
    isDiscoverable: boolean;
    showOnlineStatus: boolean;
    shareDataForPersonalization: boolean;
    pushNotificationsEnabled: boolean;
    notifyCategoryPosts: boolean;
    preferredLanguage: string;
    /** Public media-kit page (thedigitag.ai/creator|freelancer/<tag>). */
    mediaKitPublic?: boolean;
}

export const getPrivacySettings = async (token: string) => {
    try {
        const body = await request('/users/me/privacy-settings', { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: body?.data as PrivacySettings };
    } catch (error: any) {
        return { success: false, error: error.message, data: null };
    }
};

export const updatePrivacySettings = async (token: string, data: Partial<PrivacySettings>) => {
    try {
        const body = await request('/users/me/privacy-settings', {
            method: 'PATCH',
            headers: authHeaders(token),
            body: JSON.stringify(data),
        });
        return { success: true, data: body?.data as PrivacySettings };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/**
 * "Download My Data" — fetches the export JSON directly (not through the
 * shared request() helper, since that unwraps { data } and this response
 * is the raw export itself, not the standard API envelope), saves it to a
 * temp file, and opens the native share sheet so the user can save/send it
 * — there's no browser "Downloads" folder concept on mobile.
 */
export const downloadMyData = async (token: string) => {
    try {
        const res = await fetch(`${API_BASE_URL}/users/me/export`, { headers: authHeaders(token) });
        if (!res.ok) throw new Error(`Export failed (${res.status})`);
        const json = await res.text();

        const { File, Paths } = await import('expo-file-system');
        const Sharing = await import('expo-sharing');
        const file = new File(Paths.document, 'digitag-my-data.json');
        file.write(json);

        if (await Sharing.isAvailableAsync()) {
            await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'Your DigiTag data' });
        }
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/* ─────────────────────── NOTIFICATIONS ─────────────────────── */

export interface AppNotification {
    id: string;
    type: string;
    title: string;
    body: string;
    data?: Record<string, string> | null;
    isRead: boolean;
    createdAt: string;
}

/** GET /notifications — durable history of every push sent to this user
 *  (new message, collab request/accepted/declined, new post). */
export const getNotifications = async (token: string, params: { cursor?: string; limit?: number } = {}) => {
    try {
        const qs = new URLSearchParams(params as any);
        const path = `/notifications${qs.toString() ? `?${qs}` : ''}`;
        const body = await request(path, { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: (body?.data ?? []) as AppNotification[], nextCursor: body?.meta?.nextCursor ?? null };
    } catch (error: any) {
        return { success: false, error: error.message, data: [] as AppNotification[], nextCursor: null };
    }
};

export const markAllNotificationsRead = async (token: string) => {
    try {
        await request('/notifications/read-all', { method: 'POST', headers: authHeaders(token) });
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

export const getUnreadNotificationCount = async (token: string) => {
    try {
        const body = await request('/notifications/unread-count', { method: 'GET', headers: authHeaders(token) });
        return { success: true, count: (body?.data?.count ?? 0) as number };
    } catch (error: any) {
        return { success: false, error: error.message, count: 0 };
    }
};

/* ─────────────────────── SUBSCRIPTIONS (Razorpay) ─────────────────────── */

export const createSubscription = async (token: string) => {
    try {
        const body = await request('/subscriptions', { method: 'POST', headers: authHeaders(token) });
        return { success: true, data: body?.data as { subscriptionId: string; keyId: string } };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

export const getMySubscription = async (token: string) => {
    try {
        const body = await request('/subscriptions/me', { method: 'GET', headers: authHeaders(token) });
        return {
            success: true,
            data: body?.data as { isPremium: boolean; subscription: { status: string; currentStart: string | null; currentEnd: string | null } | null },
        };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** POST /subscriptions/apple/verify — after a StoreKit purchase, hands the
 *  transactionId to the backend, which asks Apple's own servers for the
 *  authoritative record rather than trusting anything the client claims. */
export const verifyApplePurchase = async (token: string, transactionId: string) => {
    try {
        const body = await request('/subscriptions/apple/verify', {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify({ transactionId }),
        });
        return { success: true, data: body?.data as { status: string; isPremium: boolean } };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/* ─────────── Campaign invites, collab reviews ─────────── */

export type InviteOption = {
    id: string;
    title: string | null;
    category: string | null;
    budget: string | null;
    applyBy: string | null;
    /** CAN_INVITE · INVITED · APPLIED · NOT_OPEN_TO_ROLE */
    state: 'CAN_INVITE' | 'INVITED' | 'APPLIED' | 'NOT_OPEN_TO_ROLE';
};

/** GET /brand-requirements/invite-options?userId= — my live campaigns, marked for that person. */
export const getInviteOptions = async (token: string, userId: string) => {
    try {
        const body = await request(`/brand-requirements/invite-options?userId=${encodeURIComponent(userId)}`, { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: (body?.data ?? []) as InviteOption[] };
    } catch (error: any) {
        return { success: false, error: error.message, data: [] as InviteOption[] };
    }
};

/** POST /brand-requirements/:id/invites — invite someone to apply to my campaign. */
export const inviteToCampaign = async (token: string, requirementId: string, userId: string) => {
    try {
        const body = await request(`/brand-requirements/${requirementId}/invites`, {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify({ userId }),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

export type ReviewSummary = { average: number | null; count: number };
export type UserReview = {
    id: string;
    rating: number;
    comment: string | null;
    createdAt: string;
    reviewer: { id: string; role: string; name: string | null; picture: string | null } | null;
};

/** POST /reviews/collaborations/:id — rate the other side of a completed collab (1–5). */
export const reviewCollab = async (token: string, collaborationId: string, rating: number, comment?: string) => {
    try {
        const body = await request(`/reviews/collaborations/${collaborationId}`, {
            method: 'POST',
            headers: authHeaders(token),
            body: JSON.stringify({ rating, comment: comment?.trim() || undefined }),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** GET /reviews/users/:userId — stars summary + reviews for a profile. */
export const getUserReviews = async (token: string, userId: string, page = 1) => {
    try {
        const body = await request(`/reviews/users/${userId}?page=${page}&limit=20`, { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: (body?.data ?? []) as UserReview[], summary: (body?.meta?.summary ?? { average: null, count: 0 }) as ReviewSummary };
    } catch (error: any) {
        return { success: false, error: error.message, data: [] as UserReview[], summary: { average: null, count: 0 } as ReviewSummary };
    }
};

/** PATCH /brand-requirements/:id — owner edits a live (or closed) campaign. `reopen` opens a closed one again. */
export const updateBrandRequirement = async (token: string, id: string, data: {
    budget?: string | null;
    creatorCountMin?: number | null;
    creatorCountMax?: number | null;
    deliverables?: string | null;
    message?: string | null;
    freelancersCanSee?: boolean;
    applyBy?: string | null;
    reopen?: boolean;
}) => {
    try {
        const body = await request(`/brand-requirements/${encodeURIComponent(id)}`, {
            method: 'PATCH',
            headers: authHeaders(token),
            body: JSON.stringify(data),
        });
        return { success: true, data: body?.data };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/* ─────────── Campaign responses (owner) ─────────── */

export type ResponsesTab = 'new' | 'saved' | 'hired' | 'declined';
export type ResponsesSort = 'match' | 'quote' | 'followers' | 'rating' | 'newest';
export type CampaignResponse = {
    id: string;
    status: 'PENDING' | 'ACCEPTED' | 'COMPLETED' | 'DECLINED';
    createdAt: string;
    respondedAt: string | null;
    message: string | null;
    quoteAmount: number | null;
    quoteFit: 'within' | 'below' | 'above' | null;
    sampleLinks: string[];
    savedAt: string | null;
    responseNote: string | null;
    matchScore: number | null;
    applicant: {
        id: string;
        role: string;
        name: string | null;
        picture: string | null;
        location: string | null;
        tagId: string | null;
        isPremium: boolean;
        followers: number | null;
        instagramHandle: string | null;
        rating: ReviewSummary | null;
    };
};

/** GET /brand-requirements/:id/responses */
export const getCampaignResponses = async (token: string, id: string, tab: ResponsesTab, sort: ResponsesSort) => {
    try {
        const body = await request(`/brand-requirements/${encodeURIComponent(id)}/responses?tab=${tab}&sort=${sort}`, { method: 'GET', headers: authHeaders(token) });
        return {
            success: true,
            data: body?.data as {
                items: CampaignResponse[];
                counts: Record<ResponsesTab, number>;
                campaign: { id: string; title: string | null; budget: string | null; status: string; creatorCountMax: number | null; isAgency: boolean };
            },
        };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** PATCH /brand-requirements/:id/responses/:collabId/save */
export const saveCampaignResponse = async (token: string, id: string, collabId: string, saved: boolean) => {
    try {
        await request(`/brand-requirements/${encodeURIComponent(id)}/responses/${encodeURIComponent(collabId)}/save`, {
            method: 'PATCH', headers: authHeaders(token), body: JSON.stringify({ saved }),
        });
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** POST /brand-requirements/:id/responses/decline-remaining */
export const declineRemainingResponses = async (token: string, id: string, opts: { note?: string; includeSaved?: boolean } = {}) => {
    try {
        const body = await request(`/brand-requirements/${encodeURIComponent(id)}/responses/decline-remaining`, {
            method: 'POST', headers: authHeaders(token), body: JSON.stringify({ ...(opts.note?.trim() ? { note: opts.note.trim() } : {}), includeSaved: !!opts.includeSaved }),
        });
        return { success: true, declined: (body?.data?.declined ?? 0) as number };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

// ── Smart Match ─────────────────────────────────────────────────────────────

export type MatchItem = {
    kind: 'CAMPAIGN' | 'PERSON';
    id: string;
    score: number;
    /** Short "why this match" parts, e.g. ["Food", "₹10K budget fits", "Hyderabad"]. */
    reasons: string[];
    freshAt: string | null;
    campaign?: {
        id: string;
        title: string | null;
        description: string;
        category: string | null;
        budget: string | null;
        location: string | null;
        deliverables: string | null;
        imageUrl: string | null;
        expiresAt: string | null;
        owner: { id: string; role: string; name: string | null; profilePicture: string | null };
    };
    person?: {
        id: string;
        role: string;
        name: string | null;
        profilePicture: string | null;
        location: string | null;
        categoryNames: string[];
        skills: string[];
        instagram: { followers: number | null; engagementRate: number | null; avgReelViews: number | null } | null;
        startingRate?: number | null;
        hourlyRate?: number | null;
    };
    /** Brands / Agencies: the campaign this person fits (Invite goes to it). */
    forCampaign?: { id: string; title: string } | null;
};

/** GET /matches — today's best matches for me. hasCampaigns: Brands/Agencies only. */
export const getMatches = async (token: string, limit = 5) => {
    try {
        const body = await request(`/matches?limit=${limit}`, { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: (body?.data ?? { items: [] }) as { items: MatchItem[]; hasCampaigns: boolean | null } };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** POST /matches/dismiss — "Not interested": never show this match again. */
export const dismissMatch = async (token: string, kind: 'CAMPAIGN' | 'PERSON', targetId: string) => {
    try {
        await request('/matches/dismiss', { method: 'POST', headers: authHeaders(token), body: JSON.stringify({ kind, targetId }) });
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

// ---------------------------------------------------------------------------
// Campaign results (Instagram numbers of delivered content)
// ---------------------------------------------------------------------------

export type CollabResults = {
    /** TRACKING: day 0/1/3 numbers so far · DONE: 7-day report · NOT_FOUND: the post wasn't on their account. */
    status: 'TRACKING' | 'DONE' | 'NOT_FOUND';
    views: number | null;
    likes: number | null;
    comments: number | null;
    history: { day: number; at: string; views: number | null; likes: number | null; comments: number | null }[];
    checkedAt: string | null;
};

export type CampaignResults = {
    post: { id: string; title: string };
    totals: { tracked: number; measured: number; views: number; likes: number; comments: number };
    items: (CollabResults & {
        collabId: string;
        contentLink: string | null;
        person: { id: string; role: string; name: string; profilePicture: string | null };
    })[];
};

/** GET /collaborations/results/post/:id — the campaign owner's results for every tracked collab. */
export const getCampaignResults = async (token: string, postId: string) => {
    try {
        const body = await request(`/collaborations/results/post/${postId}`, { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: body?.data as CampaignResults };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

// ---------------------------------------------------------------------------
// Gigs: creators hire freelancers for one task
// ---------------------------------------------------------------------------

export type GigPerson = {
    id: string;
    role: string;
    name: string;
    profilePicture: string | null;
    location: string | null;
    skills: string[];
    instagramVerified: boolean;
    instagramFollowers: number | null;
};

export type Gig = {
    id: string;
    title: string;
    description: string;
    skill: string;
    budget: number;
    deadline: string | null;
    location: string | null;
    remoteOk: boolean;
    status: 'OPEN' | 'COMPLETED' | 'CLOSED';
    deadlinePassed: boolean;
    createdAt: string;
    owner: GigPerson;
    applicantCount: number;
    isMine: boolean;
    reasons?: string[];
    /** My application's status (freelancer), or null. */
    myApplication?: string | null;
    myApplicationDetail?: { id: string; status: string; quoteAmount: number | null; message: string | null } | null;
    pendingCount?: number;
    hired?: number;
    applicants?: {
        collabId: string;
        status: string;
        quoteAmount: number | null;
        message: string | null;
        sampleLinks: string[];
        createdAt: string;
        person: GigPerson;
    }[];
};

export const GIG_SKILLS = [
    'Reel Editing', 'Video Editing', 'Thumbnail Design', 'Graphic Design', 'Photography',
    'Videography', 'Scriptwriting', 'Voice-Over', 'Social Media Management', 'Makeup & Styling',
    'Music & Sound', 'Other',
] as const;

/** GET /gigs — open gigs (best fit first for freelancers). */
export const getGigs = async (token: string, opts: { skill?: string; page?: number } = {}) => {
    try {
        const q = new URLSearchParams();
        if (opts.skill) q.set('skill', opts.skill);
        if (opts.page) q.set('page', String(opts.page));
        const body = await request(`/gigs${q.toString() ? `?${q}` : ''}`, { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: (body?.data ?? []) as Gig[], meta: body?.meta as { hasMore: boolean; total: number } | undefined };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

/** GET /gigs/mine — the creator's own gigs. */
export const getMyGigs = async (token: string) => {
    try {
        const body = await request('/gigs/mine', { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: (body?.data ?? []) as Gig[] };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

export const getGig = async (token: string, id: string) => {
    try {
        const body = await request(`/gigs/${id}`, { method: 'GET', headers: authHeaders(token) });
        return { success: true, data: body?.data as Gig };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

export const createGig = async (token: string, data: {
    title: string;
    description: string;
    skill: string;
    budget: number;
    deadline: string;
    location?: string | null;
    remoteOk: boolean;
}) => {
    try {
        const body = await request('/gigs', { method: 'POST', headers: authHeaders(token), body: JSON.stringify(data) });
        return { success: true, data: body?.data as Gig };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

export const setGigStatus = async (token: string, id: string, status: 'OPEN' | 'CLOSED') => {
    try {
        const body = await request(`/gigs/${id}/status`, { method: 'PATCH', headers: authHeaders(token), body: JSON.stringify({ status }) });
        return { success: true, data: body?.data as Gig };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
};

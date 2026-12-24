import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { logoutSession, refreshToken as apiRefreshToken, resetAccountSuspendedGuard, setAccountSuspendedCallback, setRefreshTokenCallback, switchRole as apiSwitchRole } from '../services/userService';
import { isNewInstallWithRestoredData, rememberInstall } from '../services/installState';
import { setCurrentRole, type AppRole } from '../services/roles';

// Role is deliberately CREATOR|FREELANCER only — it's setActiveRole's type,
// used for switching between a user's dual Creator/Freelancer profiles
// (switch-role.tsx), which Brand doesn't participate in. ProfileMap below
// still needs BRAND / AGENCY keys so setProfiles({ BRAND: true }) type-checks.
export type Role = 'CREATOR' | 'FREELANCER';

export interface ProfileMap {
    CREATOR: boolean;
    FREELANCER: boolean;
    BRAND: boolean;
    AGENCY: boolean;
}

interface AuthContextType {
    userPhone: string | null;
    userId: string | null;
    token: string | null;
    refreshToken: string | null;
    userRole: string | null;
    isProfileCompleted: boolean;
    profiles: ProfileMap;
    isGuest: boolean;
    /** true while restoring session from storage — show a loading screen */
    isLoading: boolean;
    /** true once the user has seen onboarding at least once */
    hasOnboarded: boolean;
    /**
     * Signed in by phone number (no role chosen before login) but no profile in any role yet.
     * The app shows the common home; actions ask them to sign up, which leads to Role
     * Selection and then that role's Complete Profile screens.
     */
    needsRoleSelection: boolean;
    login: (args: {
        phone: string;
        token?: string;
        refreshToken?: string;
        role?: string;
        id?: string;
        isProfileCompleted?: boolean;
        profiles?: Partial<ProfileMap>;
        needsRoleSelection?: boolean;
    }) => void;
    completeSignupRole: (role: AppRole) => Promise<boolean>;
    setProfileCompleted: (v: boolean) => void;
    setProfiles: (next: Partial<ProfileMap>) => void;
    setActiveRole: (role: Role) => void;
    loginAsGuest: () => void;
    logout: () => void;
    markOnboarded: () => void;
}

const STORAGE_KEYS = {
    USER_PHONE: '@auth_phone',
    USER_ID: '@auth_user_id',
    USER_ROLE: '@auth_role',
    IS_PROFILE_COMPLETED: '@auth_profile_completed',
    PROFILES: '@auth_profiles',
    HAS_ONBOARDED: '@has_onboarded',
    NEEDS_ROLE_SELECTION: '@needs_role_selection',
};

// Access and refresh tokens live in SecureStore (iOS Keychain / Android Keystore).
// AsyncStorage is unencrypted on both platforms, so a rooted device, malware or an
// unencrypted backup could lift a long-lived refresh token straight off disk.
// The old AsyncStorage keys are only read once, to move a session over.
const LEGACY_TOKEN_KEY = '@auth_token';
const LEGACY_REFRESH_TOKEN_KEY = '@auth_refresh_token';

// Same key names as the store app (1.0.18), so people who update stay signed in.
// (SecureStore keys can't contain '@'.)
const SECURE_KEYS = {
    TOKEN: 'authAccessToken',
    REFRESH_TOKEN: 'authRefreshToken',
};

/** Reads a token from SecureStore. Falls back to the old plain AsyncStorage key once:
 *  a session saved there is moved into SecureStore and the plain copy deleted,
 *  instead of logging the user out. */
async function getSecureToken(key: string, legacyKey: string): Promise<string | null> {
    try {
        const fromSecure = await SecureStore.getItemAsync(key);
        if (fromSecure) return fromSecure;
    } catch { /* SecureStore unavailable — fall through */ }
    try {
        const legacy = await AsyncStorage.getItem(legacyKey);
        if (legacy) {
            await SecureStore.setItemAsync(key, legacy).catch(() => { });
            await AsyncStorage.removeItem(legacyKey).catch(() => { });
            return legacy;
        }
    } catch { }
    return null;
}

async function setSecureToken(key: string, value: string) {
    try { await SecureStore.setItemAsync(key, value); } catch { }
}

async function removeSecureToken(key: string) {
    try { await SecureStore.deleteItemAsync(key); } catch { }
}

/** Saves the access + refresh token pair (either may be missing). */
async function saveTokens(access?: string | null, refresh?: string | null) {
    await Promise.all([
        ...(access ? [setSecureToken(SECURE_KEYS.TOKEN, access)] : []),
        ...(refresh ? [setSecureToken(SECURE_KEYS.REFRESH_TOKEN, refresh)] : []),
    ]);
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

const EMPTY_PROFILES: ProfileMap = { CREATOR: false, FREELANCER: false, BRAND: false, AGENCY: false };

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [userPhone, setUserPhone] = useState<string | null>(null);
    const [userId, setUserId] = useState<string | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [refreshTokenState, setRefreshTokenState] = useState<string | null>(null);
    const [userRole, setUserRole] = useState<string | null>(null);
    // Mirror the role for non-React checks (agency contact guard in services/roles).
    setCurrentRole(userRole);
    const [isProfileCompleted, setIsProfileCompleted] = useState<boolean>(false);
    const [profiles, setProfilesState] = useState<ProfileMap>(EMPTY_PROFILES);
    const [isGuest, setIsGuest] = useState<boolean>(false);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [hasOnboarded, setHasOnboarded] = useState<boolean>(false);
    const [needsRoleSelection, setNeedsRoleSelection] = useState(false);

    // Restore session from AsyncStorage on app start
    useEffect(() => {
        let settled = false;
        restoreSession().finally(() => { settled = true; });
        // Last-resort backstop. isLoading gates app/index.tsx's logo screen
        // off the rest of the app — if anything inside restoreSession hangs
        // (a fetch whose abort signal the native layer silently ignores, a
        // stalled AsyncStorage call, anything not yet accounted for) with no
        // timeout of its own, the app is stuck on the logo forever with no
        // way out short of force-quitting. This doesn't know or care what's
        // actually stuck; it just guarantees isLoading can't stay true past
        // this ceiling. Longer than request()'s own 20s timeout so that one
        // gets first chance to resolve things the normal way.
        const safetyTimer = setTimeout(() => {
            if (!settled) setIsLoading(false);
        }, 25000);
        return () => clearTimeout(safetyTimer);
    }, []);

    // Wire up auto-refresh so userService can call it on 401.
    //
    // Every caller shares one in-flight refresh. The backend rotates refresh
    // tokens — rotateRefreshToken revokes the old one as it issues the new —
    // so two refreshes racing with the same stored token means the first wins
    // and the rest get "Refresh token invalid" back. That's what made a whole
    // screen's worth of parallel requests fail at once (profile + posts +
    // follow status + suggestions all 401 together when the access token
    // expires): one would recover, the others returned null and their screens
    // rendered as empty/"not found". Worse, two concurrent multiSet calls
    // could interleave and leave an access token paired with an already-
    // revoked refresh token, which then failed session restore on next
    // launch and forced a fresh OTP login.
    const refreshInFlight = useRef<Promise<string | null> | null>(null);
    useEffect(() => {
        setRefreshTokenCallback(async () => {
            if (refreshInFlight.current) return refreshInFlight.current;

            refreshInFlight.current = (async () => {
                const stored = await getSecureToken(SECURE_KEYS.REFRESH_TOKEN, LEGACY_REFRESH_TOKEN_KEY);
                if (!stored) return null;
                try {
                    const res = await apiRefreshToken(stored);
                    if (res.success && res.data?.tokens) {
                        const newAccess = res.data.tokens.accessToken;
                        const newRefresh = res.data.tokens.refreshToken;
                        await saveTokens(newAccess, newRefresh);
                        setToken(newAccess);
                        setRefreshTokenState(newRefresh);
                        return newAccess;
                    }
                } catch { }
                return null;
            })();

            try {
                return await refreshInFlight.current;
            } finally {
                refreshInFlight.current = null;
            }
        });
    }, []);

    // A suspended/deleted account still holds a valid token, so it isn't caught
    // by the 401 refresh flow above — the backend rejects it with a 403 on every
    // request instead. Without this, the app just shows blank/broken screens.
    // State setters are stable across renders, so this only needs to run once.
    useEffect(() => {
        setAccountSuspendedCallback(() => {
            (async () => {
                setIsGuest(false);
                setUserPhone(null);
                setUserId(null);
                setToken(null);
                setRefreshTokenState(null);
                setUserRole(null);
                setIsProfileCompleted(false);
                setProfilesState(EMPTY_PROFILES);
                await clearStorage();
                router.replace('/login');
                Alert.alert(
                    'Account suspended',
                    'Your account has been suspended. Contact support if you believe this is a mistake.',
                );
            })();
        });
    }, []);

    async function restoreSession() {
        try {
            const [
                storedPhone,
                storedId,
                storedRole,
                storedProfileDone,
                storedProfiles,
                storedOnboarded,
                storedNeedsRoleSelection,
            ] = await AsyncStorage.multiGet([
                STORAGE_KEYS.USER_PHONE,
                STORAGE_KEYS.USER_ID,
                STORAGE_KEYS.USER_ROLE,
                STORAGE_KEYS.IS_PROFILE_COMPLETED,
                STORAGE_KEYS.PROFILES,
                STORAGE_KEYS.HAS_ONBOARDED,
                STORAGE_KEYS.NEEDS_ROLE_SELECTION,
            ]);

            const rToken = await getSecureToken(SECURE_KEYS.REFRESH_TOKEN, LEGACY_REFRESH_TOKEN_KEY);
            // A fresh access token comes from the refresh below, so an old plain-text
            // one is never needed again: delete it rather than leave it on disk.
            AsyncStorage.removeItem(LEGACY_TOKEN_KEY).catch(() => { });
            let hasOnboardedFlag = storedOnboarded[1] === 'true';
            // A new download shows Get Started after the intro, even when Android restored
            // the old install's flag from its backup.
            if (await isNewInstallWithRestoredData()) {
                hasOnboardedFlag = false;
                await AsyncStorage.removeItem(STORAGE_KEYS.HAS_ONBOARDED);
            }
            await rememberInstall();
            setHasOnboarded(hasOnboardedFlag);
            setNeedsRoleSelection(storedNeedsRoleSelection[1] === 'true');

            if (rToken) {
                // Try to get a fresh access token using the stored refresh token
                try {
                    const res = await apiRefreshToken(rToken);
                    if (res.success && res.data?.tokens) {
                        const newToken = res.data.tokens.accessToken;
                        const newRefresh = res.data.tokens.refreshToken;

                        await saveTokens(newToken, newRefresh);

                        setToken(newToken);
                        setRefreshTokenState(newRefresh);
                        setUserPhone(storedPhone[1]);
                        setUserId(storedId[1]);
                        const role = storedRole[1];
                        setUserRole(role);

                        let profilesMap = EMPTY_PROFILES;
                        if (storedProfiles[1]) {
                            try { profilesMap = JSON.parse(storedProfiles[1]); } catch { }
                        }
                        setProfilesState(profilesMap);

                        // Trust either signal, not just the per-role map. EMPTY_PROFILES always has
                        // both keys present (just false), so the old "does the key exist" check never
                        // actually fell back to the legacy flag — if the app was killed before the
                        // PROFILES write flushed (e.g. right after finishing signup), profilesMap silently
                        // reverted to false even though setProfileCompletedPersist's flat flag write had
                        // gone through, incorrectly sending a freshly-signed-up user back through signup.
                        const completedForRole = Boolean(
                            (role && profilesMap[role as Role] === true) || storedProfileDone[1] === 'true'
                        );
                        setIsProfileCompleted(completedForRole);
                    }
                    // If refresh fails (expired/revoked), session stays null → user goes to login
                } catch {
                    // Refresh token invalid — clear storage and proceed to login
                    await clearStorage();
                }
            }
        } catch {
            // Storage read error — proceed without session
        } finally {
            setIsLoading(false);
        }
    }

    async function clearStorage() {
        await Promise.all([
            removeSecureToken(SECURE_KEYS.TOKEN),
            removeSecureToken(SECURE_KEYS.REFRESH_TOKEN),
            AsyncStorage.multiRemove([
                LEGACY_TOKEN_KEY,
                LEGACY_REFRESH_TOKEN_KEY,
                STORAGE_KEYS.USER_PHONE,
                STORAGE_KEYS.USER_ID,
                STORAGE_KEYS.USER_ROLE,
                STORAGE_KEYS.IS_PROFILE_COMPLETED,
                STORAGE_KEYS.PROFILES,
                STORAGE_KEYS.NEEDS_ROLE_SELECTION,
            ]),
        ]);
    }

    const login: AuthContextType['login'] = async ({ phone, token: tk, refreshToken: rTk, role, id, isProfileCompleted: ipc, profiles: incomingProfiles, needsRoleSelection: needsRole }) => {
        resetAccountSuspendedGuard();
        setIsGuest(false);
        setUserPhone(phone);
        if (tk) setToken(tk);
        if (rTk) setRefreshTokenState(rTk);
        if (role) setUserRole(role);
        if (id) setUserId(id);
        setIsProfileCompleted(Boolean(ipc));
        setNeedsRoleSelection(Boolean(needsRole));
        const mergedProfiles = { ...EMPTY_PROFILES, ...incomingProfiles };
        if (incomingProfiles) setProfilesState(mergedProfiles);

        // Persist to AsyncStorage (tokens go to SecureStore, see saveTokens)
        const pairs: [string, string][] = [
            [STORAGE_KEYS.USER_PHONE, phone],
            [STORAGE_KEYS.IS_PROFILE_COMPLETED, String(Boolean(ipc))],
            [STORAGE_KEYS.PROFILES, JSON.stringify(mergedProfiles)],
            [STORAGE_KEYS.HAS_ONBOARDED, 'true'],
            [STORAGE_KEYS.NEEDS_ROLE_SELECTION, String(Boolean(needsRole))],
        ];
        if (role) pairs.push([STORAGE_KEYS.USER_ROLE, role]);
        if (id) pairs.push([STORAGE_KEYS.USER_ID, id]);

        setHasOnboarded(true);
        await Promise.all([AsyncStorage.multiSet(pairs), saveTokens(tk, rTk)]);
    };

    const completeSignupRole: AuthContextType['completeSignupRole'] = async (role) => {
        if (!token) return false;
        const res = await apiSwitchRole(token, role);
        const data = res.data;
        if (!res.success || !data?.tokens?.accessToken) return false;
        const nextToken = data.tokens.accessToken as string;
        const nextRefresh = data.tokens.refreshToken as string;
        const nextProfiles = { ...EMPTY_PROFILES, ...(data.profiles || {}) };
        setToken(nextToken);
        setRefreshTokenState(nextRefresh);
        setUserRole(role);
        setUserId(data.user?.id || userId);
        setProfilesState(nextProfiles);
        setIsProfileCompleted(Boolean(data.isProfileCompleted));
        setNeedsRoleSelection(false);
        await saveTokens(nextToken, nextRefresh);
        await AsyncStorage.multiSet([
            [STORAGE_KEYS.USER_ROLE, role],
            [STORAGE_KEYS.USER_ID, String(data.user?.id || userId || '')],
            [STORAGE_KEYS.PROFILES, JSON.stringify(nextProfiles)],
            [STORAGE_KEYS.IS_PROFILE_COMPLETED, String(Boolean(data.isProfileCompleted))],
            [STORAGE_KEYS.NEEDS_ROLE_SELECTION, 'false'],
        ]);
        return true;
    };

    const setProfileCompletedPersist = (v: boolean) => {
        setIsProfileCompleted(v);
        AsyncStorage.setItem(STORAGE_KEYS.IS_PROFILE_COMPLETED, String(v)).catch(() => { });
    };

    const setProfiles = (next: Partial<ProfileMap>) => {
        setProfilesState((prev) => {
            const merged = { ...prev, ...next };
            AsyncStorage.setItem(STORAGE_KEYS.PROFILES, JSON.stringify(merged)).catch(() => { });
            return merged;
        });
    };

    const setActiveRole = (role: Role) => {
        setUserRole(role);
        setIsProfileCompleted(profiles[role] === true);
        AsyncStorage.setItem(STORAGE_KEYS.USER_ROLE, role).catch(() => { });
    };

    const loginAsGuest = () => {
        setIsGuest(true);
        setUserPhone(null);
        setUserId(null);
        setToken(null);
        setRefreshTokenState(null);
        setUserRole(null);
        setIsProfileCompleted(false);
        setProfilesState(EMPTY_PROFILES);
        setNeedsRoleSelection(false);
    };

    const logout = async () => {
        // Revoke the refresh token server-side before dropping auth locally — it
        // previously stayed valid for its full ~30-day life since nothing ever
        // called /auth/logout, this only ever cleared local state.
        //
        // Deliberately NOT unregistering this device's FCM token here — Admin
        // Broadcast's "Everyone" target (and any other device-wide push) needs
        // to keep reaching this device even after the person using it logs out,
        // since it's still-installed-app reach, not a personal notification
        // stream. (Calls/collab/chat pushes are addressed by userId, and this
        // device's userId association only changes on the next login, via
        // registerDevice's upsert-by-token — a stale "someone posted"-style
        // notification arriving right after logout is an accepted tradeoff.)
        // Best-effort: logout must never hang on a network failure.
        const rToken = refreshTokenState;
        await Promise.race([
            rToken ? logoutSession(rToken) : Promise.resolve(),
            new Promise((resolve) => setTimeout(resolve, 3000)),
        ]);
        setIsGuest(false);
        setUserPhone(null);
        setUserId(null);
        setToken(null);
        setRefreshTokenState(null);
        setUserRole(null);
        setIsProfileCompleted(false);
        setProfilesState(EMPTY_PROFILES);
        setNeedsRoleSelection(false);
        await clearStorage();
    };

    const markOnboarded = async () => {
        setHasOnboarded(true);
        await AsyncStorage.setItem(STORAGE_KEYS.HAS_ONBOARDED, 'true');
    };

    return (
        <AuthContext.Provider
            value={{
                userPhone,
                userId,
                token,
                refreshToken: refreshTokenState,
                userRole,
                isProfileCompleted,
                profiles,
                isGuest,
                isLoading,
                hasOnboarded,
                needsRoleSelection: needsRoleSelection && Boolean(token),
                login,
                completeSignupRole,
                setProfileCompleted: setProfileCompletedPersist,
                setProfiles,
                setActiveRole,
                loginAsGuest,
                logout,
                markOnboarded,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within AuthProvider');
    return context;
};

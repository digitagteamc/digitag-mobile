// Unread chat count for the bottom nav's Messages badge. Follows the same rule as the Messages
// list: on your own role's Home tab every chat counts; on another role's tab only chats with
// that role count (Brand tab → brand chats). Kept in a tiny shared store so every nav instance
// shows the same number and one refresh updates them all.
import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { TAB_FOR_ROLE, useActiveRoleTab } from '../Components/welcome/activeRoleTab';
import { listConversations } from './userService';

const ROLE_FOR_TAB: Record<string, string> = { Creator: 'CREATOR', Freelancer: 'FREELANCER', Brand: 'BRAND', Agency: 'AGENCY' };

/**
 * Role whose chats the Messages tab shows for the picked Home tab, or null for "all chats"
 * (your own role's tab, or no tab picked yet).
 */
export function chatRoleFilter(pickedTab: string | null, userRole: string | null | undefined): string | null {
  const picked = ROLE_FOR_TAB[pickedTab ?? TAB_FOR_ROLE[userRole ?? ''] ?? ''] ?? null;
  return picked && picked !== userRole ? picked : null;
}

/** Unread chats per other-person role, plus the total. */
type UnreadByRole = { total: number; byRole: Record<string, number> };
const EMPTY: UnreadByRole = { total: 0, byRole: {} };

let state: UnreadByRole = EMPTY;
let stateToken: string | null = null;
let inFlight: Promise<void> | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Counts chats (not messages) that have anything unread, grouped by the other person's role. */
function countUnread(rows: any[]): UnreadByRole {
  const byRole: Record<string, number> = {};
  let total = 0;
  for (const c of rows) {
    if (!(c?.unreadCount > 0)) continue;
    total += 1;
    const role = String(c.other?.role || '');
    byRole[role] = (byRole[role] || 0) + 1;
  }
  return { total, byRole };
}

// A failed read (e.g. right at app start, before the session token is refreshed) tries again
// once a few seconds later instead of waiting for the next 30s poll.
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let retried = false; // only one quick retry until a read succeeds; after that the 30s poll takes over
function retrySoon(token: string) {
  if (retryTimer || retried) return;
  retried = true;
  retryTimer = setTimeout(() => { retryTimer = null; refreshMessageUnread(token); }, 5000);
}

/** Re-reads the conversations and updates every badge. Safe to call often (one request at a time). */
export function refreshMessageUnread(token: string | null | undefined) {
  if (!token) {
    stateToken = null;
    if (state !== EMPTY) { state = EMPTY; emit(); }
    return Promise.resolve();
  }
  if (inFlight && stateToken === token) return inFlight;
  stateToken = token;
  inFlight = listConversations(token, { page: 1, limit: 100 })
    .then((res: any) => {
      if (stateToken !== token) return;
      if (!res?.success || !Array.isArray(res.data)) { retrySoon(token); return; }
      retried = false;
      state = countUnread(res.data);
      emit();
    })
    .catch(() => retrySoon(token))
    .finally(() => { inFlight = null; });
  return inFlight;
}

/** The Messages list already has the conversations: update the badges from them without a request. */
export function setMessageUnreadFromList(rows: any[]) {
  state = countUnread(rows);
  emit();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => { listeners.delete(l); };
}
const snapshot = () => state;

const POLL_MS = 30_000;

// One timer for every mounted badge (Home and the tab screens can both have a nav mounted).
let pollUsers = 0;
let pollToken: string | null = null;
let stopPoll: (() => void) | null = null;
function startPolling(token: string) {
  pollUsers += 1;
  if (pollToken !== token) {
    stopPoll?.();
    pollToken = token;
    refreshMessageUnread(token);
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') refreshMessageUnread(token);
    }, POLL_MS);
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') refreshMessageUnread(token);
    });
    stopPoll = () => { clearInterval(timer); sub.remove(); };
  }
  return () => {
    pollUsers -= 1;
    if (pollUsers <= 0) { pollUsers = 0; stopPoll?.(); stopPoll = null; pollToken = null; }
  };
}

/** Unread chat count for the picked Home tab (see chatRoleFilter). Keeps itself fresh while mounted. */
export function useMessageUnreadCount(): number {
  const { token, isGuest, userRole } = useAuth();
  const pickedTab = useActiveRoleTab();
  const counts = useSyncExternalStore(subscribe, snapshot, snapshot);
  const signedIn = !!token && !isGuest;

  useEffect(() => {
    if (!signedIn) { refreshMessageUnread(null); return; }
    return startPolling(token!);
  }, [signedIn, token]);

  if (!signedIn) return 0;
  const role = chatRoleFilter(pickedTab, userRole);
  return role ? counts.byRole[role] || 0 : counts.total;
}

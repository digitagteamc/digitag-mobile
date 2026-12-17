// The role tab picked on the welcome page (Creator / Freelancer / Brand / Agency), shared app-wide so
// the bottom nav on Explore, Messages and Profile keeps that role's look instead of falling back to
// the account's own role. Lives outside React state so it also survives the welcome page remounting.
import { useSyncExternalStore } from 'react';
import type { RoleTab } from './WelcomeHeader';

export type NavVariant = 'creator' | 'freelancer' | 'brand' | 'agency';

/** Logged-in user's role → the matching tab of the welcome page. */
export const TAB_FOR_ROLE: Record<string, RoleTab> = { CREATOR: 'Creator', FREELANCER: 'Freelancer', BRAND: 'Brand', AGENCY: 'Agency' };

let current: RoleTab | null = null;
// Account role the tab was last synced to, so a new login / role switch opens on that role's tab once.
let syncedRole: string | null = null;
const listeners = new Set<() => void>();

export function setActiveRoleTab(tab: RoleTab) {
  if (tab === current) return;
  current = tab;
  listeners.forEach((l) => l());
}

/** Moves to the account role's tab the first time that role is seen (login, role switch). */
export function syncActiveRoleTabToRole(role: string | null | undefined) {
  const tab = TAB_FOR_ROLE[role ?? ''];
  if (!role || !tab || role === syncedRole) return;
  syncedRole = role;
  setActiveRoleTab(tab);
}

/** Forget the picked tab, so the welcome page shows the account's own role tab again (used by "go home"). */
export function showAccountRoleTab() {
  if (current === null) return;
  current = null;
  listeners.forEach((l) => l());
}

/** On logout: the next login opens on that account's role tab again, even if it's the same role. */
export function resetActiveRoleTabSync() {
  syncedRole = null;
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => { listeners.delete(l); };
}
const snapshot = () => current;

/** The picked role tab, or null if the welcome page hasn't set one yet. */
export function useActiveRoleTab(): RoleTab | null {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

/** Bottom nav / post button look for a role tab. Agency is the Brand nav in gold. */
export function navVariantFor(tab: RoleTab): NavVariant {
  return tab === 'Freelancer' ? 'freelancer' : tab === 'Brand' ? 'brand' : tab === 'Agency' ? 'agency' : 'creator';
}

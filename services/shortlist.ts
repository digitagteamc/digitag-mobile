// App-wide shortlist state (Brands / Agencies): one shared set of shortlisted user ids,
// so a heart toggled on the home, a profile or the Shortlist screen updates everywhere.
import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { Alert } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useProfileGate } from '../context/ProfileGateContext';
import { isCompanyRole } from './roles';
import { getShortlistIds, setShortlisted } from './userService';

let ids = new Set<string>();
let loadedFor: string | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const snapshot = () => ids;

function setIds(next: Set<string>) { ids = next; emit(); }

export function useShortlist() {
  const { token, userRole } = useAuth();
  const { requireProfile } = useProfileGate();
  const current = useSyncExternalStore(subscribe, snapshot, snapshot);
  const canShortlist = Boolean(token) && isCompanyRole(userRole);

  useEffect(() => {
    const key = canShortlist ? token : null;
    if (key === loadedFor) return;
    loadedFor = key;
    if (!key) { setIds(new Set()); return; }
    getShortlistIds(key).then((res) => { if (loadedFor === key && res.success) setIds(new Set(res.data)); });
  }, [canShortlist, token]);

  const toggle = useCallback(async (userId: string) => {
    if (!requireProfile('shortlist creators') || !token) return;
    if (!isCompanyRole(userRole)) {
      Alert.alert('Shortlist is for brands', 'Brands and agencies can shortlist creators and freelancers to hire later.');
      return;
    }
    const was = ids.has(userId);
    const flip = (on: boolean) => { const n = new Set(ids); if (on) n.add(userId); else n.delete(userId); setIds(n); };
    flip(!was); // optimistic
    const res = await setShortlisted(token, userId, !was);
    if (!res.success) { flip(was); Alert.alert('Could not update shortlist', res.error || 'Please try again.'); }
  }, [requireProfile, token, userRole]);

  /** Drop an id locally (e.g. after the Shortlist screen removes someone). */
  const forget = useCallback((userId: string) => { if (ids.has(userId)) { const n = new Set(ids); n.delete(userId); setIds(n); } }, []);

  return { isShortlisted: (id: string) => current.has(id), toggle, forget, canShortlist, count: current.size };
}

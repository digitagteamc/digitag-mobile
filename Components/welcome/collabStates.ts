// My collab request state for each post, for the home post cards. Same rules as the Home and
// Explore feeds: the state belongs to one post, so an accept on one post doesn't unlock the
// owner's other posts. Refetched whenever the screen regains focus (request sent, accepted, cancelled).
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { listCollaborations } from '../../services/userService';

export type PostCollabState = 'sent' | 'accepted' | 'completed';

const EMPTY: ReadonlyMap<string, PostCollabState> = new Map();

export function useMyCollabStates(): ReadonlyMap<string, PostCollabState> {
  const { token, userId } = useAuth();
  const [states, setStates] = useState(EMPTY);
  useFocusEffect(useCallback(() => {
    if (!token) { setStates(EMPTY); return; }
    let alive = true;
    listCollaborations(token, { direction: 'all' }).then((res) => {
      if (!alive || !res.success || !Array.isArray(res.data)) return; // keep the last known states
      const next = new Map<string, PostCollabState>();
      res.data.forEach((r: any) => {
        if (!r.postId) return;
        const id = String(r.postId);
        if (r.status === 'ACCEPTED') next.set(id, 'accepted');
        else if (next.get(id) === 'accepted') return;
        else if (r.status === 'COMPLETED') next.set(id, 'completed');
        else if (r.status === 'PENDING' && r.senderId === userId) next.set(id, 'sent');
      });
      setStates(next);
    }).catch(() => {});
    return () => { alive = false; };
  }, [token, userId]));
  return states;
}

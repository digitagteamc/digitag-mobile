// My collab request state for each post, for the home post cards. Same rules as the Home and
// Explore feeds: the state belongs to one post, so an accept on one post doesn't unlock the
// owner's other posts. Refetched whenever the screen regains focus (request sent, accepted, cancelled).
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { listCollaborations } from '../../services/userService';

export type PostCollabState = 'sent' | 'accepted' | 'completed';

/** A finished collab with the owner (sent from their profile or on another post) is kept under this key. */
const ownerKey = (userId: string) => `user:${userId}`;

/** State for one card: that post's own request first, else "completed" with the owner. */
export const collabFor = (states: ReadonlyMap<string, PostCollabState>, post: { id: string; ownerId: string }) =>
  states.get(post.id) ?? states.get(ownerKey(post.ownerId));

/** Button text for each state. */
export const COLLAB_LABEL: Record<PostCollabState, string> = {
  sent: 'Request Sent',
  accepted: 'Collaborating',
  completed: 'Collaboration Completed',
};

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
        if (r.status === 'COMPLETED') {
          const other = r.senderId === userId ? r.receiverId : r.senderId;
          if (other) next.set(ownerKey(String(other)), 'completed');
        }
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

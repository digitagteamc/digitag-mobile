// Real Chat / Call / Share / Save for the home post cards (same behaviour as post-detail):
// chat opens the conversation, call starts an in-app call, share opens the share sheet,
// and the bookmark saves the post (and shows it saved). Guests and users without a finished
// profile get the usual sign-up / complete-profile prompt; agencies go through TeamC.
import { useRouter } from 'expo-router';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Alert, Share } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useCall } from '../../context/CallContext';
import { useProfileGate } from '../../context/ProfileGateContext';
import { blockAgencyContact } from '../../services/roles';
import { getSavedPostIds, initiateCall, openConversationWith, toggleSavePost, onSavedPostChange, applySavedChange } from '../../services/userService';
import CollabLockedModal, { type LockedContact } from './CollabLockedModal';

type ActionPost = { id: string; ownerId: string; name: string; avatarUri: string | null };

export type PostActions = {
  isSaved: (postId: string) => boolean;
  toggleSave: (post: ActionPost) => void;
  chat: (post: ActionPost) => void;
  call: (post: ActionPost) => void;
  share: (post: ActionPost) => void;
};

const noop = () => {};
const PostActionsContext = createContext<PostActions>({ isSaved: () => false, toggleSave: noop, chat: noop, call: noop, share: noop });

export const usePostActions = () => useContext(PostActionsContext);

export function PostActionsProvider({ children, theme = 'creator' }: { children: React.ReactNode; theme?: 'creator' | 'freelancer' }) {
  const router = useRouter();
  const { token, userId } = useAuth();
  const { requireProfile } = useProfileGate();
  const callCtx = useCall();
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [locked, setLocked] = useState<LockedContact | null>(null);
  const [lockedVisible, setLockedVisible] = useState(false);

  useEffect(() => {
    if (!token) { setSaved(new Set()); return; }
    let alive = true;
    getSavedPostIds(token).then((res) => {
      if (alive && res.success && Array.isArray(res.data)) setSaved(new Set(res.data));
    }).catch(() => {});
    return () => { alive = false; };
  }, [token]);

  useEffect(() => onSavedPostChange((e) => setSaved((prev) => applySavedChange(prev, e))), []);

  const isSelf = useCallback((p: ActionPost) => Boolean(userId) && p.ownerId === userId, [userId]);

  // Chat and calls unlock only after the owner accepts a collab (backend rule). Instead of
  // a raw error, explain it and offer the post, where the collab request is sent.
  const explainLocked = useCallback((p: ActionPost, what: 'chat' | 'call', error?: string) => {
    if (error && /collaboration/i.test(error)) {
      setLocked({ postId: p.id, name: p.name, avatarUri: p.avatarUri, what });
      setLockedVisible(true);
      return true;
    }
    return false;
  }, []);

  const dismissLocked = useCallback(() => setLockedVisible(false), []);
  const viewLockedPost = useCallback(() => {
    setLockedVisible(false);
    // After the pop-up has closed (iOS can't open a screen under a closing modal).
    if (locked) setTimeout(() => router.push({ pathname: '/post-detail', params: { postId: locked.postId } } as any), 250);
  }, [locked, router]);

  const toggleSave = useCallback(async (p: ActionPost) => {
    if (!requireProfile('save this post') || !token) return;
    const was = saved.has(p.id);
    const flip = (on: boolean) => setSaved((s) => { const n = new Set(s); if (on) n.add(p.id); else n.delete(p.id); return n; });
    flip(!was); // optimistic
    const res = await toggleSavePost(p.id, token, was);
    if (!res.success) flip(was);
  }, [requireProfile, token, saved]);

  const chat = useCallback(async (p: ActionPost) => {
    if (blockAgencyContact()) return;
    if (!requireProfile('message this user') || !token || !p.ownerId) return;
    if (isSelf(p)) { Alert.alert('This is your post', 'You can’t message yourself.'); return; }
    const res = await openConversationWith(token, p.ownerId);
    if (res.success && res.data?.id) router.push({ pathname: '/chat/[id]', params: { id: res.data.id } } as any);
    else if (!explainLocked(p, 'chat', (res as any).error)) Alert.alert('Could not open chat', (res as any).error || 'Please try again.');
  }, [requireProfile, token, isSelf, router, explainLocked]);

  const call = useCallback(async (p: ActionPost) => {
    if (blockAgencyContact()) return;
    if (!requireProfile('call this user') || !token || !p.ownerId) return;
    if (isSelf(p)) { Alert.alert('This is your post', 'You can’t call yourself.'); return; }
    if (callCtx.callMode !== 'idle') { callCtx.resume(); return; }
    try {
      const res = await initiateCall(token, p.ownerId);
      if (res.success && res.data) {
        router.push({
          pathname: '/call',
          params: {
            mode: 'outgoing',
            callId: res.data.callId,
            channelName: res.data.channelName,
            agoraToken: res.data.token,
            appId: res.data.appId,
            remoteName: p.name,
            remoteImage: p.avatarUri || '',
          },
        } as any);
      } else if (!explainLocked(p, 'call', (res as any).error)) {
        Alert.alert('Could not start call', (res as any).error || 'Please try again.');
      }
    } catch (err: any) {
      Alert.alert('Could not start call', err?.message || 'Network error.');
    }
  }, [requireProfile, token, isSelf, callCtx, router, explainLocked]);

  const share = useCallback(async (p: ActionPost) => {
    try {
      await Share.share({ message: `Check out this post on DigiTag!\nhttps://thedigitag.ai/post/${p.id}` });
    } catch { /* dismissed */ }
  }, []);

  const value = useMemo<PostActions>(() => ({
    isSaved: (id) => saved.has(id),
    toggleSave, chat, call, share,
  }), [saved, toggleSave, chat, call, share]);

  return (
    <PostActionsContext.Provider value={value}>
      {children}
      <CollabLockedModal visible={lockedVisible} contact={locked} theme={theme} onViewPost={viewLockedPost} onDismiss={dismissLocked} />
    </PostActionsContext.Provider>
  );
}

import { confirmDialog, noticeDialog } from '@/Components/ui/ConfirmDialog';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  DeviceEventEmitter,
  KeyboardAvoidingView,
  Linking,
  Modal,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import CollabResultsCard, { isInstagramPostLink } from '../Components/CollabResultsCard';
import CollabTracker from '../Components/CollabTracker';
import RateCollabSheet from '../Components/reviews/RateCollabSheet';
import VerifiedBadge from '../Components/ui/VerifiedBadge';
import { useAuth } from '../context/AuthContext';
import { cancelCollaboration, completeCollab, listCollaborations, openConversationWith, submitCollabContent } from '../services/userService';
import { nearBottom, PAGE_SIZE, toPage, usePagedList } from '../services/usePagedList';
import { useRoleTheme } from '../theme/useRoleTheme';
import { isCompanyRole } from '../services/roles';

export default function MyCollabsScreen() {
  const router = useRouter();
  const { token, userId, userRole } = useAuth();
  const theme = useRoleTheme();
  const [completing, setCompleting] = useState<string | null>(null);
  const [openingChat, setOpeningChat] = useState<string | null>(null);
  const openChat = async (collabId: string, otherId?: string) => {
    if (!token || !otherId) return;
    setOpeningChat(collabId);
    const res = await openConversationWith(token, otherId);
    setOpeningChat(null);
    if (res.success && res.data?.id) router.push({ pathname: '/chat/[id]', params: { id: res.data.id } } as any);
    else noticeDialog('Could not open chat', res.error || 'Please try again.', 'danger');
  };
  // A COLLAB_DECLINED notification tap deep-links straight to the Rejected tab.
  const { tab: tabParam } = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<'collabs' | 'requested' | 'rejected'>(tabParam === 'rejected' ? 'rejected' : tabParam === 'requested' ? 'requested' : 'collabs');

  const isCreator = userRole === 'CREATOR';
  // Collab being rated in the sheet (id + name + existing review, if any).
  const [rating, setRating] = useState<{ id: string; name: string; initial: any } | null>(null);
  // "Mark content as sent" sheet: which collab, and the optional link typed in.
  const [contentFor, setContentFor] = useState<{ id: string; name: string } | null>(null);
  const [contentLink, setContentLink] = useState('');
  const [sendingContent, setSendingContent] = useState(false);

  const submitContent = async () => {
    if (!contentFor) return;
    const link = contentLink.trim();
    if (link && !/^https?:\/\/\S+\.\S+/i.test(link)) {
      Alert.alert('Check the link', 'Paste a full link starting with https://, or leave it empty.');
      return;
    }
    setSendingContent(true);
    try {
      const res = await submitCollabContent(token!, contentFor.id, link);
      if (res.success) {
        const at = new Date().toISOString();
        setAllCollabs(prev => prev.map((c: any) =>
          c.id === contentFor.id
            ? {
                ...c,
                contentSubmittedAt: at,
                contentLink: link || null,
                results: res.data?.results ?? (isInstagramPostLink(link) ? { status: 'TRACKING', views: null, likes: null, comments: null, history: [], checkedAt: null } : null),
              }
            : c
        ));
        setContentFor(null);
        setContentLink('');
      } else {
        Alert.alert('Error', res.error || 'Could not update the collab.');
      }
    } catch {
      Alert.alert('Error', 'Network error.');
    } finally {
      setSendingContent(false);
    }
  };

  // Each tab pages on the server (20 at a time): Collabs = accepted +
  // completed, Requested = requests I sent that are still waiting, Rejected = declined.
  const pagedFor = (status: string, direction: 'all' | 'outgoing' = 'all') => async (page: number) =>
    toPage<any>(await listCollaborations(token!, { direction, status }, { page, limit: PAGE_SIZE }));
  const activeList = usePagedList<any>(pagedFor('ACCEPTED,COMPLETED'), { enabled: !!token });
  const requestedList = usePagedList<any>(pagedFor('PENDING', 'outgoing'), { enabled: !!token });
  const rejectedList = usePagedList<any>(pagedFor('DECLINED'), { enabled: !!token });
  const list = tab === 'rejected' ? rejectedList : tab === 'requested' ? requestedList : activeList;
  const [cancelling, setCancelling] = useState<string | null>(null);
  const handleCancel = (collabId: string, otherName: string) => {
    confirmDialog({ title: 'Cancel request?', message: `${otherName} won't see this request any more.`, confirmLabel: 'Cancel request', cancelLabel: 'Keep', tone: 'danger' }).then((ok) => { if (ok) (async () => {
          setCancelling(collabId);
          const res = await cancelCollaboration(token!, collabId);
          setCancelling(null);
          if (res.success) requestedList.setItems((prev) => prev.filter((c) => c.id !== collabId));
          else Alert.alert('Could not cancel', res.error || 'Please try again.');
        })(); });
  };
  const collabs = list.items;
  const loading = list.loading;
  // Row updates (completed, reviewed) apply to whichever list holds the row.
  const setAllCollabs = (fn: (prev: any[]) => any[]) => {
    activeList.setItems(fn);
    requestedList.setItems(fn);
    rejectedList.setItems(fn);
  };

  // Refetch on every focus, not just first mount — this screen can already be
  // mounted when a collab's status changes elsewhere (accepted, completed,
  // etc), so relying on mount-only data left it showing stale results. (The
  // first focus is the mount, where page 1 is already loading.)
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) { firstFocus.current = false; return; }
      if (!token) return;
      activeList.reload();
      requestedList.reload();
      rejectedList.reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token])
  );

  const reloadAll = useCallback(() => {
    activeList.reload();
    requestedList.reload();
    rejectedList.reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);
  // A collab push (accepted, content sent, completed…) while this screen is open.
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('pushReceived', (data: Record<string, string>) => {
      if (/^(COLLAB|GIG_)/.test(data?.type || '')) reloadAll();
    });
    return () => sub.remove();
  }, [reloadAll]);
  const [pulling, setPulling] = useState(false);
  const onPull = useCallback(async () => {
    setPulling(true);
    reloadAll();
    setTimeout(() => setPulling(false), 700);
  }, [reloadAll]);

  // "Mark as Completed" confirm pop-up (custom card, not the system alert).
  const [completeFor, setCompleteFor] = useState<{ id: string; name: string } | null>(null);
  const handleComplete = (collabId: string, otherName: string) => setCompleteFor({ id: collabId, name: otherName });
  const confirmComplete = async () => {
    if (!completeFor) return;
    const collabId = completeFor.id;
    setCompleting(collabId);
    try {
      const res = await completeCollab(token!, collabId);
      if (res.success) {
        setAllCollabs(prev => prev.map((c: any) =>
          c.id === collabId ? { ...c, status: 'COMPLETED' } : c
        ));
        setCompleteFor(null);
      } else {
        setCompleteFor(null);
        Alert.alert('Error', res.error || 'Could not complete collaboration.');
      }
    } catch {
      setCompleteFor(null);
      Alert.alert('Error', 'Network error.');
    } finally {
      setCompleting(null);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#060606]" edges={['top', 'bottom']}>
      {/* Header */}
      <View className="flex-row items-center px-4 py-3 border-b border-[#222]">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full bg-[#1c1c1c] items-center justify-center"
        >
          <Ionicons name="arrow-back" size={20} color="#fff" />
        </TouchableOpacity>
        <Text className="text-white text-lg ml-4" style={{ fontFamily: 'Poppins_600SemiBold' }}>
          My Collabs
        </Text>
      </View>

      {/* Tabs — same underline pattern as the Notifications screen */}
      <View className="flex-row px-5 border-b border-[#222]">
        <TouchableOpacity className="py-3 mr-7" onPress={() => setTab('collabs')} activeOpacity={0.75}>
          <Text className="text-[14px]" style={{ fontFamily: 'Poppins_600SemiBold', color: tab === 'collabs' ? theme.primary : '#8A8A99' }}>Collabs</Text>
          {tab === 'collabs' && <View style={{ height: 2, borderRadius: 1, marginTop: 8, backgroundColor: theme.primary }} />}
        </TouchableOpacity>
        <TouchableOpacity className="py-3 mr-7" onPress={() => setTab('requested')} activeOpacity={0.75}>
          <Text className="text-[14px]" style={{ fontFamily: 'Poppins_600SemiBold', color: tab === 'requested' ? theme.primary : '#8A8A99' }}>Requested</Text>
          {tab === 'requested' && <View style={{ height: 2, borderRadius: 1, marginTop: 8, backgroundColor: theme.primary }} />}
        </TouchableOpacity>
        <TouchableOpacity className="py-3" onPress={() => setTab('rejected')} activeOpacity={0.75}>
          <Text className="text-[14px]" style={{ fontFamily: 'Poppins_600SemiBold', color: tab === 'rejected' ? theme.primary : '#8A8A99' }}>Rejected</Text>
          {tab === 'rejected' && <View style={{ height: 2, borderRadius: 1, marginTop: 8, backgroundColor: theme.primary }} />}
        </TouchableOpacity>
      </View>

      {loading ? (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      ) : (
        <ScrollView
          className="flex-1 px-4 py-4"
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={200}
          onScroll={(e) => { if (nearBottom(e)) list.loadMore(); }}
          refreshControl={<RefreshControl refreshing={pulling} onRefresh={onPull} tintColor="#fff" />}
        >
          {collabs.length === 0 ? (
            <Text className="text-[#8A8A99] text-center mt-10" style={{ fontFamily: 'Poppins_400Regular' }}>
              {tab === 'rejected' ? 'No rejected collabs.' : tab === 'requested' ? 'No pending requests. Requests you send show here until they reply.' : 'No collabs found.'}
            </Text>
          ) : (
            collabs.map(collab => {
              const iAmSender = collab.sender?.id === userId;
              const other = iAmSender ? collab.receiver : collab.sender;
              const otherProfile = other?.creatorProfile || other?.freelancerProfile;
              const otherName = otherProfile?.name || other?.brandProfile?.name || other?.role || 'User';
              // Mirrors the backend rule: in a Brand/Agency collab only the company
              // marks it done; between Creator/Freelancer it's the Creator.
              const canComplete = isCompanyRole(other?.role) ? false : isCompanyRole(userRole) || isCreator;
              const myReview = collab.myReview as { rating: number; comment: string | null } | null;
              const description = collab.post?.title || collab.post?.description || collab.message || '';
              const isCompleted = collab.status === 'COMPLETED';
              const isDeclined = collab.status === 'DECLINED';
              const isCompleting = completing === collab.id;
              // The delivering side: the non-company party in a Brand/Agency collab,
              // the Freelancer when working with a Creator (mirrors the backend).
              const iAmDoer = isCompanyRole(other?.role) || (!isCompanyRole(userRole) && !isCreator && other?.role === 'CREATOR');
              const isActive = collab.status === 'ACCEPTED';
              const isPending = collab.status === 'PENDING';
              const contentSent = !!collab.contentSubmittedAt;

              return (
                <View
                  key={collab.id}
                  className="mb-3 bg-white/5 rounded-xl border border-white/10 p-3.5"
                >
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => other?.id && router.push({ pathname: '/creator-details', params: { userId: other.id } } as any)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
                  >
                    <View className="w-12 h-12 rounded-full border items-center justify-center" style={{ backgroundColor: theme.soft, borderColor: theme.border }}>
                      <Text className="text-base font-bold" style={{ fontFamily: 'Poppins_700Bold', color: theme.primary }}>
                        {otherName.slice(0, 2).toUpperCase()}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Text className="text-white text-[15px] font-semibold" style={{ fontFamily: 'Poppins_600SemiBold', flexShrink: 1 }} numberOfLines={1} ellipsizeMode="tail">{otherName}</Text>
                        <VerifiedBadge isPremium={other?.isPremium} size={13} />
                      </View>
                      <Text className="text-[#8A8A99] text-[13px] mt-[2px] capitalize" style={{ fontFamily: 'Poppins_400Regular' }}>{other?.role?.toLowerCase() || ''}</Text>
                      {description ? (
                        <Text className="text-[#8A8A99] text-[13px] mt-1 leading-5" numberOfLines={2} style={{ fontFamily: 'Poppins_400Regular' }}>{description}</Text>
                      ) : null}
                      {isDeclined ? (
                        <Text className="text-[#EF4444] text-[12px] mt-1" style={{ fontFamily: 'Poppins_400Regular' }}>
                          {iAmSender ? `${otherName} declined your request` : 'You declined this request'}
                        </Text>
                      ) : null}
                      {isDeclined && collab.responseNote ? (
                        <Text className="text-[#8A8A99] text-[12px] mt-1 italic" style={{ fontFamily: 'Poppins_400Regular' }}>
                          “{collab.responseNote}”
                        </Text>
                      ) : null}
                    </View>
                    <View
                      className="rounded-full border px-2.5 py-[5px]"
                      style={isPending
                        ? { backgroundColor: 'rgba(245,158,11,0.12)', borderColor: 'rgba(245,158,11,0.3)' }
                        : isDeclined
                        ? { backgroundColor: 'rgba(239,68,68,0.12)', borderColor: 'rgba(239,68,68,0.3)' }
                        : isCompleted
                          ? { backgroundColor: 'rgba(100,100,100,0.12)', borderColor: 'rgba(100,100,100,0.3)' }
                          : { backgroundColor: 'rgba(16,185,129,0.12)', borderColor: 'rgba(16,185,129,0.3)' }
                      }
                    >
                      <Text
                        className="text-[11px] font-semibold"
                        style={{ fontFamily: 'Poppins_600SemiBold', color: isPending ? '#F59E0B' : isDeclined ? '#EF4444' : isCompleted ? '#8A8A99' : '#10B981' }}
                      >
                        {isPending ? 'Pending' : isDeclined ? 'Declined' : isCompleted ? 'Completed' : 'Active'}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  {/* Requested → Accepted → Content sent → Completed → Reviewed */}
                  {!isDeclined && <CollabTracker collab={collab} color={theme.primary} />}

                  {isPending && iAmSender && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
                      <Text className="text-[#8A8A99] text-[12px]" style={{ fontFamily: 'Poppins_400Regular', flex: 1, marginRight: 10 }}>
                        Waiting for {otherName} to reply
                      </Text>
                      <TouchableOpacity
                        activeOpacity={0.8}
                        disabled={cancelling === collab.id}
                        onPress={() => handleCancel(collab.id, otherName)}
                        className="rounded-full border px-3.5 py-1.5"
                        style={{ borderColor: 'rgba(239,68,68,0.4)' }}
                      >
                        <Text className="text-[12px]" style={{ fontFamily: 'Poppins_600SemiBold', color: '#EF4444' }}>
                          {cancelling === collab.id ? 'Cancelling…' : 'Cancel request'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {/* Chat is open while the collab is active (agency collabs go through TeamC) */}
                  {isActive && other?.role !== 'AGENCY' && userRole?.toUpperCase() !== 'AGENCY' && (
                    <TouchableOpacity
                      onPress={() => openChat(collab.id, other?.id)}
                      disabled={openingChat === collab.id}
                      activeOpacity={0.8}
                      style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8, borderRadius: 99, backgroundColor: theme.primary, opacity: openingChat === collab.id ? 0.6 : 1 }}
                    >
                      <Ionicons name="chatbubble-ellipses-outline" size={15} color="#fff" />
                      <Text style={{ color: '#fff', fontSize: 13, fontFamily: 'Poppins_600SemiBold' }}>{openingChat === collab.id ? 'Opening…' : `Chat with ${otherName}`}</Text>
                    </TouchableOpacity>
                  )}
                  {/* Delivering side: say the work is sent (optional link) */}
                  {iAmDoer && isActive && !contentSent && (
                    <TouchableOpacity
                      onPress={() => { setContentLink(''); setContentFor({ id: collab.id, name: otherName }); }}
                      activeOpacity={0.8}
                      style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8, borderRadius: 99, borderWidth: 1, borderColor: theme.border, backgroundColor: theme.soft }}
                    >
                      <Ionicons name="paper-plane-outline" size={15} color={theme.primary} />
                      <Text style={{ color: theme.primary, fontSize: 13, fontFamily: 'Poppins_600SemiBold' }}>Mark content as sent</Text>
                    </TouchableOpacity>
                  )}
                  {isActive && (
                    <Text style={{ marginTop: 8, color: '#8A8A99', fontSize: 12, fontFamily: 'Poppins_400Regular' }}>
                      {iAmDoer
                        ? contentSent
                          ? `Content sent. Waiting for ${otherName} to mark it complete.`
                          : `When your work is delivered, mark it sent so ${otherName} can complete the collab.`
                        : contentSent
                          ? `${otherName} sent their work. Check it, then mark the collab complete.`
                          : `Waiting for ${otherName} to send the content.`}
                    </Text>
                  )}
                  {!!collab.contentLink && !isDeclined && (
                    <TouchableOpacity
                      onPress={() => Linking.openURL(collab.contentLink).catch(() => Alert.alert('Could not open the link'))}
                      activeOpacity={0.8}
                      style={{ marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' }}
                    >
                      <Ionicons name="link-outline" size={14} color={theme.primary} />
                      <Text style={{ color: theme.primary, fontSize: 13, fontFamily: 'Poppins_500Medium' }}>View content</Text>
                    </TouchableOpacity>
                  )}

                  {/* Instagram numbers of the delivered post (day 0, 1, 3, 7) */}
                  {!isDeclined && <CollabResultsCard results={collab.results} color={theme.primary} />}

                  {/* Mark Complete button — only for creators on active collabs */}
                  {canComplete && !isCompleted && !isDeclined && (
                    <TouchableOpacity
                      onPress={() => handleComplete(collab.id, otherName)}
                      disabled={isCompleting}
                      activeOpacity={0.8}
                      style={{
                        marginTop: 10,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        paddingVertical: 8,
                        borderRadius: 99,
                        borderWidth: 1,
                        borderColor: 'rgba(16,185,129,0.4)',
                        backgroundColor: 'rgba(16,185,129,0.08)',
                        opacity: isCompleting ? 0.5 : 1,
                      }}
                    >
                      <Ionicons name="checkmark-circle-outline" size={16} color="#10B981" />
                      <Text style={{ color: '#10B981', fontSize: 13, fontFamily: 'Poppins_600SemiBold' }}>
                        {isCompleting ? 'Completing...' : 'Mark as Completed'}
                      </Text>
                    </TouchableOpacity>
                  )}

                  {/* Campaign brief + images — still available after the brand deletes the campaign */}
                  {!!collab.requirementId && iAmSender && !isDeclined && (
                    <TouchableOpacity
                      onPress={() => router.push({ pathname: '/apply-collab', params: { id: collab.requirementId } } as any)}
                      activeOpacity={0.8}
                      style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' }}
                    >
                      <Ionicons name="megaphone-outline" size={14} color={theme.primary} />
                      <Text style={{ color: theme.primary, fontSize: 13, fontFamily: 'Poppins_500Medium' }}>View campaign</Text>
                      <Ionicons name="chevron-forward" size={14} color={theme.primary} />
                    </TouchableOpacity>
                  )}

                  {/* Rate the other side once the work is done (editable for 14 days) */}
                  {isCompleted && (
                    <TouchableOpacity
                      onPress={() => setRating({ id: collab.id, name: otherName, initial: myReview })}
                      activeOpacity={0.8}
                      style={{
                        marginTop: 10,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        paddingVertical: 8,
                        borderRadius: 99,
                        borderWidth: 1,
                        borderColor: myReview ? 'rgba(255,184,0,0.3)' : 'rgba(255,184,0,0.5)',
                        backgroundColor: myReview ? 'transparent' : 'rgba(255,184,0,0.1)',
                      }}
                    >
                      <Ionicons name={myReview ? 'star' : 'star-outline'} size={15} color="#FFB800" />
                      <Text style={{ color: '#FFB800', fontSize: 13, fontFamily: 'Poppins_600SemiBold' }}>
                        {myReview ? `You rated ${myReview.rating}★ · Edit` : `Rate ${otherName}`}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })
          )}
          {list.loadingMore && <ActivityIndicator style={{ marginVertical: 16 }} color={theme.primary} />}
          <View className="h-10" />
        </ScrollView>
      )}

      {/* Mark content as sent: optional link to the post / reel / drive folder */}
      <Modal visible={!!contentFor} transparent animationType="fade" onRequestClose={() => setContentFor(null)}>
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
          <TouchableOpacity activeOpacity={1} onPress={() => setContentFor(null)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 24 }}>
            <TouchableOpacity activeOpacity={1} style={{ backgroundColor: '#151518', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#2A2A2A' }}>
              <Text style={{ color: '#fff', fontSize: 17, fontFamily: 'Poppins_600SemiBold' }}>Mark content as sent</Text>
              <Text style={{ color: '#A0A0AE', fontSize: 13, fontFamily: 'Poppins_400Regular', marginTop: 6 }}>
                {contentFor?.name} gets a notification to check your work and complete the collab.
              </Text>
              <TextInput
                value={contentLink}
                onChangeText={setContentLink}
                placeholder="Link to the post or files (optional)"
                placeholderTextColor="#6E6E7A"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                style={{ marginTop: 14, color: '#fff', fontSize: 14, fontFamily: 'Poppins_400Regular', borderWidth: 1, borderColor: '#2A2A2A', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: '#0E0E10' }}
              />
              <View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}>
                <Ionicons name="stats-chart-outline" size={14} color={isInstagramPostLink(contentLink) ? '#10B981' : '#8A8A99'} style={{ marginTop: 2 }} />
                <Text style={{ flex: 1, color: isInstagramPostLink(contentLink) ? '#10B981' : '#8A8A99', fontSize: 12, fontFamily: 'Poppins_400Regular', lineHeight: 18 }}>
                  {isInstagramPostLink(contentLink)
                    ? 'Instagram link added. You both get a 7-day results report (views, likes, comments).'
                    : 'Paste your Instagram post or reel link to get a 7-day results report.'}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
                <TouchableOpacity onPress={() => setContentFor(null)} style={{ flex: 1, paddingVertical: 12, borderRadius: 99, alignItems: 'center', borderWidth: 1, borderColor: '#2A2A2A' }}>
                  <Text style={{ color: '#C9C9D6', fontSize: 14, fontFamily: 'Poppins_500Medium' }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={submitContent} disabled={sendingContent} style={{ flex: 1, paddingVertical: 12, borderRadius: 99, alignItems: 'center', backgroundColor: theme.primary, opacity: sendingContent ? 0.6 : 1 }}>
                  <Text style={{ color: '#fff', fontSize: 14, fontFamily: 'Poppins_600SemiBold' }}>{sendingContent ? 'Sending...' : 'Mark sent'}</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </KeyboardAvoidingView>
      </Modal>

      {/* Mark as Completed: confirm card */}
      <Modal visible={!!completeFor} transparent animationType="fade" onRequestClose={() => !completing && setCompleteFor(null)}>
        <TouchableOpacity activeOpacity={1} onPress={() => !completing && setCompleteFor(null)} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', padding: 24 }}>
          <TouchableOpacity activeOpacity={1} style={{ backgroundColor: '#151518', borderRadius: 24, paddingHorizontal: 22, paddingTop: 26, paddingBottom: 20, borderWidth: 1, borderColor: '#2A2A2A', alignItems: 'center' }}>
            <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(16,185,129,0.12)', borderWidth: 1, borderColor: 'rgba(16,185,129,0.4)', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="checkmark-done" size={30} color="#10B981" />
            </View>
            <Text style={{ color: '#fff', fontSize: 18, fontFamily: 'Poppins_600SemiBold', marginTop: 16, textAlign: 'center' }}>Mark as Completed?</Text>
            <Text style={{ color: '#A0A0AE', fontSize: 13, fontFamily: 'Poppins_400Regular', marginTop: 8, textAlign: 'center', lineHeight: 20 }}>
              Your collaboration with <Text style={{ color: '#fff', fontFamily: 'Poppins_500Medium' }}>{completeFor?.name}</Text> will be marked as completed.
            </Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14, backgroundColor: '#0E0E10', borderRadius: 12, borderWidth: 1, borderColor: '#2A2A2A', padding: 12, alignSelf: 'stretch' }}>
              <Ionicons name="information-circle-outline" size={16} color="#F5A524" style={{ marginTop: 1 }} />
              <Text style={{ flex: 1, color: '#C9C9D6', fontSize: 12, fontFamily: 'Poppins_400Regular', lineHeight: 18 }}>
                This ends the work session. Chat and calls close for both of you, and you can rate each other.
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 20, alignSelf: 'stretch' }}>
              <TouchableOpacity onPress={() => setCompleteFor(null)} disabled={!!completing} style={{ flex: 1, paddingVertical: 13, borderRadius: 99, alignItems: 'center', borderWidth: 1, borderColor: '#2A2A2A' }}>
                <Text style={{ color: '#C9C9D6', fontSize: 14, fontFamily: 'Poppins_500Medium' }}>Not yet</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={confirmComplete} disabled={!!completing} style={{ flex: 1, paddingVertical: 13, borderRadius: 99, alignItems: 'center', backgroundColor: '#10B981', opacity: completing ? 0.6 : 1, flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
                {completing ? <ActivityIndicator size="small" color="#fff" /> : <Ionicons name="checkmark-circle" size={16} color="#fff" />}
                <Text style={{ color: '#fff', fontSize: 14, fontFamily: 'Poppins_600SemiBold' }}>{completing ? 'Completing...' : 'Complete'}</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {rating && (
        <RateCollabSheet
          visible
          onClose={() => setRating(null)}
          onSaved={(r) => {
            setAllCollabs(prev => prev.map((c: any) => (c.id === rating.id ? { ...c, myReview: r } : c)));
            setRating(null);
          }}
          collaborationId={rating.id}
          otherName={rating.name}
          initial={rating.initial}
        />
      )}
    </SafeAreaView>
  );
}

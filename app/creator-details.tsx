import { blockAgencyContact, companyAccent, contactTeamC, isAgencyRole, isCompanyRole } from '../services/roles';
import InviteToCampaignSheet from '../Components/campaign/InviteToCampaignSheet';
import ProfileReviews, { UserRatingPill } from '../Components/reviews/ProfileReviews';
import InstagramPortfolio from '../Components/InstagramPortfolio';
import InstagramStatsCard from '../Components/InstagramStatsCard';
import { FreelancerWorkCard } from '../Components/FreelancerStats';
import RateCard from '../Components/RateCard';
import type { ReviewSummary } from '../services/userService';
import { FontAwesome6, Ionicons } from '@expo/vector-icons';
import MaskedView from '@react-native-masked-view/masked-view';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ImageBackground,
    Linking,
    Modal,
    Platform,
    ScrollView,
    Share,
    StyleSheet,
    Text,
    TouchableOpacity,
    useWindowDimensions,
    View,
} from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useCall } from '../context/CallContext';
import { useProfileGate } from '../context/ProfileGateContext';
import {
    blockUser,
    cancelCollaboration,
    followUser,
    getBlockStatus,
    getCollaborationWith,
    getCollaborationsWithByPost,
    getFollowStatus,
    getPostById,
    getReportStatus,
    getSavedPostIds,
    getUserById,
    getUserPosts,
    getUserStats,
    getUserReviews,
    initiateCall,
    openConversationWith,
    sendCollaboration,
    toggleSavePost,
    unblockUser,
    unfollowUser,
} from '../services/userService';
import { facebookUrl, instagramUrl, twitterUrl, youtubeUrl } from '../services/socialLinks';
import { fonts } from '../theme/colors';
import { getRoleTheme, useRoleTheme } from '../theme/useRoleTheme';
import { matchesPortfolioCategory } from '../constants/portfolioCategories';
import CustomAlert from '../Components/ui/CustomAlert';
import ConfirmActionModal from '../Components/ui/ConfirmActionModal';
import VerifiedBadge from '../Components/ui/VerifiedBadge';
import ReportModal from '../Components/ui/ReportModal';
import PortfolioImageCarousel from '../Components/PortfolioImageCarousel';
import { useShortlist } from '../services/shortlist';
import { backOrHome } from '../services/homeNavigation';
import { nearBottom, PAGE_SIZE, toPage } from '../services/usePagedList';

export default function CreatorDetails() {
    const router = useRouter();
    // Recomputed on rotation/fold instead of a module-level snapshot, so the
    // page stays laid out correctly across phones, tablets, and foldables.
    const { width: screenWidth } = useWindowDimensions();
    const cardMaxWidth = Math.min(408, screenWidth - 40);
    const { token, userId: myId, userRole } = useAuth();
    const shortlist = useShortlist();
    const call = useCall();
    const { requireProfile, isProfileCompleted, isNewUser } = useProfileGate();
    const { id: paramId, userId: paramUserId, postId: paramPostId } = useLocalSearchParams<{ id?: string; userId?: string; postId?: string }>();
    const [resolvedUserId, setResolvedUserId] = useState<string | null>(paramUserId || paramId || null);

    const [profile, setProfile] = useState<any>(null);
    const [stats, setStats] = useState<any>(null);
    const [ratingSummary, setRatingSummary] = useState<ReviewSummary | null>(null);
    const [posts, setPosts] = useState<any[]>([]);
    // Posts load 20 at a time; the next page loads as the profile scrolls near its end.
    const [postsPage, setPostsPage] = useState(1);
    const [postsHasMore, setPostsHasMore] = useState(false);
    const [loadingMorePosts, setLoadingMorePosts] = useState(false);
    const morePostsBusy = useRef(false);
    // Posts section state — mirrors app/(tabs)/explore.tsx's card behavior
    // (bookmark, expand/collapse description, per-post collaboration),
    // scoped locally to this screen's own post list instead of that feed's
    // page-wide Maps/Sets, since explore.tsx itself isn't being touched.
    const [savedPostIds, setSavedPostIds] = useState<Set<string>>(new Set());
    const [expandedPosts, setExpandedPosts] = useState<Set<string>>(new Set());
    const [postCollab, setPostCollab] = useState<Record<string, { status: string; collabId: string | null; busy: boolean }>>({});
    const [isFollowing, setIsFollowing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [followBusy, setFollowBusy] = useState(false);
    const [collabStatus, setCollabStatus] = useState<'NONE' | 'PENDING' | 'ACCEPTED' | 'COMPLETED' | 'DECLINED' | 'CANCELLED'>('NONE');
    // Product rule (matches the backend gates): chat/calls are open only while
    // a collaboration is ACCEPTED — completing it closes contact until a new
    // collab is accepted. History stays readable in the Messages tab.
    const contactUnlocked = collabStatus === 'ACCEPTED';
    const [isBlocked, setIsBlocked] = useState(false);
    const [blockBusy, setBlockBusy] = useState(false);
    const [isReported, setIsReported] = useState(false);
    const [showActionMenu, setShowActionMenu] = useState(false);
    const [inviteOpen, setInviteOpen] = useState(false);
    const [showBlockConfirm, setShowBlockConfirm] = useState(false);
    const [showReportModal, setShowReportModal] = useState(false);
    const [alertConfig, setAlertConfig] = useState({
        visible: false,
        title: '',
        message: '',
    });

    const showAlert = (title: string, message: string) => {
        setAlertConfig({ visible: true, title, message });
    };

    const theme = useRoleTheme();

    const load = useCallback(async () => {
        try {
            let uid = resolvedUserId;

            // Resolve UID from postId if needed — works for guests too, profile
            // browsing doesn't require an account.
            if (!uid && paramPostId) {
                const postRes = await getPostById(paramPostId, token);
                if (postRes.success && postRes.data) {
                    uid = postRes.data.owner?.id || postRes.data.userId || null;
                }
            }

            if (!uid) { setLoading(false); return; }
            setResolvedUserId(uid);

            // Independent of the token/guest branches below (which stay
            // exactly as they were) — works for both since getUserPosts
            // accepts a null token.
            getUserPosts(uid, token, { page: '1', limit: String(PAGE_SIZE) }).then(async (postsRes) => {
                if (!(postsRes.success && Array.isArray(postsRes.data))) return;
                const fetchedPosts: any[] = postsRes.data;
                setPosts(fetchedPosts);
                setPostsPage(1);
                setPostsHasMore(toPage(postsRes)?.hasMore ?? false);
                if (!token) return;
                // One request for every post's collaboration state instead of
                // one per post — a profile with 30 posts used to fire 30
                // requests here, which is what pushed browsing into the API
                // rate limit and made later screens come back empty.
                const [savedRes, collabRes] = await Promise.all([
                    getSavedPostIds(token),
                    getCollaborationsWithByPost(token, uid),
                ]);
                if (savedRes.success && Array.isArray(savedRes.data)) {
                    setSavedPostIds(new Set(savedRes.data));
                }
                const collabMap: Record<string, { status: string; collabId: string | null; busy: boolean }> = {};
                if (collabRes.success) {
                    // Every post of this user, not just page 1, so posts loaded
                    // later by scrolling already know their collab state.
                    for (const [postId, c] of Object.entries<any>(collabRes.data || {})) {
                        if (c) {
                            collabMap[postId] = {
                                status: c.status ?? 'NONE',
                                collabId: c.id ?? null,
                                busy: false,
                            };
                        }
                    }
                }
                setPostCollab(collabMap);
            });

            if (token) {
                const [userRes, followRes, statsRes, collabRes, blockRes, reportRes] = await Promise.all([
                    getUserById(uid, token),
                    getFollowStatus(token, uid),
                    getUserStats(token, uid),
                    getCollaborationWith(token, uid),
                    getBlockStatus(token, uid),
                    getReportStatus(token, 'USER', uid),
                ]);
                if (userRes.success) setProfile(userRes.data || null);
                if (followRes.success) setIsFollowing(Boolean(followRes.data?.isFollowing));
                if (statsRes.success) setStats(statsRes.data || null);
                if (reportRes.success) setIsReported(Boolean(reportRes.data?.reported));
                if (blockRes.success) setIsBlocked(Boolean(blockRes.data?.isBlocked));
                if (collabRes.success) {
                    setCollabStatus((collabRes.data?.status ?? 'NONE') as any);
                }
            } else {
                // Guest — only the public profile/stat data. Follow/collab/block/report
                // status are viewer-specific and require an account, so they stay at
                // their defaults until the guest signs up.
                const [userRes, statsRes] = await Promise.all([
                    getUserById(uid, token),
                    getUserStats(token, uid),
                ]);
                if (userRes.success) setProfile(userRes.data || null);
                if (statsRes.success) setStats(statsRes.data || null);
            }
        } finally {
            setLoading(false);
        }
    }, [token, resolvedUserId, paramPostId]);

    // Rating for the freelancer work card (ProfileReviews loads its own copy).
    useEffect(() => {
        if (!token || !resolvedUserId) return;
        let live = true;
        getUserReviews(token, resolvedUserId).then((res) => { if (live && res.success) setRatingSummary(res.summary); });
        return () => { live = false; };
    }, [token, resolvedUserId]);

    // Refetch on every focus — collab/follow status can change elsewhere
    // while this profile screen sits in the nav stack.
    useFocusEffect(useCallback(() => { load(); }, [load]));

    useEffect(() => {
        if (!token) return;
        // New users (no role yet) can look at profiles; following, collab, chat etc. still ask for a role.
        if (!isProfileCompleted && !isNewUser) {
            requireProfile('view this profile');
            backOrHome(router);
        }
    }, [token, isProfileCompleted, isNewUser]);

    const handleFollow = async () => {
        if (!requireProfile('follow this creator')) return;
        if (!token || !resolvedUserId || followBusy) return;
        setFollowBusy(true);
        try {
            const res = isFollowing
                ? await unfollowUser(token, resolvedUserId)
                : await followUser(token, resolvedUserId);
            if (res.success) {
                const wasFollowing = isFollowing;
                setIsFollowing(!wasFollowing);
                setStats((prev: any) => prev ? {
                    ...prev,
                    followerCount: (prev.followerCount ?? 0) + (wasFollowing ? -1 : 1),
                } : prev);
            }
        } finally {
            setFollowBusy(false);
        }
    };

    const handleBlock = async () => {
        if (!requireProfile('block this user')) return;
        if (!token || !resolvedUserId || blockBusy) return;
        setBlockBusy(true);
        try {
            const res = isBlocked
                ? await unblockUser(token, resolvedUserId)
                : await blockUser(token, resolvedUserId);
            if (res.success) {
                const wasBlocked = isBlocked;
                setIsBlocked(!wasBlocked);
                setShowBlockConfirm(false);
                showAlert(
                    wasBlocked ? 'User Unblocked' : 'User Blocked',
                    wasBlocked
                        ? 'You can now see their content again.'
                        : 'You will no longer see their content in your feed.'
                );
            }
        } finally {
            setBlockBusy(false);
        }
    };

    const openChat = async () => {
        if (blockAgencyContact()) return; // Agencies go through TeamC
        if (!requireProfile('message this user')) return;
        if (!token || !resolvedUserId) return;
        const res = await openConversationWith(token, resolvedUserId);
        if (res.success && res.data?.id) {
            router.push({ pathname: '/chat/[id]', params: { id: res.data.id } } as any);
        } else {
            showAlert('Chat Error', res.error || 'Could not open conversation.');
        }
    };

    const handleCall = async () => {
        if (blockAgencyContact()) return; // Agencies go through TeamC
        if (!requireProfile('call this user')) return;
        if (!token || !resolvedUserId) return;
        if (call.callMode !== 'idle') { call.resume(); return; }
        try {
            const res = await initiateCall(token, resolvedUserId);
            if (res.success && res.data) {
                router.push({
                    pathname: '/call',
                    params: {
                        mode: 'outgoing',
                        callId: res.data.callId,
                        channelName: res.data.channelName,
                        agoraToken: res.data.token,
                        appId: res.data.appId,
                        remoteName: profile?.name || 'User',
                        remoteImage: profile?.profilePicture || '',
                    },
                } as any);
            } else {
                showAlert('Call Failed', (res as any).error || 'Could not start call.');
            }
        } catch (err: any) {
            showAlert('Call Failed', err?.message || 'Network error.');
        }
    };

    const toggleExpandPost = (postId: string) => {
        setExpandedPosts((prev) => {
            const next = new Set(prev);
            if (next.has(postId)) next.delete(postId); else next.add(postId);
            return next;
        });
    };

    const handleSharePost = async (postId: string) => {
        try {
            await Share.share({ message: `Check out this post on digitag! https://thedigitag.ai/post/${postId}`, title: 'digitag Post' });
        } catch (e: any) {
            showAlert('Error', e.message);
        }
    };

    const handleBookmarkPost = async (postId: string) => {
        if (!requireProfile('save this post') || !token) return;
        const isSaved = savedPostIds.has(postId);
        setSavedPostIds((prev) => {
            const next = new Set(prev);
            if (isSaved) next.delete(postId); else next.add(postId);
            return next;
        });
        const res = await toggleSavePost(postId, token, isSaved);
        if (!res.success) {
            setSavedPostIds((prev) => {
                const next = new Set(prev);
                if (isSaved) next.add(postId); else next.delete(postId);
                return next;
            });
        }
    };

    const handlePostCollab = async (postId: string, receiverId: string) => {
        if (blockAgencyContact()) return; // Agencies go through TeamC
        if (!requireProfile('send a collab request')) return;
        if (!token || postCollab[postId]?.busy) return;
        setPostCollab((prev) => ({ ...prev, [postId]: { ...(prev[postId] || { status: 'NONE', collabId: null }), busy: true } }));
        const res = await sendCollaboration(token, { receiverId, postId, message: 'I would love to collaborate with you!' });
        if (res.success !== false) {
            setPostCollab((prev) => ({ ...prev, [postId]: { status: 'PENDING', collabId: (res as any).data?.id ?? null, busy: false } }));
            showAlert('Collab Sent!', 'Your collaboration request has been sent.');
        } else {
            setPostCollab((prev) => ({ ...prev, [postId]: { ...(prev[postId] || { status: 'NONE', collabId: null }), busy: false } }));
            showAlert('Collab Failed', (res as any).error || 'Could not send collab request.');
        }
    };

    const handlePostCancelCollab = (postId: string) => {
        const entry = postCollab[postId];
        if (!token || !entry?.collabId || entry.busy) return;
        Alert.alert(
            'Cancel request?',
            'This will withdraw your collaboration request. You can send a new one later.',
            [
                { text: 'Keep it', style: 'cancel' },
                {
                    text: 'Cancel Request',
                    style: 'destructive',
                    onPress: async () => {
                        setPostCollab((prev) => ({ ...prev, [postId]: { ...entry, busy: true } }));
                        const res = await cancelCollaboration(token, entry.collabId!);
                        if (res.success !== false) {
                            setPostCollab((prev) => ({ ...prev, [postId]: { status: 'NONE', collabId: null, busy: false } }));
                        } else {
                            setPostCollab((prev) => ({ ...prev, [postId]: { ...entry, busy: false } }));
                            showAlert('Cancel Failed', (res as any).error || 'Could not cancel the request.');
                        }
                    },
                },
            ],
        );
    };

    if (loading) {
        return (
            <View style={styles.loadingWrap}>
                <ActivityIndicator size="large" color={theme.primary} />
            </View>
        );
    }

    if (!profile) {
        return (
            <SafeAreaView style={[styles.loadingWrap, { justifyContent: 'flex-start' }]} edges={['top']}>
                <TouchableOpacity onPress={() => router.back()} style={styles.companyBack} hitSlop={10}>
                    <Ionicons name="arrow-back" size={20} color="#fff" />
                </TouchableOpacity>
                <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={styles.loadingText}>Profile not found</Text>
                </View>
            </SafeAreaView>
        );
    }

    // Brands / Agencies reach this screen from chat headers, notifications and
    // collab cards — show their company card instead of the creator layout
    // (which rendered them as "Creator" with placeholder bio text).
    if (isCompanyRole(profile.role)) {
        const bp = profile.brandProfile || {};
        const accent = companyAccent(profile.role);
        const companyName = bp.name || (profile.role === 'AGENCY' ? 'Agency' : 'Brand');
        const place = [bp.city, bp.state].filter(Boolean).join(', ');
        const rows: { icon: any; text: string; url?: string }[] = [];
        if (bp.industry) rows.push({ icon: 'briefcase-outline', text: bp.industry });
        if (place) rows.push({ icon: 'location-outline', text: place });
        if (bp.companySize) rows.push({ icon: 'people-outline', text: `${bp.companySize} people` });
        if (bp.website) rows.push({ icon: 'globe-outline', text: bp.website, url: /^https?:\/\//i.test(bp.website) ? bp.website : `https://${bp.website}` });
        if (bp.instagramHandle) rows.push({ icon: 'logo-instagram', text: `@${String(bp.instagramHandle).replace(/^@/, '')}`, url: `https://instagram.com/${String(bp.instagramHandle).replace(/^@/, '')}` });
        return (
            <SafeAreaView style={{ flex: 1, backgroundColor: '#060606' }} edges={['top']}>
                <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48 }}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.companyBack} hitSlop={10}>
                        <Ionicons name="arrow-back" size={20} color="#fff" />
                    </TouchableOpacity>
                    <View style={{ alignItems: 'center', marginTop: 12 }}>
                        {bp.profilePicture ? (
                            <Image source={{ uri: bp.profilePicture }} style={[styles.companyLogo, { borderColor: accent }]} />
                        ) : (
                            <View style={[styles.companyLogo, { borderColor: accent, alignItems: 'center', justifyContent: 'center', backgroundColor: '#151515' }]}>
                                <Text style={{ color: accent, fontSize: 30, fontFamily: 'Poppins_700Bold' }}>{companyName.slice(0, 2).toUpperCase()}</Text>
                            </View>
                        )}
                        <Text style={styles.companyName} numberOfLines={2}>{companyName}</Text>
                        <View style={[styles.companyPill, { borderColor: accent }]}>
                            <Text style={{ color: accent, fontSize: 12, fontFamily: 'Poppins_600SemiBold' }}>
                                {profile.role === 'AGENCY' ? 'Agency' : 'Brand'}{bp.tagId ? ` · ${bp.tagId}` : ''}
                            </Text>
                        </View>
                    </View>
                    {bp.bio ? <Text style={styles.companyBio}>{bp.bio}</Text> : null}
                    <View style={{ marginTop: 20, gap: 10 }}>
                        {rows.map((r) => (
                            <TouchableOpacity
                                key={r.text}
                                disabled={!r.url}
                                activeOpacity={0.75}
                                onPress={() => r.url && Linking.openURL(r.url).catch(() => {})}
                                style={styles.companyRow}
                            >
                                <Ionicons name={r.icon} size={18} color={accent} />
                                <Text style={[styles.companyRowText, r.url ? { color: accent } : null]} numberOfLines={1}>{r.text}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                    <Text style={styles.companyStats}>
                        {profile.collabCount ?? 0} collab{profile.collabCount === 1 ? '' : 's'} on DigiTag
                        {profile.createdAt ? ` · Joined ${new Date(profile.createdAt).toLocaleString('en-US', { month: 'long', year: 'numeric' })}` : ''}
                    </Text>
                    {/* Ratings creators/freelancers gave this Brand/Agency after collabs and campaigns */}
                    {!!profile.id && <ProfileReviews userId={profile.id} />}
                </ScrollView>
            </SafeAreaView>
        );
    }

    const isFreelancerProfile = profile.role === 'FREELANCER';
    // Both following and collaborating only make sense across roles (Creator
    // ↔ Freelancer) — the backend already 403s a same-role request for
    // either, but showing the buttons at all (e.g. a Creator viewing another
    // Creator) is misleading.
    // A new user hasn't picked a role yet: show Follow, and the tap asks them to choose one.
    const isOppositeRole = isNewUser || (!!userRole && !!profile.role && userRole !== profile.role);
    const isPersonProfile = profile.role === 'CREATOR' || profile.role === 'FREELANCER';
    const showContactHint = !contactUnlocked && isPersonProfile && !!resolvedUserId && resolvedUserId !== myId && (isOppositeRole || isCompanyRole(userRole));
    const explainVerified = () => showAlert(
        'Instagram verified',
        `${profile.freelancerProfile?.name || profile.creatorProfile?.name || 'This person'} proved they own ${
            (Array.isArray(profile.instagramAccounts) ? profile.instagramAccounts : []).map((a: { instagramUsername: string }) => '@' + a.instagramUsername).join(', ') || 'their Instagram account'
        } by sending us a code from that account. It confirms the account is theirs; it is not a review of their work.`,
    );
    const explainContact = () => showAlert(
        'How to message ' + (profile.freelancerProfile?.name || profile.creatorProfile?.name || 'them'),
        isCompanyRole(userRole)
            ? 'Tap Invite to send them a campaign. Once they accept, Message and Call appear on this profile and in your chats.'
            : 'Open one of their posts below and tap Collaborate. Once they accept your request, Message and Call appear on this profile and in your chats.',
    );
    // Brands / Agencies can invite a Creator or Freelancer to one of their live campaigns.
    const canInvite = isCompanyRole(userRole) && resolvedUserId !== myId && (profile.role === 'CREATOR' || profile.role === 'FREELANCER');
    const inviteAccent = companyAccent(userRole);
    // Buttons/borders use the viewer's own role color for consistency
    const accentColor = theme.primary;
    // Header gradient reflects the profile owner's role as a visual cue
    const headerGradient = isFreelancerProfile
        ? ['rgba(242, 105, 48, 0.4)', 'rgba(0, 0, 0, 0)']
        : ['rgba(237, 42, 145, 0.4)', 'rgba(0, 0, 0, 0)'];
    // Same Experience-badge treatment as the post view's profile card —
    // solid role-tinted fill, gradient border, gradient-masked star icon.
    const expertBg = isFreelancerProfile ? '#4C2409' : '#460628';
    const expertGradientColors = isFreelancerProfile
        ? ['rgba(255, 152, 42, 1)', 'rgba(245, 136, 92, 1)', 'rgba(227, 86, 28, 1)']
        : ['rgba(237, 42, 145, 1)', 'rgba(206, 10, 113, 1)', 'rgba(175, 4, 95, 1)'];

    const p = profile.freelancerProfile || profile.creatorProfile || {};
    const name = p.name || (isFreelancerProfile ? 'Freelancer' : 'Creator');
    const category = p.categoryNames?.[0] || null;
    const bio = p.bio || (isFreelancerProfile
        ? 'Fashion & lifestyle content creator with a passion for sustainable fashion. I create engaging content for brands that align with my values.'
        : 'Creates engaging beauty content like makeup tutorials, skincare tips, and product reviews.');
    const location = p.location || null;
    const joinedLabel = profile.createdAt
        ? `Joined ${new Date(profile.createdAt).toLocaleString('en-US', { month: 'long', year: 'numeric' })}`
        : null;
    const openLink = async (url: string | null | undefined) => {
        if (!url) return;
        let target = url.trim();
        if (!target) return;
        if (!target.startsWith('http://') && !target.startsWith('https://')) target = 'https://' + target;
        try {
            await WebBrowser.openBrowserAsync(target);
        } catch {
            try {
                await Linking.openURL(target);
            } catch {
                showAlert('Could not open link', 'This link could not be opened.');
            }
        }
    };
    // Each provided link renders as its own clickable icon — instagram, youtube,
    // twitter/X and portfolio are independent fields and can all be present at once.
    // Instagram is the one exception: a profile can have several connected accounts,
    // so it's always a single icon — tapping it opens the account directly if there's
    // only one, or shows a picker to choose which one if there's more than one.
    const socials: { key: string; icon: any; color: string; url: string; platform?: string; onPress?: () => void }[] = [];
    const igAccounts = Array.isArray(profile.instagramAccounts) ? profile.instagramAccounts : [];
    if (igAccounts.length > 1) {
        socials.push({
            key: 'ig', icon: 'logo-instagram', color: '#E4405F', url: '',
            onPress: () => Alert.alert(
                'Choose an Instagram account',
                undefined,
                [
                    ...igAccounts.map((acc: { id: string; instagramUsername: string }) => ({
                        text: `@${acc.instagramUsername}`,
                        onPress: () => openLink(instagramUrl(acc.instagramUsername)),
                    })),
                    { text: 'Cancel', style: 'cancel' as const },
                ],
            ),
        });
    } else if (igAccounts.length === 1) {
        socials.push({ key: 'ig', icon: 'logo-instagram', color: '#E4405F', url: instagramUrl(igAccounts[0].instagramUsername) });
    } else if (p.instagramHandle) {
        socials.push({ key: 'ig', icon: 'logo-instagram', color: '#E4405F', url: instagramUrl(p.instagramHandle) });
    }
    if (p.youtubeHandle) socials.push({ key: 'yt', icon: 'logo-youtube', color: '#FF0000', url: youtubeUrl(p.youtubeHandle) });
    if (p.facebookHandle) socials.push({ key: 'fb', icon: 'logo-facebook', color: '#1877F2', url: facebookUrl(p.facebookHandle) });
    if (p.twitterHandle) socials.push({ key: 'tw', platform: 'X', icon: 'x-twitter', color: '#000000', url: twitterUrl(p.twitterHandle) });
    if (p.portfolioUrl) socials.push({ key: 'portfolio', icon: 'globe-outline', color: '#6366F1', url: p.portfolioUrl });
    const langsArr: string[] = p.languages && p.languages.length > 0 ? p.languages : p.language ? [p.language] : [];
    const languagesText = langsArr.join(', ') || null;
    const experienceText = p.experienceLevel
        ? p.experienceLevel.charAt(0) + p.experienceLevel.slice(1).toLowerCase()
        : null;

    const CHIP_COLORS = [
        { bg: 'rgba(74, 1, 48, 0.5)', border: '#4A0130', text: '#FF7CC3' },
        { bg: 'rgba(11, 2, 60, 0.5)', border: '#0B023C', text: '#7C8CFF' },
        { bg: 'rgba(57, 45, 1, 0.5)', border: '#392D01', text: '#FFE07C' },
        { bg: 'rgba(1, 47, 47, 0.5)', border: '#012F2F', text: '#7CFFD6' },
        { bg: 'rgba(55, 30, 0, 0.5)', border: '#371E00', text: '#FFB87C' },
    ];
    const rawSkills: string[] = (isFreelancerProfile ? p.skills : p.categoryNames) || [];
    const skillLabels = rawSkills;
    const specializations = skillLabels.map((label: string, idx: number) => ({
        label,
        ...CHIP_COLORS[idx % CHIP_COLORS.length],
    }));

    // Posts Section — same card design as app/(tabs)/explore.tsx's feed
    // (explore.tsx itself untouched; this is a self-contained equivalent
    // using this screen's own state instead of that feed's page-wide Maps).
    const getPostTimeAgo = (dateStr: string) => {
        const diffMs = Date.now() - new Date(dateStr).getTime();
        const diffMins = Math.round(diffMs / 60000);
        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        const diffHrs = Math.round(diffMins / 60);
        if (diffHrs < 24) return `${diffHrs}h ago`;
        return `${Math.round(diffHrs / 24)}d ago`;
    };
    const profileCategoryNames: string[] = p.categoryNames || [];
    const loadMorePosts = async () => {
        if (!resolvedUserId || !postsHasMore || morePostsBusy.current) return;
        morePostsBusy.current = true;
        setLoadingMorePosts(true);
        const next = postsPage + 1;
        try {
            const res = await getUserPosts(resolvedUserId, token, { page: String(next), limit: String(PAGE_SIZE) });
            const pg = toPage<any>(res);
            if (!pg) return;
            setPostsPage(next);
            setPostsHasMore(pg.hasMore);
            setPosts((prev) => {
                const seen = new Set(prev.map((p) => p.id));
                return [...prev, ...pg.items.filter((p) => !seen.has(p.id))];
            });
        } finally {
            morePostsBusy.current = false;
            setLoadingMorePosts(false);
        }
    };

    const postCards = posts.map((post) => {
        const owner = post.owner || { id: resolvedUserId, role: profile.role, name, profilePicture: p.profilePicture };
        return {
            id: post.id,
            owner,
            ownerId: owner.id as string | undefined,
            ownerRole: owner.role as string | undefined,
            bannerUri: post.imageUrl || null,
            isInitials: !owner.profilePicture,
            initials: name.slice(0, 2).toUpperCase(),
            avatarUri: owner.profilePicture || null,
            name,
            desc: post.description || '',
            imageUrls: Array.isArray(post.imageUrls) && post.imageUrls.length ? post.imageUrls : (post.imageUrl ? [post.imageUrl] : []),
            price: post.collaborationType === 'PAID' ? 'Paid Collab' : 'Free Collab',
            budget: post.budget || null,
            time: getPostTimeAgo(post.createdAt),
            experience: experienceText || '',
            // A Freelancer's post shows their own profile category ("I'm a
            // Videographer"); a Creator's post shows the post's own selected
            // category ("I'm Looking for a Videographer") — same distinction
            // explore.tsx's card makes.
            postCategory: post.category || '',
            categoryNames: profileCategoryNames,
            isPremium: profile?.isPremium,
        };
    });

    return (
        <View style={styles.root}>
            <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
                <ScrollView
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    scrollEventThrottle={200}
                    onScroll={(e) => { if (nearBottom(e, 600)) loadMorePosts(); }}
                >
                    {/* Header Gradient */}
                    <LinearGradient
                        colors={headerGradient as any}
                        style={styles.topGradient}
                    />
                    
                    {/* Top Bar */}
                    <View style={styles.topBar}>
                        <TouchableOpacity onPress={() => backOrHome(router)}>
                            <Ionicons name="arrow-back" size={24} color="#fff" />
                        </TouchableOpacity>
                        <View style={styles.topBarRight}>
                            {contactUnlocked && (
                                <TouchableOpacity style={styles.topIconBtn} onPress={handleCall}>
                                    <Ionicons name="call-outline" size={24} color="#fff" />
                                </TouchableOpacity>
                            )}
                            {canInvite && resolvedUserId && (
                                <TouchableOpacity style={styles.topIconBtn} onPress={() => shortlist.toggle(String(resolvedUserId))} accessibilityLabel="Shortlist">
                                    <Ionicons name={shortlist.isShortlisted(String(resolvedUserId)) ? 'bookmark' : 'bookmark-outline'} size={22} color="#fff" />
                                </TouchableOpacity>
                            )}
                            <TouchableOpacity style={styles.topIconBtn} onPress={() => setShowActionMenu(true)}>
                                <Ionicons name="ellipsis-vertical" size={24} color="#fff" />
                            </TouchableOpacity>
                        </View>
                    </View>
                    {/* Profile Card */}
                    <View style={[styles.profileCard, { width: cardMaxWidth }]}>
                        <View style={styles.cardHeader}>
                            <Image source={p.profilePicture ? { uri: p.profilePicture } : require('../assets/images/icon.png')} style={styles.avatar} resizeMode="cover" />
                            <View style={styles.headerButtons}>
                                {contactUnlocked ? (
                                    <TouchableOpacity style={[styles.messageBtn, { backgroundColor: accentColor }]} onPress={openChat}>
                                        <Ionicons name="chatbubble-ellipses-outline" size={12} color="#fff" />
                                        <Text style={styles.messageBtnText}>Message</Text>
                                    </TouchableOpacity>
                                ) : null}
                                {canInvite && (
                                    <TouchableOpacity
                                        style={[styles.messageBtn, { backgroundColor: inviteAccent }]}
                                        onPress={() => setInviteOpen(true)}
                                    >
                                        <Ionicons name="paper-plane-outline" size={12} color="#fff" />
                                        <Text style={styles.messageBtnText}>Invite</Text>
                                    </TouchableOpacity>
                                )}
                                {resolvedUserId !== myId && isOppositeRole && (
                                    <TouchableOpacity
                                        style={[styles.followBtn, { borderColor: accentColor }, isFollowing && { backgroundColor: accentColor + '33' }]}
                                        onPress={handleFollow}
                                        disabled={followBusy}
                                    >
                                        <Ionicons name={isFollowing ? "checkmark" : "add"} size={14} color={accentColor} />
                                        <Text style={[styles.followBtnText, { color: accentColor }]}>{isFollowing ? 'Following' : 'Follow'}</Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        </View>

                        {/* Message / Call only appear once a collab is accepted; say so, and how,
                            instead of leaving people hunting for a Message button. */}
                        {showContactHint && (
                            <TouchableOpacity style={styles.contactHint} activeOpacity={0.7} onPress={isAgencyRole(userRole) ? () => contactTeamC(profile.freelancerProfile?.name || profile.creatorProfile?.name) : explainContact}>
                                <Ionicons name="lock-closed-outline" size={12} color="#B8B8C6" />
                                <Text style={styles.contactHintText} numberOfLines={2}>
                                    {/* Agencies never message people directly, even after a collab: TeamC connects them. */}
                                    {isAgencyRole(userRole) ? 'Agencies connect with creators through the TeamC team. '
                                    : collabStatus === 'PENDING'
                                        ? 'Collab request pending. Message and call unlock when it is accepted.'
                                        : 'Message and call unlock after a collab is accepted.'}
                                    {isAgencyRole(userRole)
                                        ? <Text style={[styles.contactHintText, { color: accentColor, textDecorationLine: 'underline' }]}>Contact TeamC</Text>
                                        : collabStatus !== 'PENDING' && <Text style={[styles.contactHintText, { color: accentColor, textDecorationLine: 'underline' }]}> How?</Text>}
                                </Text>
                            </TouchableOpacity>
                        )}

                        <View style={styles.nameRow}>
                            <Text style={[styles.name, { flexShrink: 1 }]} numberOfLines={1} ellipsizeMode="tail">{name}</Text>
                            {/* Blue tick = Instagram verified (same meaning as on the home cards); tap explains it */}
                            {igAccounts.length > 0 ? (
                                <TouchableOpacity onPress={explainVerified} hitSlop={8} accessibilityLabel="Instagram verified" style={{ marginLeft: 4 }}>
                                    <Ionicons name="checkmark-circle" size={17} color="#3B82F6" />
                                </TouchableOpacity>
                            ) : (
                                <VerifiedBadge isPremium={profile?.isPremium} size={17} />
                            )}
                        </View>

                        <Text style={styles.category}>{category}</Text>

                        {/* Experience badge — same gradient-border/gradient-star
                            treatment as the post view's profile card. */}
                        {!!experienceText && (
                            <LinearGradient
                                colors={expertGradientColors as any}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={styles.expertBadgeBorder}
                            >
                                <View style={[styles.expertBadge, { backgroundColor: expertBg }]}>
                                    <MaskedView
                                        style={{ width: 12, height: 12, marginBottom: 3 }}
                                        maskElement={<Ionicons name="star" size={12} color="#000" />}
                                    >
                                        <LinearGradient
                                            colors={expertGradientColors as any}
                                            start={{ x: 0, y: 0 }}
                                            end={{ x: 1, y: 1 }}
                                            style={{ width: 12, height: 12 }}
                                        />
                                    </MaskedView>
                                    <Text style={[styles.expertBadgeText, { color: '#fff' }]} numberOfLines={1}>{experienceText}</Text>
                                </View>
                            </LinearGradient>
                        )}

                        {/* Average star rating from completed collabs (hidden when unrated). */}
                        <UserRatingPill userId={resolvedUserId} size={14} style={{ marginTop: 8, alignSelf: 'flex-start' }} />

                        <View style={styles.infoStack}>
                            {location ? (
                                <View style={styles.infoItemFull}>
                                    <Ionicons name="location-outline" size={18} color="#A0A0A0" />
                                    <Text style={styles.infoText}>{location}</Text>
                                </View>
                            ) : null}
                            {joinedLabel ? (
                                <View style={styles.infoItemFull}>
                                    <Ionicons name="calendar-outline" size={18} color="#A0A0A0" />
                                    <Text style={styles.infoText}>{joinedLabel}</Text>
                                </View>
                            ) : null}
                        </View>

                        <View style={styles.infoGrid}>
                            {languagesText ? (
                                <View style={styles.infoItem}>
                                    <Ionicons name="language-outline" size={18} color="#A0A0A0" />
                                    <Text style={styles.infoText} numberOfLines={1}>{languagesText}</Text>
                                </View>
                            ) : null}
                        </View>

                        {socials.length > 0 ? (
                            <>
                                <Text style={styles.socialLabel}>Social Media Platform</Text>
                                <View style={styles.socialRow}>
                                {socials.map(s => (
                                    <TouchableOpacity
                                        key={s.key}
                                        style={[styles.socialIcon, { backgroundColor: s.color }]}
                                        activeOpacity={0.8}
                                        onPress={() => s.onPress ? s.onPress() : openLink(s.url)}
                                    >
                                        {s.platform === 'X' ? (
                                            <FontAwesome6 name={s.icon} size={16} color="#fff" />
                                        ) : (
                                            <Ionicons name={s.icon} size={18} color="#fff" />
                                        )}
                                    </TouchableOpacity>
                                ))}
                                </View>
                            </>
                        ) : null}

                        <View style={styles.aboutSection}>
                            <Text style={styles.aboutTitle}>About</Text>
                            <Text style={styles.aboutBio}>{bio}</Text>
                        </View>
                    </View>

                    {/* Collaboration is initiated per-post (from a post's own Collaborate
                        action), not profile-to-profile — this screen only reflects
                        collabStatus to decide whether Message/Call are unlocked. */}

                    {/* Stats Card */}
                    <View style={[styles.statsCard, { width: cardMaxWidth }]}>
                        <TouchableOpacity
                            style={styles.statBox}
                            activeOpacity={0.7}
                            onPress={() => resolvedUserId && router.push({ pathname: '/followers', params: { userId: resolvedUserId, name } } as any)}
                        >
                            <Text style={styles.statLabel}>Followers</Text>
                            <Text style={styles.statValue}>{stats?.followerCount ?? 0}</Text>
                        </TouchableOpacity>
                        <View style={styles.statDivider} />
                        <TouchableOpacity
                            style={styles.statBox}
                            activeOpacity={0.7}
                            onPress={() => resolvedUserId && router.push({ pathname: '/following', params: { userId: resolvedUserId, name } } as any)}
                        >
                            <Text style={styles.statLabel}>Following</Text>
                            <Text style={styles.statValue}>{stats?.followingCount ?? 0}</Text>
                        </TouchableOpacity>
                        <View style={styles.statDivider} />
                        <View style={styles.statBox}>
                            <Text style={styles.statLabel}>Collabs</Text>
                            <Text style={styles.statValue}>{stats?.collabCount ?? 0}</Text>
                        </View>
                    </View>

                    {/* Freelancers: finished projects, rating, experience, hourly rate */}
                    {isFreelancerProfile && (
                        <FreelancerWorkCard
                            width={cardMaxWidth}
                            work={{
                                experienceLevel: p.experienceLevel,
                                hourlyRate: p.hourlyRate,
                                completedCollabs: stats?.completedCollabCount ?? 0,
                                rating: ratingSummary,
                            }}
                        />
                    )}

                    {/* Creators: starting prices they set */}
                    {!isFreelancerProfile && !!profile?.creatorProfile && (
                        <RateCard rates={profile.creatorProfile} width={cardMaxWidth} />
                    )}

                    {/* Public Instagram numbers (followers, engagement, reel views) */}
                    <InstagramStatsCard accounts={igAccounts} width={cardMaxWidth} />

                    {/* Proven collab results + best reels from Instagram */}
                    <InstagramPortfolio accounts={igAccounts} results={profile.collabResults} width={cardMaxWidth} />

                    {/* Stars + latest reviews from completed collabs */}
                    {!!resolvedUserId && (
                        <View style={{ width: cardMaxWidth }}>
                            <ProfileReviews userId={resolvedUserId} />
                        </View>
                    )}

                    {/* Specializations Section */}
                    <View style={[styles.specializationsSection, { width: cardMaxWidth }]}>
                        <Text style={styles.specialTitle}>Specializations</Text>
                        <View style={styles.chipsContainer}>
                            {specializations.map((spec, idx) => (
                                <View key={idx} style={[styles.chip, { backgroundColor: spec.bg, borderColor: spec.border }]}>
                                    <Text style={[styles.chipText, { color: spec.text }]}>{spec.label}</Text>
                                </View>
                            ))}
                        </View>
                    </View>

                    {/* Posts Section — same card design as app/(tabs)/explore.tsx's
                        feed (that screen itself is untouched; this is a
                        self-contained equivalent for this profile's own posts). */}
                    {postCards.length > 0 && (
                        <View style={{ width: cardMaxWidth, marginTop: 16, marginLeft: 20 }}>
                            <Text style={[styles.specialTitle, { marginBottom: 1, marginLeft: 10 }]}>Posts</Text>
                            {postCards.map((item) => {
                                const postAccent = getRoleTheme(item.ownerRole).primary;
                                const isExpanded = expandedPosts.has(item.id);
                                const fullDesc = item.desc || '';
                                const needsTruncation = fullDesc.length > 100;
                                const shownDesc = isExpanded || !needsTruncation ? fullDesc : fullDesc.slice(0, 100).trimEnd();
                                const isFreelancerOwner = item.ownerRole === 'FREELANCER';
                                const displayCategory = isFreelancerOwner ? (item.categoryNames?.[0] || '') : item.postCategory;
                                const collab = postCollab[item.id] || { status: 'NONE', collabId: null, busy: false };
                                // explore.tsx's own card never gates this on role — it always
                                // renders Collaborate/Sent/Accepted/Completed and lets
                                // requireProfile + the backend enforce who's actually allowed
                                // to collaborate. Only "not your own profile" is checked here,
                                // since every post on this page belongs to the same owner.
                                const canCollabOnPost = resolvedUserId !== myId;
                                return (
                                    <View key={item.id} style={{ paddingBottom: 16 }}>
                                        <TouchableOpacity
                                            style={[postStyles.card, { borderColor: postAccent + '5D', borderTopColor: postAccent, borderTopWidth: 0, borderLeftWidth: 0.5, borderRightWidth: 0.5 }]}
                                            activeOpacity={1}
                                            onPress={() => router.push({ pathname: '/post-detail', params: { postId: item.id } } as any)}
                                        >
                                            {/* Avatar + Name */}
                                            <View style={postStyles.cardTop}>
                                                <View style={postStyles.cardAvatarWrap}>
                                                    <Image
                                                        source={item.isInitials ? require('../assets/images/icon.png') : { uri: item.avatarUri }}
                                                        style={postStyles.cardAvatar}
                                                        resizeMode="cover"
                                                    />
                                                </View>
                                                <View style={postStyles.cardNameArea}>
                                                    <View style={postStyles.cardNameRow}>
                                                        <Text style={postStyles.cardName} numberOfLines={1} ellipsizeMode="tail">{item.name}</Text>
                                                        {!!item.isPremium && (
                                                            <Ionicons name="shield-checkmark" size={14} color={postAccent} style={{ marginLeft: 6, flexShrink: 0 }} />
                                                        )}
                                                    </View>
                                                    <View style={postStyles.cardMetaRow}>
                                                        <View style={postStyles.timeRow}>
                                                            <Ionicons name="time-outline" size={12} color="#a1a2a4" />
                                                            <Text style={postStyles.timeText}>{item.time || '4h ago'}</Text>
                                                        </View>
                                                    </View>
                                                </View>
                                                {/* Bookmark */}
                                                <TouchableOpacity style={postStyles.bookmarkBtn} onPress={() => handleBookmarkPost(item.id)}>
                                                    <Ionicons
                                                        name={savedPostIds.has(item.id) ? 'bookmark' : 'bookmark-outline'}
                                                        size={22}
                                                        color={savedPostIds.has(item.id) ? postAccent : '#a1a2a4'}
                                                    />
                                                </TouchableOpacity>
                                            </View>

                                            {!!displayCategory && (
                                                <View style={postStyles.lookingForRow}>
                                                    <Text style={postStyles.lookingForLabel}>{isFreelancerOwner ? "I'm a" : "I'm Looking for"}</Text>
                                                    <View style={postStyles.lookingForPill}>
                                                        <Text style={postStyles.lookingForPillText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{displayCategory}</Text>
                                                    </View>
                                                </View>
                                            )}

                                            {/* Description */}
                                            {!!fullDesc && (
                                                <TouchableOpacity onPress={() => toggleExpandPost(item.id)} activeOpacity={0.7} disabled={!needsTruncation}>
                                                    <Text style={postStyles.cardDesc}>
                                                        {shownDesc}
                                                        {needsTruncation && (isExpanded ? ' ' : '... ')}
                                                        {needsTruncation && (
                                                            <Text style={{ color: postAccent }}>{isExpanded ? 'See less' : 'See more'}</Text>
                                                        )}
                                                    </Text>
                                                </TouchableOpacity>
                                            )}

                                            {/* Portfolio images (up to 3, swipeable) */}
                                            {item.imageUrls.length > 0 && isFreelancerOwner && matchesPortfolioCategory(item.categoryNames) && (
                                                <PortfolioImageCarousel images={item.imageUrls} style={postStyles.cardImageWrap} />
                                            )}

                                            {/* Info pills */}
                                            <View style={postStyles.pillWrapRow}>
                                                {!!item.experience && (
                                                    <View style={postStyles.pill}>
                                                        <Ionicons name="briefcase-outline" size={13} color="#a1a2a4" />
                                                        <Text style={postStyles.pillText} numberOfLines={1}>{item.experience}</Text>
                                                    </View>
                                                )}
                                                <View style={[postStyles.pill, { borderColor: item.price === 'Paid Collab' ? 'rgba(34,197,94,0.4)' : 'rgba(167,139,250,0.4)' }]}>
                                                    <Ionicons name={item.price === 'Paid Collab' ? 'cash-outline' : 'gift-outline'} size={13} color={item.price === 'Paid Collab' ? '#22c55e' : '#a78bfa'} />
                                                    <Text style={[postStyles.pillText, { color: item.price === 'Paid Collab' ? '#22c55e' : '#a78bfa' }]} numberOfLines={1}>{item.price}</Text>
                                                </View>
                                                {!!item.budget && (
                                                    <View style={[postStyles.pill, { borderColor: 'rgba(251,191,36,0.4)' }]}>
                                                        <Ionicons name="wallet-outline" size={13} color="#fbbf24" />
                                                        <Text style={postStyles.pillText} numberOfLines={1}>
                                                            Starting from <Text style={{ color: '#fbbf24' }}>{item.budget}</Text>
                                                        </Text>
                                                    </View>
                                                )}
                                            </View>

                                            {/* Bottom action — real per-post collaboration status */}
                                            {canCollabOnPost && (
                                                collab.status === 'COMPLETED' ? (
                                                    <View style={[postStyles.bigCollabBtn, { backgroundColor: '#246307' }]}>
                                                        <Ionicons name="checkmark-circle-outline" size={16} color="#fff" />
                                                        <Text style={postStyles.bigCollabBtnText}>Collaborated</Text>
                                                    </View>
                                                ) : collab.status === 'ACCEPTED' ? (
                                                    <View style={postStyles.cardBottom}>
                                                        <View style={postStyles.cardActions}>
                                                            <TouchableOpacity onPress={openChat} activeOpacity={0.75}>
                                                                <ImageBackground source={require('../assets/bg-icons.png')} style={postStyles.iconCircleDark} imageStyle={{ borderRadius: 19 }}>
                                                                    <Ionicons name="chatbubble-ellipses-outline" size={18} color="#fff" />
                                                                </ImageBackground>
                                                            </TouchableOpacity>
                                                            <TouchableOpacity onPress={handleCall} activeOpacity={0.75}>
                                                                <ImageBackground source={require('../assets/bg-icons.png')} style={postStyles.iconCircleDark} imageStyle={{ borderRadius: 19 }}>
                                                                    <Ionicons name="call-outline" size={18} color="#fff" />
                                                                </ImageBackground>
                                                            </TouchableOpacity>
                                                            <TouchableOpacity onPress={() => handleSharePost(item.id)} activeOpacity={0.75}>
                                                                <ImageBackground source={require('../assets/bg-icons.png')} style={postStyles.iconCircleDark} imageStyle={{ borderRadius: 19 }}>
                                                                    <Ionicons name="share-social-outline" size={18} color="#fff" />
                                                                </ImageBackground>
                                                            </TouchableOpacity>
                                                        </View>
                                                    </View>
                                                ) : collab.status === 'PENDING' ? (
                                                    <TouchableOpacity
                                                        style={[postStyles.bigCollabBtn, { backgroundColor: postAccent, opacity: collab.busy ? 0.6 : 1 }]}
                                                        onPress={() => handlePostCancelCollab(item.id)}
                                                        activeOpacity={0.8}
                                                        disabled={collab.busy}
                                                    >
                                                        <Ionicons name="close-circle-outline" size={16} color="#fff" />
                                                        <Text style={postStyles.bigCollabBtnText}>Sent · Tap to Cancel</Text>
                                                    </TouchableOpacity>
                                                ) : (
                                                    <TouchableOpacity
                                                        style={[postStyles.bigCollabBtn, { backgroundColor: postAccent, opacity: collab.busy ? 0.6 : 1 }]}
                                                        onPress={() => item.ownerId && handlePostCollab(item.id, item.ownerId)}
                                                        activeOpacity={0.8}
                                                        disabled={collab.busy}
                                                    >
                                                        <Ionicons name="people-outline" size={16} color="#fff" />
                                                        <Text style={postStyles.bigCollabBtnText}>Collaborate</Text>
                                                    </TouchableOpacity>
                                                )
                                            )}
                                        </TouchableOpacity>
                                    </View>
                                );
                            })}
                            {loadingMorePosts && <ActivityIndicator style={{ marginVertical: 16 }} color="#fff" />}
                        </View>
                    )}

                    <View style={{ height: 100 }} />
                </ScrollView>
            </SafeAreaView>
            <CustomAlert
                visible={alertConfig.visible}
                title={alertConfig.title}
                message={alertConfig.message}
                onClose={() => setAlertConfig({ ...alertConfig, visible: false })}
                role={profile?.role as any}
            />

            {canInvite && !!resolvedUserId && (
                <InviteToCampaignSheet
                    visible={inviteOpen}
                    onClose={() => setInviteOpen(false)}
                    inviteeId={resolvedUserId}
                    inviteeName={name}
                    accent={inviteAccent}
                />
            )}

            <Modal visible={showActionMenu} transparent animationType="fade" onRequestClose={() => setShowActionMenu(false)}>
                <TouchableOpacity style={styles.menuOverlay} activeOpacity={1} onPress={() => setShowActionMenu(false)}>
                    <View style={styles.menuCard}>
                        <TouchableOpacity
                            style={[styles.menuRow, isReported && { opacity: 0.5 }]}
                            disabled={isReported}
                            onPress={() => {
                                setShowActionMenu(false);
                                if (!requireProfile('report this user')) return;
                                setShowReportModal(true);
                            }}
                        >
                            <Ionicons name={isReported ? 'checkmark-circle-outline' : 'flag-outline'} size={20} color="#fff" />
                            <Text style={styles.menuRowText}>{isReported ? 'Reported' : 'Report User'}</Text>
                        </TouchableOpacity>
                        <View style={styles.menuDivider} />
                        <TouchableOpacity
                            style={styles.menuRow}
                            onPress={() => { setShowActionMenu(false); setShowBlockConfirm(true); }}
                        >
                            <Ionicons name={isBlocked ? 'checkmark-circle-outline' : 'ban-outline'} size={20} color="#FF6B78" />
                            <Text style={[styles.menuRowText, { color: '#FF6B78' }]}>
                                {isBlocked ? 'Unblock User' : 'Block User'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Modal>

            <ConfirmActionModal
                visible={showBlockConfirm}
                title={isBlocked ? 'Unblock User?' : 'Block User?'}
                message={
                    isBlocked
                        ? `${name} will be able to appear in your feed again.`
                        : `${name} won't be able to reach you, and their posts will disappear from your feed.`
                }
                confirmLabel={isBlocked ? 'Unblock' : 'Block'}
                busy={blockBusy}
                onConfirm={handleBlock}
                onDismiss={() => setShowBlockConfirm(false)}
            />

            {resolvedUserId && (
                <ReportModal
                    visible={showReportModal}
                    type="USER"
                    targetId={resolvedUserId}
                    targetName={name}
                    onClose={() => setShowReportModal(false)}
                    onSubmitted={() => setIsReported(true)}
                />
            )}
        </View>
    );
}

// Copied verbatim from app/(tabs)/explore.tsx's own card styles (`s.*`) so
// this profile page's Posts section renders pixel-identical cards, without
// importing/touching anything in explore.tsx itself.
const postStyles = StyleSheet.create({
    card: {
        width: '100%', maxWidth: 333, minHeight: 287,
        backgroundColor: '#1a1a1a', borderRadius: 24, padding: 16,
        borderWidth: 1,
        alignSelf: 'center',
        marginTop: 12,
    },
    cardTop: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 14 },
    cardAvatarWrap: { marginRight: 14 },
    cardAvatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#333', overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
    cardNameArea: { flex: 1, paddingTop: 4, minWidth: 0 },
    cardNameRow: { flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
    cardName: { color: '#fff', fontSize: 16, fontFamily: 'Poppins_500Medium', maxWidth: '80%', flexShrink: 1 },
    cardMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 2 },
    timeRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
    timeText: { color: '#a1a2a4', fontSize: 10, fontFamily: 'Poppins_500Medium' },
    bookmarkBtn: { width: 34, height: 34, justifyContent: 'center', alignItems: 'center' },
    lookingForRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, marginBottom: 6 },
    lookingForLabel: { color: '#fff', fontSize: 12, fontFamily: 'Poppins_500Medium', flexShrink: 0 },
    lookingForPill: {
        backgroundColor: '#FFC10A',
        borderRadius: 99,
        paddingHorizontal: 4,
        paddingVertical: 0,
        alignSelf: 'flex-start',
        flexShrink: 1,
        minWidth: 0,
    },
    lookingForPillText: { color: '#000', fontSize: 10, fontFamily: 'Poppins_700Bold', alignSelf: 'center', paddingHorizontal: 4, paddingVertical: 3, marginTop: 2 },
    cardDesc: { color: '#d1d2d4', fontSize: 12, fontFamily: 'Poppins_300Light', lineHeight: 18, marginBottom: 14 },
    cardImageWrap: { width: '100%', height: 180, borderRadius: 16, marginBottom: 14 },
    pillWrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
    pill: {
        flexDirection: 'row', alignItems: 'center', gap: 6,
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7,
    },
    pillText: { color: '#a1a1aa', fontSize: 12, fontFamily: 'Poppins_400Regular', flexShrink: 1 },
    bigCollabBtn: {
        width: '100%',
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: 6, borderRadius: 99, paddingVertical: 12, marginTop: 6,
    },
    bigCollabBtnText: { color: '#fff', fontSize: 13, fontFamily: 'Poppins_600SemiBold' },
    cardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6 },
    cardActions: { flexDirection: 'row', gap: 12 },
    iconCircleDark: {
        width: 38,
        height: 38,
        borderRadius: 19,
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
    },
});

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#0A0A0A',
    },
    loadingWrap: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#0A0A0A',
    },
    loadingText: {
        color: '#fff',
        fontFamily: fonts.regular,
    },
    companyBack: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#1c1c1c', alignItems: 'center', justifyContent: 'center', margin: 4 },
    companyLogo: { width: 96, height: 96, borderRadius: 48, borderWidth: 2 },
    companyName: { color: '#fff', fontSize: 22, fontFamily: fonts.semibold, marginTop: 14, textAlign: 'center' },
    companyPill: { marginTop: 8, borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
    companyBio: { color: '#BDBDC7', fontSize: 14, lineHeight: 21, fontFamily: fonts.regular, marginTop: 20, textAlign: 'center' },
    companyRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', paddingHorizontal: 14, paddingVertical: 12 },
    companyRowText: { color: '#fff', fontSize: 14, fontFamily: fonts.regular, flexShrink: 1 },
    companyStats: { color: '#8A8A99', fontSize: 12, fontFamily: fonts.regular, textAlign: 'center', marginTop: 24 },
    topGradient: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 300,
    },
    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 10,
    },
    topBarRight: {
        flexDirection: 'row',
        gap: 15,
    },
    topIconBtn: {
        padding: 5,
    },
    menuOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'flex-start',
        alignItems: 'flex-end',
        paddingTop: 60,
        paddingRight: 16,
    },
    menuCard: {
        backgroundColor: '#17171F',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
        overflow: 'hidden',
        minWidth: 180,
    },
    menuRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: 16,
        paddingVertical: 14,
    },
    menuRowText: {
        color: '#fff',
        fontSize: 14,
        fontFamily: fonts.medium,
    },
    menuDivider: {
        height: 1,
        backgroundColor: 'rgba(255,255,255,0.08)',
    },
    scrollContent: {
        paddingTop: 0,
        paddingBottom: 40,
    },
    profileCard: {
         borderRadius: 20,
        padding: 24,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: 'rgba(64, 64, 64, 0.50)',
        alignSelf: 'center',
        // Shadow emulation
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 11 },
        shadowOpacity: 0.07,
        shadowRadius: 11,
                backgroundColor: 'rgba(243, 243, 243, 0.1)',

    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    avatar: {
        width: 92,
        height: 92,
        borderRadius: 100,
        backgroundColor: '#2A2A2A',
    },
    initialsAvatar: {
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderWidth: 1,
    },
    initialsText: {
        fontSize: 24,
        fontFamily: fonts.bold,
    },
    headerButtons: {
        flexDirection: 'row',
        gap: 8,
    },
    messageBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 12,
        height: 36,
        borderRadius: 99,
        gap: 5,
        minWidth: 100
    },
    contactHint: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginTop: 10,
        paddingVertical: 6,
        paddingHorizontal: 10,
        borderRadius: 10,
        backgroundColor: 'rgba(255, 255, 255, 0.06)',
        alignSelf: 'flex-start',
        maxWidth: '100%',
    },
    contactHintText: {
        color: '#B8B8C6',
        fontSize: 11.5,
        fontFamily: fonts.regular,
        flexShrink: 1,
    },
    messageBtnText: {
        color: '#fff',
        fontSize: 12,
        fontFamily: 'Poppins_400Regular',
        lineHeight: 14,
        letterSpacing: -0.5,
    },
    followBtn: {
        backgroundColor: 'transparent',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 12,
        height: 36,
        borderRadius: 99,
        borderWidth: 1,
        gap: 4,
        minWidth: 96,

    },
    followBtnText: {
        fontSize: 12,
        fontFamily: 'Poppins_400Regular',
        lineHeight: 14,
        letterSpacing: -0.5,

    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 0,
    },
    name: {
        color: '#fff',
        fontSize: 20,
        fontFamily: fonts.semibold,
        lineHeight: 28,
        letterSpacing: -0.5,
        marginBottom:2,
    },
    category: {
        color: '#A0A0A0',
        fontSize: 12,
        fontFamily: fonts.regular,
        marginBottom: 4,
    },
    expertBadgeBorder: {
        borderRadius: 99,
        padding: 1,
        alignSelf: 'flex-start',
        marginTop: 6,
        marginBottom: 20,
    },
    expertBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 99,
    },
    expertBadgeText: {
        fontSize: 10,
        fontFamily: 'Poppins_500Medium',
    },
    infoStack: {
        gap: 6,
        marginBottom: 10,
    },
    infoItemFull: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
    },
    infoGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        marginBottom: 10,
    },
    infoItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        maxWidth: '100%',
    },
    infoText: {
        color: '#E0E0E0',
        fontSize: 13,
        fontFamily: fonts.regular,
        letterSpacing: -0.5,
        flexShrink: 1,
    },
    socialLabel: {
        color: '#fff',
        fontSize: 12,
        fontFamily: fonts.medium,
        marginBottom: 8,
    },
    socialRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 16,
    },
    socialIcon: {
        width: 30,
        height: 30,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    aboutSection: {
        gap: 4,
         marginBottom: 25,
    },
    aboutTitle: {
        color: '#fff',
        fontSize: 16,
        fontFamily: fonts.semibold,
    },
    aboutBio: {
        color: '#B0B0B0',
        fontSize: 12,
        lineHeight: 18,
        fontFamily: fonts.regular,
    },
    statsCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.10)',
        borderRadius: 20,
        flexDirection: 'row',
        paddingVertical: 20,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: 'rgba(64, 64, 64, 0.50)',
        alignSelf: 'center',
    },
    statBox: {
        flex: 1,
        alignItems: 'center',
        gap: 4,
    },
    statLabel: {
        color: '#A0A0A0',
        fontSize: 14,
        fontFamily: fonts.small,
    },
    statValue: {
        color: '#fff',
        fontSize: 20,
        fontFamily: fonts.regular,
        lineHeight:20,
        // A flat marginTop:4 reads as basically no gap on iOS (tighter native
        // line-box rendering than Android for the same lineHeight), so iOS
        // needs a larger value to actually show visible space here.
        marginTop: Platform.OS === 'ios' ? 8 : 8,
    },
    statDivider: {
        width: 1,
        height: '60%',
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        alignSelf: 'center',
    },
    specializationsSection: {
        backgroundColor: '#141315',
        borderRadius: 24,
        padding: 20,
        borderWidth: 1,
        borderColor: '#282728',
        alignSelf: 'center',
    },
    specialTitle: {
        color: '#fff',
        fontSize: 22,
        fontFamily: fonts.medium,
        marginBottom: 16,
    },
    chipsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
        justifyContent: 'flex-start',
    },
    chip: {
        width: '48%',
        flexGrow: 1,
        minWidth: '45%',
        paddingHorizontal: 12,
        height: 46,
        borderRadius: 12,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    chipText: {
        fontSize: 12,
        fontFamily: fonts.regular,
        letterSpacing: 0.3,
        textAlign: 'center',
    },
});

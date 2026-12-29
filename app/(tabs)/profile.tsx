import { FontAwesome6, Ionicons } from '@expo/vector-icons';
import ProfileChecklist, { type ChecklistItem } from '../../Components/ProfileChecklist';
import { isCompanyRole, profileShareUrl, type AppRole } from '../../services/roles';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Animated,
    BackHandler,
    Keyboard,
    Linking,
    Modal,
    Platform,
    RefreshControl,
    ScrollView,
    Share,
    StatusBar,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import RazorpayCheckout from 'react-native-razorpay';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Circle, Defs, RadialGradient, Stop, Svg } from 'react-native-svg';
import ListYourChannelBanner from '../../Components/ListYourChannelBanner';
import IgVerifyModal from '../../Components/IgVerifyModal';
import BrandProfileScreen from '../brands/BrandProfileScreen';
import CompleteProfileModal from '../../Components/ui/CompleteProfileModal';
import VerifiedBadge from '../../Components/ui/VerifiedBadge';
import { useAuth } from '../../context/AuthContext';
import { useProfileGate } from '../../context/ProfileGateContext';
import { useApplePurchase } from '../../hooks/useApplePurchase';
import { usePullToRefresh } from '../../hooks/usePullToRefresh';
import { useRemoteConfig } from '../../hooks/useRemoteConfig';
import { HOME_ROUTE } from '../../services/homeNavigation';
import { facebookUrl, instagramUrl, twitterUrl, youtubeUrl } from '../../services/socialLinks';
import { completeCollab, createSubscription, getFullProfile, getInstagramVerificationStatus, getMyPosts, getUserStats, InstagramAccount, listCollaborations, listInstagramAccounts, removeInstagramAccount, startInstagramVerification, switchRole as apiSwitchRole } from '../../services/userService';
import { useRoleTheme } from '../../theme/useRoleTheme';
import ProfileReviews from '../../Components/reviews/ProfileReviews';

// Ambient glow — an SVG radial gradient rather than RN's shadow* props, so it
// renders identically on iOS and Android instead of being iOS-only.
const GlowCircle = ({ size, color, opacity = 1, style }: { size: number; color: string; opacity?: number; style?: any }) => {
  const gradId = React.useMemo(() => `glow_${Math.random().toString(36).slice(2, 10)}`, []);
  return (
    <View pointerEvents="none" style={[{ width: size, height: size }, style]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={gradId} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={color} stopOpacity={opacity} />
            <Stop offset="55%" stopColor={color} stopOpacity={opacity * 0.45} />
            <Stop offset="100%" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${gradId})`} />
      </Svg>
    </View>
  );
};

interface ProfileData {
  name: string;
  phone: string;
  role: string;
  isPremium?: boolean;
  tagId?: string | null;
  profilePicture?: string | null;
  bio?: string | null;
  category?: string | null;
  categories?: string[] | null;
  email?: string | null;
  location?: string | null;
  languages?: string[] | null;
  instagramAccounts?: InstagramAccount[];
  // Creator-specific
  instagramHandle?: string | null;
  instagramFollowers?: number | null;
  youtubeHandle?: string | null;
  youtubeFollowers?: number | null;
  twitterHandle?: string | null;
  twitterFollowers?: number | null;
  facebookHandle?: string | null;
  preferredCollabType?: string | null;
  isAvailableForCollab?: boolean | null;
  startingRate?: number | null;
  // Freelancer-specific
  skills?: string[] | null;
  hourlyRate?: number | null;
  experienceLevel?: string | null;
  portfolioUrl?: string | null;
  availability?: string | null;
}

export const MENU_ITEMS = [
  { id: 'my_profile', icon: 'person-outline' as const, label: 'My Profile', imgSrc: require('../../assets/myprofile-icon.png') },
  { id: 'switch_profile', icon: 'swap-horizontal-outline' as const, label: 'Switch / Add Profile', imgSrc: null },
  { id: 'profile_views', icon: 'eye-outline' as const, label: 'Who Viewed My Profile', imgSrc: null },
  { id: 'saved', icon: 'heart-outline' as const, label: 'Saved Posts', imgSrc: require('../../assets/savedposts.png') },
  { id: 'gigs', icon: 'briefcase-outline' as const, label: 'Gigs', imgSrc: null },
  { id: 'settings', icon: 'settings-outline' as const, label: 'Settings', imgSrc: require('../../assets/setting.png') },
  { id: 'help', icon: 'help-circle-outline' as const, label: 'Help & Support', imgSrc: require('../../assets/help.png') },
  { id: 'about', icon: 'information-circle-outline' as const, label: 'About DigiTag', imgSrc: require('../../assets/about.png') },
  { id: 'report', icon: 'bug-outline' as const, label: 'Report App Issue', imgSrc: require('../../assets/report-icon.png') },
];

function profileChecklistItems(p: ProfileData, isFreelancer: boolean): ChecklistItem[] {
  const igVerified = (p.instagramAccounts?.length ?? 0) > 0;
  const common: ChecklistItem[] = [
    { key: 'photo', label: 'Add a profile photo', hint: 'Profiles with a photo get far more messages.', done: !!p.profilePicture },
    { key: 'bio', label: 'Write a short bio', hint: 'Tell brands what you do in two lines.', done: (p.bio || '').trim().length >= 20 },
    { key: 'instagram', label: 'Verify your Instagram', hint: 'Shows your real followers and engagement on your card.', done: igVerified },
  ];
  if (isFreelancer) {
    return [
      ...common,
      { key: 'rate', label: 'Add your hourly rate', hint: 'Brands see your price and can filter by it.', done: !!p.hourlyRate },
      { key: 'skills', label: 'Add your skills', hint: 'Helps brands find you in search.', done: (p.skills?.length ?? 0) > 0 },
      { key: 'portfolio', label: 'Add a portfolio link', hint: 'Show your past work.', done: !!p.portfolioUrl },
    ];
  }
  return [
    ...common,
    { key: 'rate', label: 'Add your rate card', hint: 'Brands see "From ₹X" on your card and can filter by price.', done: !!p.startingRate },
    { key: 'youtube', label: 'Link your YouTube', hint: 'Reach more brands looking for YouTube creators.', done: !!p.youtubeHandle },
    { key: 'portfolio', label: 'Add a portfolio link', hint: 'Show your best past work.', done: !!p.portfolioUrl },
  ];
}

// Which step of the profile form each checklist item lives on. The form opens
// there and scrolls to the field (?focus=), instead of at the top of step 1.
const CHECKLIST_STEP: Record<string, number> = { photo: 2, bio: 1, instagram: 1, youtube: 1, portfolio: 1, rate: 2, skills: 2 };

const PROFILE_REQUIRED_ITEMS = new Set(['my_profile', 'saved', 'my_posts', 'my_collabs', 'report']);

export default function ProfileScreen() {
  const router = useRouter();
  const { token, isGuest, userPhone, userRole, userId, login, logout, profiles, setProfiles, isProfileCompleted, needsRoleSelection } = useAuth();
  const [switchingBack, setSwitchingBack] = useState(false);
  const { requireProfile, openCompleteProfile } = useProfileGate();
  const statusBarHeight = Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0;
  const insets = useSafeAreaInsets();

  const theme = useRoleTheme();
  const remoteConfig = useRemoteConfig(token);
  // Hard-disabled for the July 31 release — Apple rejected the subscription
  // submission (guideline 3.1.2(c): missing EULA/terms metadata in the
  // purchase flow) and this release needs to ship without Premium at all.
  // Deliberately ANDed in ahead of remoteConfig.premiumEnabled so nothing
  // premium-related can appear under ANY backend state, including the
  // reviewer-allowlist bypass that let Apple's reviewer reach the purchase
  // flow in the first place. Flip back to true once the subscription
  // metadata is fixed and ready to resubmit.
  const PREMIUM_ENABLED_THIS_BUILD = false;
  const premiumActive = PREMIUM_ENABLED_THIS_BUILD && remoteConfig.premiumEnabled;
  const applePurchase = useApplePurchase(token, premiumActive);
  useEffect(() => {
    if (applePurchase.error) Alert.alert('Purchase Failed', applePurchase.error);
  }, [applePurchase.error]);
  // Gigs: creators hire freelancers for one task; only those two roles see it.
  const gigRole = userRole?.toUpperCase() === 'CREATOR' || userRole?.toUpperCase() === 'FREELANCER';
  const visibleMenuItems = MENU_ITEMS
    .filter((item) => item.id !== 'profile_views' || premiumActive)
    .filter((item) => item.id !== 'gigs' || (gigRole && !isGuest))
    .map((item) => (item.id === 'gigs' ? { ...item, label: userRole?.toUpperCase() === 'CREATOR' ? 'My Gigs' : 'Gigs for you' } : item));
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'main' | 'details'>('main');

  // Hardware back button: while viewing My Profile's details sub-view,
  // go back to the main Profile view first; otherwise return to the home
  // page (welcome), not the tab navigator's first tab (the old home screen).
  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (viewMode === 'details') {
          setViewMode('main');
          return true;
        }
        router.dismissTo(HOME_ROUTE as any);
        return true;
      };
      const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => sub.remove();
    }, [viewMode, router])
  );

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showCompleteProfileModal, setShowCompleteProfileModal] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [collabCount, setCollabCount] = useState(0);
  const [myPosts, setMyPosts] = useState<any[]>([]);
  // Real total from the server — the list itself only holds the 2 activity cards.
  const [myPostsTotal, setMyPostsTotal] = useState(0);
  const [myCollabs, setMyCollabs] = useState<any[]>([]);
  const [isPhotoModalOpen, setIsPhotoModalOpen] = useState(false);
  const [upgrading, setUpgrading] = useState(false);
  // ── Instagram Accounts (add/verify/remove) ──
  const [igSectionExpanded, setIgSectionExpanded] = useState(false);
  const [addingIgAccount, setAddingIgAccount] = useState(false);
  const [newIgHandle, setNewIgHandle] = useState('');
  const [igStarting, setIgStarting] = useState(false);
  const [igVerification, setIgVerification] = useState<{ id: string; code: string; instagramUsername: string; digiTagInstagram: string; expiresAt: string } | null>(null);
  const [igModalStatus, setIgModalStatus] = useState<string>('PENDING');
  const [igModalVisible, setIgModalVisible] = useState(false);
  const [removingIgId, setRemovingIgId] = useState<string | null>(null);
  const igPollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => { if (igPollRef.current) clearInterval(igPollRef.current); }, []);

  // KeyboardAvoidingView doesn't reliably resize content rendered inside a
  // React Native <Modal> (especially on Android), so the "Add Instagram
  // Account" sheet tracks keyboard height itself and shifts up manually.
  const [igKeyboardHeight, setIgKeyboardHeight] = useState(0);
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, (e) => setIgKeyboardHeight(e.endCoordinates.height));
    const hideSub = Keyboard.addListener(hideEvent, () => setIgKeyboardHeight(0));
    return () => { showSub.remove(); hideSub.remove(); };
  }, []);
  const [activityTab, setActivityTab] = useState<'posts' | 'collab'>('posts');
  const [expandedActivityIds, setExpandedActivityIds] = useState<Set<string>>(new Set());
  const [completingCollabId, setCompletingCollabId] = useState<string | null>(null);

  const fetchProfile = useCallback(async () => {
        if (isGuest || !token) {
          setProfile({
            name: 'Guest',
            phone: userPhone || '',
            role: 'GUEST',
          });
          setLoading(false);
          return;
        }

        try {
          const res = await getFullProfile(token);
          // Hydrate dual-role profile map so the role-switcher screen has the
          // freshest state without an extra round-trip.
          if (res.success && res.data?.profiles) {
            setProfiles(res.data.profiles);
          }
          // Fetch counts, posts, collabs, and connected Instagram accounts in parallel
          const [countRes, postsRes, collabsRes, igAccountsRes] = await Promise.all([
            getUserStats(token),
            getMyPosts(token, { limit: '2' }),
            listCollaborations(token, { direction: 'all' }),
            listInstagramAccounts(token),
          ]);
          if (countRes.success && countRes.data) {
            setFollowerCount(countRes.data.followerCount ?? 0);
            setFollowingCount(countRes.data.followingCount ?? 0);
            setCollabCount(countRes.data.collabCount ?? 0);
          }
          if (postsRes.success) {
            const list = Array.isArray(postsRes.data) ? postsRes.data : [];
            setMyPosts(list);
            setMyPostsTotal(postsRes.meta?.total ?? list.length);
          }
          // Same filter as the My Collabs screen — a COMPLETED collab is still
          // one of "my collabs", so the menu count must match that list.
          if (collabsRes.success) setMyCollabs((Array.isArray(collabsRes.data) ? collabsRes.data : []).filter((c: any) => c.status === 'ACCEPTED' || c.status === 'COMPLETED'));
          if (res.success && res.data?.profile) {
            const p = res.data.profile;
            const role = res.data.role || userRole || 'USER';
            const base: ProfileData = {
              name: p.name || '',
              phone: userPhone || '',
              role,
              isPremium: Boolean(res.data.user?.isPremium),
              tagId: p.tagId || null,
              profilePicture: p.profilePicture || null,
              bio: p.bio || null,
              category: p.category?.name || null,
              categories: Array.isArray(p.categoryNames) && p.categoryNames.length > 0 ? p.categoryNames : null,
              email: p.email || null,
              location: p.location || null,
              languages: p.languages?.length > 0 ? p.languages : (p.language ? [p.language] : null),
              instagramAccounts: igAccountsRes.success ? igAccountsRes.data : [],
            };
            if (role === 'CREATOR') {
              Object.assign(base, {
                instagramHandle: p.instagramHandle || null,
                instagramFollowers: p.instagramFollowers ?? null,
                youtubeHandle: p.youtubeHandle || null,
                youtubeFollowers: p.youtubeFollowers ?? null,
                twitterHandle: p.twitterHandle || null,
                twitterFollowers: p.twitterFollowers ?? null,
                facebookHandle: p.facebookHandle || null,
                preferredCollabType: p.preferredCollabType || null,
                isAvailableForCollab: p.isAvailableForCollab ?? true,
                portfolioUrl: p.portfolioUrl || null,
                startingRate: [p.rateReel, p.rateStory, p.ratePost, p.rateYoutubeVideo].some((r: any) => Number(r) > 0) ? 1 : null,
              });
            } else {
              Object.assign(base, {
                skills: Array.isArray(p.skills) ? p.skills : null,
                hourlyRate: p.hourlyRate ? Number(p.hourlyRate) : null,
                experienceLevel: p.experienceLevel || null,
                portfolioUrl: p.portfolioUrl || null,
                availability: p.availability || 'AVAILABLE',
                instagramHandle: p.instagramHandle || null,
                youtubeHandle: p.youtubeHandle || null,
                twitterHandle: p.twitterHandle || null,
                facebookHandle: p.facebookHandle || null,
              });
            }
            setProfile(base);
          } else {
            setProfile({
              name: '',
              phone: userPhone || '',
              role: userRole || 'USER',
            });
          }
        } catch (e) {
          console.error('Profile fetch error:', e);
          setProfile({
            name: '',
            phone: userPhone || '',
            role: userRole || 'USER',
          });
        } finally {
          setLoading(false);
        }
  }, [token, isGuest, userPhone, userRole]);

  useFocusEffect(
    useCallback(() => {
      fetchProfile();
    }, [fetchProfile])
  );

  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchProfile();
    setRefreshing(false);
  }, [fetchProfile]);
  const pullToRefresh = usePullToRefresh(onRefresh, refreshing);

  const handleAddIgAccount = async () => {
    if (!newIgHandle.trim() || !token || igStarting) return;
    // A stale interval from a previous attempt would still be polling the old
    // (now server-side expired) record and could race with this new one,
    // intermittently overwriting a fresh PENDING with a stale EXPIRED.
    if (igPollRef.current) { clearInterval(igPollRef.current); igPollRef.current = null; }
    setIgStarting(true);
    try {
      const res = await startInstagramVerification(token, newIgHandle.trim());
      if (!res.success || !res.data) {
        Alert.alert('Error', res.error || 'Could not start verification');
        return;
      }
      setIgVerification(res.data);
      setIgModalStatus('PENDING');
      setIgModalVisible(true);
      setAddingIgAccount(false);
      setNewIgHandle('');
      igPollRef.current = setInterval(async () => {
        if (!res.data?.id || !token) return;
        const statusRes = await getInstagramVerificationStatus(token, res.data.id);
        if (statusRes.success && statusRes.data) {
          const s = statusRes.data.status;
          setIgModalStatus(s);
          if (s === 'VERIFIED') {
            if (igPollRef.current) clearInterval(igPollRef.current);
            igPollRef.current = null;
            fetchProfile();
          } else if (s === 'EXPIRED' || s === 'FAILED') {
            if (igPollRef.current) clearInterval(igPollRef.current);
            igPollRef.current = null;
          }
        }
      }, 4000);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Could not start verification');
    } finally {
      setIgStarting(false);
    }
  };

  const handleIgModalClose = () => {
    setIgModalVisible(false);
    if (igModalStatus === 'EXPIRED' || igModalStatus === 'FAILED') {
      setIgVerification(null);
      setIgModalStatus('PENDING');
    }
  };

  const handleRemoveIgAccount = (account: InstagramAccount) => {
    Alert.alert(
      'Remove account?',
      `Disconnect @${account.instagramUsername} from your profile?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            if (!token) return;
            setRemovingIgId(account.id);
            const res = await removeInstagramAccount(token, account.id);
            setRemovingIgId(null);
            if (res.success) fetchProfile();
            else Alert.alert('Error', res.error || 'Could not remove account');
          },
        },
      ],
    );
  };

  const isProfileIncomplete = () => {
    if (!profile) return true;
    return !profile.bio && !profile.category && !(profile.categories?.length);
  };

  const MENU_ACTION_LABELS: Record<string, string> = {
    my_profile: 'view your profile',
    switch_profile: 'switch or add profiles',
    saved: 'view your saved items',
    my_posts: 'view your posts',
    my_collabs: 'view your collaborations',
    report: 'report this',
  };

  const handleMenuPress = (id: string) => {
    // A guest has no account to complete — send them to sign up instead of the
    // "finish your profile" modal, which would otherwise push them straight into
    // the signup form with no token to attach it to.
    if (PROFILE_REQUIRED_ITEMS.has(id) && (isGuest || !token)) {
      if (!requireProfile(MENU_ACTION_LABELS[id] || 'do that')) return;
    }
    if (PROFILE_REQUIRED_ITEMS.has(id) && isProfileIncomplete()) {
      setShowCompleteProfileModal(true);
      return;
    }
    if (id === 'edit_profile') {
      const editPath = userRole?.toUpperCase() === 'FREELANCER' ? '/signup/freelancer' : '/signup/creator';
      router.push(editPath as any);
    }
    if (id === 'my_profile') setViewMode('details');
    // Needs an account, not a finished profile: someone stuck on one profile can still switch.
    if (id === 'switch_profile') {
      if (isGuest || !token) { requireProfile('switch or add profiles'); return; }
      router.push('/switch-role' as any);
    }
    if (id === 'my_posts') router.push('/my-posts');
    if (id === 'my_collabs') router.push('/my-collabs');
    if (id === 'profile_views') router.push('/profile-viewers' as any);
    if (id === 'help') router.push('/help-support' as any);
    if (id === 'saved') router.push('/saved-posts');
    if (id === 'gigs') router.push('/gigs' as any);
    if (id === 'settings') router.navigate('/settings' as any);
    if (id === 'about') router.push('/about-digitag' as any);
    if (id === 'report') router.push('/report-issue' as any);
  };

  const getTimeAgo = (dateStr?: string | null) => {
    if (!dateStr) return '';
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const diffMins = Math.round(diffMs / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHrs = Math.round(diffMins / 60);
    if (diffHrs < 24) return `${diffHrs}h ago`;
    const diffDays = Math.round(diffHrs / 24);
    return `${diffDays}d ago`;
  };

  // Feeds the "Posts" tab — each of my own posts. Experience/languages still
  // describe me the poster, but location and budget describe this specific
  // post/opportunity, so they come from the post itself, not my profile.
  const activityPostCards = myPosts.slice(0, 2).map((post) => ({
    id: post.id,
    name: profile?.name || 'You',
    avatarUri: profile?.profilePicture || null,
    isPremium: profile?.isPremium,
    category: profile?.categories?.[0] || profile?.category || (userRole === 'FREELANCER' ? 'Freelancer' : 'Creator'),
    desc: post.description || '',
    experience: profile?.experienceLevel || 'New',
    isPaidCollab: post.collaborationType === 'PAID',
    budget: post.budget || null,
    languages: profile?.languages?.join(', ') || '—',
    location: post.location || '—',
    time: getTimeAgo(post.createdAt),
    onSeePortfolio: () => userId && router.push({ pathname: '/creator-details', params: { userId } } as any),
  }));

  const handleCompleteCollab = (collabId: string, otherName: string) => {
    Alert.alert(
      'Mark as Completed',
      `Mark your collaboration with ${otherName} as completed? This ends the work session — chat and calls will be closed for both of you.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Mark Complete',
          style: 'destructive',
          onPress: async () => {
            if (!token) return;
            setCompletingCollabId(collabId);
            try {
              const res = await completeCollab(token, collabId);
              if (res.success) {
                setMyCollabs((prev) => prev.map((c) => (c.id === collabId ? { ...c, status: 'COMPLETED' } : c)));
              } else {
                Alert.alert('Error', res.error || 'Could not complete collaboration.');
              }
            } catch {
              Alert.alert('Error', 'Network error.');
            } finally {
              setCompletingCollabId(null);
            }
          },
        },
      ],
    );
  };

  // My Collabs screen's own card UI — kept 1:1 (avatar, name, role,
  // description, status pill, Mark Complete) rather than the Posts-tab
  // Experience/Price/Language/Location layout, at the user's request.
  const renderCollabCard = (collab: any) => {
    const iAmSender = collab.sender?.id === userId;
    const other = iAmSender ? collab.receiver : collab.sender;
    const otherProfile = other?.creatorProfile || other?.freelancerProfile;
    const otherName = otherProfile?.name || other?.brandProfile?.name || other?.role || 'User';
    // Same rule as the backend / My Collabs: in a Brand/Agency collab only the
    // company marks it done; between Creator/Freelancer it's the Creator.
    const canComplete = !isCompanyRole(other?.role) && userRole === 'CREATOR';
    const description = collab.post?.description || collab.message || '';
    const isCompleted = collab.status === 'COMPLETED';
    const isCompletingThis = completingCollabId === collab.id;
    return (
      <View key={collab.id} className="mb-3 bg-white/5 rounded-xl border border-white/10 p-3.5">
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
          </View>
          <View
            className="rounded-full border px-2.5 py-[5px]"
            style={isCompleted
              ? { backgroundColor: 'rgba(100,100,100,0.12)', borderColor: 'rgba(100,100,100,0.3)' }
              : { backgroundColor: 'rgba(16,185,129,0.12)', borderColor: 'rgba(16,185,129,0.3)' }
            }
          >
            <Text
              className="text-[11px] font-semibold"
              style={{ fontFamily: 'Poppins_600SemiBold', color: isCompleted ? '#8A8A99' : '#10B981' }}
            >
              {isCompleted ? 'Completed' : 'Active'}
            </Text>
          </View>
        </TouchableOpacity>

        {canComplete && !isCompleted && (
          <TouchableOpacity
            onPress={() => handleCompleteCollab(collab.id, otherName)}
            disabled={isCompletingThis}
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
              opacity: isCompletingThis ? 0.5 : 1,
            }}
          >
            <Ionicons name="checkmark-circle-outline" size={16} color="#10B981" />
            <Text style={{ color: '#10B981', fontSize: 13, fontFamily: 'Poppins_600SemiBold' }}>
              {isCompletingThis ? 'Completing...' : 'Mark as Completed'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const handleActivityShare = async (desc: string) => {
    try { await Share.share({ message: desc || 'Check this out on DigiTag' }); } catch { /* user dismissed */ }
  };

  const toggleActivityExpanded = (id: string) => {
    setExpandedActivityIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); } else { next.add(id); }
      return next;
    });
  };

  type ActivityCard = {
    id: string; name: string; avatarUri: string | null; isPremium?: boolean | null;
    category: string; desc: string; experience: string; isPaidCollab: boolean; budget: number | string | null;
    languages: string; location: string; time: string; onSeePortfolio: () => void;
  };

  const renderActivityCard = (item: ActivityCard) => {
    const isExpanded = expandedActivityIds.has(item.id);
    const needsTruncation = item.desc.length > 100;
    const shownDesc = isExpanded || !needsTruncation ? item.desc : item.desc.slice(0, 100).trimEnd();
    return (
      <View
        key={item.id}
        style={{
          borderRadius: 24,
          borderWidth: 1,
          borderColor: 'rgba(156,156,156,0.3)',
          backgroundColor: 'rgba(30,30,36,1)',
          padding: 16,
          marginBottom: 16,
        }}
      >
        {/* Header: avatar + name + category */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, overflow: 'hidden', backgroundColor: '#333', marginRight: 12 }}>
            <Image
              source={item.avatarUri ? { uri: item.avatarUri } : require('../../assets/images/icon.png')}
              style={{ width: '100%', height: '100%' }}
              resizeMode="cover"
            />
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ color: '#fff', fontSize: 16, fontFamily: 'Poppins_600SemiBold', flexShrink: 1 }} numberOfLines={1}>{item.name}</Text>
              <VerifiedBadge isPremium={item.isPremium} size={14} />
            </View>
            <Text style={{ color: theme.primary, fontSize: 13, fontFamily: 'Poppins_500Medium', marginTop: 2 }} numberOfLines={1}>{item.category}</Text>
          </View>
        </View>

        {/* Description */}
        {!!item.desc && (
          <TouchableOpacity activeOpacity={0.7} disabled={!needsTruncation} onPress={() => toggleActivityExpanded(item.id)}>
            <Text style={{ color: '#D0D0D6', fontSize: 13.5, fontFamily: 'Poppins_400Regular', lineHeight: 20, marginBottom: 16 }}>
              {shownDesc}
              {needsTruncation && (isExpanded ? ' ' : '... ')}
              {needsTruncation && (
                <Text style={{ color: theme.primary, fontFamily: 'Poppins_500Medium' }}>{isExpanded ? 'See less' : 'See more'}</Text>
              )}
            </Text>
          </TouchableOpacity>
        )}

        {/* Experience / Price Level */}
        <View style={{ flexDirection: 'row', marginBottom: 14 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#8A8A99', fontSize: 12, fontFamily: 'Poppins_400Regular', marginBottom: 6 }}>Experience</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="briefcase-outline" size={14} color="#D0D0D6" />
              <Text style={{ color: '#D0D0D6', fontSize: 13.5, fontFamily: 'Poppins_500Medium' }} numberOfLines={1}>{item.experience}</Text>
            </View>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#8A8A99', fontSize: 12, fontFamily: 'Poppins_400Regular', marginBottom: 6 }}>Budget</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="cash-outline" size={14} color="#D0D0D6" />
              <Text style={{ color: '#D0D0D6', fontSize: 13.5, fontFamily: 'Poppins_500Medium' }} numberOfLines={1}>
                {item.isPaidCollab ? (item.budget ? `₹${item.budget}` : 'Paid Collab') : 'Free Collab'}
              </Text>
            </View>
          </View>
        </View>

        {/* Language / Location */}
        <View style={{ flexDirection: 'row', marginBottom: 16 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#8A8A99', fontSize: 12, fontFamily: 'Poppins_400Regular', marginBottom: 6 }}>Language</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="language-outline" size={14} color="#D0D0D6" />
              <Text style={{ color: '#D0D0D6', fontSize: 13.5, fontFamily: 'Poppins_500Medium', flexShrink: 1 }} numberOfLines={1}>{item.languages}</Text>
            </View>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#8A8A99', fontSize: 12, fontFamily: 'Poppins_400Regular', marginBottom: 6 }}>Location</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="location-outline" size={14} color="#D0D0D6" />
              <Text style={{ color: '#D0D0D6', fontSize: 13.5, fontFamily: 'Poppins_500Medium', flexShrink: 1 }} numberOfLines={1}>{item.location}</Text>
            </View>
          </View>
        </View>

        {/* Message / Call / Share  —  See Portfolio + time */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity
              onPress={() => router.push('/(tabs)/messages' as any)}
              style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#2A2A30', alignItems: 'center', justifyContent: 'center' }}
            >
              <Ionicons name="chatbubble-ellipses-outline" size={16} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push('/(tabs)/messages' as any)}
              style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#2A2A30', alignItems: 'center', justifyContent: 'center' }}
            >
              <Ionicons name="call-outline" size={16} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleActivityShare(item.desc)}
              style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#2A2A30', alignItems: 'center', justifyContent: 'center' }}
            >
              <Ionicons name="share-social-outline" size={16} color="#fff" />
            </TouchableOpacity>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            {userRole?.toUpperCase() !== 'CREATOR' && (
              <TouchableOpacity onPress={item.onSeePortfolio} style={{ backgroundColor: theme.primary, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8 }}>
                <Text style={{ color: '#fff', fontSize: 12.5, fontFamily: 'Poppins_600SemiBold' }}>See Portfolio</Text>
              </TouchableOpacity>
            )}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Ionicons name="time-outline" size={12} color="#8A8A99" />
              <Text style={{ color: '#8A8A99', fontSize: 11, fontFamily: 'Poppins_400Regular' }}>{item.time}</Text>
            </View>
          </View>
        </View>
      </View>
    );
  };

  const handleLogout = () => {
    logout();
    router.replace('/role-selection');
  };

  // Dev-only entry point for now — final placement is the "Complete Your Profile"
  // success popup, per the product ask. Wired to a real Razorpay subscription.
  const handleUpgrade = async () => {
    if (!requireProfile('upgrade to premium') || !token) return;
    if (upgrading) return;
    setUpgrading(true);
    try {
      const res = await createSubscription(token);
      if (!res.success || !res.data) {
        Alert.alert('Upgrade Failed', (res as any).error || 'Could not start checkout. Please try again.');
        return;
      }
      const { subscriptionId, keyId } = res.data;
      await RazorpayCheckout.open({
        key: keyId,
        subscription_id: subscriptionId,
        name: 'DigiTag Premium',
        description: 'Monthly subscription',
        prefill: userPhone ? { contact: userPhone } : undefined,
        theme: { color: theme.primary },
      } as any);
      Alert.alert('Payment Successful', 'Your subscription is now active.');
    } catch (err: any) {
      // RazorpayCheckout rejects on user cancellation too — only surface real errors.
      const isCancelled = /cancel/i.test(err?.description || '');
      if (!isCancelled) {
        Alert.alert('Payment Failed', err?.description || 'Something went wrong.');
      }
    } finally {
      setUpgrading(false);
    }
  };

  const handleAppleUpgrade = async () => {
    if (!requireProfile('upgrade to premium')) return;
    await applePurchase.purchase((isPremium) => {
      if (isPremium) {
        setProfile((prev) => (prev ? { ...prev, isPremium: true } : prev));
        Alert.alert('Payment Successful', 'Your subscription is now active.');
      }
    });
  };

  const handleRestorePurchases = async () => {
    if (isGuest || !token) return;
    await applePurchase.restore((isPremium) => {
      if (isPremium) {
        setProfile((prev) => (prev ? { ...prev, isPremium: true } : prev));
        Alert.alert('Restored', 'Your subscription has been restored.');
      }
    });
  };

  const getRoleLabel = (role: string) => {
    switch (role?.toUpperCase()) {
      case 'CREATOR': return 'Creator';
      case 'BRAND': return 'Brand';
      case 'FREELANCER': return 'Freelancer';
      default: return role;
    }
  };

  const getOwnerName = (owner: any) => {
    if (owner?.name) return owner.name;
    if (owner?.role === 'CREATOR') return 'Creator';
    if (owner?.role === 'FREELANCER') return 'Freelancer';
    return 'User';
  };

  const openLink = (url: string | null | undefined) => {
    if (url) Linking.openURL(url).catch(() => { });
  };

  const fmtCount = (n?: number | null) => {
    if (!n) return '—';
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
    return String(n);
  };

  const availColor = (a?: string | null) => {
    if (a === 'BUSY') return { bg: 'rgba(245,158,11,0.15)', dot: '#F59E0B', text: '#F59E0B' };
    if (a === 'NOT_AVAILABLE') return { bg: 'rgba(239,68,68,0.15)', dot: '#EF4444', text: '#EF4444' };
    return { bg: 'rgba(16,185,129,0.15)', dot: '#10B981', text: '#10B981' };
  };

  const fmtAvailability = (a?: string | null) => {
    if (a === 'BUSY') return 'Busy';
    if (a === 'NOT_AVAILABLE') return 'Not Available';
    return 'Available';
  };

  const initials = (name: string) =>
    name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();

  const timeAgo = (dateStr: string) => {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const m = Math.round(diffMs / 60000);
    if (m < 60) return `${m}m ago`;
    const h = Math.round(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.round(h / 24)}d ago`;
  };

  // ── Brand users get their own dedicated profile view ──
  if (isCompanyRole(userRole?.toUpperCase())) {
    return <BrandProfileScreen />;
  }

  if (loading) {
    return (
      <View className="flex-1 bg-[#060606] justify-center items-center">
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  if (!isGuest && !isProfileCompleted) {
    const gold = '#E8C88F';
    const roleName = userRole?.toUpperCase() === 'FREELANCER' ? 'Freelancer' : userRole?.toUpperCase() === 'CREATOR' ? 'Creator' : null;
    // Another of this account's roles already has a finished profile — e.g. they just
    // switched to Freelancer from a complete Creator profile and backed out of the form.
    const otherDone = (Object.entries(profiles || {}) as [string, boolean][])
      .filter(([r, done]) => done && r !== userRole?.toUpperCase())
      .map(([r]) => r as AppRole);
    const roleLabel = (r: string) => r.charAt(0) + r.slice(1).toLowerCase();
    const switchBack = async (role: AppRole) => {
      if (!token || switchingBack) return;
      setSwitchingBack(true);
      const res = await apiSwitchRole(token, role);
      setSwitchingBack(false);
      if (!res.success || !res.data) {
        Alert.alert('Could not switch', res.error || 'Please try again.');
        return;
      }
      login({
        phone: userPhone || res.data.user.mobileNumber,
        token: res.data.tokens.accessToken,
        refreshToken: res.data.tokens.refreshToken,
        role: res.data.activeRole,
        id: res.data.user.id,
        isProfileCompleted: res.data.isProfileCompleted,
        profiles: res.data.profiles,
      });
      router.replace('/welcome' as any);
    };
    return (
      <View className="flex-1 bg-[#060606] justify-center items-center px-6">
        <StatusBar translucent barStyle="light-content" backgroundColor="transparent" />

        {/* Ambient glow behind the card for a premium, backlit feel */}
        <GlowCircle
          size={420}
          color={theme.primary}
          opacity={0.35}
          style={{ position: 'absolute', alignSelf: 'center' }}
        />

        <LinearGradient
          colors={[gold, theme.primary, 'rgba(255,255,255,0.05)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ width: '100%', maxWidth: 360, borderRadius: 29, padding: 1 }}
        >
          <BlurView
            intensity={50}
            tint="dark"
            style={{
              borderRadius: 28,
              overflow: 'hidden',
              paddingHorizontal: 28,
              paddingVertical: 36,
              alignItems: 'center',
              backgroundColor: 'rgba(20,18,16,0.55)',
            }}
          >
            <Text
              style={{
                color: gold,
                fontSize: 11,
                fontFamily: 'Poppins_600SemiBold',
                letterSpacing: 2.5,
                marginBottom: 16,
              }}
            >
              UNLOCK YOUR PROFILE
            </Text>

            <LinearGradient
              colors={[gold, theme.primary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ width: 84, height: 84, borderRadius: 42, padding: 2, marginBottom: 22 }}
            >
              <View
                style={{
                  flex: 1,
                  borderRadius: 40,
                  backgroundColor: '#161215',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="diamond" size={32} color={gold} />
              </View>
            </LinearGradient>

            <Text
              className="text-white text-xl mb-2 text-center"
              style={{ fontFamily: 'Poppins_700Bold' }}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              Hi, {needsRoleSelection ? 'User' : profile?.name || userPhone || 'there'}!
            </Text>
            {needsRoleSelection && userPhone ? (
              <Text className="text-[#B8B8C6] text-sm text-center mb-4" style={{ fontFamily: 'Poppins_400Regular' }}>
                +91 {userPhone}
              </Text>
            ) : null}
            <Text
              className="text-[#fff] text-sm text-center mb-7"
              style={{ fontFamily: 'Poppins_400Regular', lineHeight: 20 }}
            >
              {!needsRoleSelection && roleName
                ? `Your ${roleName} profile isn't set up yet — finish it to unlock posts, follows, collaborations and more.`
                : 'You\'re almost there — finish setting up your profile to unlock posts, follows, collaborations and more.'}
            </Text>

            <LinearGradient
              colors={['transparent', 'rgba(232,200,143,0.4)', 'transparent']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ height: 1, width: '100%', marginBottom: 24 }}
            />

            <TouchableOpacity
              onPress={() => {
                // Existing users: straight to the form. New users (no role yet): Role Selection first.
                openCompleteProfile();
              }}
              activeOpacity={0.85}
              style={{ width: '100%', borderRadius: 99, shadowColor: theme.primary, shadowOpacity: 0.5, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } }}
            >
              <LinearGradient
                colors={[gold, theme.primary, theme.hover]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  borderRadius: 99,
                  paddingVertical: 16,
                }}
              >
                <Text className="text-white font-bold text-base" style={{ fontFamily: 'Poppins_700Bold' }}>Complete Profile</Text>
                <Ionicons name="arrow-forward" size={18} color="#fff" />
              </LinearGradient>
            </TouchableOpacity>
            {!needsRoleSelection && (
              <TouchableOpacity
                onPress={() => (otherDone.length === 1 ? switchBack(otherDone[0]) : router.push('/switch-role' as any))}
                disabled={switchingBack}
                activeOpacity={0.85}
                style={{
                  width: '100%',
                  marginTop: 12,
                  borderRadius: 99,
                  paddingVertical: 14,
                  borderWidth: 1,
                  borderColor: 'rgba(232,200,143,0.45)',
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                <Ionicons name="swap-horizontal-outline" size={18} color={gold} />
                <Text style={{ color: gold, fontSize: 15, fontFamily: 'Poppins_600SemiBold' }}>
                  {switchingBack
                    ? 'Switching…'
                    : otherDone.length === 1 ? `Switch back to ${roleLabel(otherDone[0])}` : 'Switch / Add Profile'}
                </Text>
              </TouchableOpacity>
            )}
            {!needsRoleSelection && otherDone.length === 1 && (
              <TouchableOpacity onPress={() => router.push('/switch-role' as any)} style={{ marginTop: 14 }}>
                <Text style={{ color: '#B8B8C6', fontSize: 13, fontFamily: 'Poppins_500Medium' }}>Switch / Add another profile</Text>
              </TouchableOpacity>
            )}
          </BlurView>
        </LinearGradient>

        <TouchableOpacity onPress={handleLogout} className="mt-8">
          <Text className="text-red-400 text-sm" style={{ fontFamily: 'Poppins_500Medium' }}>Logout</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-[#060606]">
      <StatusBar translucent barStyle="light-content" backgroundColor="transparent" />

      <SafeAreaView className="flex-1" edges={['left', 'right']}>
        <Animated.ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingBottom: 140 }}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          {...(Platform.OS === 'ios'
            ? { onScroll: pullToRefresh.onScroll, onScrollEndDrag: pullToRefresh.onScrollEndDrag }
            : { refreshControl: <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#ED2A91" /> })}
        >
          {Platform.OS === 'ios' && (
            <Animated.View
              pointerEvents="none"
              style={[{ position: 'absolute', top: 14, left: 0, right: 0, alignItems: 'center', zIndex: 50 }, pullToRefresh.indicatorStyle]}
            >
              <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(20,20,20,0.85)', alignItems: 'center', justifyContent: 'center' }}>
                <ActivityIndicator color="#ED2A91" size="small" />
              </View>
            </Animated.View>
          )}
          <Animated.View style={Platform.OS === 'ios' ? pullToRefresh.contentStyle : undefined}>
          {/* ══════════ HERO HEADER ══════════ */}
          <View className="h-[300px] w-full relative overflow-hidden">
            {/* Background image matching index.tsx */}
            <Image
              source={require('../../assets/images/profile_hero_bg.webp')}
              className="absolute inset-0 w-full h-[300px]"
              style={{ opacity: Platform.OS === 'ios' ? 0.2 : 0.8 }}
              resizeMode="cover"
            />
            {/* Dark overlay matching index.tsx gradient — darkened further so the
                background photo stays subdued behind the profile info */}
            <LinearGradient colors={['rgba(0,0,0,0.55)', '#000']} className="absolute inset-0" />
            {/* Top Navigation Row */}
            <View className="flex-row justify-between items-center px-6" style={{ marginTop: Math.max(insets.top, statusBarHeight) + 8 }}>
              <TouchableOpacity onPress={() => {
                if (viewMode === 'details') setViewMode('main');
                else router.dismissTo('/welcome' as any);
              }}>
                <Ionicons name="arrow-back" size={24} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowDropdown(v => !v)}>
                <Ionicons name="ellipsis-vertical" size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            {/* Profile Info Block */}
            <View className="flex-row  px-6 mt-6 gap-5">
              {/* Avatar */}
              <TouchableOpacity
                onPress={() => setIsPhotoModalOpen(true)}
                activeOpacity={0.9}
                className="w-[68px] h-[68px] rounded-full   overflow-hidden bg-[#222]"
              >
                <Image
                  source={profile?.profilePicture ? { uri: profile.profilePicture } : require('../../assets/images/icon.png')}
                  className="w-full h-full"
                  resizeMode="cover"
                />
              </TouchableOpacity>

              {/* Text Info */}
              <View className="flex-1">
                <View className="flex-row items-center gap-2">
                  <Text
                    className="text-white text-2xl   tracking-tight"
                    style={{ fontFamily: 'Poppins_600SemiBold', flexShrink: 1 }}
                    numberOfLines={1}
                    ellipsizeMode="tail"
                  >
                    {profile?.name || profile?.phone || ''}
                  </Text>
                  <VerifiedBadge isPremium={profile?.isPremium} size={18} />
                </View>
                {profile?.tagId ? (
                  <Text style={{ color: '#e1e1e1', fontFamily: 'Poppins_400Regular', fontSize: 13, marginTop: 2 }}>{profile.tagId}</Text>
                ) : (
                  <Text className="text-[#a1a1a1] text-base font-normal mt-1" style={{ fontFamily: 'Poppins_400Regular' }}>{profile?.phone}</Text>
                )}

                {/* Role badge */}
                <View className="flex-row items-center mt-2">
                  <Text style={{ color: theme.primary, fontSize: 13, fontFamily: 'Poppins_600SemiBold' }}>{getRoleLabel(profile?.role || '')}</Text>
                  <Ionicons name="checkmark-circle" size={14} color={theme.primary} style={{ marginLeft: 4 }} />
                </View>

                {/* Followers / Following */}
                <View className="flex-row items-center mt-3 gap-5">
                  <TouchableOpacity
                    activeOpacity={0.7}
                    className="flex-row items-baseline gap-1.5"
                    onPress={() => router.push('/followers' as any)}
                  >
                    <Text className="text-white text-[15px]" style={{ fontFamily: 'Poppins_700Bold' }}>{followerCount ? fmtCount(followerCount) : '0'}</Text>
                    <Text className="text-[#888] text-[13px]" style={{ fontFamily: 'Poppins_400Regular' }}>Followers</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    className="flex-row items-baseline gap-1.5"
                    onPress={() => router.push('/following' as any)}
                  >
                    <Text className="text-white text-[15px]" style={{ fontFamily: 'Poppins_700Bold' }}>{followingCount ? fmtCount(followingCount) : '0'}</Text>
                    <Text className="text-[#888] text-[13px]" style={{ fontFamily: 'Poppins_400Regular' }}>Following</Text>
                  </TouchableOpacity>
                </View>

                {/* Social Icons Row — only the links the user actually provided */}
                {(() => {
                  const socials: { key: string; src?: any; icon?: any; color?: string; url: string; platform?: string; onPress?: () => void }[] = [];
                  const igAccounts = profile?.instagramAccounts ?? [];
                  if (igAccounts.length > 1) {
                    socials.push({
                      key: 'ig', src: require('../../assets/skill-icons_instagram.png'), url: '',
                      onPress: () => Alert.alert(
                        'Choose an Instagram account',
                        undefined,
                        [
                          ...igAccounts.map((acc) => ({
                            text: `@${acc.instagramUsername}`,
                            onPress: () => Linking.openURL(instagramUrl(acc.instagramUsername)).catch(() => {}),
                          })),
                          { text: 'Cancel', style: 'cancel' as const },
                        ],
                      ),
                    });
                  } else if (igAccounts.length === 1) {
                    socials.push({ key: 'ig', src: require('../../assets/skill-icons_instagram.png'), url: instagramUrl(igAccounts[0].instagramUsername) });
                  } else if (profile?.instagramHandle) {
                    socials.push({ key: 'ig', src: require('../../assets/skill-icons_instagram.png'), url: instagramUrl(profile.instagramHandle) });
                  }
                  if (profile?.youtubeHandle) socials.push({ key: 'yt', icon: 'logo-youtube', color: '#FF0000', url: youtubeUrl(profile.youtubeHandle) });
                  if (profile?.facebookHandle) socials.push({ key: 'fb', icon: 'logo-facebook', color: '#1877F2', url: facebookUrl(profile.facebookHandle) });
                  if (profile?.twitterHandle) socials.push({ key: 'tw', platform: 'X', icon: 'x-twitter', color: '#000000', url: twitterUrl(profile.twitterHandle) });
                  if (profile?.portfolioUrl) socials.push({ key: 'portfolio', icon: 'globe-outline', color: '#6366F1', url: profile.portfolioUrl });
                  if (socials.length === 0) return null;
                  return (
                    <View className="flex-row items-center mt-5 gap-3.5">
                      {socials.map(s => s.src ? (
                        <TouchableOpacity key={s.key} activeOpacity={0.8} onPress={() => s.onPress ? s.onPress() : openLink(s.url)}>
                          <View className="w-9 h-9 rounded-xl overflow-hidden shadow-sm">
                            <Image source={s.src} className="w-full h-full" resizeMode="cover" />
                          </View>
                        </TouchableOpacity>
                      ) : (
                        <TouchableOpacity
                          key={s.key}
                          className="w-9 h-9 rounded-xl items-center justify-center shadow-sm"
                          style={{ backgroundColor: s.color }}
                          activeOpacity={0.8}
                          onPress={() => openLink(s.url)}
                        >
                          {s.platform === 'X' ? (
                            <FontAwesome6 name={s.icon} size={18} color="#fff" />
                          ) : (
                            <Ionicons name={s.icon} size={20} color="#fff" />
                          )}
                        </TouchableOpacity>
                      ))}
                    </View>
                  );
                })()}
              </View>
            </View>
          </View>
          {viewMode === 'main' ? (
              <>
                {/* Creators & freelancers: what's left to fill in, each opens the profile form */}
                {profile && (userRole?.toUpperCase() === 'CREATOR' || userRole?.toUpperCase() === 'FREELANCER') && (
                  <ProfileChecklist
                    items={profileChecklistItems(profile, userRole.toUpperCase() === 'FREELANCER')}
                    onFix={(key) => router.push({
                      pathname: userRole.toUpperCase() === 'FREELANCER' ? '/signup/freelancer' : '/signup/creator',
                      params: { step: String(CHECKLIST_STEP[key] ?? 1), focus: key },
                    } as any)}
                  />
                )}
                {/* Media kit: a web page with their verified stats + rate card, to send to brands */}
                {profile?.tagId && (userRole?.toUpperCase() === 'CREATOR' || userRole?.toUpperCase() === 'FREELANCER') && (
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={async () => {
                      try {
                        await Share.share({
                          message: `Here's my media kit on digitag: verified Instagram stats${userRole?.toUpperCase() === 'CREATOR' ? ', rate card' : ''} and reviews.\n${profileShareUrl(userRole, profile?.tagId)}`,
                        });
                      } catch {}
                    }}
                    className="mx-5 mt-4 flex-row items-center rounded-[20px] px-4 py-3"
                    style={{ backgroundColor: 'rgba(29,161,242,0.08)', borderWidth: 1, borderColor: 'rgba(29,161,242,0.30)', gap: 12 }}
                  >
                    <Ionicons name="share-social-outline" size={20} color="#4FB3F6" />
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: '#fff', fontSize: 14, fontFamily: 'Poppins_500Medium' }}>Share your media kit</Text>
                      <Text style={{ color: '#B8B8C6', fontSize: 12, fontFamily: 'Poppins_400Regular', marginTop: 2 }}>
                        One link with your stats{userRole?.toUpperCase() === 'CREATOR' ? ' and prices' : ''}. Send it to brands on WhatsApp.
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="#4FB3F6" />
                  </TouchableOpacity>
                )}
                {/* Your own collab rating + latest reviews (hidden until someone rates you) */}
                {!!userId && (
                  <View className="mx-5">
                    <ProfileReviews userId={userId} />
                  </View>
                )}
                {/* ══════════ MENU CARD ══════════ */}
                <View
                  className="mx-5 mt-8 rounded-[28px] border bg-[rgba(0, 0, 0, 0.30)]"
                  style={{
                    borderColor: 'rgba(255,255,255,0.16)',
                    borderWidth: 1,
                     
                  }}
                >
                {visibleMenuItems.map((item, index) => {
                  const isSpecial = item.id === 'my_posts' || item.id === 'my_collabs';
                  const count = item.id === 'my_posts' ? myPostsTotal : (item.id === 'my_collabs' ? myCollabs.length : null);
                  const countLabel = count != null ? `${count} ${item.id === 'my_posts' ? 'post' : 'collab'}${count !== 1 ? 's' : ''}` : null;

                  return (
                    <React.Fragment key={item.id}>
                      <TouchableOpacity
                        className="flex-row items-center py-4 px-5 gap-4"
                        activeOpacity={0.7}
                        onPress={() => handleMenuPress(item.id)}
                      >
                        {/* Icon circle */}
                        <View>
                          {item.imgSrc ? (
                            <Image source={item.imgSrc} style={{ width: 36, height: 36 }} resizeMode="contain" />
                          ) : (
                            // Same badge as the PNG menu icons: dark disc with a light-to-dark metallic rim.
                            <LinearGradient
                              colors={['#8a8a8a', '#1c1c1c', '#4a4a4a']}
                              start={{ x: 0, y: 0 }}
                              end={{ x: 1, y: 1 }}
                              style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}
                            >
                              <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#0b0b0b', alignItems: 'center', justifyContent: 'center' }}>
                                <Ionicons name={item.icon} size={17} color={isSpecial ? theme.primary : '#fff'} />
                              </View>
                            </LinearGradient>
                          )}
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text className="text-white text-[16px] font-medium" style={{ fontFamily: 'Poppins_500Medium' }}>{item.label}</Text>
                          {countLabel && (
                            <Text style={{ color: '#666', fontSize: 13, fontFamily: 'Poppins_400Regular' }}>{countLabel}</Text>
                          )}
                        </View>
                        <Ionicons name="chevron-forward" size={18} color="#fff" />
                      </TouchableOpacity>
                      {index < visibleMenuItems.length - 1 && (
                        <View className="h-[0.5px] bg-white/10 mx-5" />
                      )}
                    </React.Fragment>
                  );
                })}
              </View>

              {/* ══════════ LIST YOUR CHANNEL (everyone, guests too) ══════════ */}
              <ListYourChannelBanner style={{ marginHorizontal: 20, marginTop: 16 }} />

              {/* ══════════ INSTAGRAM ACCOUNTS ══════════
                  Guests have no profile to attach links to, and a non-guest lands
                  here only once their profile is already complete (see the
                  isProfileCompleted gate above), so this only needs to exclude guests. */}
              {!isGuest && (
              <>
              <View
                className="mx-5 mt-4 rounded-[28px]  py-4"
                 
              >
                <Text className="text-white text-[18px] mb-1" style={{ fontFamily: 'Poppins_600SemiBold' }}>Add Social Media Links</Text>
                <Text className="text-[#a1a2a4] text-[12px] mb-3" style={{ fontFamily: 'Poppins_400Regular' }}>Proposal pattern for Profile {'>'} Social Links – Manage</Text>

                {/* Instagram + Add Account live in one shared card — the
                    trigger row, expanded account list, and add-account
                    button all sit inside this single bg/border container
                    instead of each having their own box. */}
                <View style={{ backgroundColor: '#141414', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', borderRadius: 16, overflow: 'hidden' }}>
                {/* Collapsed trigger row — tap to expand and manage Instagram links */}
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => setIgSectionExpanded((v) => !v)}
                  className="flex-row items-center px-3 py-2.5"
                >
                  <Image source={require('../../assets/skill-icons_instagram.png')} style={{ width: 36, height: 36, borderRadius: 10, marginRight: 10 }} resizeMode="cover" />
                  <View style={{ flex: 1 }}>
                    <Text className="text-white text-[15px]" style={{ fontFamily: 'Poppins_600SemiBold' }}>Instagram</Text>
                    <Text style={{ color: '#888', fontSize: 12.5, fontFamily: 'Poppins_400Regular', marginTop: 1 }}>
                      {(profile?.instagramAccounts ?? [])[0] ? `@${(profile?.instagramAccounts ?? [])[0].instagramUsername}` : 'Not connected'}
                    </Text>
                  </View>
                  <View
                    className="rounded-full px-2.5 py-1 mr-2"
                    style={{ backgroundColor: 'rgba(16,185,129,0.14)' }}
                  >
                    <Text style={{ color: '#10B981', fontSize: 12, fontFamily: 'Poppins_600SemiBold' }}>
                      {(profile?.instagramAccounts ?? []).length} link{(profile?.instagramAccounts ?? []).length === 1 ? '' : 's'}
                    </Text>
                  </View>
                  <Ionicons name={igSectionExpanded ? 'chevron-up' : 'chevron-down'} size={18} color="#fff" />
                </TouchableOpacity>

                {igSectionExpanded && (
                <View className="px-3 pb-1">
                {(profile?.instagramAccounts ?? []).map((acc) => (
                  <View key={acc.id} className="flex-row items-center py-2.5 border-b border-white/5">
                    <TouchableOpacity
                      activeOpacity={0.75}
                      className="flex-row items-center flex-1"
                      onPress={() => Linking.openURL(instagramUrl(acc.instagramUsername)).catch(() => {})}
                    >
                      <Image source={require('../../assets/skill-icons_instagram.png')} style={{ width: 28, height: 28, borderRadius: 8, marginRight: 10 }} resizeMode="cover" />
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Text className="text-white text-[14px]" style={{ fontFamily: 'Poppins_500Medium' }}>@{acc.instagramUsername}</Text>
                          {acc.isPrimary && (
                            <View style={{ backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 }}>
                              <Text style={{ color: '#888', fontSize: 10, fontFamily: 'Poppins_500Medium' }}>PRIMARY</Text>
                            </View>
                          )}
                        </View>
                        {acc.followers != null && (
                          <Text style={{ color: '#888', fontSize: 12, fontFamily: 'Poppins_400Regular' }}>{acc.followers.toLocaleString()} followers</Text>
                        )}
                      </View>
                    </TouchableOpacity>
                    {/* Primary account (the first ever verified, usually at signup) is
                        permanent — no remove option, only later-added accounts can be removed. */}
                    {acc.isPrimary ? (
                      <View style={{ padding: 6 }}>
                        <Ionicons name="lock-closed-outline" size={18} color="#444" />
                      </View>
                    ) : (
                      <TouchableOpacity activeOpacity={0.7} disabled={removingIgId === acc.id} onPress={() => handleRemoveIgAccount(acc)} style={{ padding: 6 }}>
                        {removingIgId === acc.id ? (
                          <ActivityIndicator size="small" color="#666" />
                        ) : (
                          <Ionicons name="close-circle-outline" size={20} color="#666" />
                        )}
                      </TouchableOpacity>
                    )}
                  </View>
                ))}

                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => setAddingIgAccount(true)}
                  className="flex-row items-center justify-center mt-1 py-3"
                >
                  <Ionicons name="add-circle-outline" size={18} color={theme.primary} style={{ marginRight: 6 }} />
                  <Text style={{ color: theme.primary, fontFamily: 'Poppins_600SemiBold', fontSize: 14 }}>Add Instagram Account</Text>
                </TouchableOpacity>
                </View>
                )}
                </View>
              </View>

              {/* ══════════ ADD INSTAGRAM ACCOUNT — bottom sheet ══════════ */}
              <Modal visible={addingIgAccount} transparent animationType="slide" onRequestClose={() => { setAddingIgAccount(false); setNewIgHandle(''); }}>
                <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'flex-end' }}>
                  <View style={{ backgroundColor: '#111', borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '85%', marginBottom: igKeyboardHeight }}>
                    <ScrollView
                      keyboardShouldPersistTaps="handled"
                      showsVerticalScrollIndicator={false}
                      contentContainerStyle={{ padding: 24, paddingBottom: 36 }}
                    >
                      <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: '#333', alignSelf: 'center', marginBottom: 20 }} />

                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
                        <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: theme.primary, alignItems: 'center', justifyContent: 'center' }}>
                          <Ionicons name="logo-instagram" size={24} color="#fff" />
                        </View>
                        <TouchableOpacity
                          activeOpacity={0.75}
                          onPress={() => { setAddingIgAccount(false); setNewIgHandle(''); }}
                          style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: '#2A2A2A', alignItems: 'center', justifyContent: 'center' }}
                        >
                          <Ionicons name="close" size={18} color="#ccc" />
                        </TouchableOpacity>
                      </View>

                      <Text style={{ color: '#fff', fontSize: 20, fontFamily: 'Poppins_700Bold', marginBottom: 4 }}>Add Instagram Account</Text>
                      <Text style={{ color: '#888', fontSize: 13, fontFamily: 'Poppins_400Regular', marginBottom: 22 }}>Connect another Instagram account to your profile</Text>

                      <Text style={{ color: '#aaa', fontSize: 13, fontFamily: 'Poppins_400Regular', marginBottom: 8 }}>Instagram Username or Link</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E1E1E', borderRadius: 14, height: 52, paddingHorizontal: 14, marginBottom: 26 }}>
                        <Ionicons name="logo-instagram" size={18} color="#666" style={{ marginRight: 10 }} />
                        <TextInput
                          value={newIgHandle}
                          onChangeText={setNewIgHandle}
                          placeholder="e.g. @yourhandle or instagram.com/yourhandle"
                          placeholderTextColor="#666"
                          autoCapitalize="none"
                          autoCorrect={false}
                          style={{ flex: 1, color: '#fff', fontFamily: 'Poppins_400Regular', fontSize: 14 }}
                        />
                      </View>

                      <TouchableOpacity
                        activeOpacity={0.85}
                        disabled={igStarting}
                        onPress={handleAddIgAccount}
                        style={{ backgroundColor: theme.primary, borderRadius: 999, height: 54, alignItems: 'center', justifyContent: 'center', marginBottom: 12, opacity: igStarting ? 0.7 : 1 }}
                      >
                        {igStarting ? <ActivityIndicator size="small" color="#fff" /> : (
                          <Text style={{ color: '#fff', fontFamily: 'Poppins_600SemiBold', fontSize: 16 }}>Verify</Text>
                        )}
                      </TouchableOpacity>
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => { setAddingIgAccount(false); setNewIgHandle(''); }}
                        style={{ borderWidth: 1, borderColor: '#3A3A3A', borderRadius: 999, height: 54, alignItems: 'center', justifyContent: 'center' }}
                      >
                        <Text style={{ color: '#fff', fontFamily: 'Poppins_600SemiBold', fontSize: 16 }}>Cancel</Text>
                      </TouchableOpacity>
                    </ScrollView>
                  </View>
                </View>
              </Modal>

              <IgVerifyModal
                visible={igModalVisible}
                code={igVerification?.code}
                instagramUsername={igVerification?.instagramUsername}
                digiTagInstagram={igVerification?.digiTagInstagram}
                expiresAt={igVerification?.expiresAt}
                status={igModalStatus}
                accentColor={theme.primary}
                onClose={handleIgModalClose}
              />
              </>
              )}

              {/* ══════════ POSTS / COLLAB ACTIVITY ══════════ */}
              <View
                className="flex-row mx-5 mt-8"
                style={{
                  paddingLeft: 40,
                   gap: 90,
                  borderBottomWidth: 1,
                  borderBottomColor: 'rgba(255,255,255,0.1)',
                }}
              >
                <TouchableOpacity
                  style={{ alignItems: 'center', paddingVertical: 10 }}
                  activeOpacity={0.75}
                  onPress={() => setActivityTab('posts')}
                >
                  <Image
                    source={require('../../assets/myposts.png')}
                    style={{ width: 36, height: 36, opacity: activityTab === 'posts' ? 1 : 0.45 }}
                    resizeMode="contain"
                  />
                  <Text
                    style={{
                      marginTop: 4,
                      fontSize: 14,
                      fontFamily: activityTab === 'posts' ? 'Poppins_600SemiBold' : 'Poppins_400Regular',
                      color: activityTab === 'posts' ? '#fff' : '#666',
                    }}
                  >
                    Posts
                  </Text>
                  {activityTab === 'posts' && (
                    <View style={{ position: 'absolute', bottom: -2, alignSelf: 'center', height: 2, width: '200%', borderRadius: 1, backgroundColor: theme.primary }} />
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={{ alignItems: 'center', paddingVertical: 10 }}
                  activeOpacity={0.75}
                  onPress={() => setActivityTab('collab')}
                >
                  <Image
                    source={require('../../assets/mycollabs.png')}
                    style={{ width: 36, height: 36, opacity: activityTab === 'collab' ? 1 : 0.45 }}
                    resizeMode="contain"
                  />
                  <Text
                    style={{
                      marginTop: 4,
                      fontSize: 14,
                      fontFamily: activityTab === 'collab' ? 'Poppins_600SemiBold' : 'Poppins_400Regular',
                      color: activityTab === 'collab' ? '#fff' : '#666',
                    }}
                  >
                    Collab
                  </Text>
                  {activityTab === 'collab' && (
                    <View style={{ position: 'absolute', bottom: -2, alignSelf: 'center', height: 2, width: '200%', borderRadius: 1, backgroundColor: theme.primary }} />
                  )}
                </TouchableOpacity>
              </View>

              <View className="px-5 mt-6">
                {activityTab === 'posts' ? (
                  activityPostCards.length === 0 ? (
                    <Text className="text-[#8A8A99] text-center" style={{ fontFamily: 'Poppins_400Regular' }}>No posts yet.</Text>
                  ) : (
                    <>
                      {activityPostCards.map(renderActivityCard)}
                      <TouchableOpacity
                        activeOpacity={0.75}
                        onPress={() => handleMenuPress('my_posts')}
                        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12 }}
                      >
                        <Text style={{ color: theme.primary, fontSize: 14, fontFamily: 'Poppins_600SemiBold' }}>See All Posts</Text>
                        <Ionicons name="chevron-forward" size={16} color={theme.primary} />
                      </TouchableOpacity>
                    </>
                  )
                ) : (
                  myCollabs.length === 0 ? (
                    <Text className="text-[#8A8A99] text-center mt-8" style={{ fontFamily: 'Poppins_400Regular' }}>No collabs yet.</Text>
                  ) : (
                    <>
                      {myCollabs.slice(0, 2).map(renderCollabCard)}
                      <TouchableOpacity
                        activeOpacity={0.75}
                        onPress={() => handleMenuPress('my_collabs')}
                        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12 }}
                      >
                        <Text style={{ color: theme.primary, fontSize: 14, fontFamily: 'Poppins_600SemiBold' }}>See All Collabs</Text>
                        <Ionicons name="chevron-forward" size={16} color={theme.primary} />
                      </TouchableOpacity>
                    </>
                  )
                )}
              </View>

              {/* ══════════ UPGRADE ══════════
                  Apple 3.1.1 requires In-App Purchase for digital subscriptions,
                  so iOS goes through StoreKit (expo-iap) while Android/
                  web keep using Razorpay checkout — never Razorpay on iOS.
                  Gated on premiumActive (remote PREMIUM_ENABLED flag AND the
                  local PREMIUM_ENABLED_THIS_BUILD override above) — hidden on
                  every platform whenever Premium itself is paused, and
                  unconditionally hidden this release regardless of backend state. */}
              {premiumActive && Platform.OS === 'ios' && (
                <>
                  <TouchableOpacity
                    onPress={handleAppleUpgrade}
                    disabled={applePurchase.state !== 'idle'}
                    activeOpacity={0.85}
                    className="mx-5 mt-4 rounded-full items-center justify-center py-4"
                    style={{ backgroundColor: theme.primary, opacity: applePurchase.state !== 'idle' ? 0.7 : 1 }}
                  >
                    {applePurchase.state !== 'idle' ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text className="text-white text-[16px]" style={{ fontFamily: 'Poppins_600SemiBold' }}>Upgrade to Premium</Text>
                    )}
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={handleRestorePurchases}
                    disabled={applePurchase.state !== 'idle'}
                    activeOpacity={0.85}
                    className="mx-5 mt-3 items-center justify-center py-2"
                  >
                    <Text className="text-[13px]" style={{ fontFamily: 'Poppins_500Medium', color: theme.primary }}>Restore Purchases</Text>
                  </TouchableOpacity>
                </>
              )}
              {premiumActive && Platform.OS !== 'ios' && (
                <TouchableOpacity
                  onPress={handleUpgrade}
                  disabled={upgrading}
                  activeOpacity={0.85}
                  className="mx-5 mt-4 rounded-full items-center justify-center py-4"
                  style={{ backgroundColor: theme.primary, opacity: upgrading ? 0.7 : 1 }}
                >
                  {upgrading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text className="text-white text-[16px]" style={{ fontFamily: 'Poppins_600SemiBold' }}>Upgrade to Premium</Text>
                  )}
                </TouchableOpacity>
              )}
            </>
          ) : (
            <View className="px-4 mt-8">
              <Text className="text-white text-xl font-semibold mb-4" style={{ fontFamily: 'Poppins_600SemiBold' }}>Profile Details</Text>

              {/* Profile Details Card — styled to match the Menu card exactly:
                  same container, row padding/gap, icon presentation, text
                  hierarchy (bold label + gray value), divider and chevron. */}
              <View
                className="rounded-[28px] border bg-[rgba(0, 0, 0, 0.30)]"
                style={{
                  borderColor: 'rgba(255,255,255,0.16)',
                  borderWidth: 1,
                }}
              >
                {[
                  { key: 'email', icon: require('../../assets/mailicon.png'), label: 'Email', value: profile?.email || 'Not provided' },
                  { key: 'bio', icon: require('../../assets/myprofile-icon.png'), label: 'Bio', value: profile?.bio || 'Not provided' },
                  { key: 'location', icon: require('../../assets/map-icon.png'), label: 'Location', value: profile?.location || 'Not provided' },
                  { key: 'category', icon: require('../../assets/category-icon.png'), label: 'Category', value: profile?.categories?.join(', ') || profile?.category || 'Not provided' },
                  { key: 'language', icon: require('../../assets/language-icon.png'), label: 'Language', value: profile?.languages?.join(', ') || 'Not provided' },
                ].map((row, index, rows) => (
                  <React.Fragment key={row.key}>
                    <View className="flex-row items-center py-4 px-5 gap-4">
                      <Image source={row.icon} style={{  width: 36, height: 36 }} resizeMode="contain" />
                      <View style={{ flex: 1 }}>
                        <Text className="text-[#666] text-[16px]" style={{ fontFamily: 'Poppins_400Regular' }}>{row.label}</Text>
                        <Text style={{ color: '#fff', fontSize: 12, fontFamily: 'Poppins_400Regular' }}>{row.value}</Text>
                      </View>
                      {/* <Ionicons name="chevron-forward" size={18} color="#fff" /> */}
                    </View>
                    {index < rows.length - 1 && (
                      <View className="h-[0.5px] bg-white/10 mx-5" />
                    )}
                  </React.Fragment>
                ))}
              </View>

            </View>
          )}
          </Animated.View>
        </Animated.ScrollView>
      </SafeAreaView>

      {/* ══════════ 3-DOT DROPDOWN MENU ══════════ */}
      <Modal visible={showDropdown} transparent animationType="fade" onRequestClose={() => setShowDropdown(false)}>
        <TouchableOpacity
          style={{ flex: 1 }}
          activeOpacity={1}
          onPress={() => setShowDropdown(false)}
        >
          <View style={{
            position: 'absolute',
            top: Math.max(insets.top, statusBarHeight) + 48,
            right: 16,
            backgroundColor: '#1A1A1A',
            borderRadius: 18,
            paddingVertical: 6,
            minWidth: 190,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.5,
            shadowRadius: 16,
            elevation: 20,
            borderWidth: 1,
            borderColor: '#2A2A2A',
          }}>
            {/* Edit Profile */}
            <TouchableOpacity
              style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 14 }}
              activeOpacity={0.7}
              onPress={() => {
                setShowDropdown(false);
                if (!requireProfile('edit your profile')) return;
                const editPath = userRole?.toUpperCase() === 'FREELANCER' ? '/signup/freelancer' : '/signup/creator';
                router.push(editPath as any);
              }}
            >
              <View style={{ justifyContent: 'center', alignItems: 'center' }}>
                <Image source={require('../../assets/edit.png')} style={{ width: 36, height: 36 }} resizeMode="contain" />
              </View>
              <Text style={{ color: '#fff', fontSize: 15, fontFamily: 'Poppins_500Medium' }}>Edit Profile</Text>
            </TouchableOpacity>

            {/* Divider */}
            <View style={{ height: 0.5, backgroundColor: '#2A2A2A', marginHorizontal: 16 }} />

            {/* Share Profile */}
            <TouchableOpacity
              style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 14 }}
              activeOpacity={0.7}
              onPress={async () => {
                setShowDropdown(false);
                if (!requireProfile('share your profile')) return;
                try {
                  await Share.share({
                    message: `Check out my ${userRole === 'CREATOR' || userRole === 'FREELANCER' ? 'media kit' : 'profile'} on digitag! @${profile?.tagId ?? ''}\n${profileShareUrl(userRole, profile?.tagId)}`,
                    title: 'digitag Profile',
                  });
                } catch (_) {}
              }}
            >
              <View style={{  justifyContent: 'center', alignItems: 'center' }}>
                <Image source={require('../../assets/share.png')} style={{ width: 36, height: 36 }} resizeMode="contain" />
              </View>
              <Text style={{ color: '#fff', fontSize: 15, fontFamily: 'Poppins_500Medium' }}>Share Profile</Text>
            </TouchableOpacity>

            {/* Divider */}
            <View style={{ height: 0.5, backgroundColor: '#2A2A2A', marginHorizontal: 16 }} />

            {/* Logout */}
            <TouchableOpacity
              style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 14 }}
              activeOpacity={0.7}
              onPress={() => {
                setShowDropdown(false);
                handleLogout();
              }}
            >
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#FF0000', justifyContent: 'center', alignItems: 'center' }}>
                <Ionicons name="log-out-outline" size={18} color="#fff" />
              </View>
              <Text style={{ color: '#FF3B3B', fontSize: 15, fontFamily: 'Poppins_500Medium' }}>Logout</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ══════════ PHOTO PREVIEW MODAL ══════════ */}
      <Modal visible={isPhotoModalOpen} transparent animationType="fade">
        <TouchableOpacity
          className="flex-1 bg-black/90 items-center justify-center p-6"
          activeOpacity={1}
          onPress={() => setIsPhotoModalOpen(false)}
        >
          <View className="items-center gap-8">
            {/* Circle Image */}
            <View className="w-[280px] h-[280px] rounded-full overflow-hidden border-4 border-white/20 bg-[#222]">
              <Image
                source={profile?.profilePicture ? { uri: profile.profilePicture! } : require('../../assets/images/icon.png')}
                className="w-full h-full"
                resizeMode="cover"
              />
            </View>

            {/* Edit Button */}
            <TouchableOpacity
              onPress={() => {
                setIsPhotoModalOpen(false);
                if (!requireProfile('edit your profile')) return;
                const editPath = userRole?.toUpperCase() === 'FREELANCER' ? '/signup/freelancer' : '/signup/creator';
                router.push({ pathname: editPath, params: { step: '2' } } as any);
              }}
              style={{
                backgroundColor: theme.primary,
                paddingHorizontal: 40,
                paddingVertical: 14,
                borderRadius: 30,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.3,
                shadowRadius: 8,
                elevation: 6
              }}
            >
              <Text className="text-white text-lg font-bold" style={{ fontFamily: 'Poppins_700Bold' }}>Edit</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ══════════ COMPLETE PROFILE MODAL ══════════ */}
      <CompleteProfileModal
        visible={showCompleteProfileModal}
        role={userRole || 'CREATOR'}
        action="access this feature"
        onComplete={() => {
          setShowCompleteProfileModal(false);
          const editPath = userRole?.toUpperCase() === 'FREELANCER' ? '/signup/freelancer' : '/signup/creator';
          setTimeout(() => router.push(editPath as any), 250);
        }}
        onDismiss={() => setShowCompleteProfileModal(false)}
      />

      {/* Bottom nav rendered globally by (tabs)/_layout.tsx. */}
    </View>
  );
}

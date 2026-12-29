// Built by hand from Figma "Latest / Verified Posts" (13150:1571) — page layers 13125:17373 / 13125:17374.
// Coordinates are in the 440pt design canvas (inside the Content block); WelcomeCanvas scales them.
// Cards show real posts from the feed: the public feed for guests, the signed-in user's own feed otherwise
// (getFeed with the token — same call the home tab makes). Taps open that post / its owner's profile.
import { Ionicons } from '@expo/vector-icons';
import { deadlineLabel } from '../gigs/GigCard';
import MaskedView from '@react-native-masked-view/masked-view';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, useWindowDimensions, View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, interpolate, SharedValue, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useAuth } from '../../context/AuthContext';
import { getFeed } from '../../services/userService';
import { creatorRoute } from './liveData';
import { RatingPill } from '../reviews/ProfileReviews';
import { MotionView, PageScrollingContext } from './keyframes';
import { useSectionActive } from './motion';
import { PostActionsProvider, usePostActions } from './postActions';
import { COLLAB_LABEL, collabFor, useMyCollabStates, type PostCollabState } from './collabStates';
import { PA } from './postsAssets';
import { DESIGN_WIDTH, FILL, T, type SectionProps } from './primitives';

// ── data ──────────────────────────────────────────────────────────────────────

const MAX_POSTS = 10;

export type PostCard = {
  id: string;
  /** Post owner's user id (opens their profile). */
  ownerId: string;
  /** Post owner's role (CREATOR / FREELANCER / BRAND …). */
  role: string;
  /** Creation time in ms (0 when unknown). */
  createdMs: number;
  name: string;
  subtitle: string;
  location: string | null;
  avatarUri: string | null;
  experience: string;
  desc: string;
  isPaid: boolean;
  budget: string | null;
  time: string;
  /** Owner finished Instagram verification (the Verified tab and badges). */
  isVerified: boolean;
  rating?: { average: number | null; count: number } | null;
};

// Same display rules as the home tab's post cards (app/(tabs)/index.tsx).
export const formatBudgetK = (value: string | number) =>
  String(value).replace(/\d+/g, (match) => {
    const num = parseInt(match, 10);
    if (num < 1000) return match;
    const k = num / 1000;
    return `${Number.isInteger(k) ? k : k.toFixed(1)}K`;
  });

const getTimeAgo = (dateStr: string) => {
  const diffMins = Math.round((Date.now() - new Date(dateStr).getTime()) / 60000);
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHrs = Math.round(diffMins / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  return `${Math.round(diffHrs / 24)}d ago`;
};

const ownerName = (owner: any) => {
  if (owner?.name) return owner.name;
  if (owner?.role === 'CREATOR') return 'Creator';
  if (owner?.role === 'FREELANCER') return 'Freelancer';
  return 'User';
};

function toCard(post: any): PostCard {
  const owner = post.owner || {};
  const categories: string[] = Array.isArray(owner.categoryNames) ? owner.categoryNames : [];
  // A freelancer's post shows their own category; a creator's post shows what they're looking for.
  const subtitle = post.kind === 'GIG'
    ? ['Gig', post.gigSkill || post.category, deadlineLabel({ deadline: post.deadline, deadlinePassed: false })].filter(Boolean).join(' · ')
    : owner.role === 'FREELANCER'
    ? (categories[0] || 'Freelancer')
    : post.category ? `Looking for ${post.category}` : (owner.role === 'BRAND' ? 'Brand' : 'Creator');
  const budget = post.budget ? String(post.budget).replace(/^₹\s*/, '') : null;
  const createdMs = post.createdAt ? new Date(post.createdAt).getTime() : 0;
  return {
    id: String(post.id),
    ownerId: String(owner.id || post.userId || ''),
    role: String(owner.role || ''),
    createdMs: Number.isFinite(createdMs) ? createdMs : 0,
    name: ownerName(owner),
    subtitle,
    location: owner.location || post.location || null,
    avatarUri: owner.profilePicture || null,
    experience: owner.experience || '',
    desc: String(post.description || ''),
    isPaid: post.collaborationType === 'PAID',
    budget,
    time: post.createdAt ? getTimeAgo(post.createdAt) : '',
    isVerified: Boolean(owner.isInstagramVerified),
    rating: owner.rating ?? null,
  };
}

/** Route to a post's detail screen. */
export const postRoute = (postId: string) => ({ pathname: '/post-detail', params: { postId } });

/**
 * Feed posts for the home posts sections. With `ownerRole` (CREATOR / FREELANCER) the feed returns
 * only that role's posts; with `verified`, only posts by Instagram-verified members.
 * `enabled: false` skips the request (e.g. the Verified tab before it is opened).
 */
export function usePublicPosts(ownerRole?: string, verified = false, enabled = true) {
  const { token } = useAuth();
  const [posts, setPosts] = useState<PostCard[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    setLoading(true);
    const params: Record<string, string> = {};
    if (ownerRole) params.ownerRole = ownerRole;
    if (verified) params.verified = 'true';
    getFeed(token, params).then((res) => {
      if (!alive) return;
      const raw = res.success && Array.isArray(res.data) ? res.data : [];
      const list = ownerRole ? raw.filter((p: any) => p?.owner?.role === ownerRole) : raw;
      setPosts(list.slice(0, MAX_POSTS).map(toCard));
    }).catch(() => {}).finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [token, ownerRole, verified, enabled]);
  return { posts, loading };
}

// ── carousel geometry (Figma PostsCarousel: active card 286×370, neighbours 86% at ±278, then ±536) ──

const CARD_W = 286;
const CARD_H = 370;
const SIDE_X = 278;

/** Carousel layout: card size, centre-card left, neighbour offsets, and how neighbours shrink / fade. */
export type CarouselGeo = { w: number; h: number; left: number; side: number; far: number; sideScale: number; sideOpacity: number };

const CREATOR_GEO: CarouselGeo = { w: CARD_W, h: CARD_H, left: 77 /* (440 - 286) / 2 */, side: SIDE_X, far: 536, sideScale: 0.86, sideOpacity: 0.5 };
const AUTOPLAY_MS = 3500;
const SLIDE_MS = 500;
const SLIDE_EASE = Easing.bezier(0.25, 0.1, 0.25, 1);

/** Signed distance of card i from the current position, wrapped so the carousel loops. */
function wrapped(i: number, pos: number, n: number) {
  'worklet';
  if (n <= 1) return i - pos;
  const d = (((i - pos) % n) + n) % n;
  return d > n / 2 ? d - n : d;
}

function useCardStyle(i: number, n: number, pos: SharedValue<number>, geo: CarouselGeo) {
  const { side, far, sideScale, sideOpacity } = geo;
  return useAnimatedStyle(() => {
    const o = wrapped(i, pos.value, n);
    const a = Math.abs(o);
    const x = a <= 1 ? o * side : Math.sign(o) * (side + (Math.min(a, 2) - 1) * (far - side));
    return {
      opacity: a <= 1 ? 1 - (1 - sideOpacity) * a : Math.max(0, sideOpacity * (2 - a)),
      zIndex: Math.round(100 - a * 10),
      transform: [{ translateX: x }, { scale: interpolate(Math.min(a, 1), [0, 1], [1, sideScale]) }],
    };
  });
}

// ── shared bits ───────────────────────────────────────────────────────────────

export function Avatar({ uri, size }: { uri: string | null; size: number }) {
  return (
    <Image
      source={uri ? { uri } : PA.defaultAvatar}
      resizeMode="cover"
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: '#1f1f22' }}
    />
  );
}

/**
 * Description capped at `lines`; when it overflows, the text is cut and a "See more"
 * link is appended (measured on an unclamped hidden copy, like the home tab's cards).
 */
function Description({ text, lines, style, linkColor }: { text: string; lines: number; style: any; linkColor: string }) {
  const [cut, setCut] = useState<number | null>(null);
  const [measured, setMeasured] = useState(false);
  useEffect(() => { setCut(null); setMeasured(false); }, [text]);
  return (
    <View style={{ position: 'absolute', left: style.left, top: style.top, width: style.width }}>
      {!measured && (
        <T
          style={[style, { position: 'absolute', left: 0, top: 0, opacity: 0 }]}
          onTextLayout={(e) => {
            const l = e.nativeEvent.lines;
            if (l.length > lines) {
              let len = 0;
              for (let k = 0; k < lines; k++) len += l[k].text.length;
              setCut(len);
            }
            setMeasured(true);
          }}
        >
          {text}
        </T>
      )}
      <T style={[style, { position: 'relative', left: 0, top: 0 }]} numberOfLines={cut === null ? lines : undefined}>
        {cut === null ? text : `${text.slice(0, Math.max(0, cut - 12)).trimEnd()}... `}
        {cut !== null && <T style={{ color: linkColor }}>See more</T>}
      </T>
    </View>
  );
}

/** Shown in place of Send Request once I have a request / collab on the post (or finished one with its owner). Opens the post. */
function CollabStatusButton({ state, onPress, box }: { state: PostCollabState; onPress: () => void; box: { height: number; left: number; top: number; width: number } }) {
  const sent = state === 'sent';
  const color = sent ? '#ffb27a' : '#7ddc5a';
  const icon = sent ? 'time-outline' : state === 'completed' ? 'checkmark-done-circle-outline' : 'checkmark-circle-outline';
  // "Collaboration Completed" doesn't fit the narrow (portfolio) layout, so it shortens there.
  const label = state === 'completed' && box.width < 200 ? 'Completed' : COLLAB_LABEL[state];
  return (
    <Pressable onPress={onPress} style={{ position: 'absolute', ...box, borderRadius: box.height / 2, borderWidth: 1, borderColor: sent ? 'rgba(242,105,48,0.6)' : 'rgba(90,191,57,0.5)', backgroundColor: sent ? 'rgba(242,105,48,0.12)' : 'rgba(90,191,57,0.12)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: 8 }}>
      <Ionicons name={icon} size={15} color={color} />
      <T numberOfLines={1} style={{ fontFamily: 'Poppins_500Medium', fontSize: 13, color, flexShrink: 1 }}>{label}</T>
    </Pressable>
  );
}

// ── Latest card (Figma "Card 1", 13125:10616) ─────────────────────────────────

function LatestCard({ post, onAction, collab }: { post: PostCard; onAction: SectionProps['onAction']; collab?: PostCollabState }) {
  // Creators have no portfolio (their profile never asks for one), so Send Request takes the full row.
  const isCreatorPost = post.role === 'CREATOR';
  const actions = usePostActions();
  return (
    <>
      <View style={{ position: 'absolute', backgroundColor: '#121212', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', height: CARD_H, left: 0, borderRadius: 24, top: 0, width: CARD_W }} />
      {/* Bookmark */}
      <Pressable onPress={() => actions.toggleSave(post)} hitSlop={8} style={{ position: 'absolute', left: 232, top: 16, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={actions.isSaved(post.id) ? 'bookmark' : 'bookmark-outline'} size={16} color="#ffffff" />
      </Pressable>
      {/* Avatar ring + photo */}
      <View style={{ position: 'absolute', left: 107, width: 72, height: 72, top: 22 }}>
        <Image source={PA.avatarRing} resizeMode="stretch" style={FILL} />
      </View>
      <View style={{ position: 'absolute', left: 113, top: 28 }}>
        <Avatar uri={post.avatarUri} size={60} />
      </View>
      {/* Name + category + experience */}
      <View style={{ position: 'absolute', left: 0, width: CARD_W, top: 104, alignItems: 'center', gap: 8 }}>
        <T numberOfLines={1} style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 20, color: '#ffffff', maxWidth: 254, textAlign: 'center' }}>
          {post.name}
        </T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: 254 }}>
          <T numberOfLines={1} style={{ fontFamily: 'Poppins_500Medium', color: '#9ca3af', fontSize: 12, flexShrink: 1 }}>
            {post.subtitle}
          </T>
          <RatingPill summary={post.rating} size={11} />
          {!!post.experience && (
            <View style={{ backgroundColor: '#4c2409', borderWidth: 1, borderColor: '#ff982a', gap: 4, height: 23.06, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, borderRadius: 99, flexDirection: 'row' }}>
              <Image source={PA.star} resizeMode="stretch" style={{ width: 12, height: 12 }} />
              <T style={{ fontFamily: 'Poppins_500Medium', fontSize: 10, color: '#ffffff' }}>{post.experience}</T>
            </View>
          )}
        </View>
      </View>
      {/* Description */}
      {!!post.desc && (
        <Description
          text={post.desc}
          lines={3}
          linkColor="#f26930"
          style={{ left: 16, top: 185, width: 254, fontFamily: 'Poppins_400Regular', color: '#d1d2d4', fontSize: 12, lineHeight: 18, textAlign: 'center' }}
        />
      )}
      {/* Budget · time */}
      <View style={{ position: 'absolute', left: 0, width: CARD_W, top: 250.68, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 12 }}>
        {post.isPaid ? (
          <View style={{ backgroundColor: '#0e1909', borderWidth: 1, borderColor: '#1d410e', gap: 6, height: 30.08, alignItems: 'center', paddingHorizontal: 10, borderRadius: 8, flexDirection: 'row' }}>
            <Image source={PA.wallet} resizeMode="stretch" style={{ width: 12, height: 12 }} />
            <T style={{ fontFamily: 'Poppins_500Medium', color: '#5abf39', fontSize: 10, lineHeight: 14 }}>
              {post.budget ? `₹${formatBudgetK(post.budget)}` : 'Paid Collab'}
            </T>
          </View>
        ) : (
          <View style={{ backgroundColor: 'rgba(167,139,250,0.12)', borderWidth: 1, borderColor: 'rgba(167,139,250,0.35)', gap: 6, height: 30.08, alignItems: 'center', paddingHorizontal: 10, borderRadius: 8, flexDirection: 'row' }}>
            <Ionicons name="gift-outline" size={12} color="#a78bfa" />
            <T style={{ fontFamily: 'Poppins_500Medium', color: '#a78bfa', fontSize: 10, lineHeight: 14 }}>Free Collab</T>
          </View>
        )}
        {!!post.time && (
          <>
            <View style={{ width: 1, height: 24, backgroundColor: '#3e3d3d' }} />
            <View style={{ backgroundColor: '#141315', borderWidth: 1, borderColor: '#3e3d3d', height: 30.08, alignItems: 'center', paddingHorizontal: 10, borderRadius: 8, flexDirection: 'row', gap: 6 }}>
              <Image source={PA.clock} resizeMode="stretch" style={{ width: 10.54, height: 10.54 }} />
              <T style={{ fontFamily: 'Poppins_500Medium', color: '#a1a2a4', fontSize: 10 }}>{post.time}</T>
            </View>
          </>
        )}
      </View>
      {/* Portfolio */}
      {!isCreatorPost && (
        <Pressable onPress={() => onAction('Portfolio', creatorRoute(post.ownerId))} style={{ position: 'absolute', borderWidth: 1, borderColor: '#374151', gap: 4, height: 38, alignItems: 'center', justifyContent: 'center', left: 18, paddingHorizontal: 16, borderRadius: 99, top: 311, width: 108, flexDirection: 'row' }}>
          <Image source={PA.briefcase} resizeMode="stretch" style={{ width: 14, height: 14 }} />
          <T style={{ fontFamily: 'Poppins_500Medium', fontSize: 14, color: '#ffffff' }}>Portfolio</T>
        </Pressable>
      )}
      {/* Send Request */}
      {collab ? (
        <CollabStatusButton state={collab} onPress={() => onAction('Send Request', postRoute(post.id))} box={{ height: 38, left: isCreatorPost ? 18 : 134, top: 311, width: isCreatorPost ? 250 : 134 }} />
      ) : (
      <Pressable onPress={() => onAction('Send Request', postRoute(post.id))} style={{ position: 'absolute', backgroundColor: '#f26930', gap: 4, height: 38, alignItems: 'center', justifyContent: 'center', left: isCreatorPost ? 18 : 134, paddingHorizontal: 16, borderRadius: 99, top: 311, width: isCreatorPost ? 250 : 134, flexDirection: 'row', boxShadow: '0px 4px 6px rgba(242,105,48,0.35)' }}>
        <Image source={PA.send} resizeMode="stretch" style={{ width: 14, height: 14 }} />
        <T style={{ fontFamily: 'Poppins_500Medium', fontSize: 14, color: '#ffffff' }}>Send Request</T>
      </Pressable>
      )}
    </>
  );
}

// ── Verified card (Figma "VCard 1") ───────────────────────────────────────────
// The feed has no rating / projects / on-time / reply-time data, so the Figma stats
// strip and "Replies in" chip are left out and the description takes their space.
// "VERIFIED" + the avatar tick only show for Instagram-verified owners.

const GOLD = ['#ffe7a3', '#f2c14e', '#d89a2b'] as const;

function VerifiedCard({ post, onAction, collab }: { post: PostCard; onAction: SectionProps['onAction']; collab?: PostCollabState }) {
  const isCreatorPost = post.role === 'CREATOR';
  const actions = usePostActions();
  const meta = [post.subtitle, post.location].filter(Boolean).join('  ·  ');
  return (
    <View style={{ position: 'absolute', borderWidth: 1, borderColor: 'rgba(242,193,78,0.55)', height: CARD_H, left: 0, overflow: 'hidden', borderRadius: 24, boxShadow: '0px 14px 30px 0px rgba(0,0,0,0.45)', top: 0, width: CARD_W }}>
      <View style={[FILL, { backgroundColor: 'rgb(15, 14, 18)' }]} />
      <LinearGradient colors={['rgba(42, 32, 16, 0.9)', 'rgb(20, 18, 24)', 'rgb(14, 13, 17)']} locations={[0, 0.45, 1]} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={FILL} />
      {/* Gold Glow */}
      <View pointerEvents="none" style={{ position: 'absolute', height: 200, left: -41, top: -111, width: 260 }}>
        <Image source={PA.goldGlow} resizeMode="stretch" style={FILL} />
      </View>
      {/* Sheen */}
      <View pointerEvents="none" style={{ position: 'absolute', height: 480.33, alignItems: 'center', justifyContent: 'center', left: -111, top: -41, width: 311.96, flexDirection: 'row' }}>
        <View style={{ transform: [{ rotate: '30deg' }] }}>
          <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.05)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ height: 520, width: 60 }} />
        </View>
      </View>
      {/* Verified Chip + Posted Time */}
      <View style={{ position: 'absolute', left: 17, top: 17, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {post.isVerified && (
          <View style={{ gap: 5, alignItems: 'center', overflow: 'hidden', paddingLeft: 6, paddingRight: 10, paddingVertical: 4, borderRadius: 100, boxShadow: '0px 3px 10px 0px rgba(242,193,78,0.35)', flexDirection: 'row' }}>
            <LinearGradient colors={GOLD} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={FILL} />
            <Image source={PA.verifiedChipIcon} resizeMode="stretch" style={{ width: 14, height: 14 }} />
            <T style={{ fontFamily: 'Poppins_700Bold', color: '#2a1a05', fontSize: 9, letterSpacing: 0.9 }}>VERIFIED</T>
          </View>
        )}
        {!!post.time && (
          <View style={{ gap: 4, alignItems: 'center', flexDirection: 'row', paddingVertical: 3 }}>
            <Image source={PA.vClock} resizeMode="stretch" style={{ width: 12, height: 12 }} />
            <T style={{ fontFamily: 'Poppins_500Medium', color: '#a8a3b5', fontSize: 10.5 }}>{post.time}</T>
          </View>
        )}
      </View>
      {/* Bookmark */}
      <Pressable onPress={() => actions.toggleSave(post)} hitSlop={8} style={{ position: 'absolute', backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', left: 235, borderRadius: 16, width: 32, height: 32, top: 13 }}>
        <View style={{ position: 'absolute', left: 7, width: 16, height: 16, top: 7 }}>
          {actions.isSaved(post.id)
            ? <Ionicons name="bookmark" size={16} color="#ffffff" />
            : <Image source={PA.vBookmark} resizeMode="stretch" style={FILL} />}
        </View>
      </Pressable>
      {/* Avatar Ring / Ring Gap / Avatar / Verified Tick */}
      <View style={{ position: 'absolute', left: 17, width: 66, height: 66, top: 61 }}>
        <View style={{ position: 'absolute', top: '-21.21%', right: '-21.21%', bottom: '-21.21%', left: '-21.21%' }}>
          <Image source={PA.goldRing} resizeMode="stretch" style={{ width: '100%', height: '100%' }} />
        </View>
      </View>
      <View style={{ position: 'absolute', left: 20, width: 60, height: 60, top: 64 }}>
        <Image source={PA.ringGap} resizeMode="stretch" style={FILL} />
      </View>
      <View style={{ position: 'absolute', left: 22, top: 66 }}>
        <Avatar uri={post.avatarUri} size={56} />
      </View>
      {post.isVerified && (
        <View style={{ position: 'absolute', left: 65, width: 20, height: 20, top: 107 }}>
          <View style={{ position: 'absolute', top: '-2.5%', right: '-7.5%', bottom: '-12.5%', left: '-7.5%' }}>
            <Image source={PA.verifiedTick} resizeMode="stretch" style={{ width: '100%', height: '100%' }} />
          </View>
        </View>
      )}
      {/* Name / meta / level */}
      <T numberOfLines={1} style={{ position: 'absolute', fontFamily: 'Poppins_600SemiBold', left: 97, fontSize: 17, color: '#ffffff', top: 63, width: 172 }}>
        {post.name}
      </T>
      <View style={{ position: 'absolute', left: 97, top: 87, width: 172, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <T numberOfLines={1} style={{ fontFamily: 'Poppins_400Regular', color: '#a9a3b5', fontSize: 11.5, flexShrink: 1 }}>
          {meta}
        </T>
        <RatingPill summary={post.rating} size={11} />
      </View>
      {!!post.experience && (
        <View style={{ position: 'absolute', backgroundColor: 'rgba(255,179,71,0.14)', borderWidth: 1, borderColor: 'rgba(255,179,71,0.7)', gap: 4, alignItems: 'center', left: 97, paddingLeft: 7, paddingRight: 9, paddingVertical: 3, borderRadius: 100, top: 109, flexDirection: 'row' }}>
          <Image source={PA.levelIcon} resizeMode="stretch" style={{ width: 11, height: 11 }} />
          <T style={{ fontFamily: 'Poppins_600SemiBold', color: '#ffc98a', fontSize: 10 }}>{post.experience}</T>
        </View>
      )}
      {/* Description (takes the stats strip's space) */}
      {!!post.desc && (
        <Description
          text={post.desc}
          lines={5}
          linkColor="#f6d57a"
          style={{ left: 17, top: 150, width: 250, fontFamily: 'Poppins_400Regular', color: '#d0ccd8', fontSize: 12, lineHeight: 18 }}
        />
      )}
      {/* Budget */}
      <T style={{ position: 'absolute', fontFamily: 'Poppins_700Bold', left: 17, color: '#f6d57a', fontSize: 16, top: 261, width: 250 }} numberOfLines={1}>
        {post.isPaid ? (post.budget ? `₹${formatBudgetK(post.budget)}` : 'Paid Collab') : 'Free Collab'}
      </T>
      {/* Portfolio */}
      {!isCreatorPost && (
        <Pressable onPress={() => onAction('Portfolio', creatorRoute(post.ownerId))} style={{ position: 'absolute', backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(242,193,78,0.7)', height: 42, left: 17, borderRadius: 21, top: 309, width: 100, alignItems: 'center', justifyContent: 'center' }}>
          <T style={{ fontFamily: 'Poppins_600SemiBold', color: '#f6d57a', fontSize: 12.5 }}>Portfolio</T>
        </Pressable>
      )}
      {/* Send Request */}
      {collab ? (
        <CollabStatusButton state={collab} onPress={() => onAction('Send Request', postRoute(post.id))} box={{ height: 42, left: isCreatorPost ? 17 : 127, top: 309, width: isCreatorPost ? 250 : 140 }} />
      ) : (
      <Pressable onPress={() => onAction('Send Request', postRoute(post.id))} style={{ position: 'absolute', height: 42, left: isCreatorPost ? 17 : 127, borderRadius: 21, top: 309, width: isCreatorPost ? 250 : 140, boxShadow: '0px 6px 9px rgba(242,193,78,0.45)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, overflow: 'hidden' }}>
        <LinearGradient colors={GOLD} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={FILL} />
        <Image source={PA.vSend} resizeMode="stretch" style={{ width: 15, height: 15 }} />
        <T style={{ fontFamily: 'Poppins_700Bold', color: '#2a1a05', fontSize: 13 }}>Send Request</T>
      </Pressable>
      )}
    </View>
  );
}

// ── carousel ──────────────────────────────────────────────────────────────────

function CarouselCard({ i, n, pos, geo, children, onPress }: { i: number; n: number; pos: SharedValue<number>; geo: CarouselGeo; children: React.ReactNode; onPress: () => void }) {
  const style = useCardStyle(i, n, pos, geo);
  return (
    <Animated.View style={[{ position: 'absolute', left: geo.left, top: 0, width: geo.w, height: geo.h }, style]}>
      <Pressable onPress={onPress} style={FILL}>{children}</Pressable>
    </Animated.View>
  );
}

type CarouselProps = {
  posts: PostCard[];
  loading: boolean;
  onAction: SectionProps['onAction'];
  renderCard: (post: PostCard) => React.ReactNode;
  geo?: CarouselGeo;
  /** Top of the carousel strip inside its parent. */
  top?: number;
  /** Spinner colour and empty-state copy. */
  accent?: string;
  emptyTitle?: string;
  /** Carousel position, owned by the parent so the centre-card glow can follow it. */
  pos?: SharedValue<number>;
};

/** Makes a centre-card overlay (the glow rim) slide/scale with the card nearest the centre and fade at the hand-off. */
export function useActiveGlowStyle(pos: SharedValue<number>, geo: CarouselGeo = CREATOR_GEO) {
  return useAnimatedStyle(() => {
    const o = Math.round(pos.value) - pos.value;
    const a = Math.abs(o);
    return {
      opacity: Math.max(0, 1 - a * 2.5),
      transform: [{ translateX: o * geo.side }, { scale: interpolate(a, [0, 1], [1, geo.sideScale]) }],
    };
  });
}

/** Looping, autoplaying, swipeable card carousel shared by the role versions of the posts section. */
export function PostsCarousel({ posts, loading, onAction, renderCard, geo = CREATOR_GEO, top = 68, accent = '#f26930', emptyTitle = 'No posts yet', pos: posProp }: CarouselProps) {
  const { width } = useWindowDimensions();
  const screenScale = width / DESIGN_WIDTH;
  const n = posts.length;
  const ownPos = useSharedValue(0);
  const pos = posProp ?? ownPos;
  // A parent-owned position outlives a remount (tab switch) — start each carousel at card 0.
  useEffect(() => { pos.value = 0; }, [pos]);
  const index = useRef(0);
  const dragging = useRef(false);

  const goTo = useCallback((target: number) => {
    index.current = target;
    pos.value = withTiming(target, { duration: SLIDE_MS, easing: SLIDE_EASE });
  }, [pos]);

  // Autoplay, like the Figma carousel (paused while the user is dragging, while the section is
  // scrolled off screen and while another screen is on top; it resumes from the same card).
  const active = useSectionActive();
  // Don't slide cards while the page itself is scrolling (same reason the page clock pauses).
  const pageScrolling = useContext(PageScrollingContext);
  useEffect(() => {
    if (n < 2 || !active) return;
    const t = setInterval(() => { if (!dragging.current && !pageScrolling?.value) goTo(index.current + 1); }, AUTOPLAY_MS);
    return () => clearInterval(t);
  }, [n, goTo, active, pageScrolling]);

  const setDragging = useCallback((v: boolean) => { dragging.current = v; }, []);
  const settle = useCallback((target: number) => { dragging.current = false; goTo(target); }, [goTo]);

  const start = useSharedValue(0);
  const pan = useMemo(() => Gesture.Pan()
    .enabled(n > 1)
    .activeOffsetX([-12, 12])
    .failOffsetY([-12, 12])
    .onBegin(() => {
      start.value = pos.value;
      scheduleOnRN(setDragging, true);
    })
    .onUpdate((e) => {
      pos.value = start.value - e.translationX / screenScale / geo.side;
    })
    .onEnd((e) => {
      const flick = e.velocityX < -400 ? 0.5 : e.velocityX > 400 ? -0.5 : 0;
      scheduleOnRN(settle, Math.round(pos.value + flick));
    })
    .onFinalize(() => { scheduleOnRN(setDragging, false); }), [n, pos, screenScale, setDragging, settle, start, geo.side]);

  return (
    <GestureDetector gesture={pan}>
      <View style={{ position: 'absolute', height: geo.h, left: 0, overflow: 'hidden', top, width: 440 }}>
        {loading || n === 0 ? (
          <View style={{ position: 'absolute', left: geo.left, top: 0, width: geo.w, height: geo.h, borderRadius: 24, backgroundColor: '#121212', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            {loading ? <ActivityIndicator color={accent} /> : (
              <>
                <T style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 16, color: '#ffffff' }}>{emptyTitle}</T>
                <T style={{ fontFamily: 'Poppins_400Regular', fontSize: 12, color: '#9ca3af' }}>New posts will show up here</T>
              </>
            )}
          </View>
        ) : posts.map((post, i) => (
          <CarouselCard
            key={post.id}
            i={i}
            n={n}
            pos={pos}
            geo={geo}
            onPress={() => {
              // Tapping a side card brings it to the centre; the centre card needs an account.
              const o = Math.round((((i - index.current) % n) + n) % n);
              const off = o > n / 2 ? o - n : o;
              if (off === 0) onAction('Card', postRoute(post.id));
              else goTo(index.current + off);
            }}
          >
            {renderCard(post)}
          </CarouselCard>
        ))}
      </View>
    </GestureDetector>
  );
}

// ── tabs (Figma PostsTabs, Latest ↔ Verified variants) ────────────────────────

const lerp = (a: number, b: number, t: number) => {
  'worklet';
  return a + (b - a) * t;
};

// Home-tab colour themes for the posts sections: Creator tab = pink, Freelancer tab = orange.
// Each tab draws its posts in the other page's card layout, so the accents follow the tab, not the layout.
export type PostsTheme = 'creator' | 'freelancer';
export const POSTS_THEMES = {
  creator: {
    tint: '#ff2f9e',
    line: ['#c4157a', '#ff5cb2'] as const,
    tray: 'rgba(255,35,151,',
    button: ['rgb(255, 92, 178)', 'rgb(255, 35, 151)'] as const,
    buttonLocations: undefined as readonly number[] | undefined,
    shadow: 'rgba(255,35,151,0.45)',
  },
  freelancer: {
    tint: '#f26930',
    line: ['#d83209', '#fa8c36'] as const,
    tray: 'rgba(242,105,48,',
    button: ['rgb(255, 178, 124)', 'rgb(255, 138, 76)', 'rgb(242, 105, 48)'] as const,
    buttonLocations: [0, 0.37, 0.74] as readonly number[] | undefined,
    shadow: 'rgba(252,131,79,0.4)',
  },
};

function PostsTabs({ verified, onSelect, theme }: { verified: boolean; onSelect: (v: boolean) => void; theme: PostsTheme }) {
  const th = POSTS_THEMES[theme];
  const t = useSharedValue(verified ? 1 : 0);
  useEffect(() => {
    t.value = withTiming(verified ? 1 : 0, { duration: 350, easing: SLIDE_EASE });
  }, [verified, t]);
  const glow = useAnimatedStyle(() => ({ left: lerp(40, 196.5, t.value) }));
  const lineLeft = useAnimatedStyle(() => ({ width: lerp(15.5, 172, t.value) }));
  const bump = useAnimatedStyle(() => ({ left: lerp(15.5, 172, t.value) }));
  const lineRight = useAnimatedStyle(() => ({ left: lerp(200.5, 357, t.value), width: lerp(239.5, 83, t.value) }));
  const label = (active: boolean) => ({
    position: 'absolute' as const,
    top: 14.1,
    fontSize: 16,
    color: '#ffffff',
    fontFamily: active ? 'Poppins_500Medium' : 'Poppins_400Regular',
    opacity: active ? 1 : 0.6,
  });
  const lineGrad = <LinearGradient colors={th.line as any} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={FILL} />;
  return (
    <View style={{ position: 'absolute', height: 46, left: 0, top: 0, width: 440 }}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', height: 20.19, top: 0, width: 141 }, glow]}>
        <View style={{ position: 'absolute', top: '-396.2%', right: '-56.74%', bottom: '-396.2%', left: '-56.74%' }}>
          <Image source={PA.tabGlow} resizeMode="stretch" style={{ width: '100%', height: '100%' }} />
        </View>
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', height: 1, left: 0, top: 45.43 }, lineLeft]}>{lineGrad}</Animated.View>
      <Animated.View style={[{ position: 'absolute', height: 44.99, top: 1, width: 185 }, bump]}>
        <Image source={PA.tabBumpFill} resizeMode="stretch" style={FILL} />
        <View style={{ position: 'absolute', top: '-1.11%', right: 0, bottom: '-1.11%', left: 0 }}>
          <Image source={PA.tabBump} resizeMode="stretch" style={{ width: '100%', height: '100%', tintColor: th.tint }} />
        </View>
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', height: 1, top: 45.43 }, lineRight]}>{lineGrad}</Animated.View>
      <T style={[label(!verified), { left: 60 }]}>Latest Posts</T>
      <T style={[label(verified), { left: 211 }]}>Verified Posts</T>
      {/* Hit/Latest, Hit/Verified */}
      <Pressable onPress={() => onSelect(false)} style={{ position: 'absolute', height: 46, left: 15, top: 0, width: 160 }} />
      <Pressable onPress={() => onSelect(true)} style={{ position: 'absolute', height: 46, left: 175, top: 0, width: 170 }} />
    </View>
  );
}

// ── section ───────────────────────────────────────────────────────────────────

export default function PostsSection({ onAction, ownerRole, theme = 'creator' }: SectionProps & { ownerRole?: string; theme?: PostsTheme }) {
  const th = POSTS_THEMES[theme];
  const [verified, setVerified] = useState(false);
  const all = usePublicPosts(ownerRole);
  // Verified tab: posts by Instagram-verified members, fetched from the feed once the tab is opened.
  const [verifiedOpened, setVerifiedOpened] = useState(false);
  useEffect(() => { if (verified) setVerifiedOpened(true); }, [verified]);
  const ver = usePublicPosts(ownerRole, true, verifiedOpened);
  const { posts: shown, loading } = verified ? ver : all;
  const pos = useSharedValue(0);
  const glowStyle = useActiveGlowStyle(pos);
  const collabs = useMyCollabStates();

  return (
    <PostActionsProvider theme={theme}>
      {/* Posts Tray */}
      <View pointerEvents="none" style={{ position: 'absolute', height: 485.57, left: 0, top: 682.43, width: 440 }}>
        <LinearGradient colors={[`${th.tray}0.07)`, `${th.tray}0.03)`, `${th.tray}0)`]} locations={[0, 0.55, 1]} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={FILL} />
      </View>
      {/* Active Card Glow: conic gradient spinning once every 3s, masked to the 2pt rim around
          the centre card so the gradient never shows behind cards while they slide */}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', height: 374, left: 75, top: 703, width: 290 }, glowStyle]}>
      <MaskedView
        pointerEvents="none"
        style={{ position: 'absolute', height: 374, left: 0, top: 0, width: 290 }}
        // a drawn ring, not an image: Android captures the mask at layout, before an image has loaded
        maskElement={<View style={{ width: 290, height: 374, borderRadius: 26, borderWidth: 2, borderColor: '#ffffff' }} />}
      >
        <MotionView id="13125:17400" style={{ position: 'absolute', left: -115, width: 520, height: 520, top: -73 }}>
          <Image source={PA.conicGlow} resizeMode="stretch" style={FILL} />
        </MotionView>
      </MaskedView>
      </Animated.View>
      {/* Posts feed */}
      <View style={{ position: 'absolute', height: 438, left: 0, top: 637, width: 440 }}>
        <PostsTabs verified={verified} onSelect={setVerified} theme={theme} />
        <PostsCarousel
          key={verified ? 'verified' : 'latest'}
          pos={pos}
          posts={shown}
          loading={loading}
          onAction={onAction}
          accent={th.tint}
          emptyTitle={verified ? 'No verified posts yet' : 'No posts yet'}
          renderCard={(post) => (verified ? <VerifiedCard post={post} onAction={onAction} collab={collabFor(collabs, post)} /> : <LatestCard post={post} onAction={onAction} collab={collabFor(collabs, post)} />)}
        />
      </View>
      {/* Btn/Explore now ("View all posts") with the light sweeping along its border */}
      <Pressable onPress={() => onAction('View all posts', '/(tabs)/explore')} style={{ position: 'absolute', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', height: 42, alignItems: 'center', justifyContent: 'center', left: 108, borderRadius: 29, top: 1098, width: 224, boxShadow: `0px 8px 11px ${th.shadow}` }}>
        <LinearGradient colors={th.button as any} locations={th.buttonLocations as any} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={[FILL, { borderRadius: 29 }]} />
        <LinearGradient colors={['rgba(255, 255, 255, 0.18)', 'rgba(255, 255, 255, 0)']} locations={[0, 0.5]} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={[FILL, { borderRadius: 29 }]} />
        <T style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 14, color: '#ffffff' }}>View all posts</T>
        <MaskedView
          pointerEvents="none"
          style={{ position: 'absolute', height: 42, left: -1, top: -1, width: 224 }}
          // a drawn ring, not an image: Android captures the mask at layout, before an image has loaded
          maskElement={<View style={{ width: 224, height: 42, borderRadius: 29, borderWidth: 2, borderColor: '#ffffff' }} />}
        >
          <MotionView id="13125:17410" style={{ position: 'absolute', height: 84, left: -130, top: -21, width: 120 }}>
            <Image source={PA.buttonLight} resizeMode="stretch" style={FILL} />
          </MotionView>
        </MaskedView>
      </Pressable>
    </PostActionsProvider>
  );
}

// Built from Figma Freelancer posts section (frame 13431:48086, 440 x 611): Latest / Verified tabs,
// "Brand Collab" post cards (pink, as in the design) in a looping carousel, and the "Explore now" button.
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
// Cards show real posts from the public feed. The feed has no application deadline, so the design's
// "Application closes in" countdown is left out and the description takes its place.
import { Ionicons } from '@expo/vector-icons';
import MaskedView from '@react-native-masked-view/masked-view';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { MotionView } from './keyframes';
import { PostActionsProvider, usePostActions } from './postActions';
import { PA } from './postsAssets';
import { creatorRoute } from './liveData';
import { useMyCollabStates, type PostCollabState } from './collabStates';
import { useAuth } from '../../context/AuthContext';
import { RatingPill } from '../reviews/ProfileReviews';
import { Avatar, formatBudgetK, postRoute, POSTS_THEMES, PostsCarousel, useActiveGlowStyle, usePublicPosts, type CarouselGeo, type PostCard, type PostsTheme } from './PostsSection';
import { FILL, T, type SectionProps } from './primitives';

const PINK = '#ed2a91';

const IMG = {
  avatarRing: require('../../assets/welcome/freelancer/posts/fpAvatarRing.png'),
  avatarBg: require('../../assets/welcome/freelancer/posts/fpAvatarBg.png'),
  bookmark: require('../../assets/welcome/freelancer/posts/fpBookmark.png'),
  clock: require('../../assets/welcome/freelancer/posts/fpClock.png'),
  chat: require('../../assets/welcome/freelancer/posts/fpChat.png'),
  call: require('../../assets/welcome/freelancer/posts/fpCall.png'),
  share: require('../../assets/welcome/freelancer/posts/fpShare.png'),
  buttonLight: require('../../assets/welcome/freelancer/posts/fpButtonLight.png'),
};

// Figma carousel: 308 x 469 cards, neighbours full size at ±328 and 50% opacity.
const CARD_W = 308;
const CARD_H = 469;
const CARD_LEFT = 66;
const CARDS_TOP = 70;
const GEO: CarouselGeo = { w: CARD_W, h: CARD_H, left: CARD_LEFT, side: 328, far: 656, sideScale: 1, sideOpacity: 0.5 };
const DAY_MS = 24 * 60 * 60 * 1000;

const TAG_BY_ROLE: Record<string, string> = { BRAND: 'Brand Collab', CREATOR: 'Creator Collab', FREELANCER: 'Freelancer', AGENCY: 'Agency Collab' };

function budgetText(post: PostCard) {
  if (post.budget) return `₹${formatBudgetK(post.budget)}`;
  return post.isPaid ? 'Paid Collab' : 'Free Collab';
}

// ── card (Figma "Frame 1707490300") ──────────────────────────────────────────

function ActionButton({ icon, label, left, labelLeft, onPress }: { icon: number; label: string; left: number; labelLeft: number; onPress: () => void }) {
  return (
    <>
      <Pressable onPress={onPress} hitSlop={6} style={{ position: 'absolute', left, top: 0, width: 32, height: 32 }}>
        <Image source={icon} resizeMode="stretch" style={FILL} />
      </Pressable>
      <T style={{ position: 'absolute', left: labelLeft, top: 36, fontFamily: 'Inter_400Regular', fontSize: 9, color: '#b4b4bc' }}>{label}</T>
    </>
  );
}

/** Bottom button until the owner accepts. Like the Freelancer tab's cards, it opens the post, where the request is sent (or cancelled). */
function RequestButton({ state, onPress }: { state?: PostCollabState; onPress: () => void }) {
  const box = { position: 'absolute', left: 18, top: 404, width: 272, height: 40, borderRadius: 99, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 } as const;
  if (state) {
    const sent = state === 'sent';
    const color = sent ? '#ff7ab8' : '#7ddc5a';
    return (
      <Pressable onPress={onPress} style={{ ...box, borderWidth: 1, borderColor: sent ? 'rgba(237,42,145,0.6)' : 'rgba(90,191,57,0.5)', backgroundColor: sent ? 'rgba(237,42,145,0.12)' : 'rgba(90,191,57,0.12)' }}>
        <Ionicons name={sent ? 'time-outline' : 'checkmark-circle-outline'} size={16} color={color} />
        <T style={{ fontFamily: 'Poppins_500Medium', fontSize: 14, color }}>{sent ? 'Request Sent' : 'Collaborated'}</T>
      </Pressable>
    );
  }
  return (
    <Pressable onPress={onPress} style={{ ...box, backgroundColor: PINK, boxShadow: '0px 4px 6px rgba(237,42,145,0.35)' }}>
      <Image source={PA.send} resizeMode="stretch" style={{ width: 14, height: 14 }} />
      <T style={{ fontFamily: 'Poppins_500Medium', fontSize: 14, color: '#ffffff' }}>Send Request</T>
    </Pressable>
  );
}

function BrandCollabCard({ post, onAction, collab, isOwn }: { post: PostCard; onAction: SectionProps['onAction']; collab?: PostCollabState; isOwn: boolean }) {
  const actions = usePostActions();
  const isNew = post.createdMs > 0 && Date.now() - post.createdMs < DAY_MS;
  // Without the "New" badge the posted time takes its place.
  const timeLeft = isNew ? 152 : 99;
  return (
    <>
      {/* Card Background */}
      <View style={{ ...FILL, borderRadius: 24, overflow: 'hidden' }}>
        <LinearGradient colors={['#222226', '#151517']} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={FILL} />
        {/* Card Top Glow */}
        <LinearGradient colors={['rgba(237,42,145,0.14)', 'rgba(237,42,145,0)']} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, width: CARD_W, height: 150 }} />
      </View>
      {/* Tag */}
      <View style={{ position: 'absolute', left: 0, top: 0, width: 110, height: 36, backgroundColor: PINK, borderTopLeftRadius: 24, borderBottomRightRadius: 24, alignItems: 'center', justifyContent: 'center' }}>
        <T numberOfLines={1} style={{ fontFamily: 'Poppins_400Regular', fontSize: 12, lineHeight: 14, letterSpacing: -0.5, color: '#ffffff', width: 91, textAlign: 'center' }}>
          {TAG_BY_ROLE[post.role] ?? 'Collab'}
        </T>
      </View>
      {/* Bookmark */}
      <Pressable onPress={() => actions.toggleSave(post)} hitSlop={8} style={{ position: 'absolute', left: 252.98, top: 18.07, width: 36.05, height: 36.05 }}>
        <Image source={IMG.bookmark} resizeMode="stretch" style={FILL} />
        {actions.isSaved(post.id) && (
          <View pointerEvents="none" style={{ ...FILL, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="bookmark" size={16} color="#ffffff" />
          </View>
        )}
      </Pressable>
      {/* Avatar */}
      <View style={{ position: 'absolute', left: 18, top: 56, width: 72, height: 72 }}>
        <Image source={IMG.avatarRing} resizeMode="stretch" style={FILL} />
      </View>
      <View style={{ position: 'absolute', left: 24, top: 62, width: 60, height: 60 }}>
        <Image source={IMG.avatarBg} resizeMode="stretch" style={FILL} />
      </View>
      <View style={{ position: 'absolute', left: 26, top: 64 }}>
        <Avatar uri={post.avatarUri} size={56} />
      </View>
      {post.isVerified && (
        <View style={{ position: 'absolute', left: 66, top: 104, width: 22, height: 22, borderRadius: 11, backgroundColor: PINK, borderWidth: 2, borderColor: '#1b1b1e', alignItems: 'center', justifyContent: 'center' }}>
          <T style={{ fontFamily: 'Poppins_700Bold', fontSize: 11, lineHeight: 14, color: '#ffffff' }}>✓</T>
        </View>
      )}
      {/* Badge / New */}
      {isNew && (
        <View style={{ position: 'absolute', left: 99, top: 56, width: 43, height: 22, borderRadius: 99, backgroundColor: PINK, borderWidth: 1, borderColor: '#ff7ab8', alignItems: 'center', justifyContent: 'center', boxShadow: `0px 0px 8.5px ${PINK}` }}>
          <T style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 12, color: '#ffffff' }}>New</T>
        </View>
      )}
      {/* Posted Time */}
      {!!post.time && (
        <View style={{ position: 'absolute', left: timeLeft, top: 59, height: 16, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Image source={IMG.clock} resizeMode="stretch" style={{ width: 10, height: 10 }} />
          <T style={{ fontFamily: 'Inter_500Medium', fontSize: 10, color: '#9e9ea8' }}>Posted {post.time}</T>
        </View>
      )}
      {/* Name */}
      <T numberOfLines={1} style={{ position: 'absolute', left: 99, top: 80, width: 195, fontFamily: 'Poppins_500Medium', fontSize: 20, lineHeight: 26, letterSpacing: -0.5, color: '#ffffff' }}>
        {post.name}
      </T>
      {/* Role Chip + collab rating */}
      <View style={{ position: 'absolute', left: 99, top: 108, width: 195, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {!!post.subtitle && (
          <View style={{ flexShrink: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' }}>
            <T numberOfLines={1} style={{ fontFamily: 'Poppins_400Regular', fontSize: 11, lineHeight: 14, letterSpacing: -0.5, color: '#d0d0d6' }}>{post.subtitle}</T>
          </View>
        )}
        <RatingPill summary={post.rating} size={11} />
      </View>
      {/* Budget Box */}
      <View style={{ position: 'absolute', left: 18, top: 142, width: 272, height: 38, borderRadius: 8, backgroundColor: '#131315', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 }}>
        <T numberOfLines={1} style={{ fontFamily: 'Poppins_500Medium', fontSize: 14, lineHeight: 18, letterSpacing: -0.5, color: '#ff4da6' }}>{budgetText(post)}</T>
      </View>
      {/* CTA / See Portfolio */}
      <Pressable onPress={() => onAction('See Portfolio', creatorRoute(post.ownerId))} style={{ position: 'absolute', left: 18, top: 194, width: 272, height: 40, borderRadius: 99, alignItems: 'center', justifyContent: 'center', boxShadow: '0px 6px 9px rgba(237,42,145,0.5)' }}>
        <LinearGradient colors={['#ff4fa8', PINK, '#c41578']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={[FILL, { borderRadius: 99 }]} />
        <View pointerEvents="none" style={[FILL, { borderRadius: 99, boxShadow: 'inset 0px 1px 0px 0px rgba(255,255,255,0.35)' }]} />
        <T style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 14, color: '#ffffff' }}>See Portfolio</T>
      </Pressable>
      {/* Description (takes the countdown's space) */}
      <View style={{ position: 'absolute', left: 18, top: 246, width: 272, height: 146, justifyContent: 'center' }}>
        {!!post.desc && (
          <T numberOfLines={6} style={{ fontFamily: 'Poppins_300Light', fontSize: 12, lineHeight: 18, color: '#b4b4bc', textAlign: 'center' }}>{post.desc}</T>
        )}
      </View>
      {/* Actions Row: Chat / Call / Share once the owner accepts my request (and on my own posts) */}
      {collab === 'accepted' || isOwn ? (
        <View style={{ position: 'absolute', left: 66, top: 402, width: 176, height: 46 }}>
          <ActionButton icon={IMG.chat} label="Chat" left={0} labelLeft={5.5} onPress={() => actions.chat(post)} />
          <View style={{ position: 'absolute', left: 52, top: 6, width: 1, height: 20, backgroundColor: 'rgba(255,255,255,0.12)' }} />
          <ActionButton icon={IMG.call} label="Call" left={72} labelLeft={80} onPress={() => actions.call(post)} />
          <View style={{ position: 'absolute', left: 124, top: 6, width: 1, height: 20, backgroundColor: 'rgba(255,255,255,0.12)' }} />
          <ActionButton icon={IMG.share} label="Share" left={144} labelLeft={147.5} onPress={() => actions.share(post)} />
        </View>
      ) : (
        <RequestButton state={collab} onPress={() => onAction('Send Request', postRoute(post.id))} />
      )}
    </>
  );
}

// ── tabs (Figma "Group 1707490364"): orange line with a bump under the active tab ──

type TabKey = 'latest' | 'verified';
const TABS: { key: TabKey; label: string; left: number; width: number }[] = [
  { key: 'latest', label: 'Latest Posts', left: 60, width: 98 },
  { key: 'verified', label: 'Verified Posts', left: 262, width: 112 },
];
const BUMP_W = 185;
// Bump centred under the label, kept on screen.
const bumpLeft = (i: number) => Math.max(0, Math.min(440 - BUMP_W, TABS[i].left + TABS[i].width / 2 - BUMP_W / 2));
const TAB_EASE = Easing.bezier(0.25, 0.1, 0.25, 1);

function FreelancerTabs({ active, onSelect, theme }: { active: number; onSelect: (i: number) => void; theme: PostsTheme }) {
  const th = POSTS_THEMES[theme];
  const x = useSharedValue(bumpLeft(active));
  useEffect(() => {
    x.value = withTiming(bumpLeft(active), { duration: 350, easing: TAB_EASE });
  }, [active, x]);
  const glow = useAnimatedStyle(() => ({ left: x.value + 24.5 }));
  const lineLeft = useAnimatedStyle(() => ({ width: x.value }));
  const bump = useAnimatedStyle(() => ({ left: x.value }));
  const lineRight = useAnimatedStyle(() => ({ left: x.value + BUMP_W, width: Math.max(0, 440 - x.value - BUMP_W) }));
  const lineGrad = <LinearGradient colors={th.line as any} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={FILL} />;
  return (
    <View style={{ position: 'absolute', height: 46, left: 0, top: 0, width: 440 }}>
      {/* Ellipse 10119: glow behind the active tab, breathing 1 → 0.5 every 1.5s */}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', height: 20.19, top: 0, width: 141 }, glow]}>
        <MotionView id="13431:47639" style={{ position: 'absolute', top: '-396.2%', right: '-56.74%', bottom: '-396.2%', left: '-56.74%' }}>
          <Image source={PA.tabGlow} resizeMode="stretch" style={{ width: '100%', height: '100%' }} />
        </MotionView>
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', height: 1, left: 0, top: 45.43 }, lineLeft]}>{lineGrad}</Animated.View>
      <Animated.View style={[{ position: 'absolute', height: 44.99, top: 1, width: BUMP_W }, bump]}>
        <Image source={PA.tabBumpFill} resizeMode="stretch" style={FILL} />
        <View style={{ position: 'absolute', top: '-1.11%', right: 0, bottom: '-1.11%', left: 0 }}>
          <Image source={PA.tabBump} resizeMode="stretch" style={{ width: '100%', height: '100%', tintColor: th.tint }} />
        </View>
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', height: 1, top: 45.43 }, lineRight]}>{lineGrad}</Animated.View>
      {TABS.map((t, i) => (
        <T key={t.key} style={{ position: 'absolute', left: t.left, top: 14, fontSize: 16, color: '#ffffff', fontFamily: i === active ? 'Poppins_500Medium' : 'Poppins_400Regular', opacity: i === active ? 1 : 0.6 }}>
          {t.label}
        </T>
      ))}
      {TABS.map((t, i) => (
        <Pressable key={t.key} onPress={() => onSelect(i)} style={{ position: 'absolute', top: 0, height: 46, left: t.left - 15, width: t.width + 30 }} />
      ))}
    </View>
  );
}

// ── section ───────────────────────────────────────────────────────────────────

export default function FreelancerPostsSection({ onAction, top = 0, ownerRole, theme = 'freelancer' }: SectionProps & { top?: number; ownerRole?: string; theme?: PostsTheme }) {
  const th = POSTS_THEMES[theme];
  const [tab, setTab] = useState(0);
  const key = TABS[tab].key;
  const { posts, loading: allLoading } = usePublicPosts(ownerRole);
  // Verified tab: posts by Instagram-verified members, fetched from the feed once the tab is opened.
  const [verifiedOpened, setVerifiedOpened] = useState(false);
  useEffect(() => { if (key === 'verified') setVerifiedOpened(true); }, [key]);
  const ver = usePublicPosts(ownerRole, true, verifiedOpened);

  const shown = key === 'verified' ? ver.posts : posts;
  const loading = key === 'verified' ? ver.loading : allLoading;
  const { userId } = useAuth();
  const collabs = useMyCollabStates();
  const pos = useSharedValue(0);
  const glowStyle = useActiveGlowStyle(pos, GEO);

  return (
    <PostActionsProvider theme={theme}>
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, top, width: 440, height: 611 }}>
      <FreelancerTabs active={tab} onSelect={setTab} theme={theme} />
      <PostsCarousel
        key={TABS[tab].key}
        pos={pos}
        posts={shown}
        loading={loading}
        onAction={onAction}
        geo={GEO}
        top={CARDS_TOP}
        accent={PINK}
        emptyTitle={TABS[tab].key === 'verified' ? 'No verified posts yet' : 'No posts yet'}
        renderCard={(post) => <BrandCollabCard post={post} onAction={onAction} collab={collabs.get(post.id)} isOwn={!!userId && post.ownerId === userId} />}
      />
      {/* Active Card Glow: Figma's multicolour conic gradient spinning once every 3s, masked to the card rim */}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: CARD_LEFT - 3, top: CARDS_TOP - 3, width: CARD_W + 6, height: CARD_H + 6 }, glowStyle]}>
      <MaskedView
        pointerEvents="none"
        style={{ position: 'absolute', left: 0, top: 0, width: CARD_W + 6, height: CARD_H + 6, opacity: 0.8 }}
        maskElement={<View style={{ width: CARD_W + 6, height: CARD_H + 6, borderRadius: 27, borderWidth: 5, borderColor: 'rgba(255,255,255,0.45)' }} />}
      >
        <MotionView id="13125:17400" style={{ position: 'absolute', left: -143, top: -62.5, width: 600, height: 600 }}>
          <Image source={PA.conicGlow} resizeMode="stretch" style={FILL} />
        </MotionView>
      </MaskedView>
      <MaskedView
        pointerEvents="none"
        style={{ position: 'absolute', left: 2, top: 2, width: CARD_W + 2, height: CARD_H + 2 }}
        // a drawn ring, not an image: Android captures the mask at layout, before an image has loaded
        maskElement={<View style={{ width: CARD_W + 2, height: CARD_H + 2, borderRadius: 25, borderWidth: 2, borderColor: '#ffffff' }} />}
      >
        <MotionView id="13125:17400" style={{ position: 'absolute', left: -145, top: -64.5, width: 600, height: 600 }}>
          <Image source={PA.conicGlow} resizeMode="stretch" style={FILL} />
        </MotionView>
      </MaskedView>
      </Animated.View>
      {/* Buttom: "Explore now" with a pulsing glow and a light running along its border */}
      <Pressable onPress={() => onAction('Explore now', '/(tabs)/explore')} style={{ position: 'absolute', left: 108, top: 569, width: 224, height: 42, borderRadius: 29, alignItems: 'center', justifyContent: 'center', boxShadow: `0px 8px 30px ${th.shadow}` }}>
        {/* Shadow radius pulses 30 → 46 → 30 every 1.8s */}
        <MotionView id="13431:47626" pointerEvents="none" style={[FILL, { borderRadius: 29, boxShadow: `0px 10px 46px ${th.shadow}` }]} />
        <LinearGradient colors={th.button as any} locations={th.buttonLocations as any} start={{ x: 0.35, y: 0 }} end={{ x: 0.65, y: 1 }} style={[FILL, { borderRadius: 29 }]} />
        <T style={{ fontFamily: 'Poppins_500Medium', fontSize: 18, lineHeight: 23.4, color: '#ffffff' }}>Explore now</T>
        <MaskedView
          pointerEvents="none"
          style={{ position: 'absolute', left: 0, top: 0, width: 224, height: 42 }}
          maskElement={<View style={{ width: 224, height: 42, borderRadius: 29, borderWidth: 2, borderColor: '#ffffff' }} />}
        >
          <MotionView id="13431:47634" style={{ position: 'absolute', left: -150, top: -23, width: 140, height: 88 }}>
            <Image source={IMG.buttonLight} resizeMode="stretch" style={FILL} />
          </MotionView>
        </MaskedView>
      </Pressable>
    </View>
    </PostActionsProvider>
  );
}

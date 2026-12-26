// Creator and Freelancer hero banners as pre-rendered videos (Creator: 8s clips at 1600x800; Freelancer: 6s at 1200x600).
// They replace the layer-by-layer keyframe animations, which were too heavy for the hero. Both carousels share
// the Creator slide timing (the Freelancer Figma timeline differs slightly, but the videos carry their own motion).
// The carousel slide and dots still run on the page clock (motionData '13125:17775' / '13125:18016');
// each video starts the moment its banner arrives, matching where the old entrance animations began.
//
// Only TWO players exist: the banner on screen plays, the next banner's player sits paused on its first
// frame (preloaded, so the slide-in shows real content). Four 1600x800 players at once exceed the
// hardware decoder budget of low-end phones (Galaxy A06: 4,177,920 px vs 4 x 1,280,000) and stutter.
//
// Swipe: BannerSwipeClock gives the banner track + dots their own copy of the page clock. While a
// finger drags, that copy is held at the point of the slide transition matching the drag, so the
// banners follow the finger with the exact Figma slide motion; on release it finishes (or springs
// back) and the auto-advance carries on from the new banner. The rest of the page is unaffected.
import { LinearGradient } from 'expo-linear-gradient';
import { useVideoPlayer, VideoPlayer, VideoView } from 'expo-video';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, SharedValue, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { ClockContext, sampleTrack } from './keyframes';
import { useSectionActive } from './motion';
import { MOTION, MOTION_DURATION } from './motionData';
import { T, type SectionProps, type WelcomeRoute } from './primitives';
import { repairVideoCacheOnce } from '../../services/videoCacheRepair';

const S3 = 'https://digitag-media.s3.ap-south-1.amazonaws.com/';
const S3_WEB = 'https://digitag-web-media.s3.ap-south-1.amazonaws.com/';

// `tag`: a small static label drawn over the video at a fixed spot (banner design coords, 400x200).
type BannerVideo = { uri: string; route?: WelcomeRoute; tag?: { text: string; left: number; top: number } };

/** Banner order = carousel order. `route` is where the banner's CTA button goes (undefined = default CTA action). */
export const CREATOR_BANNER_VIDEOS: BannerVideo[] = [
  { uri: S3 + 'Slide1+Create+Connect+Collaborate.mp4' },
  // The profile card in this video ("Riya Sharma · 48K", verified) is a made-up example: label it so.
  { uri: S3 + 'Slide2+Creator+Journey.mp4', route: '/(tabs)/profile', tag: { text: 'EXAMPLE', left: 288, top: 64 } },
  // Made-up brands and amounts ("Glowly Skincare · ₹25K", "3 NEW") in this video.
  { uri: S3 + 'Slide3+Verified+Brands.mp4', route: '/brand-posts', tag: { text: 'EXAMPLE', left: 217, top: 184 } },
  // "Digitag Pay" and "₹1.7L open this week" in this video are illustrations.
  { uri: S3 + 'Slide4+Content+to+Opportunities.mp4', route: '/brand-posts', tag: { text: 'EXAMPLE', left: 217, top: 184 } },
];

/** Freelancer hero (Figma 13239:11881) as videos: 6s clips, 1200x600 (the 400x200 banner at 3x). */
export const FREELANCER_BANNER_VIDEOS: BannerVideo[] = [
  { uri: S3_WEB + 'Banner+1+-+Why+get+verified.mp4', route: '/(tabs)/profile' },
  { uri: S3_WEB + 'Banner+2+-+Get+verified+Get+noticed.mp4', route: '/(tabs)/profile' },
  { uri: S3_WEB + 'Banner+3+-+Find+Collaborate+Create.mp4', route: '/create-post' },
  { uri: S3_WEB + 'Banner+4+-+Work+without+boundaries.mp4', route: '/brand-posts' },
];

/** Brand hero (Figma 13506:19692) as videos; CTA routes match the old layered Brand banners. */
export const BRAND_BANNER_VIDEOS: BannerVideo[] = [
  { uri: S3_WEB + 'Banner1_Finish_brand_profile.mp4', route: '/Brands-completeprofile' },
  { uri: S3_WEB + 'Banner2_Meet_creators+(1)+(1).mp4', route: '/All-creators' },
  { uri: S3_WEB + 'Banner3_Brief_to_live.mp4', route: '/Brand-Create-Campaign' },
  { uri: S3_WEB + 'Banner4_Track_campaigns.mp4', route: '/analytics-brand' },
];
const N = 4; // banners per carousel; must stay even: banner i always uses player i % 2

// Each banner holds the carousel for 4.5s (4.05s still + 0.45s slide), 4 banners = the 18s page clock.
const SLIDE_MS = 4500;
const SLIDE_STEP = 412; // banner width 400 + 12 gap
// Banner 1 is off screen from 4.5s until the loop's last slide-in at 17.55s. Meanwhile it moves to the
// slot after banner 4, so the carousel slides into it and then snaps back to x=0 in the same frame.
const WRAP_AT_MS = 9000;
// The CTA pill in the banner art is not tappable: hero banners only swipe (no buttons).

// Shown behind each banner until its video's first frame is ready.
const CREATOR_BG = ['#4a0830', '#7a0f4e'] as const;
const FREELANCER_BG = ['#3a1507', '#8a3411'] as const;
const BRAND_BG = ['#071a33', '#0f3a6e'] as const;

// ── Swipe ──
const TRANS_MS = 450; // each slide transition: the last 450ms of a banner's 4.5s
const TRACK_TX = MOTION['13125:17775'].p.tx!;
const D = MOTION_DURATION;
const DESIGN_WIDTH = 440;
// Drag past this share of a banner (or flick) to change banner; otherwise it springs back.
const COMMIT_PROGRESS = 0.3;
const FLICK_VELOCITY = 500; // design units / s

function wrapTime(t: number) {
  'worklet';
  return ((t % D) + D) % D;
}

/** Ms into a slide transition at which the track has covered `p` (0..1) of one banner step. */
function transitionTimeFor(p: number) {
  'worklet';
  // First transition (4050→4500ms) moves the track 0 → -412; every transition has the same curve.
  const start = SLIDE_MS - TRANS_MS;
  let lo = 0;
  let hi = TRANS_MS;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    if (-sampleTrack(TRACK_TX, start + mid) / SLIDE_STEP < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

type Swipe = { dragging: SharedValue<boolean>; peekPrev: SharedValue<boolean>; gesture: ReturnType<typeof Gesture.Pan> };
const SwipeContext = createContext<Swipe | null>(null);

/** Wraps the creator banner track and its dots: their own clock, which swipes can move. */
export function BannerSwipeClock({ children }: { children: React.ReactNode }) {
  const page = useContext(ClockContext);
  const { width } = useWindowDimensions();
  const scale = width / DESIGN_WIDTH;

  const offset = useSharedValue(0); // banner clock = page clock + offset
  const held = useSharedValue(0); // banner time while dragging (not wrapped)
  const dragging = useSharedValue(false);
  const peekPrev = useSharedValue(false);
  const base = useSharedValue(0); // banner index when the drag started
  const startTime = useSharedValue(0);

  const clock = useDerivedValue(() => (dragging.value ? wrapTime(held.value) : wrapTime((page ? page.value : 0) + offset.value)));

  const resumeAt = (t: number) => {
    'worklet';
    offset.value = wrapTime(t) - (page ? page.value : 0);
    dragging.value = false;
    peekPrev.value = false;
  };

  const gesture = Gesture.Pan()
    .activeOffsetX([-12, 12])
    .failOffsetY([-12, 12])
    .onStart(() => {
      const t = clock.value;
      cancelAnimation(held);
      startTime.value = t;
      // Mid-transition counts as whichever banner is closer.
      base.value = Math.floor((t + TRANS_MS / 2) / SLIDE_MS) % N;
      held.value = t;
      dragging.value = true;
    })
    .onUpdate((e) => {
      const k = base.value;
      const p = Math.max(-1, Math.min(1, -e.translationX / scale / SLIDE_STEP));
      if (p >= 0) {
        peekPrev.value = false;
        held.value = (k + 1) * SLIDE_MS - TRANS_MS + transitionTimeFor(p);
      } else {
        peekPrev.value = true;
        held.value = k * SLIDE_MS - TRANS_MS + transitionTimeFor(1 + p);
      }
    })
    .onEnd((e) => {
      const k = base.value;
      const p = Math.max(-1, Math.min(1, -e.translationX / scale / SLIDE_STEP));
      const v = -e.velocityX / scale;
      const flick = Math.abs(v) > FLICK_VELOCITY && Math.sign(v) === Math.sign(p) && Math.abs(p) > 0.05;
      const commit = Math.abs(p) > COMMIT_PROGRESS || flick;
      const forward = p >= 0;
      const winStart = forward ? (k + 1) * SLIDE_MS - TRANS_MS : k * SLIDE_MS - TRANS_MS;
      // Where the track rests after release, in the drag's (unwrapped) time.
      const target = commit === forward ? winStart + TRANS_MS : winStart;
      const remaining = commit ? 1 - Math.abs(p) : Math.abs(p);
      // Back to where it was if the drag started while banner k was resting, else the start of banner k.
      const s = startTime.value;
      const restore = Math.floor(s / SLIDE_MS) % N === k && s % SLIDE_MS < SLIDE_MS - TRANS_MS ? s : k * SLIDE_MS;
      const after = !commit ? restore : forward ? (k + 1) * SLIDE_MS : (k - 1) * SLIDE_MS;
      held.value = withTiming(target, { duration: Math.max(120, remaining * TRANS_MS) }, (finished) => {
        if (finished) resumeAt(after);
      });
    });

  return (
    <SwipeContext.Provider value={{ dragging, peekPrev, gesture }}>
      <ClockContext.Provider value={clock as SharedValue<number>}>{children}</ClockContext.Provider>
    </SwipeContext.Provider>
  );
}

/** The area that takes the swipe (the banner viewport). Must sit inside BannerSwipeClock. */
export function BannerSwipeArea({ children }: { children: React.ReactElement }) {
  const swipe = useContext(SwipeContext);
  if (!swipe) return children;
  return <GestureDetector gesture={swipe.gesture}>{children}</GestureDetector>;
}

function useBannerPlayer(first: { uri: string; useCaching: boolean }) {
  return useVideoPlayer(first, (p) => {
    p.muted = true;
    p.loop = false;
    p.audioMixingMode = 'mixWithOthers';
  });
}

/** Banner background (shown until a video's first frame is ready); the video itself is a PlayerLayer. */
function Banner({ index, bg }: { index: number; bg: readonly [string, string] }) {
  const wrap = useWrap(index);
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: index * SLIDE_STEP, top: 0, width: 400, height: 200, overflow: 'hidden', borderRadius: 24 }, wrap]}>
      <LinearGradient pointerEvents="none" colors={bg} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
    </Animated.View>
  );
}

/** Banner 0 also sits after the last banner once the track wraps around. */
function useWrap(index: number) {
  const clock = useContext(ClockContext);
  return useAnimatedStyle(() => {
    if (index !== 0 || !clock) return { transform: [{ translateX: 0 }] };
    return { transform: [{ translateX: clock.value >= WRAP_AT_MS ? N * SLIDE_STEP : 0 }] };
  }, [clock, index]);
}

/**
 * One VideoView per player, mounted for the carousel's whole lifetime and only MOVED to the banner
 * its player holds. Mounting / unmounting VideoViews on every slide (4x per loop) while the player
 * swaps items crashed iOS: AVKit's AVPlayerController was torn down while its background
 * asset-track lookup was still running (NSKVODeallocate in AVPlayerController dealloc → SIGABRT).
 */
function PlayerLayer({ index, player }: { index: number; player: VideoPlayer }) {
  const wrap = useWrap(index);
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: index * SLIDE_STEP, top: 0, width: 400, height: 200, overflow: 'hidden', borderRadius: 24 }, wrap]}>
      <VideoView
        player={player}
        nativeControls={false}
        contentFit="cover"
        // textureView: the banner moves inside a translated, rounded, clipped track; SurfaceView can't follow that on Android.
        surfaceType="textureView"
        pointerEvents="none"
        style={{ position: 'absolute', left: 0, top: 0, width: 400, height: 200 }}
      />
    </Animated.View>
  );
}

/** A small, quiet label over one banner's video (above the player layers, moving with the track). */
function BannerTag({ index, tag }: { index: number; tag: NonNullable<BannerVideo['tag']> }) {
  const wrap = useWrap(index);
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', left: index * SLIDE_STEP + tag.left, top: tag.top, height: 10, justifyContent: 'center' }, wrap]}
    >
      {/* Deliberately quiet: readable if you look, never competing with the banner. */}
      <T style={{ color: 'rgba(255,255,255,0.42)', fontSize: 6.5, lineHeight: 9, letterSpacing: 0.7, fontFamily: 'Poppins_500Medium' }}>{tag.text}</T>
    </Animated.View>
  );
}

/** Creator hero: the four banners laid out on the carousel track (inside the MotionView that slides it). */
export function CreatorBannerVideos({ onAction }: SectionProps) {
  return <BannerVideos onAction={onAction} videos={CREATOR_BANNER_VIDEOS} bg={CREATOR_BG} />;
}

/** Freelancer hero: same carousel, timing and swipe as Creator, with the Freelancer videos. */
export function FreelancerBannerVideos({ onAction }: SectionProps) {
  return <BannerVideos onAction={onAction} videos={FREELANCER_BANNER_VIDEOS} bg={FREELANCER_BG} />;
}

/** Brand hero: same carousel, timing and swipe as Creator, with the Brand videos. */
export function BrandBannerVideos({ onAction }: SectionProps) {
  return <BannerVideos onAction={onAction} videos={BRAND_BANNER_VIDEOS} bg={BRAND_BG} />;
}

function BannerVideos({ onAction, videos, bg }: SectionProps & { videos: BannerVideo[]; bg: readonly [string, string] }) {
  // Drop broken cache entries (left by a download cut short) before the players open them.
  repairVideoCacheOnce();
  // Banners whose cached copy failed to play stream straight from S3 for the rest of the session.
  const uncached = useRef(new Set<number>());
  const source = (i: number) => ({ uri: videos[i].uri, useCaching: !uncached.current.has(i) });
  const a = useBannerPlayer(source(0));
  const b = useBannerPlayer(source(1));
  const players = [a, b];
  // Which banner each player currently holds.
  const loaded = useRef([0, 1]);

  const clock = useContext(ClockContext);
  // Paused while the page is in the background or the hero is scrolled off screen.
  const active = useSectionActive();
  const [slide, setSlide] = useState(0);
  const swipe = useContext(SwipeContext);
  // Dragging toward the previous banner: the spare player holds that one instead of the next.
  const [peekPrev, setPeekPrev] = useState(false);

  // Which banner the carousel is on; changes 4 times per 18s loop, so this costs nothing per frame.
  // Not while a finger is on the banners: the drag only settles on a banner when it is released.
  useAnimatedReaction(
    () => (swipe?.dragging.value ? -1 : clock ? Math.floor(clock.value / SLIDE_MS) % N : 0),
    (i, prev) => {
      if (i >= 0 && i !== prev) scheduleOnRN(setSlide, i);
    },
    [clock, swipe],
  );
  useAnimatedReaction(
    () => (swipe ? swipe.peekPrev.value : false),
    (v, prev) => {
      if (v !== prev) scheduleOnRN(setPeekPrev, v);
    },
    [swipe],
  );

  // A player that fails to load (e.g. a bad cached copy) retries its banner without the cache.
  const slideRef = useRef(0);
  const activeRef = useRef(active);
  slideRef.current = slide;
  activeRef.current = active;
  useEffect(() => {
    const subs = players.map((p, k) =>
      p.addListener('statusChange', ({ status }) => {
        if (status !== 'error') return;
        const banner = loaded.current[k];
        if (uncached.current.has(banner)) return; // already streaming: don't loop
        uncached.current.add(banner);
        p.replaceAsync(source(banner))
          .then(() => {
            if (banner === slideRef.current && activeRef.current) p.play();
          })
          .catch(() => {});
      }),
    );
    return () => subs.forEach((sub) => sub.remove());
    // players are stable for the component's lifetime
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // New banner: its player (preloaded, paused on frame 0) plays; the other one, whose banner just
  // left the screen, loads the next banner (the previous one while swiping back) and waits on its first frame.
  const lastSlide = useRef(0);
  useEffect(() => {
    const next = peekPrev ? (slide + N - 1) % N : (slide + 1) % N;
    const cur = players[slide % 2];
    const other = players[next % 2];
    const changed = slide !== lastSlide.current;
    lastSlide.current = slide;

    if (loaded.current[next % 2] !== next) {
      loaded.current[next % 2] = next;
      other.pause();
      other.replaceAsync(source(next)).catch(() => {});
    }
    if (loaded.current[slide % 2] !== slide) {
      // Only after a clock jump (e.g. resume): load it now and start from the top.
      loaded.current[slide % 2] = slide;
      cur.replaceAsync(source(slide)).catch(() => {});
    } else if (changed && cur.currentTime > 0.05) {
      cur.currentTime = 0; // normally already on frame 0 (preloaded), so no seek
    }
    if (active) cur.play();
    else cur.pause();
    // players are stable for the component's lifetime
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slide, active, peekPrev]);

  const next = peekPrev ? (slide + N - 1) % N : (slide + 1) % N;
  // Banner each player is showing: banner i always uses player i % 2 (N is even).
  const shownBy = [slide % 2 === 0 ? slide : next, slide % 2 === 1 ? slide : next];
  return (
    <>
      {videos.map((_, i) => (
        <Banner key={i} index={i} bg={bg} />
      ))}
      {players.map((p, k) => (
        <PlayerLayer key={k} index={shownBy[k]} player={p} />
      ))}
      {videos.map((v, i) => (v.tag ? <BannerTag key={`tag${i}`} index={i} tag={v.tag} /> : null))}
    </>
  );
}

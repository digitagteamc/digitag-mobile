// Creator: Figma "Home – Creator v3 (Illustrations)" (node 13125:16338), "Create Post" (13183:1928).
// Freelancer: Figma "Create Post Section" (frame 13431:48395): same layout, orange palette and freelancer copy.
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
// Motion: typing composer, plus spin, border light, shadow pulse (same timings for both roles).
import MaskedView from '@react-native-masked-view/masked-view';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useContext, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { A } from './assets';
import { ClockContext, MotionView, sampleTrack } from './keyframes';
import { useSectionIdle } from './motion';
import type { Track } from './motionData';
import { FILL, T, type SectionProps } from './primitives';

type Step = [string, boolean, number];

/**
 * Figma component sets "Composer / Typing" (Creator 13125:6281…) and "Composer / Typing (Freelancer)"
 * (13239:9614…): 27 variants chained by after-delay interactions. Same rhythm for both roles:
 * type the prompt (70ms per step), blink the cursor, delete it (35ms per step), pause.
 * [text, cursor visible, ms before the next step]
 */
function typingScript(steps: string[], full: string, erase: string[]): Step[] {
  return [
    ...steps.map((s): Step => [s, true, 70]),
    [full, true, 500],
    [full, false, 500],
    [full, true, 500],
    [full, false, 500],
    [full, true, 500],
    [full, false, 900],
    ...erase.map((s): Step => [s, true, 35]),
    ['', true, 600],
  ];
}

type CreatePostVariant = {
  accent: string;
  /** Post icon and button gradient [start, end]. */
  gradient: readonly [string, string];
  /** Post icon gradient stop of the end colour (Creator 0.71, Freelancer 0.714). */
  iconStop: number;
  chipBg: string;
  chipBorder: string;
  composerBorder: string;
  stepBg: string;
  shadow: string;
  iconShadow: string;
  sub: string;
  cardTitle: string;
  cardSub: string;
  hint: string;
  steps: [string, string, string];
  avatar: number;
  cardGlow: number;
  icons: { video: number; image: number; pen: number };
  light: number;
  typing: Step[];
};

const CREATOR: CreatePostVariant = {
  accent: '#ff2397',
  gradient: ['rgb(255, 92, 178)', 'rgb(255, 35, 151)'],
  iconStop: 0.71,
  chipBg: 'rgba(255,35,151,0.14)',
  chipBorder: 'rgba(255,35,151,0.55)',
  composerBorder: 'rgba(255,35,151,0.45)',
  stepBg: 'rgba(255,35,151,0.18)',
  shadow: 'rgba(255,35,151,0.45)',
  iconShadow: 'rgba(255,35,151,0.35)',
  sub: 'Post your requirement and get proposals from freelancers',
  cardTitle: 'Post a requirement',
  cardSub: 'Tell freelancers what you need & get proposals fast',
  hint: 'e.g. Reel editor for 4 travel vlogs, 30s each',
  steps: ['Post', 'Get proposals', 'Hire & pay safely'],
  avatar: A.imgAvatar10,
  cardGlow: A.imgCardGlow,
  icons: { video: A.imgIconVideo, image: A.imgIconImage, pen: A.imgIconPen },
  light: A.imgLight1,
  typing: typingScript(
    ['', 'Wh', 'What', 'What d', 'What do', 'What do yo', 'What do you', 'What do you ne', 'What do you need', 'What do you need h', 'What do you need hel', 'What do you need help', 'What do you need help wi', 'What do you need help with'],
    'What do you need help with?',
    ['What do you need help w', 'What do you need he', 'What do you nee', 'What do you', 'What do', 'Wha'],
  ),
};

const FREELANCER: CreatePostVariant = {
  accent: '#fc6626',
  gradient: ['rgb(253, 142, 94)', 'rgb(252, 102, 38)'],
  iconStop: 0.714,
  chipBg: 'rgba(252,102,38,0.14)',
  chipBorder: 'rgba(252,102,38,0.55)',
  composerBorder: 'rgba(252,102,38,0.45)',
  stepBg: 'rgba(252,102,38,0.18)',
  shadow: 'rgba(252,102,38,0.45)',
  iconShadow: 'rgba(252,102,38,0.35)',
  sub: 'Showcase your skills and get hired by top brands',
  cardTitle: 'Post your availability',
  cardSub: 'Tell brands what you do & get gig offers fast',
  hint: 'e.g. Reel editor, 3 yrs exp, open to gigs',
  steps: ['Post', 'Get offers', 'Work & get paid'],
  avatar: require('../../assets/welcome/freelancer/createpost/fcpAvatar.png'),
  cardGlow: require('../../assets/welcome/freelancer/createpost/fcpCardGlow.png'),
  icons: {
    video: require('../../assets/welcome/freelancer/createpost/fcpIconVideo.png'),
    image: require('../../assets/welcome/freelancer/createpost/fcpIconImage.png'),
    pen: require('../../assets/welcome/freelancer/createpost/fcpIconPen.png'),
  },
  light: require('../../assets/welcome/freelancer/createpost/fcpLight.png'),
  typing: typingScript(
    ['', 'Wh', 'What', 'What wo', 'What work', 'What work ar', 'What work are', 'What work are you', 'What work are you a', 'What work are you ava', 'What work are you availa', 'What work are you availabl', 'What work are you available', 'What work are you available for'],
    'What work are you available for?',
    ['What work are you available', 'What work are you avail', 'What work are you', 'What work are', 'What wor', 'What'],
  ),
};

export const CREATE_POST_VARIANTS = { creator: CREATOR, freelancer: FREELANCER } as const;

function ComposerTyping({ script, accent }: { script: Step[]; accent: string }) {
  const [step, setStep] = useState(0);
  const [text, cursor, delay] = script[step % script.length];
  // Every step is a React commit of the whole page, so typing rests while the section is off screen
  // (or another screen is on top), and while the page scrolls, then carries on from the same step.
  const active = useSectionIdle();
  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => setStep(s => (s + 1) % script.length), delay);
    return () => clearTimeout(timer);
  }, [step, delay, script.length, active]);
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 55, top: 8, flexDirection: "row" }}>
      <T numberOfLines={1} style={{ fontFamily: "Poppins_500Medium", color: "#f5f3ee", fontSize: 13 }}>
        {text}
      </T>
      {/* Cursor */}
      <View style={{ backgroundColor: accent, height: 15, marginTop: 2, marginLeft: 1, width: 1.5, opacity: cursor ? 1 : 0 }} />
    </View>
  );
}

// "Create Post Button" drop shadow breathes on a 2s loop (Figma 13147:6512), in step with the page clock.
const SHADOW_Y: Track = [[0, 900, 1800, 2000], [6, 10, 6, 6], [4, 4, 0, 0]];
const SHADOW_BLUR: Track = [[0, 900, 1800, 2000], [16, 32, 16, 16], [4, 4, 0, 0]];
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function CreatePostButton({ onPress, color, children }: { onPress: () => void; color: string; children: React.ReactNode }) {
  const clock = useContext(ClockContext);
  const shadow = useAnimatedStyle(() => {
    const t = (clock ? clock.value : 0) % 2000;
    return { boxShadow: `0px ${sampleTrack(SHADOW_Y, t)}px ${sampleTrack(SHADOW_BLUR, t)}px 0px ${color}` };
  }, [clock, color]);
  return (
    <AnimatedPressable onPress={onPress} style={[{ position: "absolute", borderWidth: 1, borderColor: "rgba(255,255,255,0.18)", gap: 8, height: 44, alignItems: "center", justifyContent: "center", left: 15, borderRadius: 14, top: 219, width: 368, flexDirection: "row" }, shadow]}>
      {children}
    </AnimatedPressable>
  );
}

// "Popular" chips: each opens Create Post already started for that kind of work. Creators post what
// they need (category = the freelancer type), freelancers post what they offer.
const CHIPS = [
  { label: 'Video edit', icon: 'video', category: 'Editor', need: 'Looking for a video editor for ', offer: 'Available for video editing. ' },
  { label: 'Thumbnail', icon: 'image', category: null, need: 'Looking for a thumbnail designer for ', offer: 'Available for thumbnail design. ' },
  { label: 'Script', icon: 'pen', category: 'Script Writers', need: 'Looking for a script writer for ', offer: 'Available for script writing. ' },
] as const;

function chipRoute(c: (typeof CHIPS)[number], variant: string) {
  const creator = variant !== 'freelancer';
  const params: Record<string, string> = { prefill: creator ? c.need : c.offer };
  if (creator && c.category) params.category = c.category;
  return { pathname: '/create-post', params };
}

function Chip({ icon, label, active, v, onPress }: { icon: number; label: string; active: boolean; v: CreatePostVariant; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ backgroundColor: active ? v.chipBg : "rgba(255,255,255,0.05)", borderWidth: 0.82, borderColor: active ? v.chipBorder : "rgba(255,255,255,0.08)", gap: 4.92, alignItems: "center", overflow: "hidden", paddingHorizontal: 9.84, paddingVertical: 5.74, borderRadius: 82, flexShrink: 0, flexDirection: "row" }}>
      <View style={{ flexShrink: 0, width: 11.48, height: 11.48 }}>
        <Image source={icon} resizeMode="stretch" style={FILL} />
      </View>
      <T style={{ fontFamily: "Poppins_500Medium", flexShrink: 0, color: active ? v.accent : "#c9cdd6", fontSize: 10 }}>
        {label}
      </T>
    </Pressable>
  );
}

function StepBadge({ n, v }: { n: number; v: CreatePostVariant }) {
  return (
    <View style={{ backgroundColor: v.stepBg, alignItems: "center", justifyContent: "center", overflow: "hidden", borderRadius: 8, flexShrink: 0, width: 16, height: 16, flexDirection: "row" }}>
      <T style={{ fontFamily: "Poppins_700Bold", flexShrink: 0, color: v.accent, fontSize: 8.5 }}>
        {String(n)}
      </T>
    </View>
  );
}

const STEP_LABEL = { fontFamily: "Poppins_500Medium", flexShrink: 0, fontSize: 10, color: "rgba(245,243,238,0.8)" } as const;
const STEP_ARROW = { fontFamily: "Poppins_500Medium", flexShrink: 0, color: "#8a90a0", fontSize: 10 } as const;

export default function CreatePostSection({ onAction, variant = 'creator' }: SectionProps & { variant?: keyof typeof CREATE_POST_VARIANTS }) {
  const v = CREATE_POST_VARIANTS[variant];
  return (
    <>
    <T style={{ position: "absolute", fontFamily: "Rubik_900Black", lineHeight: 26, left: 20, fontSize: 20, color: "#ffffff", top: 1418, textTransform: "uppercase", width: 1000 }}>
      {"Create Post"}
    </T>
    <T style={{ position: "absolute", fontFamily: "Poppins_400Regular", left: 20, color: "#8a90a0", fontSize: 12, top: 1448, width: 1000 }}>
      {v.sub}
    </T>
    <T onPress={() => onAction("My posts")} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 365, color: v.accent, fontSize: 12, top: 1422 }}>
      {"My posts"}
    </T>
    {/* Create Post Card */}
    <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.05)", borderWidth: 1, borderColor: "rgba(255,255,255,0.09)", height: 280, left: 20, overflow: "hidden", borderRadius: 26, top: 1478, width: 400 }}>
      {/* Card Glow */}
      <View pointerEvents="none" style={{ position: "absolute", left: 199, width: 320, height: 320, top: -161 }}>
        <Image source={v.cardGlow} resizeMode="stretch" style={FILL} />
      </View>
      {/* Category Chips */}
      <View style={{ position: "absolute", gap: 6.56, alignItems: "flex-start", left: 72, top: 141, flexDirection: "row" }}>
        {CHIPS.map((c) => (
          <Chip key={c.label} icon={v.icons[c.icon]} label={c.label} active={false} v={v} onPress={() => onAction(`Chip/${c.label}`, chipRoute(c, variant))} />
        ))}
      </View>
      {/* Post Icon */}
      <View style={{ position: "absolute", left: 15, overflow: "hidden", borderRadius: 14, boxShadow: `0px 4px 12px 0px ${v.iconShadow}`, width: 44, height: 44, top: 15 }}>
        <LinearGradient pointerEvents="none" colors={v.gradient} locations={[0, v.iconStop]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 14 }} />
        {/* Plus */}
        <View style={{ position: "absolute", left: 13, overflow: "hidden", width: 18, height: 18, top: 13 }}>
          <View style={{ position: "absolute", backgroundColor: "#ffffff", height: 18, left: 7.5, borderRadius: 1.5, top: 0, width: 3 }} />
          <View style={{ position: "absolute", backgroundColor: "#ffffff", height: 3, left: 0, borderRadius: 1.5, top: 7.5, width: 18 }} />
        </View>
      </View>
      <T style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 71, color: "#f5f3ee", fontSize: 15, top: 16, width: 1000 }}>
        {v.cardTitle}
      </T>
      <T style={{ position: "absolute", fontFamily: "Poppins_400Regular", left: 71, color: "#8a90a0", fontSize: 10.5, top: 38, width: 1000 }}>
        {v.cardSub}
      </T>
      <Pressable onPress={() => onAction("Composer")} style={{ position: "absolute", height: 56, left: 15, top: 75, width: 368 }}>
        {/* Composer */}
        <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.05)", borderWidth: 1, borderColor: v.composerBorder, borderStyle: "dashed", height: 56, left: 0, overflow: "hidden", borderRadius: 16, top: 0, width: 368 }}>
          {/* Avatar */}
          <View style={{ position: "absolute", left: 10, width: 34, height: 34, top: 10 }}>
            <Image source={v.avatar} resizeMode="stretch" style={FILL} />
          </View>
          <ComposerTyping key={variant} script={v.typing} accent={v.accent} />
          <T style={{ position: "absolute", fontFamily: "Poppins_400Regular", left: 55, color: "#8a90a0", fontSize: 10, top: 29, width: 1000 }}>
            {v.hint}
          </T>
        </View>
      </Pressable>
      {/* Narrow box: at width 1000 this label sat on top of the chips and swallowed most taps on them. */}
      <T style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 15, color: "#8a90a0", fontSize: 9, top: 148.06, letterSpacing: 1, width: 54 }} numberOfLines={1}>
        {"POPULAR"}
      </T>
      {/* How it works */}
      <View style={{ position: "absolute", gap: 6, alignItems: "center", left: 15, overflow: "hidden", top: 189, flexDirection: "row" }}>
        <StepBadge n={1} v={v} />
        <T style={STEP_LABEL}>{v.steps[0]}</T>
        <T style={STEP_ARROW}>{"→"}</T>
        <StepBadge n={2} v={v} />
        <T style={STEP_LABEL}>{v.steps[1]}</T>
        <T style={STEP_ARROW}>{"→"}</T>
        <StepBadge n={3} v={v} />
        <T style={STEP_LABEL}>{v.steps[2]}</T>
      </View>
      {/* Create Post Button */}
      <CreatePostButton onPress={() => onAction("Create Post Button")} color={v.shadow}>
        <LinearGradient pointerEvents="none" colors={v.gradient} locations={[0, 1]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 14 }} />
        <LinearGradient pointerEvents="none" colors={["rgba(255, 255, 255, 0.18)", "rgba(255, 255, 255, 0)"]} locations={[0, 0.5]} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 14 }} />
        {/* Plus (spins a quarter turn every 1.8s) */}
        <MotionView id="13125:16503" style={{ overflow: "hidden", flexShrink: 0, width: 12.6, height: 12.6 }}>
          <View style={{ position: "absolute", backgroundColor: "#ffffff", height: 12.6, left: 5.25, borderRadius: 1.05, top: 0, width: 2.1 }} />
          <View style={{ position: "absolute", backgroundColor: "#ffffff", height: 2.1, left: 0, borderRadius: 1.05, top: 5.25, width: 12.6 }} />
        </MotionView>
        <T style={{ fontFamily: "Poppins_600SemiBold", flexShrink: 0, fontSize: 14, color: "#ffffff" }}>
          {"Create post"}
        </T>
        {/* Border Light: sweeps along the button border, clipped by the Ring Mask */}
        <MaskedView
          pointerEvents="none"
          style={{ position: "absolute", height: 44, left: -1, top: -1, width: 368 }}
          // a drawn ring, not an image: Android captures the mask at layout, before an image has loaded
          maskElement={<View style={{ width: 368, height: 44, borderRadius: 14, borderWidth: 2, borderColor: "#ffffff" }} />}
        >
          <MotionView id="13125:16511" style={{ position: "absolute", height: 88, left: -150, top: -22, width: 140 }}>
            <Image source={v.light} resizeMode="stretch" style={FILL} />
          </MotionView>
        </MaskedView>
      </CreatePostButton>
    </View>
    </>
  );
}

// Creator: Figma "Home – Creator v3 (Illustrations)" (node 13125:16338), "Creator Spotlight Card v2".
// Freelancer: Figma "Freelancer Spotlight Card" (node 13431:47523): same layout, orange palette,
// and a shine that sweeps across the CTA every 1.5s (keyframes in motionDataFreelancer.ts).
// Live: the percent, ring, step bars, avatar and "Next:" line come from the signed-in user's own profile
// (useProfileCompletion); logged-out viewers and other roles see an invitation without a score.
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import Svg, { Circle } from 'react-native-svg';
import { useAuth } from '../../context/AuthContext';
import { useProfileCompletion } from './liveData';
import { A } from './assets';
import { MotionView } from './keyframes';
import { FILL, T, type SectionProps } from './primitives';

type SpotlightVariant = {
  /** Card top inside the content block (Creator page y 1035, Freelancer page y 1000). */
  top: number;
  bg: string;
  glow: number;
  ringTrack: number;
  ringProgress: number;
  avatar: number;
  arrow: number;
  accent: string;
  eyebrowColor: string;
  stepColor: string;
  ctaShadow: string;
  eyebrow: string;
  title: string;
  /** Figma layer ids of the two CTA shine strips, when they animate. */
  shine?: [string, string];
};

const CREATOR: SpotlightVariant = {
  top: 407,
  bg: '#12131b',
  glow: A.imgGlow12,
  ringTrack: A.imgRingTrack,
  ringProgress: A.imgRingProgress,
  avatar: A.imgAvatar12,
  arrow: A.imgFrame39,
  accent: '#ff2397',
  eyebrowColor: '#ff7ab6',
  stepColor: '#ff5cb2',
  ctaShadow: 'rgba(255,35,151,0.35)',
  eyebrow: 'CREATOR SPOTLIGHT',
  title: 'Get discovered by brands',
};

const FREELANCER: SpotlightVariant = {
  top: 372,
  bg: '#271706',
  glow: require('../../assets/welcome/freelancer/spotlight/fsGlow.png'),
  ringTrack: require('../../assets/welcome/freelancer/spotlight/fsRingTrack.png'),
  ringProgress: require('../../assets/welcome/freelancer/spotlight/fsRingProgress.png'),
  avatar: require('../../assets/welcome/freelancer/spotlight/fsAvatar.png'),
  arrow: require('../../assets/welcome/freelancer/spotlight/fsArrow.png'),
  accent: '#fc6626',
  eyebrowColor: '#fda37c',
  stepColor: '#fd8e5e',
  ctaShadow: 'rgba(252,102,38,0.35)',
  eyebrow: 'FREELANCER SPOTLIGHT',
  title: 'Get hired by brands',
  shine: ['13431:47545', '13431:47546'],
};

export const SPOTLIGHT_VARIANTS = { creator: CREATOR, freelancer: FREELANCER } as const;

const SHINE_GRADIENT = ['rgba(255,255,255,0)', 'rgba(255,255,255,0.75)', 'rgba(255,255,255,0)'] as const;

/** One CTA shine strip. Rotated wrapper, so the keyframe translation runs along the tilted strip. */
function Shine({ id, left, width, height, stripWidth, opacity }: { id?: string; left: number; width: number; height: number; stripWidth: number; opacity?: number }) {
  const strip = (
    <View pointerEvents="none" style={{ height: 72, width: stripWidth, opacity }}>
      <LinearGradient pointerEvents="none" colors={SHINE_GRADIENT} locations={[0, 0.5, 1]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={FILL} />
    </View>
  );
  return (
    <View pointerEvents="none" style={{ position: 'absolute', height, alignItems: 'center', justifyContent: 'center', left, top: -16.2, width, flexDirection: 'row' }}>
      <View style={{ flexGrow: 0, flexShrink: 0, transform: [{ matrix: [0.93, 0.37, 0, 0, -0.37, 0.93, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }] }}>
        {id ? <MotionView id={id} pointerEvents="none">{strip}</MotionView> : strip}
      </View>
    </View>
  );
}

export default function SpotlightCard({ onAction, variant = 'creator', top }: SectionProps & { variant?: keyof typeof SPOTLIGHT_VARIANTS; top?: number }) {
  // `top` overrides the variant's own position (used when the page's category section is the other role's).
  const v = top === undefined ? SPOTLIGHT_VARIANTS[variant] : { ...SPOTLIGHT_VARIANTS[variant], top };
  const { data: me } = useProfileCompletion();
  const { token, userRole } = useAuth();
  const tabRole = variant === 'freelancer' ? 'FREELANCER' : 'CREATOR';
  // Only score the card when it's the viewer's own role's tab.
  const mine = me && me.role === tabRole ? me : null;
  // Signed in as another role (e.g. a Brand, or a Creator on the Freelancer tab): there's no
  // profile of this role to complete, so the button browses this role's people instead.
  const otherRole = Boolean(token) && userRole !== tabRole;
  const plural = variant === 'freelancer' ? 'Freelancers' : 'Creators';
  const percent = mine?.percent ?? 0;
  const complete = Boolean(mine && !mine.next);
  const editRoute = variant === 'freelancer' ? '/signup/freelancer' : '/signup/creator';
  const subtitle = !mine
    ? `${variant === 'freelancer' ? 'Freelancers' : 'Creators'} with complete profiles get brand invites`
    : complete ? 'Your profile is complete. Brands can find you.' : 'Finish your profile to get brand invites';
  const nextLine = !mine ? 'Build your profile on Digitag' : complete ? 'All set: keep posting' : `Next: ${mine.next}`;
  const cta = otherRole ? `See ${plural.toLowerCase()}` : complete ? 'View profile' : 'Complete profile';
  // Guests (no token) get no route: the home's action handler sends them to sign up.
  const ctaRoute = otherRole
    ? { pathname: '/people-results', params: { title: plural, role: tabRole } }
    : !token ? undefined : complete ? '/(tabs)/profile' : editRoute;
  const filledSteps = Math.round((percent / 100) * 5);
  // Progress ring: r 33 on the 76pt ring, starting at 12 o'clock.
  const ringLength = 2 * Math.PI * 33;
  return (
    <>
    {/* Spotlight Card */}
    <View style={{ position: "absolute", backgroundColor: v.bg, borderWidth: 1, borderColor: "rgba(255,255,255,0.08)", height: 190, left: 20, overflow: "hidden", borderRadius: 24, top: v.top, width: 400 }}>
      {/* Glow */}
      <View pointerEvents="none" style={{ position: "absolute", height: 220, left: -81, top: -91, width: 240 }}>
        <Image source={v.glow} resizeMode="stretch" style={FILL} />
      </View>
      {/* Ring Track */}
      <View style={{ position: "absolute", left: 19, width: 76, height: 76, top: 19 }}>
        <Image source={v.ringTrack} resizeMode="stretch" style={FILL} />
      </View>
      {/* Ring Progress */}
      {mine && (
        <Svg width={76} height={76} viewBox="0 0 76 76" style={{ position: "absolute", left: 19, top: 19, transform: [{ rotate: '-90deg' }] }}>
          <Circle cx={38} cy={38} r={33} stroke={v.accent} strokeWidth={4} strokeLinecap="round" fill="none" strokeDasharray={`${(ringLength * percent) / 100} ${ringLength}`} />
        </Svg>
      )}
      {/* Avatar */}
      <View style={{ position: "absolute", left: 29, width: 56, height: 56, top: 29 }}>
        <Image source={mine?.photo ? { uri: mine.photo } : v.avatar} resizeMode={mine?.photo ? "cover" : "stretch"} style={[FILL, { borderRadius: 28 }]} />
      </View>
      {/* Percent Badge */}
      {mine && (
        <View style={{ position: "absolute", backgroundColor: v.accent, borderWidth: 2, borderColor: v.bg, alignItems: "flex-start", left: 39, overflow: "hidden", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 100, top: 85.5, flexDirection: "row" }}>
          <T style={{ fontFamily: "Poppins_700Bold", flexShrink: 0, fontSize: 10, color: "#ffffff" }}>
            {`${percent}%`}
          </T>
        </View>
      )}
      <T style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 113, color: v.eyebrowColor, fontSize: 9.5, top: 23, letterSpacing: 1.14, width: 1000 }}>
        {v.eyebrow}
      </T>
      <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", lineHeight: 22, left: 113, fontSize: 17, color: "#ffffff", top: 43, width: 266 }}>
        {v.title}
      </T>
      <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_400Regular", lineHeight: 16, left: 113, color: "#8a90a0", fontSize: 11.5, top: 69, width: 266 }}>
        {subtitle}
      </T>
      {/* Divider */}
      <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.07)", height: 1, left: 19, top: 117, width: 360 }} />
      {/* Steps */}
      <View style={{ position: "absolute", gap: 4, alignItems: "flex-start", left: 19, overflow: "hidden", top: 135, flexDirection: "row" }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <View key={i} style={i < filledSteps
            ? { backgroundColor: v.stepColor, height: 4, borderRadius: 2, flexShrink: 0, width: 18 }
            : { backgroundColor: "rgba(255,255,255,0.14)", height: 4, borderRadius: 2, flexShrink: 0, width: 10 }} />
        ))}
      </View>
      <T style={{ position: "absolute", fontFamily: "Poppins_500Medium", left: 19, color: "#e6e7eb", fontSize: 12, top: 145, width: 1000 }}>
        {nextLine}
      </T>
      {/* CTA */}
      <Pressable onPress={() => onAction("CTA", ctaRoute)} style={{ position: "absolute", backgroundColor: v.accent, gap: 6, height: 36, alignItems: "center", left: 226, overflow: "hidden", paddingLeft: 16, paddingRight: 14, borderRadius: 100, boxShadow: `0px 4px 12px 0px ${v.ctaShadow}`, top: 133, flexDirection: "row" }}>
        <T style={{ fontFamily: "Poppins_600SemiBold", flexShrink: 0, fontSize: 12, color: "#ffffff" }}>
          {cta}
        </T>
        {/* Arrow */}
        <View style={{ flexShrink: 0, width: 14, height: 14 }}>
          <Image source={v.arrow} resizeMode="stretch" style={FILL} />
        </View>
        <Shine id={v.shine?.[0]} left={-86.97} width={52.93} height={77.25} stripWidth={28} />
        <Shine id={v.shine?.[1]} left={-56.97} width={34.39} height={69.75} stripWidth={8} opacity={0.7} />
      </Pressable>
    </View>
    </>
  );
}

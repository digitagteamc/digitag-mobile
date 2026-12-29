// Creator: Figma "Home – Creator v3 (Illustrations)" (node 13125:16338), "Footer / Manifesto" (13147:6644).
// Freelancer: Figma "Footer / Manifesto" (frame 13431:48396): same layout, curves and motion, orange palette.
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
// Both roles share the Creator keyframes (13125:17626…17666): the Freelancer frame's timings are identical.
import MaskedView from '@react-native-masked-view/masked-view';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useContext } from 'react';
import { ImageSourcePropType, Platform, Pressable, View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import Animated, { useAnimatedProps } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { A } from './assets';
import { ClockContext, MotionText, MotionView } from './keyframes';
import { useSectionIdle } from './motion';
import { FILL, T, type SectionProps } from './primitives';

const AnimatedPath = Animated.createAnimatedComponent(Path);

// Each Curve Light is a lit segment travelling down its curve (Figma path trim). The
// opacity tracks give the timing: a 4.5s cycle per curve (in 0–0.54s, out 3.6–4.48s),
// curves staggered 1.5s apart. Segment length and linear travel are matched by eye.
const CURVE_CYCLE = 4500;
const CURVE_TRAVEL = 4480;
const CURVE_SEGMENT = 0.4; // lit length as a fraction of the curve

/**
 * The Curve Light image revealed through a moving stroke of its own path (paths and
 * lengths from the Curve Light SVGs, viewBox 109.151 x 548.401). Uses MaskedView:
 * an SVG <Mask> with an animated child is re-rasterised every frame and flickers.
 */
function TravellingCurveLight({ id, source, d, length, startMs, left, color }: { id: string; source: ImageSourcePropType; d: string; length: number; startMs: number; left: number; color: string }) {
  if (Platform.OS === 'android') return <StrokeCurveLight id={id} d={d} length={length} startMs={startMs} left={left} color={color} />;
  return <MaskedCurveLight id={id} source={source} d={d} length={length} startMs={startMs} left={left} />;
}

/** Shared travel: the lit segment's dash offset for the clock time. */
function useCurveDash(startMs: number, length: number) {
  const clock = useContext(ClockContext);
  const seg = length * CURVE_SEGMENT;
  const dash = useAnimatedProps(() => {
    const t = clock ? clock.value : 0;
    const local = (((t - startMs) % CURVE_CYCLE) + CURVE_CYCLE) % CURVE_CYCLE;
    const p = Math.min(local / CURVE_TRAVEL, 1);
    return { strokeDashoffset: seg - p * (length + seg) };
  }, [clock]);
  return { seg, dash };
}

/**
 * Android: the lit segment drawn as plain SVG strokes (a soft glow + a bright core). A MaskedView
 * here had to flip between software and hardware rendering around scrolling, and Android drew the
 * hardware snapshot blank, so the curves' side of the footer went empty while the page scrolled.
 */
function StrokeCurveLight({ id, d, length, startMs, left, color }: { id: string; d: string; length: number; startMs: number; left: number; color: string }) {
  const { seg, dash } = useCurveDash(startMs, length);
  const gid = `cl${id.replace(/[^0-9]/g, '')}`;
  return (
    <MotionView id={id} pointerEvents="none" style={{ position: "absolute", height: 530, left, top: -1, width: 90.75 }}>
      <View style={{ position: "absolute", top: "-1.74%", right: "-10.14%", bottom: "-1.74%", left: "-10.14%" }}>
        <Svg width="100%" height="100%" viewBox="0 0 109.151 548.401" preserveAspectRatio="none">
          <Defs>
            <SvgGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity={0.9} />
              <Stop offset="1" stopColor="#ffd2a8" stopOpacity={1} />
            </SvgGradient>
          </Defs>
          <AnimatedPath d={d} fill="none" stroke={color} strokeOpacity={0.22} strokeWidth={9} strokeLinecap="round" strokeDasharray={[seg, length + seg]} animatedProps={dash} />
          <AnimatedPath d={d} fill="none" stroke={color} strokeOpacity={0.45} strokeWidth={4} strokeLinecap="round" strokeDasharray={[seg, length + seg]} animatedProps={dash} />
          <AnimatedPath d={d} fill="none" stroke={`url(#${gid})`} strokeWidth={1.6} strokeLinecap="round" strokeDasharray={[seg, length + seg]} animatedProps={dash} />
        </Svg>
      </View>
    </MotionView>
  );
}

function MaskedCurveLight({ id, source, d, length, startMs, left }: { id: string; source: ImageSourcePropType; d: string; length: number; startMs: number; left: number }) {
  const clock = useContext(ClockContext);
  const seg = length * CURVE_SEGMENT;
  // Not while the page scrolls either: the clock holds still then, so the mask doesn't move and the
  // hardware mode's last snapshot of it looks the same, without a CPU redraw on every scroll frame.
  const active = useSectionIdle();
  const dash = useAnimatedProps(() => {
    const t = clock ? clock.value : 0;
    const local = (((t - startMs) % CURVE_CYCLE) + CURVE_CYCLE) % CURVE_CYCLE;
    const p = Math.min(local / CURVE_TRAVEL, 1);
    // segment start runs from just above the curve (-seg) to just past its end (length)
    return { strokeDashoffset: seg - p * (length + seg) };
  }, [clock]);
  return (
    <MotionView id={id} pointerEvents="none" style={{ position: "absolute", height: 530, left, top: -1, width: 90.75 }}>
      <MaskedView
        // The mask itself animates, which Android only redraws in software mode. In that mode the view also
        // invalidates itself on every draw, so it redraws (on the CPU) every frame even when nothing moves:
        // only use it while the footer is on screen.
        androidRenderingMode={active ? 'software' : 'hardware'}
        style={{ position: "absolute", top: "-1.74%", right: "-10.14%", bottom: "-1.74%", left: "-10.14%" }}
        maskElement={
          <Svg width="100%" height="100%" viewBox="0 0 109.151 548.401" preserveAspectRatio="none">
            {/* wide enough to keep the image's glow around the lit stroke */}
            <AnimatedPath d={d} fill="none" stroke="#ffffff" strokeWidth={18} strokeLinecap="round" strokeDasharray={[seg, length + seg]} animatedProps={dash} />
          </Svg>
        }
      >
        <Image source={source} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
      </MaskedView>
    </MotionView>
  );
}

// Curve paths are the same in both roles' Curve Light SVGs.
const CURVES = [
  { left: 304.25, startMs: 0, length: 612.65, motion: '13125:17628', d: 'M39.9504 9.20023C-30.0496 139.2 159.95 219.2 69.9504 319.2C-20.0496 419.2 -10.0496 479.2 99.9504 539.2' },
  { left: 349.25, startMs: 1500, length: 613.88, motion: '13125:17630', d: 'M39.9504 9.20025C-30.0496 144.2 159.95 224.2 69.9504 324.2C-20.0496 424.2 -10.0496 484.2 99.9504 539.2' },
  { left: 394.25, startMs: 3000, length: 615.21, motion: '13125:17632', d: 'M39.9503 9.20026C-30.0497 149.2 159.95 229.2 69.9503 329.2C-20.0497 429.2 -10.0497 489.2 99.9503 539.2' },
] as const;

type FooterVariant = {
  border: string;
  bg: readonly [string, string, string];
  shadow: string;
  eyebrow: string;
  heading: [string, string, string, string];
  headingColors: [string, string, string, string];
  subColor: string;
  divider: readonly [string, string, string];
  instagram: readonly [string, string];
  instagramShadow: string;
  chipBorder: string;
  chipBg: readonly [string, string];
  img: {
    topGlow: number; glowPink: number; glowViolet: number;
    curve: [number, number, number]; curveLight: [number, number, number];
    halo: number; orb: number; heart: number; heartOutline: number; sparkle: number;
    ellipse: number; instagram: number; light: number; whatsapp: number; online: number; call: number;
  };
};

const CREATOR: FooterVariant = {
  border: 'rgba(255,122,182,0.6)',
  bg: ['#1e0c22', '#1a0b1f', '#2a0f24'],
  shadow: 'rgba(255,35,151,0.18)',
  eyebrow: 'MADE IN BHARAT · FOR CREATORS',
  heading: ['BHARAT FIRST', 'COLLABORATION', 'NETWORK FOR', 'CREATORS'],
  headingColors: ['#ffffff', '#ff2397', '#ffffff', '#ff8cc8'],
  subColor: '#b4aac4',
  divider: ['rgba(255,35,151,0.9)', 'rgba(255,122,182,0.45)', 'rgba(255,122,182,0)'],
  instagram: ['#ff5cb2', '#ff2397'],
  instagramShadow: 'rgba(255,35,151,0.4)',
  chipBorder: 'rgba(255,122,182,0.55)',
  chipBg: ['rgba(255, 35, 151, 0.14)', 'rgba(255, 122, 182, 0.05)'],
  img: {
    topGlow: A.imgTopGlow, glowPink: A.imgGlowPink, glowViolet: A.imgGlowViolet,
    curve: [A.imgCurve, A.imgCurve1, A.imgCurve2], curveLight: [A.imgCurveLight, A.imgCurveLight1, A.imgCurveLight2],
    halo: A.imgHalo, orb: A.imgOrb1, heart: A.imgHeart, heartOutline: A.imgHeartOutline, sparkle: A.imgSparkle,
    ellipse: A.imgEllipse4, instagram: A.imgIcon2, light: A.imgLight5, whatsapp: A.imgIcon3, online: A.imgOnline, call: A.imgIcon4,
  },
};

const FREELANCER: FooterVariant = {
  border: 'rgba(253,163,124,0.6)',
  bg: ['#280c06', '#240b06', '#311408'],
  shadow: 'rgba(252,102,38,0.18)',
  eyebrow: 'MADE IN BHARAT · FOR FREELANCERS',
  heading: ['BHARAT FIRST', 'COLLABORATION', 'NETWORK FOR', 'FREELANCERS'],
  headingColors: ['#ffffff', '#fc6626', '#ffffff', '#ffffff'],
  subColor: '#eb9483',
  divider: ['rgba(252,102,38,0.9)', 'rgba(253,163,124,0.45)', 'rgba(253,163,124,0)'],
  instagram: ['#fd8e5e', '#fc6626'],
  instagramShadow: 'rgba(252,102,38,0.4)',
  chipBorder: 'rgba(253,163,124,0.55)',
  chipBg: ['rgba(252, 102, 38, 0.14)', 'rgba(253, 163, 124, 0.05)'],
  img: {
    topGlow: require('../../assets/welcome/freelancer/footer/ffTopGlow.png'),
    glowPink: require('../../assets/welcome/freelancer/footer/ffGlowPink.png'),
    glowViolet: require('../../assets/welcome/freelancer/footer/ffGlowViolet.png'),
    curve: [
      require('../../assets/welcome/freelancer/footer/ffCurve.png'),
      require('../../assets/welcome/freelancer/footer/ffCurve1.png'),
      require('../../assets/welcome/freelancer/footer/ffCurve2.png'),
    ],
    curveLight: [
      require('../../assets/welcome/freelancer/footer/ffCurveLight.png'),
      require('../../assets/welcome/freelancer/footer/ffCurveLight1.png'),
      require('../../assets/welcome/freelancer/footer/ffCurveLight2.png'),
    ],
    halo: require('../../assets/welcome/freelancer/footer/ffHalo.png'),
    orb: require('../../assets/welcome/freelancer/footer/ffOrb.png'),
    heart: require('../../assets/welcome/freelancer/footer/ffHeart.png'),
    heartOutline: require('../../assets/welcome/freelancer/footer/ffHeartOutline.png'),
    sparkle: require('../../assets/welcome/freelancer/footer/ffSparkle.png'),
    ellipse: require('../../assets/welcome/freelancer/footer/ffEllipse.png'),
    instagram: require('../../assets/welcome/freelancer/footer/ffIconInstagram.png'),
    light: require('../../assets/welcome/freelancer/footer/ffLight.png'),
    whatsapp: require('../../assets/welcome/freelancer/footer/ffIconWhatsapp.png'),
    online: require('../../assets/welcome/freelancer/footer/ffOnline.png'),
    call: require('../../assets/welcome/freelancer/footer/ffIconCall.png'),
  },
};

export const FOOTER_VARIANTS = { creator: CREATOR, freelancer: FREELANCER } as const;

export default function FooterManifesto({ onAction, variant = 'creator' }: SectionProps & { variant?: keyof typeof FOOTER_VARIANTS }) {
  const v = FOOTER_VARIANTS[variant];
  return (
    <>
    {/* Footer / Manifesto */}
    <View style={{ position: "absolute", borderWidth: 1, borderColor: v.border, height: 580, left: 0, overflow: "hidden", borderTopLeftRadius: 36, borderTopRightRadius: 36, boxShadow: `0px -10px 30px 0px ${v.shadow}`, top: 1814, width: 440 }}>
      <LinearGradient pointerEvents="none" colors={v.bg} locations={[0, 0.4, 1]} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderTopLeftRadius: 36, borderTopRightRadius: 36 }} />
      {/* Top Glow */}
      <View pointerEvents="none" style={{ position: "absolute", height: 160, left: 39, top: -91, width: 360 }}>
        <Image source={v.img.topGlow} resizeMode="stretch" style={FILL} />
      </View>
      {/* Glow Pink */}
      <View pointerEvents="none" style={{ position: "absolute", height: 360, left: -161, top: 119, width: 380 }}>
        <Image source={v.img.glowPink} resizeMode="stretch" style={FILL} />
      </View>
      {/* Glow Violet */}
      <View pointerEvents="none" style={{ position: "absolute", height: 320, left: 219, top: 259, width: 360 }}>
        <Image source={v.img.glowViolet} resizeMode="stretch" style={FILL} />
      </View>
      <MotionText id="13125:17626" style={{ position: "absolute", fontFamily: "Rubik_900Black", left: -7, fontSize: 118, color: "rgba(255,255,255,0.05)", top: 433, letterSpacing: -2.36, width: 1000 }}>
        {"DIGITAG"}
      </MotionText>
      {CURVES.map((c, i) => (
        <React.Fragment key={c.motion}>
          {/* Curve */}
          <View style={{ position: "absolute", height: 530, left: c.left, top: -1, width: 90.75 }}>
            <View style={{ position: "absolute", top: 0, right: "-0.55%", bottom: 0, left: "-0.55%" }}>
              <Image source={v.img.curve[i]} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
            </View>
          </View>
          {/* Curve Light */}
          <TravellingCurveLight id={c.motion} source={v.img.curveLight[i]} left={c.left} startMs={c.startMs} length={c.length} d={c.d} color={v.headingColors[1]} />
        </React.Fragment>
      ))}
      {/* Heart Badge */}
      <View style={{ position: "absolute", left: 19, width: 56, height: 56, top: 39 }}>
        {/* Halo */}
        <MotionView id="13125:17634" style={{ position: "absolute", left: -8, width: 72, height: 72, top: -6 }}>
          <Image source={v.img.halo} resizeMode="stretch" style={FILL} />
        </MotionView>
        {/* Orb */}
        <MotionView id="13125:17635" style={{ position: "absolute", left: 0, width: 56, height: 56, top: 0 }}>
          <Image source={v.img.orb} resizeMode="stretch" style={FILL} />
        </MotionView>
        {/* Heart */}
        <MotionView id="13125:17637" style={{ position: "absolute", left: 0, width: 56, height: 56, top: 0 }}>
          <Image source={v.img.heart} resizeMode="stretch" style={FILL} />
        </MotionView>
        {/* Heart Outline */}
        <MotionView id="13125:17639" style={{ position: "absolute", height: 33.8, left: 9.6, top: 13.2, width: 36.8 }}>
          <View style={{ position: "absolute", top: "-26.92%", right: "-24.73%", bottom: "-26.92%", left: "-24.73%" }}>
            <Image source={v.img.heartOutline} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
          </View>
        </MotionView>
        {/* Sparkle */}
        <MotionView id="13125:17640" style={{ position: "absolute", left: 0, width: 56, height: 56, top: 0 }}>
          <Image source={v.img.sparkle} resizeMode="stretch" style={FILL} />
        </MotionView>
      </View>
      {/* Eyebrow */}
      <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: "rgba(255,255,255,0.14)", gap: 6, alignItems: "center", left: 87, overflow: "hidden", paddingLeft: 10, paddingRight: 12, paddingVertical: 5, borderRadius: 100, top: 57, flexDirection: "row" }}>
        <View style={{ flexShrink: 0, width: 6, height: 6 }}>
          <Image source={v.img.ellipse} resizeMode="stretch" style={FILL} />
        </View>
        <T style={{ fontFamily: "Poppins_600SemiBold", flexShrink: 0, color: "#e6e7eb", fontSize: 9.5, letterSpacing: 1.14 }}>
          {v.eyebrow}
        </T>
      </View>
      <View style={{ position: "absolute", left: 19, top: 117 }}>
        {v.heading.map((line, i) => (
          <T key={line} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ fontFamily: "Rubik_900Black", fontSize: 36, color: v.headingColors[i], letterSpacing: -0.36, lineHeight: 38 }}>
            {line}
          </T>
        ))}
      </View>
      <T numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_400Regular", lineHeight: 20, left: 19, color: v.subColor, fontSize: 13.5, top: 289, width: 330 }}>
        {"All-in-one space where creators, freelancers, brands & agencies grow together."}
      </T>
      {/* Divider */}
      <View style={{ position: "absolute", height: 1, left: 19, top: 349, width: 220 }}>
        <LinearGradient pointerEvents="none" colors={v.divider} locations={[0, 0.5, 1]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }} />
      </View>
      <T style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 19, fontSize: 16, color: "#ffffff", top: 367, width: 1000 }}>
        {"This is only the start."}
      </T>
      {/* Socials */}
      <View style={{ position: "absolute", gap: 8, alignItems: "flex-start", left: 19, top: 407, flexDirection: "row" }}>
        {/* Instagram */}
        <Pressable onPress={() => onAction("Instagram")} style={{ borderWidth: 1, borderColor: "rgba(255,255,255,0.2)", gap: 7, height: 40, alignItems: "center", paddingLeft: 14, paddingRight: 16, borderRadius: 100, flexShrink: 0, flexDirection: "row", boxShadow: `0px 6px 8px ${v.instagramShadow}` }}>
          <LinearGradient pointerEvents="none" colors={v.instagram} locations={[0, 1]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 100 }} />
          <View style={{ flexShrink: 0, width: 16, height: 16 }}>
            <Image source={v.img.instagram} resizeMode="stretch" style={FILL} />
          </View>
          <T style={{ fontFamily: "Poppins_600SemiBold", flexShrink: 0, fontSize: 12, color: "#ffffff" }}>
            {"digitag_official"}
          </T>
          {/* Border Light: sweeps along the button border, clipped by the Ring Mask */}
          <MaskedView
            pointerEvents="none"
            style={{ position: "absolute", height: 40, left: -1, top: -1, width: 150 }}
            // a drawn ring, not an image: Android captures the mask at layout, before an image has loaded
            maskElement={<View style={{ width: 150, height: 40, borderRadius: 20, borderWidth: 2, borderColor: "#ffffff" }} />}
          >
            <MotionView id="13125:17660" style={{ position: "absolute", height: 80, left: -100, top: -20, width: 90 }}>
              <Image source={v.img.light} resizeMode="stretch" style={FILL} />
            </MotionView>
          </MaskedView>
        </Pressable>
        {/* WhatsApp */}
        <Pressable onPress={() => onAction("WhatsApp")} style={{ borderWidth: 1, borderColor: v.chipBorder, gap: 7, height: 40, alignItems: "center", paddingLeft: 14, paddingRight: 16, borderRadius: 100, flexShrink: 0, flexDirection: "row" }}>
          <LinearGradient pointerEvents="none" colors={v.chipBg} locations={[0.14, 0.86]} start={{ x: 0.38, y: -0.34 }} end={{ x: 0.62, y: 1.34 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 100 }} />
          <View style={{ flexShrink: 0, width: 16, height: 16 }}>
            <Image source={v.img.whatsapp} resizeMode="stretch" style={FILL} />
          </View>
          <T style={{ fontFamily: "Poppins_500Medium", flexShrink: 0, fontSize: 12, color: "#ffffff" }}>
            {"Let’s Talk"}
          </T>
          {/* Online */}
          <MotionView id="13125:17666" pointerEvents="none" style={{ position: "absolute", left: 23, width: 8, height: 8, top: 7 }}>
            <View style={{ position: "absolute", top: "-25%", right: "-25%", bottom: "-25%", left: "-25%" }}>
              <Image source={v.img.online} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
            </View>
          </MotionView>
        </Pressable>
        {/* Call */}
        <Pressable onPress={() => onAction("Call")} style={{ borderWidth: 1, borderColor: v.chipBorder, gap: 7, height: 40, alignItems: "center", paddingLeft: 14, paddingRight: 16, borderRadius: 100, flexShrink: 0, flexDirection: "row" }}>
          <LinearGradient pointerEvents="none" colors={v.chipBg} locations={[0.14, 0.86]} start={{ x: 0.32, y: -0.4 }} end={{ x: 0.68, y: 1.4 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderRadius: 100 }} />
          <View style={{ flexShrink: 0, width: 16, height: 16 }}>
            <Image source={v.img.call} resizeMode="stretch" style={FILL} />
          </View>
          <T style={{ fontFamily: "Poppins_500Medium", flexShrink: 0, fontSize: 12, color: "#ffffff" }}>
            {"Call"}
          </T>
        </Pressable>
      </View>
    </View>
    </>
  );
}

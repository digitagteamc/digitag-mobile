// Generated from Figma "Home – Creator v3 (Illustrations)" (node 13125:16338).
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
import { LinearGradient } from 'expo-linear-gradient';
import React, { memo } from 'react';
import { View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { useFestivalKey } from '../../services/festivalIcon';
import { FESTIVAL_THEMES } from '../../services/festivalThemeData';
import { A } from './assets';
import { AgencyBanners } from './BrandHeroBanners';
import FestivalBanner from './FestivalBanner';
import { BannerSwipeArea, BannerSwipeClock, BrandBannerVideos, CreatorBannerVideos, FreelancerBannerVideos } from './HeroBannerVideos';
import { MotionView, RoleTrack } from './keyframes';
import { FILL, T, type SectionProps } from './primitives';

// Per-role panel look. Brand = Figma "Home – Brand v3" → "Hero Panel" (13506:19692): its own banners and dots.
// Freelancer = "Home – Freelancer v3" → "Hero Panel" (13239:11881): orange glow (radial #f26930 16% → 0), its own banners.
const PANEL_VARIANTS = {
  creator: { bg: ['#2a1024', '#0b0d14'] as const, glow: A.imgPanelGlow },
  freelancer: { bg: ['#2a140a', '#0b0d14'] as const, glow: null },
  brand: { bg: ['#0a182a', '#0b0d14'] as const, glow: require('../../assets/welcome/brand/hero/bhPanelGlow.png') },
  // Agency (no Figma design yet): the Brand panel in gold.
  agency: { bg: ['#2a1f0a', '#0b0d14'] as const, glow: null },
};

// Carousel dot colour per panel.
const DOT_COLOR = { creator: '#ed2a91', freelancer: '#f26930', brand: '#3084f2', agency: '#e8b04a' } as const;

/** Radial panel glow drawn in code: Freelancer orange (Figma: #f26930 16% → 0), Agency gold. */
function PanelGlow({ color, id }: { color: string; id: string }) {
  return (
    <Svg width={380} height={380}>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={color} stopOpacity={0.16} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={190} cy={190} r={190} fill={`url(#${id})`} />
    </Svg>
  );
}

type PanelVariant = keyof typeof PANEL_VARIANTS;

/** The banner videos of one role. Memoised: a role-tab tap re-renders the panel at once, the banners follow later. */
const HeroBanners = memo(function HeroBanners({ variant, onAction }: SectionProps & { variant: PanelVariant }) {
  if (variant === 'brand') return <BrandBannerVideos onAction={onAction} />;
  if (variant === 'agency') return <AgencyBanners onAction={onAction} />;
  if (variant === 'freelancer') return <FreelancerBannerVideos onAction={onAction} />;
  return <CreatorBannerVideos onAction={onAction} />;
});

/** `bannerVariant` (default: `variant`) picks the banner videos; it may lag `variant` while those mount. */
export default function HeroPanel({ onAction, roleIndex = 0, variant = 'creator', bannerVariant = variant }: SectionProps & { variant?: PanelVariant; bannerVariant?: PanelVariant }) {
  const v = PANEL_VARIANTS[variant];
  // Festival on: its banner replaces the carousel and its colour takes the headline accent.
  const festivalKey = useFestivalKey();
  const festival = festivalKey ? FESTIVAL_THEMES[festivalKey] : undefined;
  const fa = festival?.accent;
  return (
    <>
    {/* Hero Panel */}
    <View style={{ position: "absolute", height: 348, left: "50%", overflow: "hidden", borderBottomLeftRadius: 32, borderBottomRightRadius: 32, top: 280, width: 440, marginLeft: -220 }}>
      <LinearGradient pointerEvents="none" colors={festival ? [`${festival.tint}B3`, '#0b0d14'] as const : v.bg} locations={[0, 1] as any} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 }} />
      {/* Panel Glow */}
      <View pointerEvents="none" style={{ position: "absolute", left: 180, width: 380, height: 380, top: -160 }}>
        {festival ? null : v.glow
          ? <Image source={v.glow} resizeMode="stretch" style={FILL} />
          : variant === 'agency' ? <PanelGlow color="#e8b04a" id="ahPanelGlow" /> : <PanelGlow color="#f26930" id="fhPanelGlow" />}
      </View>
      {/* Headline Viewport */}
      <View style={{ position: "absolute", height: 72, left: 20, overflow: "hidden", top: 16, width: 400 }}>
        {/* Headline Track */}
        <RoleTrack index={roleIndex} step={72} style={{ position: "absolute", height: 288, left: 0, top: 0, width: 400 }}>
          {/* Headline/Creator */}
          <View style={{ position: "absolute", height: 72, left: 0, top: 0, width: 400 }}>
            <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 0, color: fa ?? "#ff2397", fontSize: 10.5, top: 6, letterSpacing: 2.31, width: 1000 }}>
              {"CREATOR HOME"}
            </T>
            <T style={{ position: "absolute", fontFamily: "PlayfairDisplay_400Regular", left: 0, color: "#f5f3ee", fontSize: 0, top: 24, letterSpacing: -0.45, width: 1000 }}>
              <T style={{ fontFamily: "Fraunces_600SemiBold", fontSize: 30 }}>
                {"Your craft, "}
              </T>
              <T style={{ fontFamily: "Fraunces_600SemiBold_Italic", color: fa ?? "#ed2a91", fontSize: 30 }}>
                {"amplified."}
              </T>
            </T>
          </View>
          {/* Headline/Freelancer */}
          <View style={{ position: "absolute", height: 72, left: 0, top: 72, width: 400 }}>
            <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 0, color: fa ?? "#f26930", fontSize: 10.5, top: 6, letterSpacing: 2.31, width: 1000 }}>
              {"FREELANCER HOME"}
            </T>
            <T style={{ position: "absolute", fontFamily: "PlayfairDisplay_400Regular", left: 0, color: "#f5f3ee", fontSize: 0, top: 24, letterSpacing: -0.45, width: 1000 }}>
              <T style={{ fontFamily: "Fraunces_600SemiBold", fontSize: 30 }}>
                {"Talent meets "}
              </T>
              <T style={{ fontFamily: "Fraunces_600SemiBold_Italic", color: fa ?? "#f26930", fontSize: 30 }}>
                {"demand."}
              </T>
            </T>
          </View>
          {/* Headline/Brand */}
          <View style={{ position: "absolute", height: 72, left: 0, top: 144, width: 400 }}>
            <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 0, color: fa ?? "#1a8cff", fontSize: 10.5, top: 6, letterSpacing: 2.31, width: 1000 }}>
              {"BRAND HOME"}
            </T>
            <T style={{ position: "absolute", fontFamily: "PlayfairDisplay_400Regular", left: 0, color: "#f5f3ee", fontSize: 0, top: 24, letterSpacing: -0.45, width: 1000 }}>
              <T style={{ fontFamily: "Fraunces_600SemiBold", fontSize: 30 }}>
                {"Culture, "}
              </T>
              <T style={{ fontFamily: "Fraunces_600SemiBold_Italic", color: fa ?? "#1a8cff", fontSize: 30 }}>
                {"on brief."}
              </T>
            </T>
          </View>
          {/* Headline/Agency */}
          <View style={{ position: "absolute", height: 72, left: 0, top: 216, width: 400 }}>
            <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 0, color: fa ?? "#f2c46b", fontSize: 10.5, top: 6, letterSpacing: 2.31, width: 1000 }}>
              {"AGENCY HOME"}
            </T>
            <T style={{ position: "absolute", fontFamily: "PlayfairDisplay_400Regular", left: 0, color: "#f5f3ee", fontSize: 0, top: 24, letterSpacing: -0.45, width: 1000 }}>
              <T style={{ fontFamily: "Fraunces_600SemiBold", fontSize: 30 }}>
                {"Rosters, run "}
              </T>
              <T style={{ fontFamily: "Fraunces_600SemiBold_Italic", color: fa ?? "#e8b04a", fontSize: 30 }}>
                {"beautifully."}
              </T>
            </T>
          </View>
        </RoleTrack>
      </View>
      {festival ? (
        <FestivalBanner theme={festival} company={variant === 'brand' || variant === 'agency'} onAction={onAction} />
      ) : (
      <>
      {/* Creator, Freelancer and Brand: video banners that swipe left/right; track and dots share the swipeable clock. */}
      <BannerSwipeClock>
      {/* Banner Viewport */}
      <BannerSwipeArea>
      <View style={{ position: "absolute", borderWidth: 1, borderColor: "rgba(255,255,255,0.08)", height: 200, left: 20, overflow: "hidden", borderRadius: 24, top: 100, width: 400 }}>
        {/* Banner Track */}
        <MotionView id="13125:17775" style={{ position: "absolute", height: 200, left: -1, top: -1, width: 2048 }}>
          <HeroBanners variant={bannerVariant} onAction={onAction} />
        </MotionView>
      </View>
      </BannerSwipeArea>
      {/* Carousel Dots */}
      <View style={{ position: "absolute", height: 6, left: 195, top: 316, width: 50 }}>
        {/* Dot 1 */}
        <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.25)", left: 4, borderRadius: 3, width: 6, height: 6, top: 0 }} />
        {/* Dot 2 */}
        <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.25)", left: 16, borderRadius: 3, width: 6, height: 6, top: 0 }} />
        {/* Dot 3 */}
        <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.25)", left: 28, borderRadius: 3, width: 6, height: 6, top: 0 }} />
        {/* Dot 4 */}
        <View style={{ position: "absolute", backgroundColor: "rgba(255,255,255,0.25)", left: 40, borderRadius: 3, width: 6, height: 6, top: 0 }} />
        {/* Active Indicator */}
        <MotionView id="13125:18016" style={{ position: "absolute", backgroundColor: DOT_COLOR[variant], height: 6, left: 0, borderRadius: 3, top: 0, width: 14 }} />
      </View>
      </BannerSwipeClock>
      </>
      )}
    </View>
    </>
  );
}

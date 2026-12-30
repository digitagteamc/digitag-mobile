// Brand home "Celebrities": Figma "Home – Brand v3" → Group 1707490872 (frame 13506:21123; on the page at y 1018).
// Stage-lit sheet (spotlights, lamps, glitter, sparkles: one pre-rendered image) with a 3 × 2 grid of celebrity cards.
// Each "View Profile" button has a light sheen sweeping across it, staggered card by card (keyframes in motionDataBrand.ts).
// Celebrities are live: the first six from GET /celebrities (admin-curated; needs an account).
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import Svg, { Path } from 'react-native-svg';
import { useAuth } from '../../context/AuthContext';
import { MotionView } from './keyframes';
import { celebrityReach, celebrityRoute, compact, useCelebrities, type Celebrity } from './liveData';
import { PA } from './postsAssets';
import { FILL, T, type SectionProps } from './primitives';

const IMG = {
  bg: require('../../assets/welcome/brand/celebrities/celebBg.png'),
  // Card body + fading blue edge + soft glows + shadow; drawn 30pt left / 70pt above the card.
  card: require('../../assets/welcome/brand/celebrities/celebCard.png'),
};

// Figma sheen keyframe id and lime glow size of each of the six card slots (row by row).
const SLOTS = [
  { shineId: '13506:21071', glow: 4 },
  { shineId: '13506:21002', glow: 16 },
  { shineId: '13506:21016', glow: 16 },
  { shineId: '13506:21030', glow: 16 },
  { shineId: '13506:21044', glow: 16 },
  { shineId: '13506:21058', glow: 16 },
];

// Row by row, left to right (Figma cards at x 24 / 158 / 292, y 126 / 346).
const COLS = [24, 158, 292];
const ROWS = [126, 346];
const CARD_W = 124;
const CARD_H = 164;

function CelebrityCard({ c, slot, left, top, onAction }: { c: Celebrity; slot: (typeof SLOTS)[number]; left: number; top: number; onAction: SectionProps['onAction'] }) {
  return (
    <Pressable onPress={() => onAction('View Profile', celebrityRoute(c))} style={{ position: 'absolute', left, top, width: CARD_W, height: CARD_H }}>
      <Image source={IMG.card} resizeMode="stretch" style={{ position: 'absolute', left: -30, top: -70, width: 184, height: 274 }} />
      {/* Avatar: blue→violet ring with a lime glow, sitting half above the card */}
      <View style={{ position: 'absolute', left: 32, top: -30, width: 60, height: 60, borderRadius: 30, boxShadow: `0px 0px ${slot.glow / 2}px rgba(200,255,10,0.35)` }}>
        <LinearGradient colors={['#1a8cff', '#6c47ff']} style={[FILL, { borderRadius: 30 }]} />
        <Image source={c.photoUrl ? { uri: c.photoUrl } : PA.defaultAvatar} resizeMode="cover" style={{ position: 'absolute', left: 2.5, top: 2.5, width: 55, height: 55, borderRadius: 27.5 }} />
      </View>
      {/* Verified badge */}
      {c.isVerified && (
        <Svg width={15} height={15} viewBox="0 0 15 15" style={{ position: 'absolute', left: 78, top: 15 }}>
          <Path d="M 14 7.5 A 6.5 6.5 0 1 1 1 7.5 A 6.5 6.5 0 1 1 14 7.5 Z" fill="#c8ff0a" stroke="#111827" strokeWidth={2} />
          <Path d="M 4 7 L 6 9 L 10 5" stroke="#0a0e17" strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </Svg>
      )}
      <T numberOfLines={1} style={{ position: 'absolute', left: 4, top: 40, width: 116, textAlign: 'center', fontFamily: 'Poppins_600SemiBold', fontSize: 11.5, lineHeight: 16, color: '#ffffff' }}>{c.name}</T>
      {Boolean(c.role) && (
        <View style={{ position: 'absolute', left: 0, top: 62, width: CARD_W, alignItems: 'center' }}>
          <View style={{ height: 18, borderRadius: 9, paddingHorizontal: 8, justifyContent: 'center', backgroundColor: 'rgba(26,140,255,0.18)' }}>
            <T numberOfLines={1} style={{ fontFamily: 'Poppins_500Medium', fontSize: 10, lineHeight: 12, color: '#8fc3ff' }}>{c.role}</T>
          </View>
        </View>
      )}
      {/* No reach entered yet: leave the line out rather than show "0 Reach" */}
      {celebrityReach(c) > 0 && (
        <T numberOfLines={1} style={{ position: 'absolute', left: 6, top: 90, width: 112, textAlign: 'center', fontFamily: 'Poppins_500Medium', fontSize: 11, lineHeight: 14, color: '#c9d6f2' }}>{`${compact(celebrityReach(c))} Reach`}</T>
      )}
      {/* View Profile */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 10, top: 118, width: 104, height: 34, borderRadius: 17, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}>
        <LinearGradient colors={['#1a8cff', '#6c47ff']} style={FILL} />
        {/* Shine: slides across (outer layer), tilted 20° (inner layer) */}
        <MotionView id={slot.shineId} style={{ position: 'absolute', left: -31, top: -19, width: 18, height: 72 }}>
          <View style={{ width: 18, height: 72, transformOrigin: '0% 0%', transform: [{ rotate: '20deg' }] }}>
            <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.45)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={FILL} />
          </View>
        </MotionView>
        <T style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 11, lineHeight: 17, color: '#ffffff' }}>View Profile</T>
      </View>
    </Pressable>
  );
}

export default function BrandCelebritiesSection({ onAction, top }: SectionProps & { top: number }) {
  const { token } = useAuth();
  const { data, loading } = useCelebrities();
  const celebrities = data.slice(0, SLOTS.length);
  const empty = !token ? 'Log in to see celebrities' : loading ? 'Loading celebrities…' : 'No celebrities yet';
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, top, width: 440, height: 536 }}>
      <Image source={IMG.bg} resizeMode="stretch" style={{ position: 'absolute', left: 0, top: 0, width: 440, height: 536 }} />
      <T numberOfLines={1} style={{ position: 'absolute', left: 24, top: 26, fontFamily: 'Poppins_600SemiBold', fontSize: 20, lineHeight: 30, letterSpacing: -0.1, color: '#ffffff' }}>Celebrities</T>
      <T numberOfLines={1} style={{ position: 'absolute', left: 24, top: 58, fontFamily: 'Poppins_400Regular', fontSize: 12, lineHeight: 18, color: '#b4c0de' }}>Handpicked icons trending this week</T>
      {/* View all (frosted pill) */}
      <Pressable onPress={() => onAction('View all', '/celebrities')} style={{ position: 'absolute', left: 337, top: 27, width: 79, height: 28, borderRadius: 100, backgroundColor: 'rgba(66,62,62,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.55)', alignItems: 'center', justifyContent: 'center' }}>
        <T style={{ fontFamily: 'Poppins_500Medium', fontSize: 12, lineHeight: 18, color: '#ffffff' }}>View all</T>
      </Pressable>
      {celebrities.map((c, i) => (
        <CelebrityCard key={c.id} c={c} slot={SLOTS[i]} left={COLS[i % 3]} top={ROWS[Math.floor(i / 3)]} onAction={onAction} />
      ))}
      {celebrities.length === 0 && (
        <T style={{ position: 'absolute', left: 24, top: 250, width: 392, textAlign: 'center', fontFamily: 'Poppins_400Regular', fontSize: 12, color: '#b4c0de' }}>{empty}</T>
      )}
    </View>
  );
}

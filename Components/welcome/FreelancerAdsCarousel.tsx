// Built from Figma "Ads / Freelancer Carousel" (frame 13431:48087, 440 x 198).
// Three promo cards on a row that auto-slides on the shared 18s clock: each card rests ~5s,
// then the row glides 368pt left (ease 0.65,0,0.35,1); after the third it slides back to the first.
// The dots stretch to mark the active card. Keyframes live in motionDataFreelancer.ts.
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Image, Pressable, View } from 'react-native';
import { MotionView } from './keyframes';
import { FILL, T, type SectionProps } from './primitives';

const IMG = {
  glow: [
    require('../../assets/welcome/freelancer/ads/faGlow1.png'),
    require('../../assets/welcome/freelancer/ads/faGlow2.png'),
    require('../../assets/welcome/freelancer/ads/faGlow3.png'),
  ],
  dot: [
    require('../../assets/welcome/freelancer/ads/faDot1.png'),
    require('../../assets/welcome/freelancer/ads/faDot2.png'),
    require('../../assets/welcome/freelancer/ads/faDot3.png'),
  ],
  arrow: [
    require('../../assets/welcome/freelancer/ads/faArrow1.png'),
    require('../../assets/welcome/freelancer/ads/faArrow2.png'),
    require('../../assets/welcome/freelancer/ads/faArrow3.png'),
  ],
  orb: require('../../assets/welcome/freelancer/ads/faOrb.png'),
  orb2: require('../../assets/welcome/freelancer/ads/faOrb2.png'),
};

type Deal = { logo: string; logoColors: readonly [string, string]; name: string; value: string; valueColor: string; badge?: string };
type Ad = {
  left: number;
  bg: readonly [string, string, string];
  tag: string;
  tagColor: string;
  title: [string, string];
  sub: string;
  subColor: string;
  cta: string;
  ctaColor: string;
  deals: [Deal, Deal];
};

const ORANGE_TEXT = '#e2571e';
const GREEN_TEXT = '#0f9d58';
const GREEN_LOGO = ['#2ee6a0', '#13b97f'] as const;

const ADS: Ad[] = [
  {
    left: 20,
    bg: ['#c2511f', '#7a2e10', '#3a1507'],
    tag: 'FEATURED · BRAND GIGS',
    tagColor: '#ffd9c2',
    title: ['Brands are hiring', 'right now'],
    sub: '240 live gigs for you',
    subColor: '#f5c9b0',
    cta: 'Explore gigs',
    ctaColor: '#4a1d0c',
    deals: [
      { logo: 'F', logoColors: ['#ffc9a3', '#f26930'], name: 'FitNest', value: '₹12K–20K', valueColor: ORANGE_TEXT },
      { logo: 'G', logoColors: ['#ff7ab6', '#ff3d8b'], name: 'Glowly', value: '₹25K–60K', valueColor: ORANGE_TEXT, badge: 'NEW' },
    ],
  },
  {
    left: 388,
    bg: ['#a8550f', '#6b2e0a', '#2e1204'],
    tag: 'VERIFIED · PRO',
    tagColor: '#ffe2b8',
    title: ['Get the Verified', 'badge today'],
    sub: '3x more profile views',
    subColor: '#f0d0a8',
    cta: 'Get verified',
    ctaColor: '#4a2308',
    deals: [
      { logo: '✓', logoColors: ['#5ab0ff', '#2b8cff'], name: 'Verified', value: '3x more hires', valueColor: ORANGE_TEXT },
      { logo: '★', logoColors: ['#ffe58a', '#f2b92b'], name: 'Top rated', value: 'Higher rates', valueColor: ORANGE_TEXT },
    ],
  },
  {
    left: 756,
    bg: ['#b03418', '#6a2010', '#2a0a06'],
    tag: 'DIGITAG PAY',
    tagColor: '#ffd0c4',
    title: ['Get paid', 'faster, safely'],
    sub: 'Payouts within 24 hours',
    subColor: '#f2c4b6',
    cta: 'Start earning',
    ctaColor: '#4a160c',
    deals: [
      { logo: '₹', logoColors: GREEN_LOGO, name: 'Glowly', value: '+₹25,000', valueColor: GREEN_TEXT },
      { logo: '₹', logoColors: GREEN_LOGO, name: 'FitNest', value: '+₹12,000', valueColor: GREEN_TEXT },
    ],
  },
];

// The two tilted deal chips on every card: [wrapper left, top, width, height, rotation].
const DEAL_SLOTS = [
  [213, 8.04, 129.59, 72.63, '-6deg'],
  [193.77, 73, 128.76, 70.58, '5deg'],
] as const;

function DealChip({ deal }: { deal: Deal }) {
  return (
    <View style={{ width: 124, height: 60, borderRadius: 14, backgroundColor: '#ffffff', boxShadow: '0px 10px 11px rgba(31,8,0,0.32)' }}>
      <View style={{ position: 'absolute', left: 10, top: 15, width: 30, height: 30, borderRadius: 10, overflow: 'hidden' }}>
        <LinearGradient colors={deal.logoColors} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={FILL} />
        <T style={{ position: 'absolute', left: 0, top: 5, width: 30, textAlign: 'center', fontFamily: 'Poppins_700Bold', fontSize: 13, color: '#ffffff' }}>{deal.logo}</T>
      </View>
      <T style={{ position: 'absolute', left: 48, top: 14, fontFamily: 'Poppins_600SemiBold', fontSize: 10.5, color: '#2a0f05' }}>{deal.name}</T>
      <T style={{ position: 'absolute', left: 48, top: 31, fontFamily: 'Poppins_600SemiBold', fontSize: 10, color: deal.valueColor }}>{deal.value}</T>
      {deal.badge && (
        <View style={{ position: 'absolute', left: 85, top: 8, backgroundColor: '#ffe9dc', borderRadius: 100, paddingHorizontal: 6, paddingVertical: 2 }}>
          <T style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 7.5, letterSpacing: 0.6, color: ORANGE_TEXT }}>{deal.badge}</T>
        </View>
      )}
    </View>
  );
}

function AdCard({ ad, index, onAction }: { ad: Ad; index: number; onAction: SectionProps['onAction'] }) {
  return (
    <View style={{ position: 'absolute', left: ad.left, top: 0, width: 356, height: 172, borderRadius: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', overflow: 'hidden', boxShadow: '0px 10px 28px 0px rgba(0,0,0,0.35)' }}>
      <LinearGradient colors={ad.bg} locations={[0, 0.55, 1]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={FILL} />
      {/* Glow */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 169, top: -91, width: 280, height: 250 }}>
        <Image source={IMG.glow[index]} resizeMode="stretch" style={FILL} />
      </View>
      {/* Orb, Orb 2 */}
      <Image source={IMG.orb} resizeMode="stretch" style={{ position: 'absolute', left: 215, top: 55, width: 200, height: 200 }} />
      <Image source={IMG.orb2} resizeMode="stretch" style={{ position: 'absolute', left: 249, top: 89, width: 140, height: 140 }} />
      {/* Tag */}
      <View style={{ position: 'absolute', left: 17, top: 17, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 8, paddingRight: 9, paddingVertical: 3, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' }}>
        <Image source={IMG.dot[index]} resizeMode="stretch" style={{ width: 5, height: 5 }} />
        <T style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 9, letterSpacing: 0.9, color: ad.tagColor }}>{ad.tag}</T>
      </View>
      {/* Title */}
      <View style={{ position: 'absolute', left: 17, top: 45 }}>
        {ad.title.map((line) => (
          <T key={line} numberOfLines={1} style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 18, lineHeight: 23, color: '#ffffff' }}>{line}</T>
        ))}
      </View>
      <T numberOfLines={1} style={{ position: 'absolute', left: 17, top: 95, width: 186, fontFamily: 'Poppins_400Regular', fontSize: 11, color: ad.subColor }}>{ad.sub}</T>
      {/* CTA */}
      <Pressable onPress={() => onAction(ad.cta)} style={{ position: 'absolute', left: 17, top: 119, height: 34, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 14, paddingRight: 12, borderRadius: 100, backgroundColor: '#ffffff', boxShadow: '0px 6px 14px 0px rgba(0,0,0,0.25)' }}>
        <T style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 12, color: ad.ctaColor }}>{ad.cta}</T>
        <Image source={IMG.arrow[index]} resizeMode="stretch" style={{ width: 13, height: 13 }} />
      </Pressable>
      {/* Deal chips */}
      {DEAL_SLOTS.map(([left, top, width, height, rotate], i) => (
        <View key={i} pointerEvents="none" style={{ position: 'absolute', left, top, width, height, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ transform: [{ rotate }] }}>
            <DealChip deal={ad.deals[i]} />
          </View>
        </View>
      ))}
    </View>
  );
}

const DOT_IDS = ['13431:48161', '13431:48162', '13431:48163'] as const;

export default function FreelancerAdsCarousel({ onAction, top = 0 }: SectionProps & { top?: number }) {
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, top, width: 440, height: 198, overflow: 'hidden' }}>
      {/* Row (auto-slides) */}
      <MotionView id="13431:48088" pointerEvents="box-none" style={{ position: 'absolute', left: 0, top: 0, width: 1132, height: 198 }}>
        {ADS.map((ad, i) => <AdCard key={ad.tag} ad={ad} index={i} onAction={onAction} />)}
      </MotionView>
      {/* Dots: the active one stretches to 18pt and brightens (opacity 0.3 → 1).
          Figma also fills dots 2-3 with 30% white, which would keep them dim even when active,
          so all three are white and the keyframed opacity does the dimming. */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 200, top: 186, height: 5, flexDirection: 'row', gap: 6 }}>
        {DOT_IDS.map((id, i) => (
          <MotionView key={id} id={id} style={{ height: 5, width: i === 0 ? 18 : 5, borderRadius: 3, backgroundColor: '#ffffff' }} />
        ))}
      </View>
    </View>
  );
}

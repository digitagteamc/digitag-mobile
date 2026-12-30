// Built from Figma "Ads / Freelancer Carousel" (frame 13431:48087, 440 x 198).
// Four promo cards on a row that auto-slides on the shared 18s clock: each card rests ~3.6s,
// then the row glides 368pt left (ease 0.65,0,0.35,1); after the fourth it slides back to the first.
// The dots stretch to mark the active card. Keyframes live in motionDataFreelancer.ts.
// Live content (the design's three looks are kept):
//   0. Channel owners — "List your channel" (opens the website channel signup); first, so it's seen right away.
//   1. Brand gigs   — open brand requirements: live count + the two newest deals.
//   2. Top creators — the two most-followed creators (who freelancers collab with).
//   3. Open budget  — this week's open budget and live count (Paid Collabs summary) + the two best-paying deals.
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
import { LinearGradient } from 'expo-linear-gradient';
import { experienceLabel } from '../FreelancerStats';
import React from 'react';
import { Pressable, View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import ChannelSignupPromo from './ChannelSignupPromo';
import { MotionView } from './keyframes';
import { compact, dealBrandName, dealBudget, isRecent, useBrandDeals, useTopUsers, type BrandDeal, type TopUser } from './liveData';
import { FILL, T, type SectionProps, type WelcomeRoute } from './primitives';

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

type Chip = { logo: string; logoColors: readonly [string, string]; name: string; value: string; valueColor: string; badge?: string };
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
  route: WelcomeRoute;
  chips: Chip[];
};

const ORANGE_TEXT = '#e2571e';
const GREEN_TEXT = '#0f9d58';
const GREEN_LOGO = ['#2ee6a0', '#13b97f'] as const;
const CHIP_LOGOS = [['#ffc9a3', '#f26930'], ['#ff7ab6', '#ff3d8b']] as const;

const initial = (name: string) => name.trim().charAt(0).toUpperCase() || '•';

function dealChip(d: BrandDeal, i: number, valueColor = ORANGE_TEXT, logoColors?: readonly [string, string]): Chip {
  const name = dealBrandName(d);
  return {
    logo: initial(name),
    logoColors: logoColors ?? CHIP_LOGOS[i % 2],
    name,
    value: dealBudget(d),
    valueColor,
    badge: i === 1 && isRecent(d.createdAt) ? 'NEW' : undefined,
  };
}

// A top freelancer: finished projects when they have some, else their main skill, else experience.
function freelancerChip(u: TopUser, i: number): Chip {
  const name = u.name || 'Freelancer';
  const done = Number(u.completedCollabs) || 0;
  const value = done > 0
    ? `${done} project${done === 1 ? '' : 's'} done`
    : u.categoryNames?.[0] || experienceLabel(u.experienceLevel) || 'Freelancer';
  return { logo: initial(name), logoColors: i ? ['#ffe58a', '#f2b92b'] : ['#5ab0ff', '#2b8cff'], name, value, valueColor: ORANGE_TEXT };
}

// The two tilted deal chips on every card: [wrapper left, top, width, height, rotation].
const DEAL_SLOTS = [
  [213, 8.04, 129.59, 72.63, '-6deg'],
  [193.77, 73, 128.76, 70.58, '5deg'],
] as const;

function DealChip({ chip }: { chip: Chip }) {
  return (
    <View style={{ width: 124, height: 60, borderRadius: 14, backgroundColor: '#ffffff', boxShadow: '0px 10px 11px rgba(31,8,0,0.32)' }}>
      <View style={{ position: 'absolute', left: 10, top: 15, width: 30, height: 30, borderRadius: 10, overflow: 'hidden' }}>
        <LinearGradient colors={chip.logoColors} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={FILL} />
        <T style={{ position: 'absolute', left: 0, top: 5, width: 30, textAlign: 'center', fontFamily: 'Poppins_700Bold', fontSize: 13, color: '#ffffff' }}>{chip.logo}</T>
      </View>
      <T numberOfLines={1} style={{ position: 'absolute', left: 48, top: 14, width: 70, fontFamily: 'Poppins_600SemiBold', fontSize: 10.5, color: '#2a0f05' }}>{chip.name}</T>
      <T numberOfLines={1} style={{ position: 'absolute', left: 48, top: 31, width: 72, fontFamily: 'Poppins_600SemiBold', fontSize: 10, color: chip.valueColor }}>{chip.value}</T>
      {chip.badge && (
        <View style={{ position: 'absolute', left: 85, top: 8, backgroundColor: '#ffe9dc', borderRadius: 100, paddingHorizontal: 6, paddingVertical: 2 }}>
          <T style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 7.5, letterSpacing: 0.6, color: ORANGE_TEXT }}>{chip.badge}</T>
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
        {ad.title.map((line, i) => (
          <T key={i} numberOfLines={1} style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 18, lineHeight: 23, color: '#ffffff' }}>{line}</T>
        ))}
      </View>
      <T numberOfLines={1} style={{ position: 'absolute', left: 17, top: 95, width: 186, fontFamily: 'Poppins_400Regular', fontSize: 11, color: ad.subColor }}>{ad.sub}</T>
      {/* CTA */}
      <Pressable onPress={() => onAction(ad.cta, ad.route)} style={{ position: 'absolute', left: 17, top: 119, height: 34, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 14, paddingRight: 12, borderRadius: 100, backgroundColor: '#ffffff', boxShadow: '0px 6px 14px 0px rgba(0,0,0,0.25)' }}>
        <T style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 12, color: ad.ctaColor }}>{ad.cta}</T>
        <Image source={IMG.arrow[index]} resizeMode="stretch" style={{ width: 13, height: 13 }} />
      </Pressable>
      {/* Chips (only as many as there is real data for) */}
      {DEAL_SLOTS.map(([left, top, width, height, rotate], i) => ad.chips[i] && (
        <View key={i} pointerEvents="none" style={{ position: 'absolute', left, top, width, height, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ transform: [{ rotate }] }}>
            <DealChip chip={ad.chips[i]} />
          </View>
        </View>
      ))}
    </View>
  );
}

const DOT_IDS = ['13431:48161', '13431:48162', '13431:48163', 'fa-dot-4'] as const;

export default function FreelancerAdsCarousel({ onAction, top = 0 }: SectionProps & { top?: number }) {
  const newest = useBrandDeals(2, 'newest');
  const bestPaid = useBrandDeals(2, 'pay');
  const { data: freelancers } = useTopUsers('FREELANCER', false, 2);

  const live = newest.data.total;
  const summary = newest.data.summary;
  const gigsSub = !newest.canSee
    ? 'Paid brand gigs, in one place'
    : newest.loading ? 'Loading gigs…' : live > 0 ? `${live} live gig${live === 1 ? '' : 's'} for you` : 'New gigs will show up here';
  const weekBudget = summary?.weekBudget ?? 0;

  const ads: Ad[] = [
    {
      left: 388,
      bg: ['#c2511f', '#7a2e10', '#3a1507'],
      tag: 'FEATURED · BRAND GIGS',
      tagColor: '#ffd9c2',
      title: ['Brands are hiring', 'right now'],
      sub: gigsSub,
      subColor: '#f5c9b0',
      cta: 'Explore gigs',
      ctaColor: '#4a1d0c',
      route: '/brand-posts',
      chips: newest.data.items.map((d, i) => dealChip(d, i)),
    },
    {
      left: 756,
      bg: ['#a8550f', '#6b2e0a', '#2e1204'],
      tag: 'TOP FREELANCERS',
      tagColor: '#ffe2b8',
      title: ['Meet the top', 'freelancers'],
      sub: freelancers.length ? 'Most followed freelancers on DigiTag' : 'Freelancers will show up here',
      subColor: '#f0d0a8',
      cta: 'See freelancers',
      ctaColor: '#4a2308',
      route: { pathname: '/people-results', params: { title: 'Freelancers', role: 'FREELANCER' } },
      chips: freelancers.map(freelancerChip),
    },
    {
      left: 1124,
      bg: ['#b03418', '#6a2010', '#2a0a06'],
      tag: 'OPEN BUDGET · THIS WEEK',
      tagColor: '#ffd0c4',
      title: weekBudget > 0 ? [`₹${compact(weekBudget)}+ in`, 'open budgets'] : ['Get paid for', 'your work'],
      sub: summary?.liveCount ? `${summary.liveCount} live collab${summary.liveCount === 1 ? '' : 's'} this week` : 'Paid collabs from brands',
      subColor: '#f2c4b6',
      cta: 'Start earning',
      ctaColor: '#4a160c',
      route: '/brand-posts',
      chips: bestPaid.data.items.map((d) => ({ ...dealChip(d, 0, GREEN_TEXT, GREEN_LOGO), badge: undefined })),
    },
  ];

  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, top, width: 440, height: 198, overflow: 'hidden' }}>
      {/* Row (auto-slides) */}
      <MotionView id="13431:48088" pointerEvents="box-none" style={{ position: 'absolute', left: 0, top: 0, width: 1500, height: 198 }}>
        {ads.map((ad, i) => <AdCard key={ad.tag} ad={ad} index={i} onAction={onAction} />)}
        <ChannelSignupPromo left={20} bg={['#c4161c', '#7a1a10', '#2e0a06']} />
      </MotionView>
      {/* Dots: the active one stretches to 18pt and brightens (opacity 0.3 → 1).
          Figma also fills dots 2-4 with 30% white, which would keep them dim even when active,
          so all four are white and the keyframed opacity does the dimming. */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 194, top: 186, height: 5, flexDirection: 'row', gap: 6 }}>
        {DOT_IDS.map((id, i) => (
          <MotionView key={id} id={id} style={{ height: 5, width: i === 0 ? 18 : 5, borderRadius: 3, backgroundColor: '#ffffff' }} />
        ))}
      </View>
    </View>
  );
}

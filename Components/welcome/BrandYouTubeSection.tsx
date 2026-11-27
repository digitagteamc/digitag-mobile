// Brand home "Top YouTube Channels": Figma "Home – Brand v3" → Group 1707490871 (node 13506:20926; on the page at y 646).
// Glass sheet with orbs + silk waves (one pre-rendered image), category filter chips and a sideways channel carousel.
// Each logo ring breathes and each YouTube badge pulses, staggered per card (keyframes in motionDataBrand.ts).
// Channels are static from Figma for now; swap CHANNELS for the /youtube-channels data later.
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { MotionView } from './keyframes';
import { FILL, T, type SectionProps } from './primitives';

const IMG = {
  bg: require('../../assets/welcome/brand/youtube/ytBg.png'),
  pattern: require('../../assets/welcome/brand/youtube/ytCoverPattern.png'),
};

type Channel = {
  name: string;
  subscribers: string;
  avgViews: string;
  category: string;
  cover: readonly [string, string];
  logo: number;
  ring: number;
  ringId: string;
  badgeId: string;
};

const CHANNELS: Channel[] = [
  { name: 'Suman TV', subscribers: '4.2M subscribers', avgViews: 'Avg views 1.1M', category: 'News', cover: ['rgba(229,57,53,0.95)', 'rgba(122,14,18,0.95)'], logo: require('../../assets/welcome/brand/youtube/ytLogo1.png'), ring: require('../../assets/welcome/brand/youtube/ytRing1.png'), ringId: '13506:20647', badgeId: '13506:20649' },
  { name: 'TV9 Telugu', subscribers: '2.2M subscribers', avgViews: 'Avg views 640K', category: 'News', cover: ['rgba(30,136,229,0.95)', 'rgba(11,46,110,0.95)'], logo: require('../../assets/welcome/brand/youtube/ytLogo2.png'), ring: require('../../assets/welcome/brand/youtube/ytRing2.png'), ringId: '13506:20665', badgeId: '13506:20667' },
  { name: 'Aha', subscribers: '6.2M subscribers', avgViews: 'Avg views 2.3M', category: 'Entertainment', cover: ['rgba(255,122,0,0.95)', 'rgba(122,46,0,0.95)'], logo: require('../../assets/welcome/brand/youtube/ytLogo3.png'), ring: require('../../assets/welcome/brand/youtube/ytRing3.png'), ringId: '13506:20683', badgeId: '13506:20685' },
  { name: 'iDream Media', subscribers: '4.24M subscribers', avgViews: 'Avg views 980K', category: 'Entertainment', cover: ['rgba(0,163,163,0.95)', 'rgba(0,77,77,0.95)'], logo: require('../../assets/welcome/brand/youtube/ytLogo4.png'), ring: require('../../assets/welcome/brand/youtube/ytRing4.png'), ringId: '13506:20701', badgeId: '13506:20703' },
  { name: 'NTV Telugu', subscribers: '6.2M subscribers', avgViews: 'Avg views 1.4M', category: 'News', cover: ['rgba(245,180,0,0.95)', 'rgba(107,74,0,0.95)'], logo: require('../../assets/welcome/brand/youtube/ytLogo5.png'), ring: require('../../assets/welcome/brand/youtube/ytRing5.png'), ringId: '13506:20719', badgeId: '13506:20721' },
];

const FILTERS = ['All', 'News', 'Entertainment', 'Podcast', 'Tech', 'Education'] as const;

const CARD_W = 150;
const CARD_STEP = 162;

function ChannelCard({ c, rank, onAction }: { c: Channel; rank: number; onAction: SectionProps['onAction'] }) {
  return (
    <Pressable onPress={() => onAction('Channel')} style={{ width: CARD_W, height: 180, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' }}>
      <LinearGradient pointerEvents="none" colors={['#131e48', '#0b1230']} style={FILL} />
      {/* Cover */}
      <LinearGradient pointerEvents="none" colors={c.cover} locations={[0, 0.714]} start={{ x: 0.36, y: 0 }} end={{ x: 0.64, y: 1 }} style={{ position: 'absolute', left: -1, top: -1, width: 150, height: 58 }} />
      <Image source={IMG.pattern} resizeMode="stretch" style={{ position: 'absolute', left: -1, top: -1, width: 150, height: 58 }} />
      {/* Rank */}
      <View style={{ position: 'absolute', left: 109, top: 9, width: 30, height: 20, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' }}>
        <T style={{ fontFamily: 'Poppins_700Bold', fontSize: 11, lineHeight: 14, color: '#ffffff' }}>#{rank}</T>
      </View>
      {/* Logo */}
      <View style={{ position: 'absolute', left: 13, top: 31, width: 52, height: 52 }}>
        <MotionView id={c.ringId} style={{ position: 'absolute', left: -12, top: -10, width: 76, height: 76 }}>
          <Image source={c.ring} resizeMode="stretch" style={FILL} />
        </MotionView>
        <Image source={c.logo} resizeMode="cover" style={{ position: 'absolute', left: 3, top: 3, width: 46, height: 46, borderRadius: 23 }} />
        <MotionView id={c.badgeId} style={{ position: 'absolute', left: 36, top: 36, width: 18, height: 18, borderRadius: 9, backgroundColor: '#ff0033', borderWidth: 2, borderColor: '#0b1230' }}>
          <Svg width={18} height={18} viewBox="0 0 18 18" style={{ position: 'absolute', left: -2, top: -2 }}>
            <Path d="M 7.2 5.6 L 12.4 9 L 7.2 12.4 Z" fill="#ffffff" />
          </Svg>
        </MotionView>
      </View>
      <T numberOfLines={1} style={{ position: 'absolute', left: 13, top: 89, width: 124, fontFamily: 'Poppins_600SemiBold', fontSize: 13.5, lineHeight: 17.55, color: '#ffffff' }}>{c.name}</T>
      <T numberOfLines={1} style={{ position: 'absolute', left: 13, top: 109, width: 130, fontFamily: 'Poppins_400Regular', fontSize: 11, lineHeight: 14.3, color: '#b6c3e0' }}>{c.subscribers}</T>
      <T numberOfLines={1} style={{ position: 'absolute', left: 13, top: 127, width: 130, fontFamily: 'Poppins_400Regular', fontSize: 10, lineHeight: 13, color: '#8ea2cf' }}>{c.avgViews}</T>
      <View style={{ position: 'absolute', left: 13, top: 149, height: 20, borderRadius: 10, backgroundColor: '#1a2a5e', paddingHorizontal: 10, justifyContent: 'center' }}>
        <T numberOfLines={1} style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 10, lineHeight: 13, color: '#9cc8ff' }}>{c.category}</T>
      </View>
    </Pressable>
  );
}

function FilterChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    // The gradient is the pill itself (not an absolute 100% layer): chips size to their text inside a
    // horizontal ScrollView, where a percentage-sized overlay can resolve to the wrong size.
    <Pressable onPress={onPress} style={{ borderRadius: 16, boxShadow: active ? '0px 3px 6px rgba(59,130,255,0.45)' : undefined }}>
      {active ? (
        <LinearGradient colors={['#1a8cff', '#6c47ff']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ height: 32, borderRadius: 16, paddingHorizontal: 14, justifyContent: 'center' }}>
          <T style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 12, lineHeight: 18, color: '#ffffff' }}>{label}</T>
        </LinearGradient>
      ) : (
        <View style={{ height: 32, borderRadius: 16, paddingHorizontal: 13, justifyContent: 'center', backgroundColor: '#121c42', borderWidth: 1, borderColor: '#2e3f78' }}>
          <T style={{ fontFamily: 'Poppins_500Medium', fontSize: 12, lineHeight: 18, color: '#c9d6f2' }}>{label}</T>
        </View>
      )}
    </Pressable>
  );
}

export default function BrandYouTubeSection({ onAction, top }: SectionProps & { top: number }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All');
  // Keep each channel's overall rank when filtering.
  const shown = useMemo(
    () => CHANNELS.map((c, i) => ({ c, rank: i + 1 })).filter(({ c }) => filter === 'All' || c.category === filter),
    [filter],
  );

  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, top, width: 440, height: 352 }}>
      <Image source={IMG.bg} resizeMode="stretch" style={{ position: 'absolute', left: 0, top: 0, width: 440, height: 352 }} />
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 8, top: 26, width: 424, height: 300 }}>
        <T numberOfLines={1} style={{ position: 'absolute', left: 16, top: 0, fontFamily: 'Poppins_600SemiBold', fontSize: 20, lineHeight: 26, color: '#ffffff' }}>Top YouTube Channels</T>
        <T numberOfLines={1} style={{ position: 'absolute', left: 16, top: 30, width: 300, fontFamily: 'Poppins_400Regular', fontSize: 12, lineHeight: 15.6, color: '#a9b8da' }}>
          India&apos;s most-watched channels for your next collab
        </T>
        {/* View all */}
        <Pressable onPress={() => onAction('View all')} style={{ position: 'absolute', left: 324, top: 4, width: 84, height: 30, borderRadius: 15, backgroundColor: '#121c42', borderWidth: 1, borderColor: '#3b4e8c' }}>
          <T style={{ position: 'absolute', left: 13, top: 5, fontFamily: 'Poppins_500Medium', fontSize: 12, lineHeight: 15.6, color: '#ffffff' }}>View all</T>
          <Svg width={12} height={12} viewBox="0 0 12 12" style={{ position: 'absolute', left: 65, top: 8 }}>
            <Path d="M 4 2.5 L 7.5 6 L 4 9.5" stroke="#ffffff" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </Svg>
        </Pressable>
        {/* Filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ position: 'absolute', left: 16, top: 58, width: 408, height: 44 }}
          contentContainerStyle={{ alignItems: 'center', gap: 8, paddingRight: 16 }}
        >
          {FILTERS.map((f) => <FilterChip key={f} label={f} active={f === filter} onPress={() => setFilter(f)} />)}
        </ScrollView>
        {/* Channel carousel */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={CARD_STEP}
          decelerationRate="fast"
          style={{ position: 'absolute', left: 16, top: 110, width: 408, height: 184 }}
          contentContainerStyle={{ gap: CARD_STEP - CARD_W, paddingRight: 16 }}
        >
          {shown.length
            ? shown.map(({ c, rank }) => <ChannelCard key={c.name} c={c} rank={rank} onAction={onAction} />)
            : (
              <View style={{ width: 392, height: 180, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)', backgroundColor: 'rgba(19,30,72,0.5)', alignItems: 'center', justifyContent: 'center' }}>
                <T style={{ fontFamily: 'Poppins_500Medium', fontSize: 12, lineHeight: 18, color: '#a9b8da' }}>No {filter} channels yet</T>
              </View>
            )}
        </ScrollView>
      </View>
    </View>
  );
}

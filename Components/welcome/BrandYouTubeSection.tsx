// Brand home "Top YouTube Channels": Figma "Home – Brand v3" → Group 1707490871 (node 13506:20926; on the page at y 646).
// Glass sheet with orbs + silk waves (one pre-rendered image), category filter chips and a sideways channel carousel.
// Each logo ring breathes and each YouTube badge pulses, staggered per card (keyframes in motionDataBrand.ts).
// Channels are live from GET /youtube-channels (needs an account); filter chips come from their categories.
// Cover colours and logo rings cycle through the five designed cards. Average views aren't stored, so that
// line shows the verified status instead.
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import Svg, { Path } from 'react-native-svg';
import { useAuth } from '../../context/AuthContext';
import { openChannelSignup } from '../../services/channelSignup';
import { MotionView } from './keyframes';
import { channelRoute, compact, useYoutubeChannels, type YoutubeChannel } from './liveData';
import { PA } from './postsAssets';
import { FILL, T, type SectionProps } from './primitives';

const IMG = {
  bg: require('../../assets/welcome/brand/youtube/ytBg.png'),
  pattern: require('../../assets/welcome/brand/youtube/ytCoverPattern.png'),
};

// Look of each of the five designed cards (cover gradient, logo ring art, keyframe ids); cards reuse them in turn.
const STYLES = [
  { cover: ['rgba(229,57,53,0.95)', 'rgba(122,14,18,0.95)'] as const, ring: require('../../assets/welcome/brand/youtube/ytRing1.png'), ringId: '13506:20647', badgeId: '13506:20649' },
  { cover: ['rgba(30,136,229,0.95)', 'rgba(11,46,110,0.95)'] as const, ring: require('../../assets/welcome/brand/youtube/ytRing2.png'), ringId: '13506:20665', badgeId: '13506:20667' },
  { cover: ['rgba(255,122,0,0.95)', 'rgba(122,46,0,0.95)'] as const, ring: require('../../assets/welcome/brand/youtube/ytRing3.png'), ringId: '13506:20683', badgeId: '13506:20685' },
  { cover: ['rgba(0,163,163,0.95)', 'rgba(0,77,77,0.95)'] as const, ring: require('../../assets/welcome/brand/youtube/ytRing4.png'), ringId: '13506:20701', badgeId: '13506:20703' },
  { cover: ['rgba(245,180,0,0.95)', 'rgba(107,74,0,0.95)'] as const, ring: require('../../assets/welcome/brand/youtube/ytRing5.png'), ringId: '13506:20719', badgeId: '13506:20721' },
];

const CARD_W = 150;
const CARD_STEP = 162;

/** Last card in the carousel: channel owners list themselves (website form, TeamC approves). */
function ListYourChannelCard() {
  return (
    <Pressable onPress={openChannelSignup} style={{ width: CARD_W, height: 180, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,92,92,0.45)' }}>
      <LinearGradient colors={['#3a0f1d', '#1a1046', '#0d1433']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={FILL} />
      <View style={{ position: 'absolute', left: 14, top: 16, width: 38, height: 38, borderRadius: 12, backgroundColor: '#ff3d3d', alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={18} height={18} viewBox="0 0 24 24">
          <Path d="M8 5.5v13l10.5-6.5z" fill="#ffffff" />
        </Svg>
      </View>
      <T style={{ position: 'absolute', left: 14, top: 64, width: CARD_W - 24, fontFamily: 'Poppins_600SemiBold', fontSize: 15, lineHeight: 19, color: '#ffffff' }}>Own a channel?</T>
      <T style={{ position: 'absolute', left: 14, top: 86, width: CARD_W - 24, fontFamily: 'Poppins_400Regular', fontSize: 11, lineHeight: 15, color: '#c9d6f2' }}>List it on DigiTag and get paid brand ads.</T>
      <View style={{ position: 'absolute', left: 14, bottom: 14, height: 28, borderRadius: 14, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#ffffff' }}>
        <T style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 11.5, lineHeight: 16, color: '#1a1046' }}>List your channel</T>
        <Svg width={10} height={10} viewBox="0 0 12 12">
          <Path d="M 4 2.5 L 7.5 6 L 4 9.5" stroke="#1a1046" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </Svg>
      </View>
    </Pressable>
  );
}

function ChannelCard({ c, rank, onAction }: { c: YoutubeChannel; rank: number; onAction: SectionProps['onAction'] }) {
  const look = STYLES[(rank - 1) % STYLES.length];
  return (
    <Pressable onPress={() => onAction('Channel', channelRoute(c))} style={{ width: CARD_W, height: 180, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' }}>
      <LinearGradient pointerEvents="none" colors={['#131e48', '#0b1230']} style={FILL} />
      {/* Cover */}
      <LinearGradient pointerEvents="none" colors={look.cover} locations={[0, 0.714]} start={{ x: 0.36, y: 0 }} end={{ x: 0.64, y: 1 }} style={{ position: 'absolute', left: -1, top: -1, width: 150, height: 58 }} />
      <Image source={IMG.pattern} resizeMode="stretch" style={{ position: 'absolute', left: -1, top: -1, width: 150, height: 58 }} />
      {/* Rank */}
      <View style={{ position: 'absolute', left: 109, top: 9, width: 30, height: 20, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' }}>
        <T style={{ fontFamily: 'Poppins_700Bold', fontSize: 11, lineHeight: 14, color: '#ffffff' }}>#{rank}</T>
      </View>
      {/* Logo */}
      <View style={{ position: 'absolute', left: 13, top: 31, width: 52, height: 52 }}>
        <MotionView id={look.ringId} style={{ position: 'absolute', left: -12, top: -10, width: 76, height: 76 }}>
          <Image source={look.ring} resizeMode="stretch" style={FILL} />
        </MotionView>
        <Image source={c.logoUrl ? { uri: c.logoUrl } : PA.defaultAvatar} resizeMode="cover" style={{ position: 'absolute', left: 3, top: 3, width: 46, height: 46, borderRadius: 23 }} />
        <MotionView id={look.badgeId} style={{ position: 'absolute', left: 36, top: 36, width: 18, height: 18, borderRadius: 9, backgroundColor: '#ff0033', borderWidth: 2, borderColor: '#0b1230' }}>
          <Svg width={18} height={18} viewBox="0 0 18 18" style={{ position: 'absolute', left: -2, top: -2 }}>
            <Path d="M 7.2 5.6 L 12.4 9 L 7.2 12.4 Z" fill="#ffffff" />
          </Svg>
        </MotionView>
      </View>
      <T numberOfLines={1} style={{ position: 'absolute', left: 13, top: 89, width: 124, fontFamily: 'Poppins_600SemiBold', fontSize: 13.5, lineHeight: 17.55, color: '#ffffff' }}>{c.name}</T>
      <T numberOfLines={1} style={{ position: 'absolute', left: 13, top: 109, width: 130, fontFamily: 'Poppins_400Regular', fontSize: 11, lineHeight: 14.3, color: '#b6c3e0' }}>{`${compact(c.subscriberCount)} subscribers`}</T>
      <T numberOfLines={1} style={{ position: 'absolute', left: 13, top: 127, width: 130, fontFamily: 'Poppins_400Regular', fontSize: 10, lineHeight: 13, color: '#8ea2cf' }}>{c.isVerified ? 'Verified channel' : ''}</T>
      {Boolean(c.category) && (
        <View style={{ position: 'absolute', left: 13, top: 149, maxWidth: 124, height: 20, borderRadius: 10, backgroundColor: '#1a2a5e', paddingHorizontal: 10, justifyContent: 'center' }}>
          <T numberOfLines={1} style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 10, lineHeight: 13, color: '#9cc8ff' }}>{c.category}</T>
        </View>
      )}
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
  const { token } = useAuth();
  const { data: channels, loading } = useYoutubeChannels();
  const [filter, setFilter] = useState('All');
  // Chips: "All" plus every category the channels actually have.
  const filters = useMemo(
    () => ['All', ...Array.from(new Set(channels.map((c) => c.category).filter((x): x is string => Boolean(x))))],
    [channels],
  );
  // Keep each channel's overall rank when filtering.
  const shown = useMemo(
    () => channels.map((c, i) => ({ c, rank: i + 1 })).filter(({ c }) => filter === 'All' || c.category === filter),
    [channels, filter],
  );
  const empty = !token ? 'Log in to see channels' : loading ? 'Loading channels…' : filter === 'All' ? 'No channels yet' : `No ${filter} channels yet`;

  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, top, width: 440, height: 352 }}>
      <Image source={IMG.bg} resizeMode="stretch" style={{ position: 'absolute', left: 0, top: 0, width: 440, height: 352 }} />
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 8, top: 26, width: 424, height: 300 }}>
        <T numberOfLines={1} style={{ position: 'absolute', left: 16, top: 0, fontFamily: 'Poppins_600SemiBold', fontSize: 20, lineHeight: 26, color: '#ffffff' }}>Top YouTube Channels</T>
        <T numberOfLines={1} style={{ position: 'absolute', left: 16, top: 30, width: 300, fontFamily: 'Poppins_400Regular', fontSize: 12, lineHeight: 15.6, color: '#a9b8da' }}>
          India&apos;s most-watched channels for your next collab
        </T>
        {/* View all */}
        <Pressable onPress={() => onAction('View all', '/youtube-channels')} style={{ position: 'absolute', left: 324, top: 4, width: 84, height: 30, borderRadius: 15, backgroundColor: '#121c42', borderWidth: 1, borderColor: '#3b4e8c' }}>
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
          {filters.map((f) => <FilterChip key={f} label={f} active={f === filter} onPress={() => setFilter(f)} />)}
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
            ? [...shown.map(({ c, rank }) => <ChannelCard key={c.id} c={c} rank={rank} onAction={onAction} />), <ListYourChannelCard key="list-your-channel" />]
            : (
              <View style={{ width: 392, height: 180, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)', backgroundColor: 'rgba(19,30,72,0.5)', alignItems: 'center', justifyContent: 'center' }}>
                <T style={{ fontFamily: 'Poppins_500Medium', fontSize: 12, lineHeight: 18, color: '#a9b8da' }}>{empty}</T>
              </View>
            )}
        </ScrollView>
      </View>
    </View>
  );
}

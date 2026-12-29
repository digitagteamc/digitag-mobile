// Brand home "Top Creators": Figma "Home – Brand v3" → Group 1707490873 (frame 13506:32597; on the page at y 1574).
// Teal/violet sheet with an audience-network constellation and growth curve (one pre-rendered image),
// and a sideways carousel of ranked creator cards. No animations in this section's Figma frame.
// Creators are live from GET /follows/top?sort=instagram: ranked by verified Instagram followers, each
// card showing that account's followers, engagement rate and average reel views (read from Instagram
// by the backend, refreshed weekly). Brands judge reach, so no Digitag follower count here.
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import Svg, { Circle, Path } from 'react-native-svg';
import { compact, creatorRoute, useTopInstagramCreators, type TopUser } from './liveData';
import { formatEngagement } from '../InstagramStatsCard';
import { RatingPill } from '../reviews/ProfileReviews';
import { useProfileGate } from '../../context/ProfileGateContext';
import { useShortlist } from '../../services/shortlist';
import { PA } from './postsAssets';
import { T, type SectionProps } from './primitives';
import { AGENCY_TONE, BRAND_TONE, type Tone } from './tone';

// Built once per tone: Brand (Figma blue) and Agency (the same section in gold).
function buildBrandTopCreatorsSection(P: Tone) {
  const IMG_BG = (P.agency ? require('../../assets/welcome/agency/topcreators/tcBg.png') : require('../../assets/welcome/brand/topcreators/tcBg.png'));

  const CARD_W = 160;
  const CARD_STEP = 172;

  const GLASS_CHIP = { backgroundColor: P.c('rgba(10,18,54,0.6)'), borderWidth: 1, borderColor: P.c('rgba(255,255,255,0.25)'), alignItems: 'center', justifyContent: 'center' } as const;

  function CreatorCard({ c, rank, onAction }: { c: TopUser; rank: number; onAction: SectionProps['onAction'] }) {
    const shortlist = useShortlist();
    const { requireProfile, isNewUser } = useProfileGate();
    const ig = c.instagram;
    const niche = c.categoryNames?.length ? c.categoryNames.slice(0, 2).join(' · ') : (c.location || 'Creator');
    // Children sit inside the card's 1pt border, so Figma positions are shifted by −1.
    return (
      <Pressable onPress={() => onAction('Creator', creatorRoute(c.id))} style={{ width: CARD_W, height: 240, borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: P.c('rgba(255,255,255,0.1)') }}>
        <LinearGradient pointerEvents="none" colors={[P.c('#16204a'), P.c('#0d1330')]} style={{ position: 'absolute', left: -1, top: -1, width: CARD_W, height: 240 }} />
        <Image source={c.profilePicture ? { uri: c.profilePicture } : PA.defaultAvatar} resizeMode="cover" style={{ position: 'absolute', left: -1, top: -1, width: CARD_W, height: 140 }} />
        <LinearGradient pointerEvents="none" colors={[P.c('rgba(22,32,74,0)'), P.c('#16204a')]} style={{ position: 'absolute', left: -1, top: 81, width: CARD_W, height: 60 }} />
        {/* Rank */}
        <View style={[GLASS_CHIP, { position: 'absolute', left: 9, top: 9, width: 34, height: 22, borderRadius: 11 }]}>
          <T style={{ fontFamily: 'Poppins_700Bold', fontSize: 11, lineHeight: 16, color: P.c('#ffffff') }}>#{rank}</T>
        </View>
        {/* Shortlist: Brands and Agencies only (a Creator / Freelancer looking at this tab can't save) */}
        {(shortlist.canShortlist || isNewUser) && (
          <Pressable onPress={() => { if (!isNewUser || requireProfile('shortlist creators')) shortlist.toggle(c.id); }} hitSlop={6} style={[GLASS_CHIP, { position: 'absolute', left: 119, top: 9, width: 30, height: 30, borderRadius: 15 }]}>
            <Svg width={11} height={15} viewBox="-1 -1 11 15">
              <Path d="M 0 0 L 9 0 L 9 13 L 4.5 10 L 0 13 Z" stroke={P.c("#ffffff")} strokeWidth={1.6} strokeLinejoin="round" fill={shortlist.isShortlisted(c.id) ? P.c("#ffffff") : "none"} />
            </Svg>
          </Pressable>
        )}
        {/* Collab rating, on the photo's lower edge */}
        <RatingPill summary={c.rating} size={10.5} chip style={{ position: 'absolute', left: 9, top: 114 }} />
        {/* Name + blue tick (Instagram verified) */}
        <View style={{ position: 'absolute', left: 11, top: 145, width: 140, height: 18, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <T numberOfLines={1} style={{ flexShrink: 1, fontFamily: 'Poppins_600SemiBold', fontSize: 13.5, lineHeight: 18, color: P.c('#ffffff') }}>{c.name || 'Creator'}</T>
          {c.isVerified && (
            <Svg width={14} height={14} viewBox="0 0 14 14">
              <Circle cx={7} cy={7} r={7} fill={P.c("#1a8cff")} />
              <Path d="M 4 7.2 L 6.1 9.2 L 10 5" stroke={P.c("#ffffff")} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </Svg>
          )}
        </View>
        <T numberOfLines={1} style={{ position: 'absolute', left: 11, top: 164, width: 136, fontFamily: 'Poppins_400Regular', fontSize: 11, lineHeight: 16, color: P.c('#b4c0de') }}>{niche}</T>
        <View style={{ position: 'absolute', left: 11, top: 189, width: 136, height: 1, backgroundColor: P.c('rgba(255,255,255,0.08)') }} />
        {/* Instagram stats: followers · engagement rate · average reel views */}
        {[
          { x: 11, w: 42, value: ig?.followers != null ? compact(ig.followers) : '—', label: 'Followers', color: '#ffffff' },
          { x: 59, w: 44, value: formatEngagement(ig?.engagementRate), label: 'Eng. rate', color: '#7cf0b4' },
          { x: 109, w: 40, value: ig?.avgReelViews != null ? compact(ig.avgReelViews) : '—', label: 'Avg views', color: '#ffffff' },
        ].map((s, i) => (
          <React.Fragment key={s.label}>
            {i > 0 && <View style={{ position: 'absolute', left: s.x - 5, top: 199, width: 1, height: 28, backgroundColor: P.c('rgba(255,255,255,0.08)') }} />}
            <T numberOfLines={1} adjustsFontSizeToFit style={{ position: 'absolute', left: s.x, top: 197, width: s.w, fontFamily: 'Poppins_600SemiBold', fontSize: 12.5, lineHeight: 16, color: P.c(s.color) }}>{s.value}</T>
            <T numberOfLines={1} adjustsFontSizeToFit style={{ position: 'absolute', left: s.x, top: 214, width: s.w, fontFamily: 'Poppins_400Regular', fontSize: 9, lineHeight: 14, color: P.c('#8ea2cf') }}>{s.label}</T>
          </React.Fragment>
        ))}
      </Pressable>
    );
  }

  function BrandTopCreatorsSection({ onAction, top }: SectionProps & { top: number }) {
    const { data: creators, loading } = useTopInstagramCreators(10);
    return (
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, top, width: 440, height: 356 }}>
        <Image source={IMG_BG} resizeMode="stretch" style={{ position: 'absolute', left: 0, top: 0, width: 440, height: 356 }} />
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 24, top: 26, width: 392, height: 304 }}>
          <T numberOfLines={1} style={{ position: 'absolute', left: 0, top: 0, fontFamily: 'Poppins_600SemiBold', fontSize: 20, lineHeight: 26, color: P.c('#ffffff') }}>Top Creators</T>
          <T numberOfLines={1} style={{ position: 'absolute', left: 0, top: 30, fontFamily: 'Poppins_400Regular', fontSize: 12, lineHeight: 16, color: P.c('#b4c0de') }}>Ranked by verified Instagram followers</T>
          {/* View all */}
          <Pressable onPress={() => onAction('View all', '/All-creators')} style={{ position: 'absolute', left: 308, top: 0, width: 84, height: 30, borderRadius: 15, backgroundColor: P.c('#121c42'), borderWidth: 1, borderColor: P.c('#3b4e8c') }}>
            <T style={{ position: 'absolute', left: 13, top: 5, fontFamily: 'Poppins_500Medium', fontSize: 12, lineHeight: 18, color: P.c('#ffffff') }}>View all</T>
            <Svg width={12} height={12} viewBox="0 0 12 12" style={{ position: 'absolute', left: 65, top: 8 }}>
              <Path d="M 4 2.5 L 7.5 6 L 4 9.5" stroke={P.c("#ffffff")} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </Svg>
          </Pressable>
          {/* Creator carousel (runs to the sheet's right edge, as in Figma) */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={CARD_STEP}
            decelerationRate="fast"
            style={{ position: 'absolute', left: 0, top: 64, width: 408, height: 252 }}
            contentContainerStyle={{ gap: CARD_STEP - CARD_W, paddingRight: 16 }}
          >
            {creators.map((c, i) => <CreatorCard key={c.id} c={c} rank={i + 1} onAction={onAction} />)}
            {creators.length === 0 && (
              <T style={{ width: 392, paddingTop: 100, textAlign: 'center', fontFamily: 'Poppins_400Regular', fontSize: 12, color: P.c('#b4c0de') }}>
                {loading ? 'Loading creators…' : 'No creators yet'}
              </T>
            )}
          </ScrollView>
        </View>
      </View>
    );
  }

  return BrandTopCreatorsSection;
}

export default buildBrandTopCreatorsSection(BRAND_TONE);
/** Agency home: this section in gold. */
export const AgencyTopCreatorsSection = buildBrandTopCreatorsSection(AGENCY_TONE);

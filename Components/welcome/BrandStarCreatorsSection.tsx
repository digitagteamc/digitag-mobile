// Brand home "Star Creators": Figma "Home – Brand v3" → "Section BG / Star Creators" (13506:22095; on the page at y 1950).
// Indigo sheet with soft glows and a starfield (one pre-rendered image), a sideways carousel of star creator cards
// and a "View All creators" button. Each avatar's ring and photo breathe, staggered card by card
// (keyframes in motionDataBrand.ts). In Figma the content sits inside the sheet frame (8, 6), so positions here
// include that offset.
// Creators are live: GET /follows/top?featured=true (premium / verified first, then the most followed).
// The app has no ratings, so the design's rating chip shows the Pro / Verified status instead.
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import Svg, { Path } from 'react-native-svg';
import { MotionView } from './keyframes';
import { compact, creatorRoute, useTopCreators, type TopUser } from './liveData';
import { formatEngagement } from '../InstagramStatsCard';
import { RatingPill } from '../reviews/ProfileReviews';
import { PA } from './postsAssets';
import { FILL, T, type SectionProps } from './primitives';
import { AGENCY_TONE, BRAND_TONE, type Tone } from './tone';

// Built once per tone: Brand (Figma blue) and Agency (the same section in gold).
function buildBrandStarCreatorsSection(P: Tone) {
  const IMG = {
    bg: (P.agency ? require('../../assets/welcome/agency/starcreators/scBg.png') : require('../../assets/welcome/brand/starcreators/scBg.png')),
  };

  // Figma keyframe ids for the breathing ring / photo of each of the five designed cards; reused in turn.
  const MOTION_IDS = [
    { ringId: '13506:22164', photoId: '13506:22165' },
    { ringId: '13506:22180', photoId: '13506:22181' },
    { ringId: '13506:22196', photoId: '13506:22197' },
    { ringId: '13506:22212', photoId: '13506:22213' },
    { ringId: '13506:22228', photoId: '13506:22229' },
  ];

  const CARD_W = 152;
  const CARD_GAP = 14;

  function StarCard({ s, index, onAction }: { s: TopUser; index: number; onAction: SectionProps['onAction'] }) {
    const { ringId, photoId } = MOTION_IDS[index % MOTION_IDS.length];
    // Premium isn't offered, so the only status shown is Instagram verification.
    const badge = s.isVerified ? '✓ Verified' : null;
    // Only verified platforms get an icon (the old combined YouTube · Instagram · Facebook image
    // showed all three for anyone with a handle).
    const verifiedIcons = [
      (s.instagramVerified ?? s.isVerified) && { name: 'logo-instagram' as const, color: '#E1306C' },
      s.youtubeVerified && { name: 'logo-youtube' as const, color: '#FF0000' },
      s.facebookVerified && { name: 'logo-facebook' as const, color: '#1877F2' },
    ].filter(Boolean) as { name: 'logo-instagram' | 'logo-youtube' | 'logo-facebook'; color: string }[];
    const ig = s.instagram;
    // Children sit inside the card's 1pt border, so Figma positions are shifted by −1.
    return (
      <Pressable onPress={() => onAction('Star Creator', creatorRoute(s.id))} style={{ width: CARD_W, height: 186, borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: P.c('rgba(255,255,255,0.1)') }}>
        <LinearGradient pointerEvents="none" colors={[P.c('#0b1020'), P.c('#111827')]} style={{ position: 'absolute', left: -1, top: -1, width: CARD_W, height: 186 }} />
        {/* Avatar: gradient ring + photo, both breathing */}
        <View style={{ position: 'absolute', left: 16, top: 16, width: 56, height: 56 }}>
          <MotionView id={ringId} style={{ position: 'absolute', left: 0, top: 0, width: 56, height: 56, borderRadius: 28, overflow: 'hidden' }}>
            <LinearGradient colors={[P.c('#5daeff'), P.c('#8b6cff')]} start={{ x: 0.08, y: -0.06 }} end={{ x: 0.68, y: 0.74 }} style={FILL} />
          </MotionView>
          <MotionView id={photoId} style={{ position: 'absolute', left: 3, top: 3, width: 50, height: 50 }}>
            <Image source={s.profilePicture ? { uri: s.profilePicture } : PA.defaultAvatar} resizeMode="cover" style={{ width: 50, height: 50, borderRadius: 25 }} />
          </MotionView>
        </View>
        {/* The design's rating slot: collab rating when they have one, else Pro / Verified */}
        {s.rating?.count ? (
          <RatingPill summary={s.rating} size={10.5} style={{ position: 'absolute', right: 12, top: 13, height: 20, paddingHorizontal: 8, borderRadius: 10, backgroundColor: P.c('rgba(255,255,255,0.08)') }} />
        ) : badge && (
          <View style={{ position: 'absolute', right: 12, top: 13, height: 20, paddingHorizontal: 8, borderRadius: 10, backgroundColor: P.c('rgba(255,255,255,0.08)'), alignItems: 'center', justifyContent: 'center' }}>
            <T style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 10, lineHeight: 15, color: P.c('#e9d9a6') }}>{badge}</T>
          </View>
        )}
        <T numberOfLines={1} style={{ position: 'absolute', left: 16, top: 84, width: 122, fontFamily: 'Poppins_600SemiBold', fontSize: 14, lineHeight: 21, color: P.c('#ffffff') }}>{s.name || 'Creator'}</T>
        <View style={{ position: 'absolute', left: 16, top: 117, maxWidth: 122, height: 23, borderRadius: 100, paddingHorizontal: 10, justifyContent: 'center', backgroundColor: P.c('rgba(255,255,255,0.1)') }}>
          <T numberOfLines={1} style={{ fontFamily: 'Poppins_500Medium', fontSize: 10, lineHeight: 15, color: P.c('#dce2f2') }}>{s.categoryNames?.[0] || s.location || 'Creator'}</T>
        </View>
        {/* Instagram: followers · engagement rate · average reel views; the platform icons
            when Instagram gave no numbers yet */}
        {ig ? (
          [
            { x: 16, w: 38, value: ig.followers != null ? compact(ig.followers) : '—', label: 'Followers' },
            { x: 58, w: 40, value: formatEngagement(ig.engagementRate), label: 'Eng.' },
            { x: 102, w: 38, value: ig.avgReelViews != null ? compact(ig.avgReelViews) : '—', label: 'Avg views' },
          ].map((st) => (
            <React.Fragment key={st.label}>
              <T numberOfLines={1} adjustsFontSizeToFit style={{ position: 'absolute', left: st.x, top: 147, width: st.w, fontFamily: 'Poppins_600SemiBold', fontSize: 11.5, lineHeight: 15, color: P.c('#ffffff') }}>{st.value}</T>
              <T numberOfLines={1} adjustsFontSizeToFit style={{ position: 'absolute', left: st.x, top: 162, width: st.w, fontFamily: 'Poppins_400Regular', fontSize: 8.5, lineHeight: 12, color: P.c('#9aa6c4') }}>{st.label}</T>
            </React.Fragment>
          ))
        ) : verifiedIcons.length > 0 && (
          <View style={{ position: 'absolute', left: 16, top: 150, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {verifiedIcons.map((ic) => <Ionicons key={ic.name} name={ic.name} size={16} color={ic.color} />)}
            {s.youtubeVerified && s.youtubeFollowers != null && (
              <T numberOfLines={1} style={{ fontFamily: 'Poppins_500Medium', fontSize: 10, lineHeight: 15, color: P.c('#dce2f2') }}>{compact(s.youtubeFollowers)} subs</T>
            )}
          </View>
        )}
      </Pressable>
    );
  }

  function BrandStarCreatorsSection({ onAction, top }: SectionProps & { top: number }) {
    const { data: stars, loading } = useTopCreators(true, 10);
    return (
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, top, width: 440, height: 378 }}>
        <Image source={IMG.bg} resizeMode="stretch" style={{ position: 'absolute', left: 0, top: 0, width: 440, height: 378 }} />
        <T numberOfLines={1} style={{ position: 'absolute', left: 32, top: 32, fontFamily: 'Poppins_600SemiBold', fontSize: 20, lineHeight: 26, color: P.c('#ffffff') }}>Star Creators</T>
        <T numberOfLines={1} style={{ position: 'absolute', left: 32, top: 64, fontFamily: 'Poppins_400Regular', fontSize: 12, lineHeight: 18, color: P.c('#b4c0de') }}>Instagram-verified creators, most followed first</T>
        {/* Carousel row: clipped at the sheet's right edge, as in Figma */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={CARD_W + CARD_GAP}
          decelerationRate="fast"
          style={{ position: 'absolute', left: 32, top: 102, width: 400, height: 186 }}
          contentContainerStyle={{ gap: CARD_GAP, paddingRight: 16 }}
        >
          {stars.map((s, i) => <StarCard key={s.id} s={s} index={i} onAction={onAction} />)}
          {stars.length === 0 && (
            <T style={{ width: 376, paddingTop: 80, textAlign: 'center', fontFamily: 'Poppins_400Regular', fontSize: 12, color: P.c('#b4c0de') }}>
              {loading ? 'Loading creators…' : 'No creators yet'}
            </T>
          )}
        </ScrollView>
        {/* View All creators */}
        <Pressable onPress={() => onAction('View All creators', '/All-creators')} style={{ position: 'absolute', left: 24, top: 304, width: 392, height: 48, borderRadius: 24, boxShadow: P.c('0px 8px 9px -4px rgba(26,140,255,0.4)') }}>
          <LinearGradient colors={[P.c('#1a8cff'), P.c('#6633e5')]} locations={[0.2, 0.85]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ height: 48, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <T style={{ fontFamily: 'Poppins_500Medium', fontSize: 16, lineHeight: 21, color: P.c('#ffffff') }}>View All creators</T>
            <Svg width={16} height={16} viewBox="0 0 16 16">
              <Path d="M 3 8 L 13 8 M 13 8 L 9 4 M 13 8 L 9 12" stroke={P.c("#ffffff")} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </Svg>
          </LinearGradient>
        </Pressable>
      </View>
    );
  }

  return BrandStarCreatorsSection;
}

export default buildBrandStarCreatorsSection(BRAND_TONE);
/** Agency home: this section in gold. */
export const AgencyStarCreatorsSection = buildBrandStarCreatorsSection(AGENCY_TONE);

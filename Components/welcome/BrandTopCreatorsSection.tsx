// Brand home "Top Creators": Figma "Home – Brand v3" → Group 1707490873 (frame 13506:32597; on the page at y 1574).
// Teal/violet sheet with an audience-network constellation and growth curve (one pre-rendered image),
// and a sideways carousel of ranked creator cards. No animations in this section's Figma frame.
// Creators are static from Figma for now; swap CREATORS for the suggestions data later.
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { T, type SectionProps } from './primitives';

const IMG_BG = require('../../assets/welcome/brand/topcreators/tcBg.png');

type Creator = { name: string; niche: string; followers: string; engagement: string; photo: number };

const CREATORS: Creator[] = [
  { name: 'Priya Sharma', niche: 'Fashion · Beauty', followers: '1.2M', engagement: '4.8%', photo: require('../../assets/welcome/brand/topcreators/tcPhoto1.jpg') },
  { name: 'FreshBrew Co.', niche: 'Entertainment', followers: '860K', engagement: '5.2%', photo: require('../../assets/welcome/brand/topcreators/tcPhoto2.jpg') },
  { name: 'Aadhya Sharma', niche: 'Beauty', followers: '640K', engagement: '6.1%', photo: require('../../assets/welcome/brand/topcreators/tcPhoto3.jpg') },
  { name: 'Keshav Reddy', niche: 'News', followers: '520K', engagement: '3.9%', photo: require('../../assets/welcome/brand/topcreators/tcPhoto4.jpg') },
  { name: 'Rohit Nair', niche: 'Podcast', followers: '410K', engagement: '7.4%', photo: require('../../assets/welcome/brand/topcreators/tcPhoto5.jpg') },
  { name: 'Rudrakshika', niche: 'Beauty', followers: '380K', engagement: '5.6%', photo: require('../../assets/welcome/brand/topcreators/tcPhoto6.jpg') },
];

const CARD_W = 160;
const CARD_STEP = 172;

const GLASS_CHIP = { backgroundColor: 'rgba(10,18,54,0.6)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' } as const;

function CreatorCard({ c, rank, onAction }: { c: Creator; rank: number; onAction: SectionProps['onAction'] }) {
  // Children sit inside the card's 1pt border, so Figma positions are shifted by −1.
  return (
    <Pressable onPress={() => onAction('Creator')} style={{ width: CARD_W, height: 240, borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' }}>
      <LinearGradient pointerEvents="none" colors={['#16204a', '#0d1330']} style={{ position: 'absolute', left: -1, top: -1, width: CARD_W, height: 240 }} />
      <Image source={c.photo} resizeMode="cover" style={{ position: 'absolute', left: -1, top: -1, width: CARD_W, height: 140 }} />
      <LinearGradient pointerEvents="none" colors={['rgba(22,32,74,0)', '#16204a']} style={{ position: 'absolute', left: -1, top: 81, width: CARD_W, height: 60 }} />
      {/* Rank */}
      <View style={[GLASS_CHIP, { position: 'absolute', left: 9, top: 9, width: 34, height: 22, borderRadius: 11 }]}>
        <T style={{ fontFamily: 'Poppins_700Bold', fontSize: 11, lineHeight: 16, color: '#ffffff' }}>#{rank}</T>
      </View>
      {/* Shortlist */}
      <Pressable onPress={() => onAction('Shortlist')} hitSlop={6} style={[GLASS_CHIP, { position: 'absolute', left: 119, top: 9, width: 30, height: 30, borderRadius: 15 }]}>
        <Svg width={11} height={15} viewBox="-1 -1 11 15">
          <Path d="M 0 0 L 9 0 L 9 13 L 4.5 10 L 0 13 Z" stroke="#ffffff" strokeWidth={1.6} strokeLinejoin="round" fill="none" />
        </Svg>
      </Pressable>
      {/* Name + verified */}
      <View style={{ position: 'absolute', left: 11, top: 145, width: 140, height: 18, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <T numberOfLines={1} style={{ flexShrink: 1, fontFamily: 'Poppins_600SemiBold', fontSize: 13.5, lineHeight: 18, color: '#ffffff' }}>{c.name}</T>
        <Svg width={14} height={14} viewBox="0 0 14 14">
          <Circle cx={7} cy={7} r={7} fill="#1a8cff" />
          <Path d="M 4 7.2 L 6.1 9.2 L 10 5" stroke="#ffffff" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </Svg>
      </View>
      <T numberOfLines={1} style={{ position: 'absolute', left: 11, top: 164, width: 136, fontFamily: 'Poppins_400Regular', fontSize: 11, lineHeight: 16, color: '#b4c0de' }}>{c.niche}</T>
      <View style={{ position: 'absolute', left: 11, top: 189, width: 136, height: 1, backgroundColor: 'rgba(255,255,255,0.08)' }} />
      {/* Stats */}
      <T style={{ position: 'absolute', left: 11, top: 197, fontFamily: 'Poppins_600SemiBold', fontSize: 12.5, lineHeight: 16, color: '#ffffff' }}>{c.followers}</T>
      <T style={{ position: 'absolute', left: 11, top: 214, fontFamily: 'Poppins_400Regular', fontSize: 9.5, lineHeight: 14, color: '#8ea2cf' }}>Followers</T>
      <View style={{ position: 'absolute', left: 79, top: 199, width: 1, height: 28, backgroundColor: 'rgba(255,255,255,0.08)' }} />
      <T style={{ position: 'absolute', left: 91, top: 197, fontFamily: 'Poppins_600SemiBold', fontSize: 12.5, lineHeight: 16, color: '#7cf0b4' }}>{c.engagement}</T>
      <T style={{ position: 'absolute', left: 91, top: 214, fontFamily: 'Poppins_400Regular', fontSize: 9.5, lineHeight: 14, color: '#8ea2cf' }}>Engagement</T>
    </Pressable>
  );
}

export default function BrandTopCreatorsSection({ onAction, top }: SectionProps & { top: number }) {
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, top, width: 440, height: 356 }}>
      <Image source={IMG_BG} resizeMode="stretch" style={{ position: 'absolute', left: 0, top: 0, width: 440, height: 356 }} />
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 24, top: 26, width: 392, height: 304 }}>
        <T numberOfLines={1} style={{ position: 'absolute', left: 0, top: 0, fontFamily: 'Poppins_600SemiBold', fontSize: 20, lineHeight: 26, color: '#ffffff' }}>Top Creators</T>
        <T numberOfLines={1} style={{ position: 'absolute', left: 0, top: 30, fontFamily: 'Poppins_400Regular', fontSize: 12, lineHeight: 16, color: '#b4c0de' }}>Most booked by brands this month</T>
        {/* View all */}
        <Pressable onPress={() => onAction('View all')} style={{ position: 'absolute', left: 308, top: 0, width: 84, height: 30, borderRadius: 15, backgroundColor: '#121c42', borderWidth: 1, borderColor: '#3b4e8c' }}>
          <T style={{ position: 'absolute', left: 13, top: 5, fontFamily: 'Poppins_500Medium', fontSize: 12, lineHeight: 18, color: '#ffffff' }}>View all</T>
          <Svg width={12} height={12} viewBox="0 0 12 12" style={{ position: 'absolute', left: 65, top: 8 }}>
            <Path d="M 4 2.5 L 7.5 6 L 4 9.5" stroke="#ffffff" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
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
          {CREATORS.map((c, i) => <CreatorCard key={c.name} c={c} rank={i + 1} onAction={onAction} />)}
        </ScrollView>
      </View>
    </View>
  );
}

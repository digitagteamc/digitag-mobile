// Brand home "Creators by location": Figma "Home – Brand v3" → Group 1707490874 (frame 13506:28613; on the page at y 2728).
// Navy sheet with map contours, a route between glowing pins (one pre-rendered image), a "Near you" city card and a
// sideways "More cities" carousel. No animations in this section's Figma frame.
// Cities are static from Figma for now; swap NEAR / CITIES for real data later.
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
import React from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { FILL, T, type SectionProps } from './primitives';

const IMG = {
  bg: require('../../assets/welcome/brand/location/locBg.png'),
  nearBg: require('../../assets/welcome/brand/location/locNearBg.png'), // card gradient + deco rings + edge
  pin: require('../../assets/welcome/brand/location/locPin.png'),
};

const NEAR = { city: 'Hyderabad', stats: '1,240 creators · 32 categories', art: require('../../assets/welcome/brand/location/locHyderabad.png') };

// City art = Figma's sky gradient + cropped landmark photo + top sheen, pre-rendered at 3x.
const CITIES = [
  { name: 'Mumbai', count: '3.4K creators', art: require('../../assets/welcome/brand/location/locCity1.png') },
  { name: 'Delhi', count: '2.8K creators', art: require('../../assets/welcome/brand/location/locCity2.png') },
  { name: 'Bengaluru', count: '2.1K creators', art: require('../../assets/welcome/brand/location/locCity3.png') },
  { name: 'Chennai', count: '1.1K creators', art: require('../../assets/welcome/brand/location/locCity4.png') },
  { name: 'Kolkata', count: '980 creators', art: require('../../assets/welcome/brand/location/locCity5.png') },
  { name: 'Pune', count: '860 creators', art: require('../../assets/welcome/brand/location/locCity6.png') },
  { name: 'Gurugram', count: '720 creators', art: require('../../assets/welcome/brand/location/locCity7.png') },
];

const CITY_W = 112;
const CITY_GAP = 10;

function CityCard({ c, onAction }: { c: (typeof CITIES)[number]; onAction: SectionProps['onAction'] }) {
  // Content sits inside the 1.5pt border, so Figma positions are shifted by −1.5.
  return (
    <Pressable onPress={() => onAction('City')} style={{ width: CITY_W, height: 120, borderRadius: 22, overflow: 'hidden', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.55)', boxShadow: '0px 8px 4px rgba(0,5,31,0.45)' }}>
      <Image source={c.art} resizeMode="stretch" style={{ position: 'absolute', left: -1.5, top: -1.5, width: CITY_W, height: 120 }} />
      <T numberOfLines={1} style={{ position: 'absolute', left: 10.5, top: 8.5, width: 92, fontFamily: 'Poppins_600SemiBold', fontSize: 13, lineHeight: 16, color: '#0b1533' }}>{c.name}</T>
      <View style={{ position: 'absolute', left: 10.5, top: 28.5, height: 18, borderRadius: 9, paddingHorizontal: 8, justifyContent: 'center', backgroundColor: 'rgba(11,21,51,0.85)' }}>
        <T numberOfLines={1} style={{ fontFamily: 'Poppins_500Medium', fontSize: 9.5, lineHeight: 12, color: '#ffffff' }}>{c.count}</T>
      </View>
    </Pressable>
  );
}

export default function BrandLocationSection({ onAction, top }: SectionProps & { top: number }) {
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, top, width: 440, height: 418 }}>
      <Image source={IMG.bg} resizeMode="stretch" style={{ position: 'absolute', left: 0, top: 0, width: 440, height: 418 }} />
      <T numberOfLines={1} style={{ position: 'absolute', left: 24, top: 26, fontFamily: 'Poppins_600SemiBold', fontSize: 20, lineHeight: 26, color: '#ffffff' }}>Creators by location</T>
      <T numberOfLines={1} style={{ position: 'absolute', left: 24, top: 56, fontFamily: 'Poppins_400Regular', fontSize: 12, lineHeight: 16, color: '#b4c0de' }}>Discover creators across India&apos;s top cities</T>
      {/* View all */}
      <Pressable onPress={() => onAction('View all')} style={{ position: 'absolute', left: 332, top: 26, width: 84, height: 30, borderRadius: 15, backgroundColor: '#121c42', borderWidth: 1, borderColor: '#3b4e8c' }}>
        <T style={{ position: 'absolute', left: 13, top: 5, fontFamily: 'Poppins_500Medium', fontSize: 12, lineHeight: 18, color: '#ffffff' }}>View all</T>
        <Svg width={12} height={12} viewBox="0 0 12 12" style={{ position: 'absolute', left: 65, top: 8 }}>
          <Path d="M 4 2.5 L 7.5 6 L 4 9.5" stroke="#ffffff" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </Svg>
      </Pressable>
      {/* Near You card */}
      <Pressable onPress={() => onAction('Near you')} style={{ position: 'absolute', left: 24, top: 90, width: 392, height: 132 }}>
        <Image source={IMG.nearBg} resizeMode="stretch" style={FILL} />
        <View style={{ position: 'absolute', left: 18, top: 24, width: 94, height: 24, borderRadius: 12, backgroundColor: 'rgba(10,18,54,0.5)' }}>
          <Image source={IMG.pin} resizeMode="stretch" style={{ position: 'absolute', left: 10, top: 4, width: 14, height: 15 }} />
          <T style={{ position: 'absolute', left: 28, top: 4, fontFamily: 'Poppins_500Medium', fontSize: 11, lineHeight: 16, color: '#dcebff' }}>Near you</T>
        </View>
        <T numberOfLines={1} style={{ position: 'absolute', left: 18, top: 54, width: 250, fontFamily: 'Poppins_700Bold', fontSize: 22, lineHeight: 28, color: '#ffffff' }}>{NEAR.city}</T>
        <T numberOfLines={1} style={{ position: 'absolute', left: 18, top: 84, width: 250, fontFamily: 'Poppins_400Regular', fontSize: 11.5, lineHeight: 16, color: '#d3e0ff' }}>{NEAR.stats}</T>
        <View style={{ position: 'absolute', left: 278, top: 12, width: 100, height: 108, borderRadius: 16, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.55)', overflow: 'hidden', boxShadow: '0px 6px 7px rgba(0,5,31,0.4)' }}>
          <Image source={NEAR.art} resizeMode="stretch" style={{ width: 97, height: 105 }} />
        </View>
      </Pressable>
      <T style={{ position: 'absolute', left: 24, top: 242, fontFamily: 'Poppins_600SemiBold', fontSize: 13, lineHeight: 18, color: '#e6ecfa' }}>More cities</T>
      {/* City carousel (runs to the sheet's right edge, as in Figma) */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={CITY_W + CITY_GAP}
        decelerationRate="fast"
        style={{ position: 'absolute', left: 24, top: 272, width: 408, height: 136 }}
        contentContainerStyle={{ gap: CITY_GAP, paddingRight: 16 }}
      >
        {CITIES.map((c) => <CityCard key={c.name} c={c} onAction={onAction} />)}
      </ScrollView>
    </View>
  );
}

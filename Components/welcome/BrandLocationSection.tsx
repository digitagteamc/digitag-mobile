// Brand home "Creators by location": Figma "Home – Brand v3" → Group 1707490874 (frame 13506:28613; on the page at y 2728).
// Navy sheet with map contours, a route between glowing pins (one pre-rendered image), a "Near you" city card and a
// sideways "More cities" carousel. No animations in this section's Figma frame.
// Cities are live: creator counts per city from GET /follows/cities; "Near you" is the viewer's own city
// (falls back to the top city, labelled "Top city"). The Figma landmark art is kept for the cities it shows;
// any other city gets a plain sky card instead of someone else's skyline.
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import Svg, { Path } from 'react-native-svg';
import { useCreatorCities, type CityStat } from './liveData';
import { FILL, T, type SectionProps } from './primitives';
import { AGENCY_TONE, BRAND_TONE, type Tone } from './tone';

// Built once per tone: Brand (Figma blue) and Agency (the same section in gold).
function buildBrandLocationSection(P: Tone) {
  const IMG = {
    bg: (P.agency ? require('../../assets/welcome/agency/location/locBg.png') : require('../../assets/welcome/brand/location/locBg.png')),
    nearBg: (P.agency ? require('../../assets/welcome/agency/location/locNearBg.png') : require('../../assets/welcome/brand/location/locNearBg.png')), // card gradient + deco rings + edge
    pin: (P.agency ? require('../../assets/welcome/agency/location/locPin.png') : require('../../assets/welcome/brand/location/locPin.png')),
  };

  // City art = Figma's sky gradient + cropped landmark photo + top sheen, pre-rendered at 3x.
  const CITY_ART: Record<string, number> = {
    hyderabad: require('../../assets/welcome/brand/location/locHyderabad.png'),
    mumbai: require('../../assets/welcome/brand/location/locCity1.png'),
    delhi: require('../../assets/welcome/brand/location/locCity2.png'),
    'new delhi': require('../../assets/welcome/brand/location/locCity2.png'),
    bengaluru: require('../../assets/welcome/brand/location/locCity3.png'),
    bangalore: require('../../assets/welcome/brand/location/locCity3.png'),
    chennai: require('../../assets/welcome/brand/location/locCity4.png'),
    kolkata: require('../../assets/welcome/brand/location/locCity5.png'),
    pune: require('../../assets/welcome/brand/location/locCity6.png'),
    gurugram: require('../../assets/welcome/brand/location/locCity7.png'),
    gurgaon: require('../../assets/welcome/brand/location/locCity7.png'),
  };

  const CITY_W = 112;
  const CITY_GAP = 10;

  const creatorsLabel = (n: number) => `${n.toLocaleString('en-IN')} creator${n === 1 ? '' : 's'}`;

  const cityRoute = (city: string) => ({
    pathname: '/people-results',
    params: { title: `Creators in ${city}`, role: 'CREATOR', location: city },
  });

  function CityArt({ city, width, height }: { city: string; width: number; height: number }) {
    const art = CITY_ART[city.toLowerCase()];
    if (art) return <Image source={art} resizeMode="stretch" style={{ width, height }} />;
    return <LinearGradient colors={[P.c('#9fd3ff'), P.c('#dfefff')]} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={{ width, height }} />;
  }

  function CityCard({ c, onAction }: { c: CityStat; onAction: SectionProps['onAction'] }) {
    // Content sits inside the 1.5pt border, so Figma positions are shifted by −1.5.
    return (
      <Pressable onPress={() => onAction('City', cityRoute(c.city))} style={{ width: CITY_W, height: 120, borderRadius: 22, overflow: 'hidden', borderWidth: 1.5, borderColor: P.c('rgba(255,255,255,0.55)'), boxShadow: P.c('0px 8px 4px rgba(0,5,31,0.45)') }}>
        <View style={{ position: 'absolute', left: -1.5, top: -1.5 }}>
          <CityArt city={c.city} width={CITY_W} height={120} />
        </View>
        <T numberOfLines={1} style={{ position: 'absolute', left: 10.5, top: 8.5, width: 92, fontFamily: 'Poppins_600SemiBold', fontSize: 13, lineHeight: 16, color: P.c('#0b1533') }}>{c.city}</T>
        <View style={{ position: 'absolute', left: 10.5, top: 28.5, height: 18, borderRadius: 9, paddingHorizontal: 8, justifyContent: 'center', backgroundColor: P.c('rgba(11,21,51,0.85)') }}>
          <T numberOfLines={1} style={{ fontFamily: 'Poppins_500Medium', fontSize: 9.5, lineHeight: 12, color: P.c('#ffffff') }}>{creatorsLabel(c.count)}</T>
        </View>
      </Pressable>
    );
  }

  function BrandLocationSection({ onAction, top }: SectionProps & { top: number }) {
    const { data, loading } = useCreatorCities(12);
    // No own city (logged out / not set): feature the top city and the rest after it.
    const near = data.near ?? data.cities[0] ?? null;
    const isNear = Boolean(data.near);
    const more = data.near ? data.cities : data.cities.slice(1);
    return (
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, top, width: 440, height: 418 }}>
        <Image source={IMG.bg} resizeMode="stretch" style={{ position: 'absolute', left: 0, top: 0, width: 440, height: 418 }} />
        <T numberOfLines={1} style={{ position: 'absolute', left: 24, top: 26, fontFamily: 'Poppins_600SemiBold', fontSize: 20, lineHeight: 26, color: P.c('#ffffff') }}>Creators by location</T>
        <T numberOfLines={1} style={{ position: 'absolute', left: 24, top: 56, fontFamily: 'Poppins_400Regular', fontSize: 12, lineHeight: 16, color: P.c('#b4c0de') }}>Discover creators across India&apos;s top cities</T>
        {/* View all */}
        <Pressable onPress={() => onAction('View all', { pathname: '/people-results', params: { title: 'Creators', role: 'CREATOR' } })} style={{ position: 'absolute', left: 332, top: 26, width: 84, height: 30, borderRadius: 15, backgroundColor: P.c('#121c42'), borderWidth: 1, borderColor: P.c('#3b4e8c') }}>
          <T style={{ position: 'absolute', left: 13, top: 5, fontFamily: 'Poppins_500Medium', fontSize: 12, lineHeight: 18, color: P.c('#ffffff') }}>View all</T>
          <Svg width={12} height={12} viewBox="0 0 12 12" style={{ position: 'absolute', left: 65, top: 8 }}>
            <Path d="M 4 2.5 L 7.5 6 L 4 9.5" stroke={P.c("#ffffff")} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </Svg>
        </Pressable>
        {/* Near You card */}
        <Pressable onPress={() => near && onAction('Near you', cityRoute(near.city))} style={{ position: 'absolute', left: 24, top: 90, width: 392, height: 132 }}>
          <Image source={IMG.nearBg} resizeMode="stretch" style={FILL} />
          <View style={{ position: 'absolute', left: 18, top: 24, width: 94, height: 24, borderRadius: 12, backgroundColor: P.c('rgba(10,18,54,0.5)') }}>
            <Image source={IMG.pin} resizeMode="stretch" style={{ position: 'absolute', left: 10, top: 4, width: 14, height: 15 }} />
            <T style={{ position: 'absolute', left: 28, top: 4, fontFamily: 'Poppins_500Medium', fontSize: 11, lineHeight: 16, color: P.c('#dcebff') }}>{isNear ? 'Near you' : 'Top city'}</T>
          </View>
          <T numberOfLines={1} style={{ position: 'absolute', left: 18, top: 54, width: 250, fontFamily: 'Poppins_700Bold', fontSize: 22, lineHeight: 28, color: P.c('#ffffff') }}>
            {near ? near.city : loading ? 'Loading…' : 'No cities yet'}
          </T>
          {near && (
            <T numberOfLines={1} style={{ position: 'absolute', left: 18, top: 84, width: 250, fontFamily: 'Poppins_400Regular', fontSize: 11.5, lineHeight: 16, color: P.c('#d3e0ff') }}>
              {`${creatorsLabel(near.count)} · ${near.categoryCount} categor${near.categoryCount === 1 ? 'y' : 'ies'}`}
            </T>
          )}
          {near && (
            <View style={{ position: 'absolute', left: 278, top: 12, width: 100, height: 108, borderRadius: 16, borderWidth: 1.5, borderColor: P.c('rgba(255,255,255,0.55)'), overflow: 'hidden', boxShadow: P.c('0px 6px 7px rgba(0,5,31,0.4)') }}>
              <CityArt city={near.city} width={97} height={105} />
            </View>
          )}
        </Pressable>
        <T style={{ position: 'absolute', left: 24, top: 242, fontFamily: 'Poppins_600SemiBold', fontSize: 13, lineHeight: 18, color: P.c('#e6ecfa') }}>More cities</T>
        {/* City carousel (runs to the sheet's right edge, as in Figma) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={CITY_W + CITY_GAP}
          decelerationRate="fast"
          style={{ position: 'absolute', left: 24, top: 272, width: 408, height: 136 }}
          contentContainerStyle={{ gap: CITY_GAP, paddingRight: 16 }}
        >
          {more.map((c) => <CityCard key={c.city} c={c} onAction={onAction} />)}
          {more.length === 0 && !loading && (
            <T style={{ width: 392, paddingTop: 48, textAlign: 'center', fontFamily: 'Poppins_400Regular', fontSize: 12, color: P.c('#b4c0de') }}>More cities will show up here</T>
          )}
        </ScrollView>
      </View>
    );
  }

  return BrandLocationSection;
}

export default buildBrandLocationSection(BRAND_TONE);
/** Agency home: this section in gold. */
export const AgencyLocationSection = buildBrandLocationSection(AGENCY_TONE);

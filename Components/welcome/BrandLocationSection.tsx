// Brand home "Creators by location": Figma "Home – Brand v3" → Group 1707490874 (frame 13506:28613; on the page at y 2728).
// Navy sheet with map contours, a route between glowing pins (one pre-rendered image), a "Near you" city card and a
// sideways "More cities" carousel. No animations in this section's Figma frame.
// Cities are live: creator counts per city from GET /follows/cities; "Near you" is the viewer's own city
// (falls back to the top city, labelled "Top city"). The Figma landmark art is kept for the cities it shows;
// any other city gets a plain sky card instead of someone else's skyline.
// Brand tab: the carousel lists every Indian state / union territory (photo cards) instead of cities, the ones with
// the most creators first; a tap opens that state's creators. The Agency tab keeps the city carousel.
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo } from 'react';
import { FlatList, Pressable, ScrollView, View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import Svg, { Path } from 'react-native-svg';
import { INDIAN_STATES, stateIdOf, type IndianState } from '../../constants/indianStates';
import { useCreatorCities, type CityStat } from './liveData';
import { STATE_ART } from './stateArt';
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

  // Neighbourhoods people type as their city: shown with their metro's picture.
  const LOCALITY: Record<string, string> = {
    madhapur: 'hyderabad', gachibowli: 'hyderabad', 'hitech city': 'hyderabad', 'hi-tech city': 'hyderabad', kondapur: 'hyderabad',
    kukatpally: 'hyderabad', 'banjara hills': 'hyderabad', 'jubilee hills': 'hyderabad', ameerpet: 'hyderabad', secunderabad: 'hyderabad',
    begumpet: 'hyderabad', miyapur: 'hyderabad', manikonda: 'hyderabad', 'lb nagar': 'hyderabad', dilsukhnagar: 'hyderabad', uppal: 'hyderabad', kompally: 'hyderabad',
    andheri: 'mumbai', bandra: 'mumbai', thane: 'mumbai', 'navi mumbai': 'mumbai', powai: 'mumbai', borivali: 'mumbai',
    noida: 'delhi', ghaziabad: 'delhi', dwarka: 'delhi',
    whitefield: 'bengaluru', koramangala: 'bengaluru', indiranagar: 'bengaluru', 'electronic city': 'bengaluru', hsr: 'bengaluru',
    'pimpri': 'pune', 'chinchwad': 'pune', hinjewadi: 'pune',
  };
  const lookupIn = (table: Record<string, string | number>, text: string) => {
    const key = Object.keys(table).find((k) => new RegExp(`\\b${k.replace(/[-]/g, '\\$&')}\\b`).test(text));
    return key ? table[key] : undefined;
  };
  /** Picture for a free-text city: the city, its metro, then its state's photo. */
  function artFor(city: string): number | undefined {
    const text = city.toLowerCase().trim();
    if (CITY_ART[text]) return CITY_ART[text];
    const metro = lookupIn(CITY_ART, text) as number | undefined; // "Hyderabad, Telangana"
    if (metro) return metro;
    const viaLocality = lookupIn(LOCALITY, text) as string | undefined;
    if (viaLocality) return CITY_ART[viaLocality];
    const state = stateIdOf(text);
    return state ? STATE_ART[state] : undefined;
  }

  function CityArt({ city, width, height }: { city: string; width: number; height: number }) {
    const art = artFor(city);
    if (art) return <Image source={art} resizeMode="cover" style={{ width, height }} />;
    return (
      <View style={{ width, height }}>
        <LinearGradient colors={[P.c('#9fd3ff'), P.c('#dfefff')]} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={FILL} />
        {/* Unknown place: a simple skyline so the card isn't an empty block. */}
        <Svg width={width} height={height * 0.5} viewBox="0 0 100 50" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, bottom: 0 }}>
          <Path d="M0 50V30h8v-8h6v12h6V18h10v14h5V10h9v22h6V24h8v10h7V16h8v18h6v-6h8v8h6V26h7v24z" fill={P.c('#7fb3ea')} opacity={0.55} />
        </Svg>
      </View>
    );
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

  /** `known`: creators counted in the cities the API lists (its top 30), so at least this many. */
  function StateCard({ s, known, onAction }: { s: IndianState; known: number; onAction: SectionProps['onAction'] }) {
    return (
      <Pressable
        onPress={() => onAction('State', { pathname: '/people-results', params: { title: `Creators in ${s.name}`, role: 'CREATOR', state: s.id } })}
        style={{ width: CITY_W, height: 120, borderRadius: 22, overflow: 'hidden', borderWidth: 1.5, borderColor: P.c('rgba(255,255,255,0.55)'), boxShadow: P.c('0px 8px 4px rgba(0,5,31,0.45)') }}
      >
        <Image source={STATE_ART[s.id]} resizeMode="cover" style={{ position: 'absolute', left: -1.5, top: -1.5, width: CITY_W, height: 120 }} />
        {/* Light sheen behind the name, like the sky on the city cards */}
        <LinearGradient colors={['rgba(238,246,255,0.96)', 'rgba(238,246,255,0.8)', 'rgba(238,246,255,0)']} locations={[0, 0.45, 1]} style={{ position: 'absolute', left: -1.5, top: -1.5, width: CITY_W, height: 62 }} />
        <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} style={{ position: 'absolute', left: 10.5, top: 8.5, width: 92, fontFamily: 'Poppins_600SemiBold', fontSize: 13, lineHeight: 16, color: P.c('#0b1533') }}>{s.short ?? s.name}</T>
        <View style={{ position: 'absolute', left: 10.5, top: 28.5, height: 18, borderRadius: 9, paddingHorizontal: 8, justifyContent: 'center', backgroundColor: P.c('rgba(11,21,51,0.85)') }}>
          <T numberOfLines={1} style={{ fontFamily: 'Poppins_500Medium', fontSize: 9.5, lineHeight: 12, color: P.c('#ffffff') }}>{known > 0 ? `${known.toLocaleString('en-IN')}+ creators` : 'View creators'}</T>
        </View>
      </Pressable>
    );
  }

  function StateCarousel({ cities, onAction }: { cities: CityStat[]; onAction: SectionProps['onAction'] }) {
    const states = useMemo(() => {
      const known: Record<string, number> = {};
      for (const c of cities) {
        const id = stateIdOf(c.city);
        if (id) known[id] = (known[id] ?? 0) + c.count;
      }
      return INDIAN_STATES.map((s) => ({ s, known: known[s.id] ?? 0 })).sort((a, b) => b.known - a.known);
    }, [cities]);
    return (
      <FlatList
        horizontal
        data={states}
        keyExtractor={({ s }) => s.id}
        renderItem={({ item }) => <StateCard s={item.s} known={item.known} onAction={onAction} />}
        showsHorizontalScrollIndicator={false}
        initialNumToRender={5}
        windowSize={5}
        getItemLayout={(_, index) => ({ length: CITY_W + CITY_GAP, offset: (CITY_W + CITY_GAP) * index, index })}
        snapToInterval={CITY_W + CITY_GAP}
        decelerationRate="fast"
        style={{ position: 'absolute', left: 24, top: 272, width: 408, height: 136 }}
        contentContainerStyle={{ gap: CITY_GAP, paddingRight: 16 }}
      />
    );
  }

  function BrandLocationSection({ onAction, top }: SectionProps & { top: number }) {
    const { data, loading } = useCreatorCities(P.agency ? 12 : 30);
    // No own city (logged out / not set): feature the top city and the rest after it.
    const near = data.near ?? data.cities[0] ?? null;
    const isNear = Boolean(data.near);
    const more = data.near ? data.cities : data.cities.slice(1);
    const allCities = useMemo(() => (data.near ? [data.near, ...data.cities] : data.cities), [data]);
    return (
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, top, width: 440, height: 418 }}>
        <Image source={IMG.bg} resizeMode="stretch" style={{ position: 'absolute', left: 0, top: 0, width: 440, height: 418 }} />
        <T numberOfLines={1} style={{ position: 'absolute', left: 24, top: 26, fontFamily: 'Poppins_600SemiBold', fontSize: 20, lineHeight: 26, color: P.c('#ffffff') }}>Creators by location</T>
        <T numberOfLines={1} style={{ position: 'absolute', left: 24, top: 56, fontFamily: 'Poppins_400Regular', fontSize: 12, lineHeight: 16, color: P.c('#b4c0de') }}>{P.agency ? "Discover creators across India's top cities" : 'Discover creators across every Indian state'}</T>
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
        <T style={{ position: 'absolute', left: 24, top: 242, fontFamily: 'Poppins_600SemiBold', fontSize: 13, lineHeight: 18, color: P.c('#e6ecfa') }}>{P.agency ? 'More cities' : 'All states'}</T>
        {/* Carousel (runs to the sheet's right edge, as in Figma) */}
        {!P.agency ? <StateCarousel cities={allCities} onAction={onAction} /> : (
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
        )}
      </View>
    );
  }

  return BrandLocationSection;
}

export default buildBrandLocationSection(BRAND_TONE);
/** Agency home: this section in gold. */
export const AgencyLocationSection = buildBrandLocationSection(AGENCY_TONE);

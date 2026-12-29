// Brand home footer: Figma "Home – Brand v3" → "Section/Brand Footer" (13506:32598, 440 × 480; on the page at y 3547).
// Dark panel with glows + flow curves (pre-rendered), a breathing orbit ring, three floating glass icon tiles,
// "Bharat First / Creator Collabs / For Your Brand", an avatar stack, "Start a Campaign" with a sweeping sheen,
// chat + call buttons and the Instagram follow line. Everything enters in a stagger (keyframes in motionDataBrand.ts).
// The creator count is live (GET /follows/cities total).
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
import { Ionicons } from '@expo/vector-icons';
import MaskedView from '@react-native-masked-view/masked-view';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import { MotionText, MotionView } from './keyframes';
import { useCreatorCities } from './liveData';
import { FILL, T, type SectionProps } from './primitives';
import { AGENCY_TONE, BRAND_TONE, type Tone } from './tone';

// Built once per tone: Brand (Figma blue) and Agency (the same section in gold).
function buildBrandFooterSection(P: Tone) {
  const img = (name: string) => IMG[name as keyof typeof IMG];
  const IMG = {
    bg: (P.agency ? require('../../assets/welcome/agency/footer/bfBg.png') : require('../../assets/welcome/brand/footer/bfBg.png')),
    orbit: (P.agency ? require('../../assets/welcome/agency/footer/bfOrbit.png') : require('../../assets/welcome/brand/footer/bfOrbit.png')),
    logo: (P.agency ? require('../../assets/welcome/agency/footer/bfLogo.png') : require('../../assets/welcome/brand/footer/bfLogo.png')), // 100 × 100, tile centred, with glow
    tileStore: (P.agency ? require('../../assets/welcome/agency/footer/bfTileStore.png') : require('../../assets/welcome/brand/footer/bfTileStore.png')), // 100 × 100 each, tilted, 60% opacity baked in
    tileMegaphone: (P.agency ? require('../../assets/welcome/agency/footer/bfTileMegaphone.png') : require('../../assets/welcome/brand/footer/bfTileMegaphone.png')),
    tileTag: (P.agency ? require('../../assets/welcome/agency/footer/bfTileTag.png') : require('../../assets/welcome/brand/footer/bfTileTag.png')),
    avatar1: require('../../assets/welcome/brand/footer/bfAvatar1.png'),
    avatar2: require('../../assets/welcome/brand/footer/bfAvatar2.png'),
    avatar3: require('../../assets/welcome/brand/footer/bfAvatar3.png'),
    avatar4: require('../../assets/welcome/brand/footer/bfAvatar4.png'),
    avatarMore: (P.agency ? require('../../assets/welcome/agency/footer/bfAvatarMore.png') : require('../../assets/welcome/brand/footer/bfAvatarMore.png')),
    arrow: (P.agency ? require('../../assets/welcome/agency/footer/bfArrow.png') : require('../../assets/welcome/brand/footer/bfArrow.png')),
    whatsapp: null, // drawn as the WhatsApp logo (Ionicons) so the icon matches what it opens
    call: require('../../assets/welcome/brand/footer/bfCall.png'),
  };

  // Floating tiles: 100 × 100 images centred on each Figma tile.
  const TILES = [
    { id: '13506:32661', src: 'tileTag', left: 252.58, top: -4.42 },
    { id: '13506:32652', src: 'tileStore', left: 340.37, top: 47.37 },
    { id: '13506:32657', src: 'tileMegaphone', left: 289.4, top: 152.4 },
  ];

  // Avatar stack: [circle id, initial id, image, initial, left]
  const AVATARS = [
    ['13506:32628', '13506:32629', 'avatar1', 'A', 0],
    ['13506:32630', '13506:32631', 'avatar2', 'R', 24],
    ['13506:32632', '13506:32633', 'avatar3', 'S', 48],
    ['13506:32634', '13506:32635', 'avatar4', 'P', 72],
    ['13506:32636', '13506:32637', 'avatarMore', '+', 96],
  ] as const;

  const HEADLINE = { fontFamily: 'Poppins_700Bold', fontSize: 34, lineHeight: 44 } as const;

  function BrandFooterSection({ onAction, top }: SectionProps & { top: number }) {
    const { data: cities, loading } = useCreatorCities(1);
    const creatorsLine = loading ? 'Creators on Digitag' : `${cities.total.toLocaleString('en-IN')} creator${cities.total === 1 ? '' : 's'} on Digitag`;
    return (
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, top, width: 440, height: 480, overflow: 'hidden' }}>
        <Image source={IMG.bg} resizeMode="stretch" style={{ position: 'absolute', left: 0, top: 0, width: 440, height: 480 }} />
        {/* Orbit Ring (rings + dots), breathing */}
        <MotionView id="13506:32606" pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: 440, height: 300 }}>
          <Image source={IMG.orbit} resizeMode="stretch" style={FILL} />
        </MotionView>
        {/* Floating glass tiles */}
        {TILES.map((t) => (
          <MotionView key={t.id} id={t.id} pointerEvents="none" style={{ position: 'absolute', left: t.left, top: t.top, width: 100, height: 100 }}>
            <Image source={img(t.src)} resizeMode="stretch" style={FILL} />
          </MotionView>
        ))}
        {/* Brand logo tile */}
        <MotionView id="13506:32614" pointerEvents="none" style={{ position: 'absolute', left: -7, top: 3, width: 100, height: 100 }}>
          <Image source={IMG.logo} resizeMode="stretch" style={FILL} />
        </MotionView>
        {/* Headline */}
        <MotionText id="13506:32623" numberOfLines={1} style={[HEADLINE, { position: 'absolute', left: 20, top: 96, color: P.c('#ffffff') }]}>Bharat First</MotionText>
        <MotionView id="13506:32624" style={{ position: 'absolute', left: 20, top: 140, width: 290, height: 44 }}>
          <MaskedView style={FILL} maskElement={<T numberOfLines={1} style={[HEADLINE, { color: P.c('#000000') }]}>Creator Collabs</T>}>
            <LinearGradient colors={[P.c('#4db0ff'), P.c('#a88bff')]} start={{ x: 0, y: 0.5 }} end={{ x: 0.95, y: 0.5 }} style={FILL} />
          </MaskedView>
        </MotionView>
        <MotionText id="13506:32625" numberOfLines={1} style={[HEADLINE, { position: 'absolute', left: 20, top: 184, color: P.c('#ffffff') }]}>{P.agency ? 'For Your Clients' : 'For Your Brand'}</MotionText>
        <MotionText id="13506:32626" numberOfLines={2} style={{ position: 'absolute', left: 20, top: 240, width: 370, fontFamily: 'Poppins_400Regular', fontSize: 14, lineHeight: 22, color: P.c('#c9d3ea') }}>
          Discover verified creators, launch campaigns and track results — all in one place.
        </MotionText>
        {/* Creator avatars */}
        <View pointerEvents="none" style={{ position: 'absolute', left: 20, top: 304, width: 132, height: 36 }}>
          {AVATARS.map(([circleId, initialId, src, ch, left]) => (
            <React.Fragment key={circleId}>
              <MotionView id={circleId} style={{ position: 'absolute', left: left - 2.5, top: -2.5, width: 41, height: 41 }}>
                <Image source={img(src)} resizeMode="stretch" style={FILL} />
              </MotionView>
              <MotionText id={initialId} style={{ position: 'absolute', left, top: ch === '+' ? 6 : 8, width: 36, textAlign: 'center', fontFamily: ch === '+' ? 'Poppins_500Medium' : 'Poppins_600SemiBold', fontSize: ch === '+' ? 16 : 13, lineHeight: ch === '+' ? 24 : 20, color: P.c('#ffffff') }}>
                {ch}
              </MotionText>
            </React.Fragment>
          ))}
        </View>
        <MotionText id="13506:32638" style={{ position: 'absolute', left: 168, top: 304, fontFamily: 'Poppins_600SemiBold', fontSize: 13, lineHeight: 20, color: P.c('#ffffff') }}>{creatorsLine}</MotionText>
        <MotionText id="13506:32639" style={{ position: 'absolute', left: 168, top: 324, fontFamily: 'Poppins_400Regular', fontSize: 11, lineHeight: 17, color: P.c('#aeb9d6') }}>{P.agency ? 'Ready for your campaigns' : 'Ready to collaborate with brands'}</MotionText>
        {/* Start a Campaign */}
        <MotionView id="13506:32640" onPress={() => onAction('Start a Campaign')} style={{ position: 'absolute', left: 20, top: 367, width: 276, height: 52, borderRadius: 16, boxShadow: P.c('0px 8px 9px -4px rgba(26,140,255,0.4)') }}>
          <View style={{ width: 276, height: 52, borderRadius: 16, overflow: 'hidden' }}>
            <LinearGradient colors={[P.c('#1a8cff'), P.c('#6633e5')]} locations={[0.2, 0.85]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={FILL} />
            <T style={{ position: 'absolute', left: 20.56, top: 14.5, fontFamily: 'Poppins_600SemiBold', fontSize: 15, lineHeight: 23, color: P.c('#ffffff') }}>Start a Campaign</T>
            {/* Sheen: sits between label and arrow, sweeps off to the right (outer layer), tilted 20° (inner) */}
            <MotionView id="13506:32642" pointerEvents="none" style={{ position: 'absolute', left: 167.56, top: -27.65, width: 61.88, height: 107.3, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 28, height: 104, transform: [{ rotate: '20deg' }] }}>
                <LinearGradient colors={[P.c('rgba(255,255,255,0)'), P.c('rgba(255,255,255,0.4)'), P.c('rgba(255,255,255,0)')]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={FILL} />
              </View>
            </MotionView>
            <Image source={IMG.arrow} resizeMode="stretch" style={{ position: 'absolute', left: 239.44, top: 18, width: 16, height: 16 }} />
          </View>
        </MotionView>
        {/* Chat (WhatsApp) + Call */}
        {[['13506:32645', 'WhatsApp', IMG.whatsapp, 306], ['13506:32648', 'Call', IMG.call, 368]].map(([id, name, src, left]) => (
          <MotionView key={id as string} id={id as string} onPress={() => onAction(name as string)} style={{ position: 'absolute', left: left as number, top: 367, width: 52, height: 52, borderRadius: 16, borderWidth: 1.2, borderColor: P.c('rgba(93,174,255,0.7)'), backgroundColor: P.c('rgba(26,140,255,0.16)') }}>
            {name === 'WhatsApp'
              ? <Ionicons name="logo-whatsapp" size={25} color={P.c('#6cb6ff')} style={{ position: 'absolute', left: 12.3, top: 12.3 }} />
              : <Image source={src as number} resizeMode="stretch" style={{ position: 'absolute', left: 12.8, top: 12.8, width: 24, height: 24 }} />}
          </MotionView>
        ))}
        {/* Follow line */}
        <MotionText id="13506:32651" onPress={() => onAction('Instagram')} style={{ position: 'absolute', left: 20, top: 443, width: 400, textAlign: 'center', fontFamily: 'Poppins_400Regular', fontSize: 12, lineHeight: 18, color: P.c('#aeb9d6') }}>
          {'Follow '}
          <T style={{ fontFamily: 'Poppins_500Medium', color: P.c('#6cb6ff') }}>@Digitag_official</T>
          {' for creator drops'}
        </MotionText>
      </View>
    );
  }

  return BrandFooterSection;
}

export default buildBrandFooterSection(BRAND_TONE);
/** Agency home: this section in gold. */
export const AgencyFooterSection = buildBrandFooterSection(AGENCY_TONE);

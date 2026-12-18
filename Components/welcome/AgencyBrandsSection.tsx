// Agency home "Brands on Digitag" (no Figma design): the Top Creators sheet in gold with a sideways
// carousel of brand cards. Brands are live: approved brands from GET /brands/directory.
// Agencies don't contact brands in the app, so a card opens the TeamC contact options for that brand.
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import { contactTeamC } from '../../services/roles';
import { useBrandDirectory, type DirectoryBrand } from './liveData';
import { T, type SectionProps } from './primitives';
import { goldPaint as g } from './tone';

const IMG_BG = require('../../assets/welcome/agency/topcreators/tcBg.png');
const CARD_W = 160;
const CARD_STEP = 172;
const CARD_H = 200;

function BrandCard({ b }: { b: DirectoryBrand }) {
  const name = b.name || 'Brand';
  const sub = [b.industry, b.location].filter(Boolean).join(' · ') || 'On Digitag';
  return (
    <Pressable
      onPress={() => contactTeamC(`working with the brand ${name}`)}
      style={{ width: CARD_W, height: CARD_H, borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' }}
    >
      <LinearGradient pointerEvents="none" colors={[g('#16204a'), g('#0d1330')]} style={{ position: 'absolute', left: -1, top: -1, width: CARD_W, height: CARD_H }} />
      {/* Logo (or initial) */}
      <View style={{ position: 'absolute', left: 11, top: 14, width: 64, height: 64, borderRadius: 18, overflow: 'hidden', backgroundColor: g('#1d2a5e'), borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' }}>
        {b.profilePicture
          ? <Image source={{ uri: b.profilePicture }} resizeMode="cover" style={{ width: 64, height: 64 }} />
          : <T style={{ fontFamily: 'Poppins_700Bold', fontSize: 26, lineHeight: 34, color: '#ffffff' }}>{name.charAt(0).toUpperCase()}</T>}
      </View>
      <T numberOfLines={1} style={{ position: 'absolute', left: 11, top: 92, width: 136, fontFamily: 'Poppins_600SemiBold', fontSize: 13.5, lineHeight: 18, color: '#ffffff' }}>{name}</T>
      <T numberOfLines={2} style={{ position: 'absolute', left: 11, top: 112, width: 136, fontFamily: 'Poppins_400Regular', fontSize: 11, lineHeight: 15, color: g('#b4c0de') }}>{sub}</T>
      <View style={{ position: 'absolute', left: 11, top: 148, width: 136, height: 1, backgroundColor: 'rgba(255,255,255,0.08)' }} />
      {/* Connect via TeamC */}
      <View style={{ position: 'absolute', left: 11, top: 158, height: 28, paddingHorizontal: 12, borderRadius: 14, backgroundColor: 'rgba(232,176,74,0.16)', borderWidth: 1, borderColor: 'rgba(242,196,107,0.5)', alignItems: 'center', justifyContent: 'center' }}>
        <T style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 11, lineHeight: 16, color: '#f2c46b' }}>Connect via TeamC</T>
      </View>
    </Pressable>
  );
}

export default function AgencyBrandsSection({ top }: SectionProps & { top: number }) {
  const { data, loading } = useBrandDirectory(10);
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, top, width: 440, height: 316 }}>
      <Image source={IMG_BG} resizeMode="stretch" style={{ position: 'absolute', left: 0, top: 0, width: 440, height: 316 }} />
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 24, top: 26, width: 392, height: 270 }}>
        <T numberOfLines={1} style={{ position: 'absolute', left: 0, top: 0, fontFamily: 'Poppins_600SemiBold', fontSize: 20, lineHeight: 26, color: '#ffffff' }}>Brands on Digitag</T>
        <T numberOfLines={1} style={{ position: 'absolute', left: 0, top: 30, width: 392, fontFamily: 'Poppins_400Regular', fontSize: 12, lineHeight: 16, color: g('#b4c0de') }}>
          {data.total > 0 ? `${data.total} verified brand${data.total === 1 ? '' : 's'} · TeamC makes the intro` : 'Verified brands · TeamC makes the intro'}
        </T>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={CARD_STEP}
          decelerationRate="fast"
          style={{ position: 'absolute', left: 0, top: 64, width: 408, height: CARD_H }}
          contentContainerStyle={{ gap: CARD_STEP - CARD_W, paddingRight: 16 }}
        >
          {data.items.map((b) => <BrandCard key={b.id} b={b} />)}
          {data.items.length === 0 && (
            <T style={{ width: 392, paddingTop: 80, textAlign: 'center', fontFamily: 'Poppins_400Regular', fontSize: 12, color: g('#b4c0de') }}>
              {loading ? 'Loading brands…' : 'No brands yet'}
            </T>
          )}
        </ScrollView>
      </View>
    </View>
  );
}

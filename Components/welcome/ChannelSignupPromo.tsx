// "Own a YouTube channel?" promo card for the Creator and Freelancer home carousels.
// Same 356 x 172 frame as the other carousel cards; opens the website channel signup.
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { openChannelSignup } from '../../services/channelSignup';
import { FILL, T } from './primitives';

export default function ChannelSignupPromo({ left, bg = ['#c4161c', '#7a0f14', '#2e0607'] }: { left: number; bg?: readonly [string, string, string] }) {
  return (
    <View style={{ position: 'absolute', left, top: 0, width: 356, height: 172, borderRadius: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', overflow: 'hidden', boxShadow: '0px 10px 24px 0px rgba(0,0,0,0.35)' }}>
      <LinearGradient pointerEvents="none" colors={bg} locations={[0, 0.55, 1]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={FILL} />
      {/* Soft rings behind the play badge */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 214, top: 22, width: 128, height: 128, borderRadius: 64, backgroundColor: 'rgba(255,255,255,0.06)' }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 236, top: 44, width: 84, height: 84, borderRadius: 42, backgroundColor: 'rgba(255,255,255,0.08)' }} />
      {/* Play badge */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 250, top: 62, width: 56, height: 40, borderRadius: 12, backgroundColor: '#ff0033', alignItems: 'center', justifyContent: 'center', boxShadow: '0px 8px 16px rgba(0,0,0,0.35)' }}>
        <Svg width={20} height={20} viewBox="0 0 24 24">
          <Path d="M8 5.5v13l10.5-6.5z" fill="#ffffff" />
        </Svg>
      </View>
      {/* Tag */}
      <View style={{ position: 'absolute', left: 17, top: 17, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 8, paddingRight: 9, paddingVertical: 3, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' }}>
        <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: '#ffb3b3' }} />
        <T style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 9, letterSpacing: 0.9, color: '#ffd6d6' }}>FOR CHANNEL OWNERS</T>
      </View>
      {/* Title */}
      <View style={{ position: 'absolute', left: 17, top: 45 }}>
        <T numberOfLines={1} style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 18, lineHeight: 23, color: '#ffffff' }}>Own a YouTube</T>
        <T numberOfLines={1} style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 18, lineHeight: 23, color: '#ffffff' }}>channel?</T>
      </View>
      <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ position: 'absolute', left: 17, top: 95, width: 200, fontFamily: 'Poppins_400Regular', fontSize: 11, color: '#f5c4c4' }}>
        List it on DigiTag, get paid brand ads
      </T>
      {/* CTA */}
      <Pressable onPress={openChannelSignup} style={{ position: 'absolute', left: 17, top: 119, height: 34, flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 14, paddingRight: 12, borderRadius: 100, backgroundColor: '#ffffff', boxShadow: '0px 6px 14px 0px rgba(0,0,0,0.25)' }}>
        <T style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 12, color: '#7a0f14' }}>List your channel</T>
        <Svg width={12} height={12} viewBox="0 0 12 12">
          <Path d="M 4 2.5 L 7.5 6 L 4 9.5" stroke="#7a0f14" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </Svg>
      </Pressable>
    </View>
  );
}

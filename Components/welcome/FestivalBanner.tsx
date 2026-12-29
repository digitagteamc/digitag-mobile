// Festival banner: takes the Home hero carousel's place while a festival is on (see
// services/festivalTheme.ts → useFestivalTheme). Art is a PNG (bundled, or a server URL); the copy and the
// button are drawn here so they stay sharp. Coordinates are in the 440pt design canvas.
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import type { FestivalTheme } from '../../services/festivalThemeData';
import { FILL, T, type SectionProps } from './primitives';

export default function FestivalBanner({ theme, company, onAction }: SectionProps & { theme: FestivalTheme; company: boolean }) {
    // Brands / Agencies post campaigns, not feed posts.
    const cta = theme.action === 'profile' ? theme.cta : company ? 'Start a campaign' : theme.cta;
    const go = () => onAction(theme.action === 'profile' ? 'Hit/Profile' : company ? 'Start a Campaign' : 'Composer');
    const long = theme.title[1].length > 12;
    return (
        <Pressable onPress={go} style={{ position: 'absolute', left: 20, top: 100, width: 400, height: 200, borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' }}>
            <Image source={theme.banner} resizeMode="cover" style={FILL} />
            {/* Kicker pill */}
            <View style={{ position: 'absolute', left: 18, top: 18, height: 22, paddingHorizontal: 10, borderRadius: 11, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.28)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)' }}>
                <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: theme.accent }} />
                <T style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 9.5, letterSpacing: 1.3, color: '#ffffff' }}>{theme.kicker}</T>
            </View>
            <T style={{ position: 'absolute', left: 18, top: 50, width: 230, fontFamily: 'Rubik_900Black', fontSize: 22, lineHeight: 26, color: '#ffffff' }}>{theme.title[0]}</T>
            <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ position: 'absolute', left: 18, top: 76, width: 230, fontFamily: 'Rubik_900Black', fontSize: long ? 17 : 22, lineHeight: 26, color: '#ffffff' }}>{theme.title[1]}</T>
            <T numberOfLines={2} style={{ position: 'absolute', left: 18, top: 108, width: 200, fontFamily: 'Poppins_400Regular', fontSize: 11, lineHeight: 15, color: 'rgba(255,255,255,0.88)' }}>{theme.sub}</T>
            <View style={{ position: 'absolute', left: 18, top: 144, height: 38, paddingHorizontal: 18, borderRadius: 19, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: theme.ctaBg }}>
                <T style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 13, color: theme.ctaFg }}>{cta}</T>
                <Ionicons name="arrow-forward" size={15} color={theme.ctaFg} />
            </View>
        </Pressable>
    );
}

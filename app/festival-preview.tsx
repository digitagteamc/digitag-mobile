// Test builds only (Settings → Festival themes): look at each festival's Home theme without
// waiting for its date. Only the theme changes — the app icon still follows the real schedule.
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from '@/Components/ui/AppImage';
import { FESTIVAL_PREVIEW_ENABLED, getFestivalPreview, setFestivalPreview } from '../services/festivalIcon';
import { FESTIVAL_THEMES } from '../services/festivalThemeData';
import { backOrHome, goHome } from '../services/homeNavigation';

const NAMES: Record<string, string> = {
    newyear: 'New Year', sankranti: 'Sankranti', republicday: 'Republic Day', holi: 'Holi', ugadi: 'Ugadi', eid: 'Eid',
    independenceday: 'Independence Day', ganeshchaturthi: 'Ganesh Chaturthi', dussehra: 'Dussehra / Bathukamma',
    diwali: 'Diwali', christmas: 'Christmas',
};

export default function FestivalPreviewScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const [picked, setPicked] = useState(getFestivalPreview());

    const pick = (key: string | null | undefined) => {
        setFestivalPreview(key);
        setPicked(key);
        if (key !== undefined) goHome(router, 'dismiss');
    };

    if (!FESTIVAL_PREVIEW_ENABLED) return null;

    const Row = ({ k, label, sub, children }: { k: string | null | undefined; label: string; sub: string; children?: React.ReactNode }) => (
        <TouchableOpacity activeOpacity={0.8} onPress={() => pick(k)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, marginBottom: 10, borderRadius: 18, backgroundColor: '#121212', borderWidth: 1, borderColor: picked === k ? '#FF7A2F' : '#2A2A2A' }}>
            {children}
            <View style={{ flex: 1 }}>
                <Text style={{ color: '#fff', fontSize: 15, fontFamily: 'Poppins_600SemiBold' }}>{label}</Text>
                <Text style={{ color: '#9A9AA8', fontSize: 12, fontFamily: 'Poppins_400Regular' }}>{sub}</Text>
            </View>
            {picked === k && <Ionicons name="checkmark-circle" size={22} color="#FF7A2F" />}
        </TouchableOpacity>
    );

    return (
        <View style={{ flex: 1, backgroundColor: '#0A0A0A' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 12 }}>
                <TouchableOpacity onPress={() => backOrHome(router)} style={{ padding: 4, marginRight: 10 }}>
                    <Ionicons name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity>
                <Text style={{ color: '#fff', fontSize: 20, fontFamily: 'Poppins_600SemiBold' }}>Festival themes (test)</Text>
            </View>
            <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 30 }}>
                <Text style={{ color: '#9A9AA8', fontSize: 12, fontFamily: 'Poppins_400Regular', marginBottom: 14 }}>
                    Tap a festival to see Home in its theme. Only in test builds; the app icon doesn&apos;t change.
                </Text>
                <Row k={undefined} label="Follow the schedule" sub="What users will see today" />
                <Row k={null} label="Normal" sub="No festival" />
                {Object.entries(FESTIVAL_THEMES).map(([k, t]) => (
                    <Row key={k} k={k} label={NAMES[k] ?? k} sub={t.greeting}>
                        <Image source={t.banner} resizeMode="cover" style={{ width: 72, height: 36, borderRadius: 8 }} />
                    </Row>
                ))}
            </ScrollView>
        </View>
    );
}

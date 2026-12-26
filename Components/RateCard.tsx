import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { fonts } from '../theme/colors';

export type RateCardFields = {
    rateReel?: number | null;
    rateStory?: number | null;
    ratePost?: number | null;
    rateYoutubeVideo?: number | null;
};

const ITEMS: { key: keyof RateCardFields; label: string; icon: keyof typeof Ionicons.glyphMap; color: string }[] = [
    { key: 'rateReel', label: 'Reel', icon: 'logo-instagram', color: '#E1306C' },
    { key: 'rateStory', label: 'Story', icon: 'logo-instagram', color: '#E1306C' },
    { key: 'ratePost', label: 'Post', icon: 'logo-instagram', color: '#E1306C' },
    { key: 'rateYoutubeVideo', label: 'YouTube video', icon: 'logo-youtube', color: '#FF0000' },
];

/** ₹5,000 → "₹5K", ₹1,50,000 → "₹1.5L" (Indian units, short for cards). */
export function formatRupees(n?: number | null): string | null {
    if (n == null || !(n > 0)) return null;
    if (n >= 10_000_000) return `₹${trim(n / 10_000_000)}Cr`;
    if (n >= 100_000) return `₹${trim(n / 100_000)}L`;
    if (n >= 1_000) return `₹${trim(n / 1_000)}K`;
    return `₹${n}`;
}

function trim(x: number): string {
    return x.toFixed(1).replace(/\.0$/, '');
}

/** "From ₹5K" for list cards; null when the creator set no rates. */
export function startingRateText(rate?: number | null): string | null {
    const f = formatRupees(rate);
    return f ? `From ${f}` : null;
}

/** Creator profile: the prices they set, one row each. Hidden when none set. */
export default function RateCard({ rates, width }: { rates: RateCardFields; width: number }) {
    const rows = ITEMS.filter((i) => formatRupees(rates[i.key]) != null);
    if (rows.length === 0) return null;
    return (
        <View style={[styles.card, { width }]}>
            <View style={styles.header}>
                <Ionicons name="pricetag-outline" size={16} color="#F02C8C" />
                <Text style={styles.title}>Rate card</Text>
            </View>
            {rows.map((r, i) => (
                <View key={r.key} style={[styles.row, i > 0 && styles.rowBorder]}>
                    <Ionicons name={r.icon} size={15} color={r.color} />
                    <Text style={styles.label}>{r.label}</Text>
                    <Text style={styles.value}>{formatRupees(rates[r.key])}</Text>
                </View>
            ))}
            <Text style={styles.note}>Starting prices. Final price is agreed in chat.</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: 'rgba(255, 255, 255, 0.10)',
        borderRadius: 20,
        paddingVertical: 16,
        paddingHorizontal: 16,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: 'rgba(64, 64, 64, 0.50)',
        alignSelf: 'center',
    },
    header: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
    title: { color: '#fff', fontSize: 15, fontFamily: fonts.medium },
    row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10 },
    rowBorder: { borderTopWidth: 1, borderTopColor: 'rgba(255, 255, 255, 0.08)' },
    label: { flex: 1, color: '#C9C9D6', fontSize: 14, fontFamily: fonts.regular },
    value: { color: '#fff', fontSize: 15, fontFamily: fonts.medium },
    note: { color: '#7A7A8A', fontSize: 11, fontFamily: fonts.small, marginTop: 6 },
});

/** One-line "From ₹5K" for people lists (backend `startingRate`). */
export function StartingRateLine({
    rate,
    center = false,
    size = 11,
    style,
}: {
    rate?: number | null;
    center?: boolean;
    size?: number;
    style?: StyleProp<ViewStyle>;
}) {
    const text = startingRateText(rate);
    if (!text) return null;
    return (
        <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: center ? 'center' : 'flex-start' }, style]}>
            <Ionicons name="pricetag-outline" size={size + 1} color="#F02C8C" />
            <Text numberOfLines={1} style={{ color: '#C9C9D6', fontSize: size, fontFamily: fonts.regular }}>{text}</Text>
        </View>
    );
}

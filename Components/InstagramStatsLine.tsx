import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleProp, Text, View, ViewStyle } from 'react-native';
import { fonts } from '../theme/colors';
import { formatEngagement } from './InstagramStatsCard';
import { compact } from './welcome/liveData';

// One-line Instagram summary for people lists: followers · engagement rate ·
// average reel views, from the person's biggest verified Instagram account
// (the backend's `instagram` field on every people card). Renders nothing
// when Instagram gave us no numbers (personal accounts, not verified yet).

export type InstagramCardStats = {
    username?: string;
    followers: number | null;
    engagementRate: number | null;
    avgReelViews: number | null;
} | null | undefined;

/** Short text form, e.g. "12.9K followers · 4.8% eng. · 23.8K avg views". */
export function instagramStatsText(ig: InstagramCardStats): string | null {
    if (!ig) return null;
    const parts = [
        ig.followers != null ? `${compact(ig.followers)} followers` : null,
        ig.engagementRate != null ? `${formatEngagement(ig.engagementRate)} eng.` : null,
        ig.avgReelViews != null ? `${compact(ig.avgReelViews)} avg views` : null,
    ].filter(Boolean);
    return parts.length ? parts.join(' · ') : null;
}

export default function InstagramStatsLine({
    ig,
    center = false,
    size = 11,
    style,
}: {
    ig: InstagramCardStats;
    center?: boolean;
    size?: number;
    style?: StyleProp<ViewStyle>;
}) {
    const text = instagramStatsText(ig);
    if (!text) return null;
    return (
        <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: center ? 'center' : 'flex-start', maxWidth: '100%' }, style]}>
            <Ionicons name="logo-instagram" size={size + 1} color="#E4405F" />
            <Text numberOfLines={1} style={{ flexShrink: 1, color: '#C9C9D6', fontSize: size, fontFamily: fonts.regular }}>{text}</Text>
        </View>
    );
}

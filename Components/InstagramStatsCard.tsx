import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { fonts } from '../theme/colors';
import { compact } from './welcome/liveData';

// Public Instagram numbers for a creator's verified account(s): followers,
// engagement rate and average reel views. The backend reads them from
// Instagram (Business/Creator accounts only) and refreshes them weekly.

export type InstagramAccountStats = {
    id: string;
    instagramUsername: string;
    followers?: number | null;
    engagementRate?: number | null;
    avgReelViews?: number | null;
    postsAnalyzed?: number | null;
    reelsAnalyzed?: number | null;
    statsUpdatedAt?: string | null;
};

const hasStats = (a: InstagramAccountStats) =>
    a.followers != null || a.engagementRate != null || a.avgReelViews != null;

// Above this, small accounts whose posts reach far past their followers get
// numbers like 80% that read as broken; show "20%+" instead.
const ENGAGEMENT_CAP = 20;

export function formatEngagement(rate: number | null | undefined): string {
    if (rate == null) return '—';
    if (rate > ENGAGEMENT_CAP) return `${ENGAGEMENT_CAP}%+`;
    return `${rate < 1 ? rate.toFixed(2) : rate.toFixed(1)}%`;
}

function updatedLabel(iso?: string | null): string | null {
    if (!iso) return null;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export default function InstagramStatsCard({
    accounts,
    width,
}: {
    accounts: InstagramAccountStats[] | null | undefined;
    width: number;
}) {
    const shown = (accounts || []).filter(hasStats);
    if (!shown.length) return null;

    return (
        <View style={[styles.card, { width }]}>
            {shown.map((a, i) => {
                const posts = a.postsAnalyzed || 0;
                const reels = a.reelsAnalyzed || 0;
                const updated = updatedLabel(a.statsUpdatedAt);
                const basis = [
                    posts ? `last ${posts} post${posts === 1 ? '' : 's'}` : null,
                    reels ? `${reels} reel${reels === 1 ? '' : 's'}` : null,
                ].filter(Boolean).join(' · ');
                return (
                    <View key={a.id} style={i > 0 ? styles.accountDivider : undefined}>
                        <View style={styles.header}>
                            <Ionicons name="logo-instagram" size={16} color="#E4405F" />
                            <Text style={styles.handle} numberOfLines={1}>@{a.instagramUsername}</Text>
                        </View>
                        <View style={styles.row}>
                            <View style={styles.cell}>
                                <Text style={styles.value}>{a.followers != null ? compact(a.followers) : '—'}</Text>
                                <Text style={styles.label}>Followers</Text>
                            </View>
                            <View style={styles.divider} />
                            <View style={styles.cell}>
                                <Text style={styles.value}>{formatEngagement(a.engagementRate)}</Text>
                                <Text style={styles.label}>Engagement</Text>
                            </View>
                            <View style={styles.divider} />
                            <View style={styles.cell}>
                                <Text style={styles.value}>{a.avgReelViews != null ? compact(a.avgReelViews) : '—'}</Text>
                                <Text style={styles.label}>Avg reel views</Text>
                            </View>
                        </View>
                        {(basis || updated) && (
                            <Text style={styles.note}>
                                {basis ? `From Instagram, ${basis}` : 'From Instagram'}
                                {updated ? ` · updated ${updated}` : ''}
                            </Text>
                        )}
                    </View>
                );
            })}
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
    accountDivider: {
        marginTop: 16,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255, 255, 255, 0.1)',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 14,
    },
    handle: {
        color: '#fff',
        fontSize: 15,
        fontFamily: fonts.medium,
        flexShrink: 1,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    cell: {
        flex: 1,
        alignItems: 'center',
        gap: 6,
    },
    value: {
        color: '#fff',
        fontSize: 20,
        fontFamily: fonts.regular,
    },
    label: {
        color: '#A0A0A0',
        fontSize: 13,
        fontFamily: fonts.small,
    },
    divider: {
        width: 1,
        height: 32,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
    },
    note: {
        color: '#7A7A7A',
        fontSize: 11,
        fontFamily: fonts.small,
        textAlign: 'center',
        marginTop: 14,
    },
});

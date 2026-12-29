import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import { Alert, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import { fonts } from '../theme/colors';
import { compact } from './welcome/liveData';

// Portfolio: a verified creator's best recent reels/posts, picked and kept
// fresh by the backend from Instagram. Tapping one opens it on Instagram.

export type TopMedia = {
    id: string;
    permalink: string;
    thumbUrl: string;
    type: 'REEL' | 'POST';
    views: number | null;
    likes: number | null;
    comments: number | null;
    postedAt: string | null;
};

export type CollabResultsSummary = {
    collabs: number;
    totalViews: number | null;
    bestViews: number | null;
    totalLikes: number;
};

const GAP = 6;

export default function InstagramPortfolio({
    accounts,
    results,
    width,
}: {
    accounts: { instagramUsername: string; topMedia?: TopMedia[] | null }[] | null | undefined;
    /** Proven results from brand / creator collabs (totals only). */
    results?: CollabResultsSummary | null;
    width: number;
}) {
    // Best first across accounts: one combined grid of up to 6.
    const media = (accounts || [])
        .flatMap((a) => (Array.isArray(a.topMedia) ? a.topMedia : []))
        .filter((m) => m?.thumbUrl && m?.permalink)
        .slice(0, 6);
    // Measured: the card's padding and border leave less room than `width - 32`, and the
    // estimate made the third tile wrap, leaving two columns and an empty right side.
    const [inner, setInner] = useState(width - 34);
    if (!media.length && !results) return null;

    const tile = Math.floor((inner - GAP * 2) / 3);

    return (
        <View style={[styles.card, { width }]}>
            {!!results && (
                <View style={[styles.results, media.length ? { marginBottom: 14 } : null]}>
                    <Ionicons name="trophy" size={16} color="#FFB800" />
                    <Text style={styles.resultsText}>
                        <Text style={styles.resultsStrong}>
                            {results.collabs} collab post{results.collabs === 1 ? '' : 's'}
                        </Text>
                        {results.totalViews != null ? ` · ${compact(results.totalViews)} views` : ''}
                        {results.bestViews != null && results.collabs > 1 ? ` · best ${compact(results.bestViews)}` : ''}
                        {results.totalViews == null && results.totalLikes ? ` · ${compact(results.totalLikes)} likes` : ''}
                    </Text>
                </View>
            )}
            {!!media.length && (
                <>
                    <View style={styles.header}>
                        <Ionicons name="logo-instagram" size={16} color="#E4405F" />
                        <Text style={styles.title}>Top work</Text>
                        <Text style={styles.note}>from Instagram</Text>
                    </View>
                    <View style={styles.grid} onLayout={(e) => { const w = Math.floor(e.nativeEvent.layout.width); if (w > 0 && w !== inner) setInner(w); }}>
                        {media.map((m) => (
                            <TouchableOpacity
                                key={m.id}
                                activeOpacity={0.85}
                                onPress={() => Linking.openURL(m.permalink).catch(() => Alert.alert('Could not open Instagram'))}
                                style={{ width: tile, height: Math.round(tile * 1.6), borderRadius: 12, overflow: 'hidden', backgroundColor: '#1A1A22' }}
                            >
                                <Image source={{ uri: m.thumbUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
                                <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.75)']} style={styles.shade} pointerEvents="none" />
                                {m.type === 'REEL' && (
                                    <View style={styles.typeBadge}>
                                        <Ionicons name="film-outline" size={11} color="#fff" />
                                    </View>
                                )}
                                <View style={styles.metric}>
                                    <Ionicons name={m.type === 'REEL' ? 'play' : 'heart'} size={11} color="#fff" />
                                    <Text style={styles.metricText}>
                                        {m.type === 'REEL' && m.views != null ? compact(m.views) : m.likes != null ? compact(m.likes) : ''}
                                    </Text>
                                </View>
                            </TouchableOpacity>
                        ))}
                    </View>
                </>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: 'rgba(255, 255, 255, 0.10)',
        borderRadius: 20,
        padding: 16,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: 'rgba(64, 64, 64, 0.50)',
        alignSelf: 'center',
    },
    results: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 12, backgroundColor: 'rgba(255,184,0,0.08)' },
    resultsText: { flex: 1, color: '#D6D6DE', fontSize: 12.5, fontFamily: fonts.regular },
    resultsStrong: { color: '#fff', fontFamily: fonts.semibold },
    header: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
    title: { color: '#fff', fontSize: 14, fontFamily: fonts.semibold },
    note: { color: '#8A8A99', fontSize: 11, fontFamily: fonts.regular, marginLeft: 'auto' },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
    shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 48 },
    typeBadge: { position: 'absolute', top: 6, right: 6, width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' },
    metric: { position: 'absolute', left: 6, bottom: 6, flexDirection: 'row', alignItems: 'center', gap: 3 },
    metricText: { color: '#fff', fontSize: 11, fontFamily: fonts.semibold },
});

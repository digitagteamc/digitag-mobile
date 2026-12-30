import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, RefreshControl, ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from '@/Components/ui/AppImage';
import { viewEngagement } from '../Components/CollabResultsCard';
import { compact } from '../Components/welcome/liveData';
import { useAuth } from '../context/AuthContext';
import { companyAccent } from '../services/roles';
import { getCampaignResults, type CampaignResults } from '../services/userService';
import { fonts, palette } from '../theme/colors';

// Campaign results: every hired creator's delivered Instagram post with its
// views / likes / comments (day 0, 1, 3, 7), best first, plus campaign totals.

const num = (n: number | null | undefined) => (n == null ? '—' : compact(n));

function statusLabel(item: CampaignResults['items'][number]): string {
    if (item.status === 'NOT_FOUND') return 'Post not found on their Instagram';
    const last = item.history[item.history.length - 1];
    if (!last) return 'Reading numbers…';
    return item.status === 'DONE' ? `${last.day}-day report` : `Day ${last.day} of 7`;
}

export default function CampaignResultsScreen() {
    const router = useRouter();
    const { token, userRole } = useAuth();
    const { id } = useLocalSearchParams<{ id: string }>();
    const accent = companyAccent(userRole);
    const [data, setData] = useState<CampaignResults | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        if (!token || !id) { setLoading(false); return; }
        const res = await getCampaignResults(token, id);
        if (res.success && res.data) {
            setData(res.data);
            setError(null);
        } else {
            setError(res.error || 'Could not load results.');
        }
        setLoading(false);
        setRefreshing(false);
    }, [token, id]);

    useEffect(() => { load(); }, [load]);

    const share = () => {
        if (!data) return;
        const t = data.totals;
        const lines = [
            `${data.post.title} — campaign results (DigiTag)`,
            `${t.measured} creator post${t.measured === 1 ? '' : 's'} · ${compact(t.views)} views · ${compact(t.likes)} likes · ${compact(t.comments)} comments`,
            '',
            ...data.items
                .filter((i) => i.views != null || i.likes != null)
                .map((i, n) => `${n + 1}. ${i.person.name}: ${num(i.views)} views, ${num(i.likes)} likes${i.contentLink ? ` — ${i.contentLink}` : ''}`),
        ];
        Share.share({ message: lines.join('\n') }).catch(() => {});
    };

    const t = data?.totals;
    const best = data?.items.find((i) => i.views != null || i.likes != null);

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
                    <Ionicons name="chevron-back" size={20} color="#fff" />
                </TouchableOpacity>
                <View style={{ flex: 1, alignItems: 'center' }}>
                    <Text style={styles.title}>Campaign results</Text>
                    {!!data && <Text style={styles.sub} numberOfLines={1}>{data.post.title}</Text>}
                </View>
                {data && data.totals.measured > 0 ? (
                    <TouchableOpacity onPress={share} style={styles.iconBtn} accessibilityLabel="Share results">
                        <Ionicons name="share-outline" size={18} color="#fff" />
                    </TouchableOpacity>
                ) : (
                    <View style={{ width: 36 }} />
                )}
            </View>

            {loading ? (
                <View style={styles.center}><ActivityIndicator color={accent} size="large" /></View>
            ) : error ? (
                <View style={styles.center}><Text style={styles.muted}>{error}</Text></View>
            ) : (
                <ScrollView
                    contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={accent} />}
                >
                    {/* Totals */}
                    <View style={styles.totals}>
                        {[
                            { label: 'Views', value: t?.views },
                            { label: 'Likes', value: t?.likes },
                            { label: 'Comments', value: t?.comments },
                        ].map((s) => (
                            <View key={s.label} style={{ flex: 1, alignItems: 'center' }}>
                                <Text style={styles.totalValue}>{compact(s.value || 0)}</Text>
                                <Text style={styles.totalLabel}>{s.label}</Text>
                            </View>
                        ))}
                    </View>
                    <Text style={[styles.muted, { marginTop: 8, textAlign: 'center' }]}>
                        {t?.measured
                            ? `From ${t.measured} creator post${t.measured === 1 ? '' : 's'}${best ? ` · Top: ${best.person.name}` : ''}`
                            : 'Results appear when hired creators mark content sent with an Instagram link.'}
                    </Text>

                    {/* Per creator, best first */}
                    {(data?.items || []).map((item, i) => {
                        const eng = viewEngagement(item);
                        const isTop = item === best && (data?.totals.measured || 0) > 1;
                        return (
                            <View key={item.collabId} style={[styles.card, isTop && { borderColor: accent }]}>
                                <TouchableOpacity
                                    activeOpacity={0.8}
                                    onPress={() => router.push({ pathname: '/creator-details', params: { userId: item.person.id } } as any)}
                                    style={styles.row}
                                >
                                    <Text style={styles.rank}>{i + 1}</Text>
                                    {item.person.profilePicture ? (
                                        <Image source={{ uri: item.person.profilePicture }} style={styles.avatar} />
                                    ) : (
                                        <View style={[styles.avatar, { alignItems: 'center', justifyContent: 'center' }]}>
                                            <Text style={{ color: accent, fontFamily: fonts.bold }}>{item.person.name.slice(0, 1).toUpperCase()}</Text>
                                        </View>
                                    )}
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.name} numberOfLines={1}>{item.person.name}</Text>
                                        <Text style={styles.muted}>{statusLabel(item)}</Text>
                                    </View>
                                    {isTop && (
                                        <View style={[styles.topChip, { backgroundColor: accent }]}>
                                            <Text style={styles.topChipText}>Top</Text>
                                        </View>
                                    )}
                                </TouchableOpacity>
                                {item.status !== 'NOT_FOUND' && item.history.length > 0 && (
                                    <View style={{ flexDirection: 'row', marginTop: 12 }}>
                                        {[
                                            { label: 'Views', value: num(item.views) },
                                            { label: 'Likes', value: num(item.likes) },
                                            { label: 'Comments', value: num(item.comments) },
                                            { label: 'Engaged', value: eng || '—' },
                                        ].map((s) => (
                                            <View key={s.label} style={{ flex: 1, alignItems: 'center' }}>
                                                <Text style={styles.statValue}>{s.value}</Text>
                                                <Text style={styles.statLabel}>{s.label}</Text>
                                            </View>
                                        ))}
                                    </View>
                                )}
                                {item.history.length > 1 && item.history.some((h) => h.views != null) && (
                                    <Text style={[styles.muted, { marginTop: 8 }]}>
                                        {item.history.map((h) => `Day ${h.day}: ${num(h.views)}`).join('  →  ')}
                                    </Text>
                                )}
                                {!!item.contentLink && (
                                    <TouchableOpacity
                                        onPress={() => Linking.openURL(item.contentLink!).catch(() => Alert.alert('Could not open the link'))}
                                        style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, alignSelf: 'flex-start' }}
                                    >
                                        <Ionicons name="logo-instagram" size={14} color={accent} />
                                        <Text style={{ color: accent, fontSize: 13, fontFamily: fonts.medium }}>View post</Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        );
                    })}
                </ScrollView>
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, gap: 10 },
    iconBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
    title: { color: '#fff', fontSize: 16, fontFamily: fonts.semibold },
    sub: { color: '#A1A2A4', fontSize: 12, fontFamily: fonts.regular, marginTop: 1, maxWidth: 240 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
    muted: { color: '#8A8A99', fontSize: 12, fontFamily: fonts.regular, lineHeight: 18 },
    totals: { flexDirection: 'row', paddingVertical: 18, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
    totalValue: { color: '#fff', fontSize: 22, fontFamily: fonts.bold },
    totalLabel: { color: '#8A8A99', fontSize: 12, fontFamily: fonts.regular, marginTop: 2 },
    card: { marginTop: 14, padding: 14, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    rank: { color: '#6E6E7A', fontSize: 13, fontFamily: fonts.semibold, width: 16, textAlign: 'center' },
    avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#24242E' },
    name: { color: '#fff', fontSize: 14, fontFamily: fonts.semibold },
    topChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99 },
    topChipText: { color: '#fff', fontSize: 11, fontFamily: fonts.semibold },
    statValue: { color: '#fff', fontSize: 15, fontFamily: fonts.semibold },
    statLabel: { color: '#8A8A99', fontSize: 11, fontFamily: fonts.regular, marginTop: 1 },
});

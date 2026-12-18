// My shortlist (Brands / Agencies): creators & freelancers saved from the home, a profile or a list,
// to come back to when hiring. Filter by role, open a profile, message (agencies go via TeamC), remove.
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { compact } from '../Components/welcome/liveData';
import { useAuth } from '../context/AuthContext';
import { backOrHome } from '../services/homeNavigation';
import { blockAgencyContact, isCompanyRole } from '../services/roles';
import { useShortlist } from '../services/shortlist';
import { getShortlist, openConversationWith, setShortlisted } from '../services/userService';
import { fonts, palette } from '../theme/colors';

const imgDefaultAvatar = require('../assets/defaultavatar.png');
type Filter = 'ALL' | 'CREATOR' | 'FREELANCER';
const FILTERS: { key: Filter; label: string }[] = [
    { key: 'ALL', label: 'All' },
    { key: 'CREATOR', label: 'Creators' },
    { key: 'FREELANCER', label: 'Freelancers' },
];

export default function ShortlistScreen() {
    const router = useRouter();
    const { token, userRole } = useAuth();
    const { forget } = useShortlist();
    const [people, setPeople] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [filter, setFilter] = useState<Filter>('ALL');

    const load = useCallback(async () => {
        if (!token || !isCompanyRole(userRole)) { setLoading(false); return; }
        const res = await getShortlist(token);
        if (res.success) setPeople(res.data);
        setLoading(false);
        setRefreshing(false);
    }, [token, userRole]);

    // Reload on focus so people shortlisted elsewhere show up.
    useFocusEffect(useCallback(() => { load(); }, [load]));

    const shown = useMemo(() => (filter === 'ALL' ? people : people.filter((p) => p.role === filter)), [people, filter]);
    const counts = useMemo(() => ({
        ALL: people.length,
        CREATOR: people.filter((p) => p.role === 'CREATOR').length,
        FREELANCER: people.filter((p) => p.role === 'FREELANCER').length,
    }), [people]);

    const remove = (p: any) => {
        Alert.alert('Remove from shortlist?', p.name || undefined, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Remove', style: 'destructive', onPress: async () => {
                    if (!token) return;
                    setPeople((list) => list.filter((x) => x.id !== p.id));
                    forget(p.id);
                    const res = await setShortlisted(token, p.id, false);
                    if (!res.success) { load(); Alert.alert('Could not remove', res.error || 'Please try again.'); }
                },
            },
        ]);
    };

    const message = async (p: any) => {
        if (blockAgencyContact(`hiring ${p.name || 'this creator'}`)) return;
        if (!token) return;
        const res = await openConversationWith(token, p.id);
        if (res.success && res.data?.id) router.push({ pathname: '/chat/[id]', params: { id: res.data.id } } as any);
        else Alert.alert('Could not open chat', (res as any).error || 'Please try again.');
    };

    const notCompany = Boolean(token) && !isCompanyRole(userRole);

    return (
        <SafeAreaView style={styles.safe} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => backOrHome(router)} style={styles.backBtn}>
                    <Ionicons name="chevron-back" size={20} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>My shortlist</Text>
                <View style={{ width: 36 }} />
            </View>

            {!notCompany && (
                <View style={styles.filters}>
                    {FILTERS.map((f) => (
                        <TouchableOpacity key={f.key} onPress={() => setFilter(f.key)} style={[styles.chip, filter === f.key && styles.chipOn]}>
                            <Text style={[styles.chipText, filter === f.key && styles.chipTextOn]}>{f.label} · {counts[f.key]}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            )}

            {loading ? (
                <View style={styles.centerFill}><ActivityIndicator color={palette.textPrimary} size="large" /></View>
            ) : (
                <FlatList
                    data={notCompany ? [] : shown}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={{ padding: 16, gap: 12, flexGrow: 1 }}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor="#fff" />}
                    ListEmptyComponent={
                        <View style={styles.centerFill}>
                            <Ionicons name="bookmark-outline" size={40} color={palette.borderStrong} />
                            <Text style={styles.emptyTitle}>{notCompany ? 'Shortlist is for brands' : 'No one shortlisted yet'}</Text>
                            <Text style={styles.emptyText}>
                                {notCompany
                                    ? 'Brands and agencies shortlist creators and freelancers to hire later.'
                                    : 'Tap the bookmark on a creator card or profile to save them here.'}
                            </Text>
                            {!notCompany && (
                                <TouchableOpacity style={styles.cta} onPress={() => router.push('/All-creators' as any)}>
                                    <Text style={styles.ctaText}>Find creators</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    }
                    renderItem={({ item }) => (
                        <TouchableOpacity
                            style={styles.card}
                            activeOpacity={0.85}
                            onPress={() => router.push({ pathname: '/creator-details', params: { userId: item.id } } as any)}
                        >
                            <Image source={item.profilePicture ? { uri: item.profilePicture } : imgDefaultAvatar} style={styles.avatar} />
                            <View style={{ flex: 1 }}>
                                <View style={styles.nameRow}>
                                    <Text style={styles.name} numberOfLines={1}>{item.name || (item.role === 'FREELANCER' ? 'Freelancer' : 'Creator')}</Text>
                                    {item.isVerified && <Ionicons name="checkmark-circle" size={14} color="#1a8cff" />}
                                </View>
                                <Text style={styles.sub} numberOfLines={1}>
                                    {[item.role === 'FREELANCER' ? 'Freelancer' : 'Creator', item.categoryNames?.[0], item.location].filter(Boolean).join(' · ')}
                                </Text>
                                <Text style={styles.meta}>{compact(item.followerCount)} followers · {item.postCount ?? 0} posts</Text>
                            </View>
                            <TouchableOpacity onPress={() => message(item)} hitSlop={8} style={styles.iconBtn}>
                                <Ionicons name="chatbubble-ellipses-outline" size={18} color="#fff" />
                            </TouchableOpacity>
                            <TouchableOpacity onPress={() => remove(item)} hitSlop={8} style={styles.iconBtn}>
                                <Ionicons name="bookmark" size={18} color="#fff" />
                            </TouchableOpacity>
                        </TouchableOpacity>
                    )}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: palette.background },
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 10 },
    backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { color: '#fff', fontSize: 16, fontFamily: fonts.semibold, flex: 1, textAlign: 'center' },
    filters: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 4 },
    chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
    chipOn: { backgroundColor: '#fff', borderColor: '#fff' },
    chipText: { color: '#c9cdd6', fontSize: 12, fontFamily: fonts.medium },
    chipTextOn: { color: '#0b1230' },
    centerFill: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 8 },
    emptyTitle: { color: '#fff', fontSize: 16, fontFamily: fonts.semibold, marginTop: 4 },
    emptyText: { color: palette.textMuted, fontSize: 13, fontFamily: fonts.regular, textAlign: 'center' },
    cta: { marginTop: 10, backgroundColor: '#fff', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 100 },
    ctaText: { color: '#0b1230', fontSize: 13, fontFamily: fonts.semibold },
    card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: palette.surface, borderRadius: 16, padding: 12 },
    avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: palette.surfaceAlt },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    name: { color: '#fff', fontSize: 14, fontFamily: fonts.semibold, flexShrink: 1 },
    sub: { color: palette.textMuted, fontSize: 12, fontFamily: fonts.regular, marginTop: 2 },
    meta: { color: '#8a90a0', fontSize: 11, fontFamily: fonts.regular, marginTop: 2 },
    iconBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
});

import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import GigCard from '../Components/gigs/GigCard';
import { useAuth } from '../context/AuthContext';
import { GIG_SKILLS, getGigs, getMyGigs, type Gig } from '../services/userService';
import { fonts, palette } from '../theme/colors';
import { useRoleTheme } from '../theme/useRoleTheme';

// Gigs: creators post one paid task (edit a reel, design a thumbnail…),
// freelancers apply with a quote. Creators see their own gigs here;
// freelancers see open gigs, best fit first.

export default function GigsScreen() {
    const router = useRouter();
    const { token, userRole } = useAuth();
    const theme = useRoleTheme();
    const isCreator = userRole?.toUpperCase() === 'CREATOR';
    const [skill, setSkill] = useState<string | null>(null);
    const [gigs, setGigs] = useState<Gig[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        if (!token) return;
        const res = isCreator ? await getMyGigs(token) : await getGigs(token, { skill: skill || undefined });
        if (res.success) {
            setGigs(res.data || []);
            setError(null);
        } else {
            setError(res.error || 'Could not load gigs.');
        }
        setLoading(false);
        setRefreshing(false);
    }, [token, isCreator, skill]);

    // Refetch on focus: coming back from posting a gig or applying.
    useFocusEffect(useCallback(() => { load(); }, [load]));

    const open = (g: Gig) => router.push({ pathname: '/gig-detail', params: { id: g.id } } as any);

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
                    <Ionicons name="chevron-back" size={20} color="#fff" />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                    <Text style={styles.title}>{isCreator ? 'My gigs' : 'Gigs for you'}</Text>
                    <Text style={styles.sub}>{isCreator ? 'Hire freelancers for one task' : 'Paid tasks from creators'}</Text>
                </View>
                {isCreator && (
                    <TouchableOpacity onPress={() => router.push('/gig-create' as any)} style={[styles.postBtn, { backgroundColor: theme.primary }]}>
                        <Ionicons name="add" size={16} color="#fff" />
                        <Text style={styles.postText}>Post a gig</Text>
                    </TouchableOpacity>
                )}
            </View>

            {!isCreator && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={styles.chips}>
                    {[null, ...GIG_SKILLS].map((s) => {
                        const on = skill === s;
                        return (
                            <TouchableOpacity
                                key={s || 'all'}
                                onPress={() => { if (!on) { setSkill(s); setLoading(true); } }}
                                style={[styles.chip, on && { backgroundColor: '#fff', borderColor: '#fff' }]}
                            >
                                <Text style={[styles.chipText, on && { color: '#0B0B10' }]}>{s || 'All'}</Text>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>
            )}

            {loading ? (
                <View style={styles.center}><ActivityIndicator size="large" color={theme.primary} /></View>
            ) : (
                <ScrollView
                    contentContainerStyle={{ padding: 16, paddingBottom: 40, flexGrow: 1 }}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={theme.primary} />}
                >
                    {error ? (
                        <Text style={styles.empty}>{error}</Text>
                    ) : gigs.length === 0 ? (
                        <View style={styles.emptyBox}>
                            <Ionicons name="briefcase-outline" size={40} color={theme.primary} />
                            <Text style={styles.emptyTitle}>{isCreator ? 'No gigs yet' : 'No open gigs right now'}</Text>
                            <Text style={styles.empty}>
                                {isCreator
                                    ? 'Need a reel edited, a thumbnail designed or a shoot done? Post a gig with your price and freelancers apply with quotes.'
                                    : skill
                                        ? `No ${skill.toLowerCase()} gigs open. Try All.`
                                        : "We'll notify you when a creator posts a gig that matches your skills."}
                            </Text>
                            {isCreator && (
                                <TouchableOpacity onPress={() => router.push('/gig-create' as any)} style={[styles.bigBtn, { backgroundColor: theme.primary }]}>
                                    <Text style={styles.postText}>Post your first gig</Text>
                                </TouchableOpacity>
                            )}
                            {!isCreator && (
                                <TouchableOpacity onPress={() => router.push('/brand-posts' as any)} style={[styles.bigBtn, { backgroundColor: theme.primary }]}>
                                    <Text style={styles.postText}>See brand campaigns</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    ) : (
                        gigs.map((g) => <GigCard key={g.id} gig={g} accent={theme.primary} onPress={() => open(g)} />)
                    )}
                </ScrollView>
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, gap: 12 },
    iconBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
    title: { color: '#fff', fontSize: 18, fontFamily: fonts.semibold },
    sub: { color: '#8A8A99', fontSize: 12, fontFamily: fonts.regular },
    postBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, height: 34, borderRadius: 17 },
    postText: { color: '#fff', fontSize: 13, fontFamily: fonts.semibold },
    chips: { gap: 8, paddingHorizontal: 16, paddingTop: 4, paddingBottom: 6 },
    chip: { height: 32, paddingHorizontal: 12, borderRadius: 16, justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
    chipText: { color: '#C9CACD', fontSize: 12, fontFamily: fonts.medium },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    emptyBox: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, paddingBottom: 60 },
    emptyTitle: { color: '#fff', fontSize: 16, fontFamily: fonts.semibold, marginTop: 12 },
    empty: { color: '#8A8A99', fontSize: 13, fontFamily: fonts.regular, textAlign: 'center', marginTop: 6, lineHeight: 20 },
    bigBtn: { marginTop: 18, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 99 },
});

import { Ionicons } from '@expo/vector-icons';
import { FreelancerStatsLine } from '../Components/FreelancerStats';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import { SafeAreaView } from 'react-native-safe-area-context';
import GlassSearchBar from '../Components/ui/GlassSearchBar';
import { stateIdOf, stateSearchTerms } from '../constants/indianStates';
import { useAuth } from '../context/AuthContext';
import { getFollowSuggestions } from '../services/userService';
import { RatingPill } from '../Components/reviews/ProfileReviews';
import InstagramStatsLine from '../Components/InstagramStatsLine';
import { StartingRateLine } from '../Components/RateCard';
import { fonts, palette } from '../theme/colors';

const imgDefaultAvatar = require('../assets/defaultavatar.png');

/**
 * Generic "browse people" results screen — used by Brand Home's Creators-by-
 * Location and Freelancers-by-Category tiles (and reusable for any other
 * role/location/category-filtered listing later). Reuses
 * getFollowSuggestions with its optional filters rather than a bespoke
 * endpoint, since that's already exactly "browse opposite-role users".
 */
export default function PeopleResultsScreen() {
    const router = useRouter();
    const { token } = useAuth();
    const params = useLocalSearchParams<{ title?: string; role?: 'CREATOR' | 'FREELANCER'; location?: string; categorySlug?: string; state?: string }>();

    const [people, setPeople] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    const load = useCallback(async () => {
        if (!token) { setLoading(false); return; }
        // A whole state: people write their city or their state, so ask for any of the
        // state's names in one query (`locations`) and keep the ones that really are in
        // the state. Pages are read one after another (the API is rate limited, and a
        // burst of parallel requests used to drop people). A server without `locations`
        // returns everyone, page by page, and the state filter below still applies.
        if (params.state) {
            const state = params.state;
            const terms = stateSearchTerms(state);
            const found = new Map<string, any>();
            for (let page = 1; page <= 10; page++) {
                let res = await getFollowSuggestions(token, { limit: 50, role: params.role, page, locations: terms, includeFollowed: true });
                if (!res.success) {
                    await new Promise((r) => setTimeout(r, 800)); // one retry
                    res = await getFollowSuggestions(token, { limit: 50, role: params.role, page, locations: terms, includeFollowed: true });
                }
                if (!res.success) break;
                for (const p of res.data as any[]) if (p?.id && stateIdOf(p.location) === state) found.set(p.id, p);
                // Show matches as they arrive.
                if (found.size) { setPeople([...found.values()]); setLoading(false); }
                if (!res.meta?.hasNextPage) break;
            }
            setPeople([...found.values()]);
            setLoading(false);
            return;
        }
        const res = await getFollowSuggestions(token, {
            limit: 50,
            role: params.role,
            location: params.location,
            categorySlug: params.categorySlug,
            includeFollowed: true,
        });
        if (res.success) setPeople(res.data);
        setLoading(false);
    }, [token, params.role, params.location, params.categorySlug, params.state]);

    useEffect(() => { load(); }, [load]);

    const filteredPeople = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return people;
        return people.filter((p) =>
            (p.name || '').toLowerCase().includes(q) ||
            (p.username || '').toLowerCase().includes(q) ||
            (p.location || '').toLowerCase().includes(q) ||
            (p.categoryNames || []).some((c: string) => (c || '').toLowerCase().includes(q))
        );
    }, [people, searchQuery]);

    return (
        <SafeAreaView style={styles.safe} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name="chevron-back" size={20} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.headerTitle} numberOfLines={1}>{params.title || 'Results'}</Text>
                <View style={{ width: 36 }} />
            </View>

            <GlassSearchBar
                containerStyle={{ marginHorizontal: 16, marginBottom: 4 }}
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search by name, category or location"
                autoCorrect={false}
                autoCapitalize="none"
                returnKeyType="search"
                trailing={searchQuery.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchQuery('')}>
                        <Ionicons name="close-circle" size={18} color="#C6C6CA" />
                    </TouchableOpacity>
                )}
            />

            {loading ? (
                <View style={styles.centerFill}>
                    <ActivityIndicator color={palette.textPrimary} size="large" />
                </View>
            ) : (
                <FlatList
                    data={filteredPeople}
                    keyboardShouldPersistTaps="handled"
                    keyExtractor={(item) => item.id}
                    numColumns={2}
                    columnWrapperStyle={{ gap: 12 }}
                    contentContainerStyle={{ padding: 16, gap: 12 }}
                    ListEmptyComponent={
                        <View style={styles.centerFill}>
                            <Ionicons name="people-outline" size={40} color={palette.borderStrong} />
                            <Text style={styles.emptyText}>{searchQuery.trim() ? 'No matches found' : 'No one here yet'}</Text>
                        </View>
                    }
                    renderItem={({ item }) => (
                        <TouchableOpacity
                            style={styles.card}
                            activeOpacity={0.85}
                            onPress={() => router.push({ pathname: '/creator-details', params: { userId: item.id } } as any)}
                        >
                            <Image source={item.profilePicture ? { uri: item.profilePicture } : imgDefaultAvatar} style={styles.avatar} />
                            <Text style={styles.name} numberOfLines={1}>{item.name || (item.role === 'FREELANCER' ? 'Freelancer' : 'Creator')}</Text>
                            <Text style={styles.sub} numberOfLines={1}>{item.categoryNames?.[0] || item.location || ''}</Text>
                            <RatingPill summary={item.rating} size={11} style={{ marginTop: 4 }} />
                            {item.role === 'FREELANCER' && (
                                <FreelancerStatsLine work={item} parts={['experience', 'projects', 'rate']} center size={10} style={{ marginTop: 4 }} />
                            )}
                            <InstagramStatsLine ig={item.instagram} center size={10} style={{ marginTop: 4 }} />
                            <StartingRateLine rate={item.startingRate} center size={10} style={{ marginTop: 3 }} />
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
    centerFill: { flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: 60, gap: 10 },
    emptyText: { color: palette.textMuted, fontSize: 14, fontFamily: fonts.regular },
    card: { flex: 1, backgroundColor: palette.surface, borderRadius: 16, padding: 14, alignItems: 'center' },
    avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: palette.surfaceAlt },
    name: { color: '#fff', fontSize: 13, fontFamily: fonts.semibold, marginTop: 8 },
    sub: { color: palette.textMuted, fontSize: 11, fontFamily: fonts.regular, marginTop: 2 },
});

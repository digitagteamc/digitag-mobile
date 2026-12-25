import { Ionicons } from '@expo/vector-icons';
import { freelancerStatsText } from '../Components/FreelancerStats';
import { compact } from '../Components/welcome/liveData';
import { formatEngagement } from '../Components/InstagramStatsCard';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    RefreshControl,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import IconButton from '../Components/ui/IconButton';
import NotificationItem from '../Components/ui/NotificationItem';
import { useAuth } from '../context/AuthContext';
import { useProfileGate } from '../context/ProfileGateContext';
import { fonts, palette, spacing } from '../theme/colors';
import { useRoleTheme } from '../theme/useRoleTheme';
import {
    followUser,
    getFollowSuggestions,
    unfollowUser,
} from '../services/userService';

export default function SuggestionsScreen() {
    const router = useRouter();
    const { token } = useAuth();
    const { requireProfile, isNewUser } = useProfileGate();
    const theme = useRoleTheme();

    const [suggestions, setSuggestions] = useState<any[]>([]);
    const [followingIds, setFollowingIds] = useState<Set<string>>(new Set());
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);

    const load = useCallback(async () => {
        if (!token) {
            setErrorMsg('You need to sign in to see suggestions');
            setLoading(false);
            return;
        }
        setErrorMsg(null);
        try {
            const sugRes = await getFollowSuggestions(token, { page: 1, limit: 50 });
            const sugs = sugRes.success ? (sugRes.data || []) : [];
            setSuggestions(sugs);
            setPage(1);
            setHasMore(Boolean(sugRes.meta?.hasNextPage));
            // No follow-status lookup needed: listSuggestions already excludes
            // everyone you follow (`id: { notIn: [...following] }`), so every
            // suggestion is un-followed by construction. This used to fire one
            // request per suggestion — 50 on this screen, on every focus — which
            // burned through the 300 req/min IP rate limit within a few
            // navigations and made the whole app start returning 429s.
            setFollowingIds(new Set());

            if (!sugRes.success) {
                setErrorMsg('Could not load suggestions. Pull to try again.');
            }
        } catch (e) {
            setErrorMsg('Something went wrong');
        } finally {
            setLoading(false);
        }
    }, [token]);

    // Refetch on every focus — e.g. following someone from here then coming
    // back shouldn't still show them as a suggestion.
    useFocusEffect(useCallback(() => { load(); }, [load]));

    const onRefresh = async () => {
        setRefreshing(true);
        await load();
        setRefreshing(false);
    };

    const loadMore = useCallback(async () => {
        if (!token || loadingMore || !hasMore) return;
        setLoadingMore(true);
        const nextPage = page + 1;
        const res = await getFollowSuggestions(token, { page: nextPage, limit: 50 });
        if (res.success) {
            // Same de-dupe guard as elsewhere in the app — page-based
            // pagination can hand back an item twice if the underlying list
            // shifted between fetches (e.g. someone new signed up).
            setSuggestions((prev) => {
                const seen = new Set(prev.map((s) => s.id));
                const fresh = (res.data || []).filter((s: any) => !seen.has(s.id));
                return [...prev, ...fresh];
            });
            setPage(nextPage);
            setHasMore(Boolean(res.meta?.hasNextPage));
        }
        setLoadingMore(false);
    }, [token, page, loadingMore, hasMore]);

    const handleToggleFollow = async (userId: string) => {
        if (!token) return;
        if (isNewUser && !requireProfile('follow people')) return;
        setBusyId(userId);
        const alreadyFollowing = followingIds.has(userId);
        try {
            const res = alreadyFollowing
                ? await unfollowUser(token, userId)
                : await followUser(token, userId);
            if (res.success) {
                setFollowingIds((prev) => {
                    const next = new Set(prev);
                    if (alreadyFollowing) next.delete(userId);
                    else next.add(userId);
                    return next;
                });
            }
        } finally {
            setBusyId(null);
        }
    };

    const handleDismissSuggestion = (userId: string) => {
        setSuggestions((prev) => prev.filter((s) => s.id !== userId));
    };

    return (
        <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
            <View style={styles.header}>
                <IconButton onPress={() => router.back()}>
                    <Ionicons name="chevron-back" size={20} color="#fff" />
                </IconButton>
                <Text style={styles.headerTitle}>Suggested for you</Text>
                <View style={{ width: 40 }} /> 
            </View>

            {loading ? (
                <View style={styles.centerWrap}>
                    <ActivityIndicator color={theme.primary} size="large" />
                </View>
            ) : (
                <FlatList
                    data={suggestions}
                    keyExtractor={(item) => item.id}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />}
                    contentContainerStyle={{ paddingBottom: 40 }}
                    onEndReachedThreshold={0.5}
                    onEndReached={loadMore}
                    ListFooterComponent={loadingMore ? (
                        <View style={{ paddingVertical: 20 }}>
                            <ActivityIndicator color={theme.primary} />
                        </View>
                    ) : null}
                    ListEmptyComponent={
                        !errorMsg ? (
                            <View style={styles.emptyBox}>
                                <Ionicons name="people-outline" size={40} color={palette.borderStrong} />
                                <Text style={styles.emptyText}>No suggestions right now</Text>
                            </View>
                        ) : null
                    }
                    ListHeaderComponent={
                        errorMsg ? (
                            <View style={styles.errorBanner}>
                                <Ionicons name="warning-outline" size={16} color={palette.warning} />
                                <Text style={styles.errorText}>{errorMsg}</Text>
                            </View>
                        ) : null
                    }
                    renderItem={({ item: s }) => (
                        <NotificationItem
                            key={s.id}
                            name={s.name || (s.role === 'FREELANCER' ? 'Freelancer' : 'Creator')}
                            subtitle={[
                                s.categoryNames?.[0] || 'Suggested for you',
                                s.rating?.count && s.rating.average != null ? `★ ${s.rating.average.toFixed(1)} (${s.rating.count})` : null,
                                s.role === 'FREELANCER' ? freelancerStatsText(s, ['experience', 'projects']) : null,
                                s.instagram?.followers != null ? `${compact(s.instagram.followers)} on Instagram` : null,
                                s.instagram?.engagementRate != null ? `${formatEngagement(s.instagram.engagementRate)} eng.` : null,
                            ].filter(Boolean).join(' · ')}
                            avatarUri={s.profilePicture || null}
                            role={s.role}
                            variant="suggestion"
                            busy={busyId === s.id}
                            following={followingIds.has(s.id)}
                            onToggleFollow={() => handleToggleFollow(s.id)}
                            onDismiss={() => handleDismissSuggestion(s.id)}
                            onNamePress={() => router.push({ pathname: '/creator-details', params: { userId: s.id } } as any)}
                        />
                    )}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: palette.background },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        gap: 10,
    },
    headerTitle: { color: palette.textPrimary, fontSize: 17, fontFamily: fonts.semibold, flex: 1, textAlign: 'center' },
    
    centerWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },

    errorBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: 'rgba(255, 179, 0, 0.1)',
        padding: 12,
        margin: 20,
        borderRadius: 8,
    },
    errorText: { color: palette.warning, fontSize: 13, fontFamily: fonts.regular, flex: 1 },

    emptyBox: { flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: 100, gap: 12 },
    emptyText: { color: palette.textMuted, fontSize: 15, fontFamily: fonts.regular },
});

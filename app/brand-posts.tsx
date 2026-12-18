import { useFocusEffect, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useCallback, useRef, useState } from 'react';
import {
    ActivityIndicator, FlatList, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import { compact } from '../Components/BrandPostCard';
import CollabListCard from '../Components/CollabListCard';
import { useBrandPostActions } from '../Components/OpportunitiesSection';
import { PAID_COLLAB_SVGS } from '../Components/paidCollabSvgs';
import { useAuth } from '../context/AuthContext';
import { isCompanyRole } from '../services/roles';
import { getOpenRequirements } from '../services/userService';
import { fonts } from '../theme/colors';

// Figma "Paid Collabs – View All" (13428:32265).
const MEDIUM = 'Poppins_500Medium';
const PAGE_SIZE = 20;

/** Chip label → text matched against post title / brief / brand industry. */
const NICHE_CHIPS: { label: string; niche?: string }[] = [
    { label: 'All' },
    { label: 'Beauty', niche: 'beauty' },
    { label: 'Fashion', niche: 'fashion' },
    { label: 'Food', niche: 'food' },
    { label: 'Tech', niche: 'tech' },
    { label: 'Fitness', niche: 'fitness' },
    { label: 'Travel', niche: 'travel' },
    { label: 'Gaming', niche: 'gaming' },
    { label: 'Education', niche: 'education' },
    { label: 'Finance', niche: 'finance' },
    { label: 'Entertainment', niche: 'entertainment' },
];

type Sort = 'best' | 'newest' | 'pay';
const SORT_LABEL: Record<Sort, string> = { best: 'Best match', newest: 'Newest', pay: 'Highest pay' };

type Summary = { liveCount: number; weekBudget: number; openBudget?: number };

/**
 * "Paid Collabs" — full list behind Home's "Brand Collabs" → View all
 * (Creator/Freelancer). The backend already limits it to posts open to the
 * viewer's role, ranks "Best match" and filters by niche chip.
 */
export default function BrandPostsScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const [sortOpen, setSortOpen] = useState(false);

    return (
        <View style={styles.screen}>
            <View pointerEvents="none" style={styles.glow}>
                <SvgXml xml={PAID_COLLAB_SVGS.glow} width={540} height={460} />
            </View>

            {/* Top bar */}
            <View style={[styles.topBar, { paddingTop: insets.top }]}>
                <View pointerEvents="none" style={styles.glow}>
                    <SvgXml xml={PAID_COLLAB_SVGS.glow} width={540} height={460} />
                </View>
                <View style={styles.topRow}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.roundBtn} activeOpacity={0.8}>
                        <SvgXml xml={PAID_COLLAB_SVGS.back} width={24} height={24} />
                    </TouchableOpacity>
                    <Text style={styles.topTitle}>Paid Collabs</Text>
                    <TouchableOpacity onPress={() => setSortOpen(true)} style={styles.roundBtn} activeOpacity={0.8}>
                        <SvgXml xml={PAID_COLLAB_SVGS.filter} width={24} height={24} />
                    </TouchableOpacity>
                </View>
            </View>

            <BrandPostsList sortOpen={sortOpen} onSortOpenChange={setSortOpen} />
        </View>
    );
}

/**
 * The open brand / agency campaigns list (summary, niche chips, sort, cards). Used by the
 * Paid Collabs screen and by Explore's "Brands" tab for Creators and Freelancers.
 */
export function BrandPostsList({ sortOpen: sortOpenProp, onSortOpenChange, bottomPad = 0 }: {
    sortOpen?: boolean;
    onSortOpenChange?: (open: boolean) => void;
    /** Extra space under the last card (e.g. room for a bottom nav). */
    bottomPad?: number;
}) {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { token, userRole } = useAuth();
    // Open collabs are for Creators / Freelancers to apply to — the API 403s
    // Brands/Agencies, which used to read as "No collabs here yet".
    const isCompany = isCompanyRole(userRole);
    const [ownSortOpen, setOwnSortOpen] = useState(false);
    const sortOpen = sortOpenProp ?? ownSortOpen;
    const setSortOpen = onSortOpenChange ?? setOwnSortOpen;
    const [items, setItems] = useState<any[]>([]);
    const [summary, setSummary] = useState<Summary | null>(null);
    const openBudget = summary ? (summary.openBudget ?? summary.weekBudget) : 0;
    const [total, setTotal] = useState(0);
    const [niche, setNiche] = useState<string | undefined>(undefined);
    const [sort, setSort] = useState<Sort>('best');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const pageRef = useRef(1);
    const hasMoreRef = useRef(false);
    const { busyId, openChat } = useBrandPostActions(setItems);
    const openApply = (item: any) => router.push({ pathname: '/apply-collab', params: { id: item.id } } as any);

    const load = useCallback(async (opts: { niche?: string; sort: Sort }) => {
        if (!token || isCompany) { setLoading(false); setRefreshing(false); return; }
        const res = await getOpenRequirements(token, { niche: opts.niche, sort: opts.sort, page: 1, limit: PAGE_SIZE });
        if (res.success) {
            setItems(res.data);
            setTotal(res.meta?.total ?? res.data.length);
            if (res.meta?.summary) setSummary(res.meta.summary);
            pageRef.current = 1;
            hasMoreRef.current = !!res.meta?.hasNextPage;
        }
        setLoading(false);
        setRefreshing(false);
    }, [token, isCompany]);

    useFocusEffect(useCallback(() => { load({ niche, sort }); }, [load, niche, sort]));

    const loadMore = async () => {
        if (!token || isCompany || loadingMore || !hasMoreRef.current) return;
        setLoadingMore(true);
        const next = pageRef.current + 1;
        const res = await getOpenRequirements(token, { niche, sort, page: next, limit: PAGE_SIZE });
        if (res.success) {
            setItems((prev) => [...prev, ...res.data.filter((r: any) => !prev.some((p) => p.id === r.id))]);
            pageRef.current = next;
            hasMoreRef.current = !!res.meta?.hasNextPage;
        }
        setLoadingMore(false);
    };

    const pickNiche = (n?: string) => {
        if (n === niche) return;
        setLoading(true);
        setNiche(n);
    };

    const pickSort = (s: Sort) => {
        setSortOpen(false);
        if (s === sort) return;
        setLoading(true);
        setSort(s);
    };

    const header = (
        <View>
            {/* Earnings summary */}
            <LinearGradient
                colors={['#173A9E', '#3D34D1', '#6C47FF']}
                locations={[0.074, 0.519, 0.815]}
                start={{ x: 0.3, y: 0.04 }}
                end={{ x: 0.7, y: 0.96 }}
                style={styles.summary}
            >
                <Text style={styles.summaryRupee}>₹</Text>
                <Text style={styles.summaryLabel}>Open budget across live collabs</Text>
                <Text style={[styles.summaryAmount, openBudget <= 0 && { fontSize: 18, lineHeight: 34 }]}>
                    {openBudget > 0 ? `₹${compact(openBudget)}+` : 'New collabs soon'}
                </Text>
                <View style={styles.livePill}>
                    <SvgXml xml={PAID_COLLAB_SVGS.dot} width={6} height={6} />
                    <Text style={styles.liveText}>
                        {summary?.liveCount ?? 0} live {summary?.liveCount === 1 ? 'collab' : 'collabs'}
                    </Text>
                </View>
            </LinearGradient>

            {/* Niche chips */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll} contentContainerStyle={styles.chipRow}>
                {NICHE_CHIPS.map((c) => {
                    const active = c.niche === niche;
                    return active ? (
                        <LinearGradient key={c.label} colors={['#1A8CFF', '#6C47FF']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.chip}>
                            <Text style={[styles.chipText, { color: '#fff' }]}>{c.label}</Text>
                        </LinearGradient>
                    ) : (
                        <TouchableOpacity key={c.label} onPress={() => pickNiche(c.niche)} activeOpacity={0.8} style={[styles.chip, styles.chipIdle]}>
                            <Text style={styles.chipText}>{c.label}</Text>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>

            {/* Count + sort */}
            <View style={styles.countRow}>
                <Text style={styles.countText}>Showing {total} {total === 1 ? 'collab' : 'collabs'}</Text>
                <TouchableOpacity onPress={() => setSortOpen(true)} activeOpacity={0.8} style={styles.sortPill}>
                    <Text style={styles.sortText}>{SORT_LABEL[sort]}</Text>
                    <SvgXml xml={PAID_COLLAB_SVGS.chevron} width={10} height={10} />
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <>
            <FlatList
                data={loading ? [] : items}
                keyExtractor={(item) => item.id}
                ListHeaderComponent={header}
                contentContainerStyle={[styles.listContent, bottomPad ? { paddingBottom: styles.listContent.paddingBottom + bottomPad } : null]}
                ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
                onEndReached={loadMore}
                onEndReachedThreshold={0.4}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load({ niche, sort }); }} tintColor="#1A8CFF" />
                }
                ListEmptyComponent={
                    loading ? (
                        <ActivityIndicator color="#1A8CFF" size="large" style={{ marginTop: 60 }} />
                    ) : (
                        !token ? (
                            <View style={styles.empty}>
                                <Text style={styles.emptyTitle}>Log in to see paid collabs</Text>
                                <Text style={styles.emptyText}>Brands post paid work here for creators and freelancers.</Text>
                                <TouchableOpacity onPress={() => router.push('/login' as any)} style={styles.emptyBtn} activeOpacity={0.85}>
                                    <Text style={styles.emptyBtnText}>Log in</Text>
                                </TouchableOpacity>
                            </View>
                        ) : isCompany ? (
                            <View style={styles.empty}>
                                <Text style={styles.emptyTitle}>Paid collabs are for creators</Text>
                                <Text style={styles.emptyText}>Creators and freelancers apply to campaigns here. Manage yours in My campaigns.</Text>
                                <TouchableOpacity onPress={() => router.push('/my-requirements' as any)} style={styles.emptyBtn} activeOpacity={0.85}>
                                    <Text style={styles.emptyBtnText}>My campaigns</Text>
                                </TouchableOpacity>
                            </View>
                        ) : (
                            <View style={styles.empty}>
                                <Text style={styles.emptyTitle}>No collabs here yet</Text>
                                <Text style={styles.emptyText}>
                                    {niche ? 'Try another category, or check back soon.' : 'New brand collabs will show up here.'}
                                </Text>
                            </View>
                        )
                    )
                }
                ListFooterComponent={loadingMore ? <ActivityIndicator color="#1A8CFF" style={{ marginTop: 16 }} /> : null}
                renderItem={({ item }) => (
                    <CollabListCard
                        item={item}
                        busy={busyId === item.id}
                        onApply={() => openApply(item)}
                        onOpenChat={() => openChat(item)}
                    />
                )}
            />

            {/* Sort sheet — opened from the "Best match" pill and the top-right filter button */}
            <Modal visible={sortOpen} transparent animationType="fade" onRequestClose={() => setSortOpen(false)}>
                <Pressable style={styles.sheetBackdrop} onPress={() => setSortOpen(false)}>
                    <Pressable style={[styles.sheet, { paddingBottom: 20 + insets.bottom }]}>
                        <Text style={styles.sheetTitle}>Sort by</Text>
                        {(Object.keys(SORT_LABEL) as Sort[]).map((s) => (
                            <TouchableOpacity key={s} onPress={() => pickSort(s)} style={styles.sheetRow} activeOpacity={0.8}>
                                <Text style={[styles.sheetRowText, s === sort && { color: '#1A8CFF' }]}>{SORT_LABEL[s]}</Text>
                                {s === sort && <View style={styles.sheetCheck} />}
                            </TouchableOpacity>
                        ))}
                    </Pressable>
                </Pressable>
            </Modal>
        </>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: '#000' },
    // Blurred blue ellipse at the top-right, behind both the bar and the content.
    glow: { position: 'absolute', top: -250, right: -150, width: 540, height: 460 },

    topBar: { backgroundColor: '#000', overflow: 'hidden', borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)', zIndex: 1 },
    topRow: { height: 59, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 3 },
    roundBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.12)',
        backgroundColor: 'rgba(255,255,255,0.08)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    topTitle: { flex: 1, textAlign: 'center', color: '#fff', fontSize: 18, lineHeight: 24, fontFamily: fonts.semibold },

    listContent: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24 + 24 },

    summary: {
        height: 92,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: 14,
        paddingTop: 14,
        overflow: 'hidden',
    },
    summaryRupee: { position: 'absolute', right: 30, top: -35, color: '#fff', opacity: 0.08, fontSize: 130, fontFamily: fonts.bold },
    summaryLabel: { color: '#D3E0FF', fontSize: 11, lineHeight: 16, fontFamily: fonts.regular },
    summaryAmount: { color: '#fff', fontSize: 26, lineHeight: 34, fontFamily: fonts.bold, marginTop: 2 },
    livePill: {
        position: 'absolute',
        right: 15,
        top: 49,
        height: 26,
        borderRadius: 13,
        paddingHorizontal: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: 'rgba(10,18,54,0.45)',
    },
    liveText: { color: '#fff', fontSize: 11, lineHeight: 16, fontFamily: MEDIUM },

    chipScroll: { marginTop: 20, marginHorizontal: -16 },
    chipRow: { gap: 8, paddingHorizontal: 16 },
    chip: { height: 26, borderRadius: 13, paddingHorizontal: 12, justifyContent: 'center' },
    chipIdle: { paddingHorizontal: 11, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', backgroundColor: '#121A3D' },
    chipText: { color: '#C9D6F2', fontSize: 11, lineHeight: 16, fontFamily: MEDIUM },

    countRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, marginBottom: 16 },
    countText: { color: '#A9B8DA', fontSize: 12, lineHeight: 18, fontFamily: fonts.regular },
    sortPill: {
        height: 26,
        borderRadius: 13,
        paddingLeft: 11,
        paddingRight: 11,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 7,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.12)',
        backgroundColor: 'rgba(255,255,255,0.06)',
    },
    sortText: { color: '#fff', fontSize: 11, lineHeight: 16, fontFamily: MEDIUM },

    empty: { alignItems: 'center', marginTop: 60, gap: 6 },
    emptyTitle: { color: '#fff', fontSize: 15, fontFamily: fonts.semibold },
    emptyText: { color: '#A9B8DA', fontSize: 12, fontFamily: fonts.regular, textAlign: 'center', paddingHorizontal: 24 },
    emptyBtn: { marginTop: 12, backgroundColor: '#1A8CFF', borderRadius: 999, paddingHorizontal: 22, paddingVertical: 10 },
    emptyBtnText: { color: '#fff', fontSize: 13, fontFamily: fonts.semibold },

    sheetBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
    sheet: {
        backgroundColor: '#121A3D',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.12)',
        paddingHorizontal: 20,
        paddingTop: 18,
    },
    sheetTitle: { color: '#fff', fontSize: 16, fontFamily: fonts.semibold, marginBottom: 6 },
    sheetRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14 },
    sheetRowText: { color: '#C9D6F2', fontSize: 14, fontFamily: MEDIUM },
    sheetCheck: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#1A8CFF' },
});

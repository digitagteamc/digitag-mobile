import { Ionicons } from '@expo/vector-icons';
import { StartingRateLine } from '../Components/RateCard';
import { formatEngagement } from '../Components/InstagramStatsCard';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    useWindowDimensions,
    View,
} from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import { SafeAreaView } from 'react-native-safe-area-context';
import GlassSearchBar from '../Components/ui/GlassSearchBar';
import { useAuth } from '../context/AuthContext';
import { useProfileGate } from '../context/ProfileGateContext';
import { getTopUsers } from '../services/userService';
import { categoryMatches, locationMatches } from '../constants/filterMatching';
import { RatingPill } from '../Components/reviews/ProfileReviews';
import { compact } from '../Components/welcome/liveData';
import { fonts, palette } from '../theme/colors';

const imgDefaultAvatar = require('../assets/defaultavatar.png');
const imgAllCreator = require('../assets/all-creator.png');

function formatCount(n?: number | string | null) {
    if (!n) return '—';
    if (typeof n === 'string') return n;
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
    return String(n);
}

const FILTER_TABS = ['Categories', 'Platform', 'Location', 'Followers', 'Engagement', 'Reel views', 'Price', 'Language'] as const;
type FilterTab = typeof FILTER_TABS[number];
const emptyFilters = (): Record<FilterTab, string[]> =>
    Object.fromEntries(FILTER_TABS.map((t) => [t, []])) as unknown as Record<FilterTab, string[]>;

const FILTER_DATA: Record<FilterTab, string[]> = {
    // The current Creator categories (as on the home screen). Older ones that mean the same thing
    // match too (categoryMatches): "Lifestyle & Living" also finds "Lifestyle" and "Fashion & Lifestyle".
    // The old list here had names no profile has ("Technology", "Motivation", "Spiritual", and the
    // freelancer-only "Photography"), so picking them always showed nobody.
    Categories: [
        'Lifestyle & Living',
        'Fashion',
        'Beauty',
        'Fitness',
        'Health',
        'Food',
        'Travel',
        'Tech',
        'Education',
        'Learning',
        'Entertainment',
        'Comedy & Memes',
        'Gaming & Anime',
        'Sports',
        'Finance & Investments',
        'Business & Startups',
        'Family, Kids & Pets',
        'Pets & Animals',
        'Home & Decor',
        'Arts',
        'Automotive',
        'News, Media & Magazines',
        'Politics',
        'Law, Rights & Activism',
        'Community Pages',
    ],
    // Only platforms a profile can link (Threads / LinkedIn have no field, so they matched nobody).
    Platform: ['Instagram', 'YouTube', 'Facebook', 'Twitter / X'],
    Location: ['Hyderabad', 'Bangalore', 'Delhi', 'Mumbai', 'Chennai', 'Kolkata', 'Pune', 'Gurgaon'],
    Followers: ['Under 10K', '10K - 50K', '50K - 100K', '100K - 500K', '500K - 1M', '1M+'],
    // From verified Instagram stats (median post engagement, average reel views).
    Engagement: ['1%+', '3%+', '5%+', '10%+'],
    'Reel views': ['1K+', '10K+', '50K+', '100K+'],
    // From the creator's rate card (lowest price they set).
    Price: ['Under ₹2K', '₹2K - ₹10K', '₹10K - ₹50K', '₹50K+'],
    Language: ['English', 'Hindi', 'Telugu', 'Tamil', 'Kannada', 'Malayalam', 'Marathi', 'Bengali'],
};


export default function AllCreatorsScreen() {
    const router = useRouter();
    const { token } = useAuth();
    const { requireProfile, isNewUser } = useProfileGate();

    const [creators, setCreators] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    // Filter Modal States
    const [showFilterModal, setShowFilterModal] = useState(false);
    const [activeTab, setActiveTab] = useState<FilterTab>('Categories');
    const [filterTabSearch, setFilterTabSearch] = useState('');

    // Active & Draft selected filter options
    const [appliedFilters, setAppliedFilters] = useState<Record<FilterTab, string[]>>(emptyFilters);
    const [draftFilters, setDraftFilters] = useState<Record<FilterTab, string[]>>(emptyFilters);

    const loadCreators = useCallback(async () => {
        if (!token) {
            setLoading(false);
            return;
        }
        try {
            let res = await getTopUsers(token, { role: 'CREATOR', limit: 100 });
            // Servers before the 100-creator limit only accept up to 30.
            if (!res.success) res = await getTopUsers(token, { role: 'CREATOR', limit: 30 });
            setCreators(res.success ? res.data.map((item: any) => ({
                id: item.id,
                name: item.name || 'Creator',
                rating: item.rating ?? null,
                category: item.categoryNames?.[0] || '',
                categories: item.categoryNames || [],
                location: item.location || '',
                languages: item.languages || [],
                platform: [item.instagramHandle && 'Instagram', item.youtubeHandle && 'YouTube', item.facebookHandle && 'Facebook', item.twitterHandle && 'Twitter / X'].filter(Boolean),
                // Only Instagram-verified numbers are shown; typed-in counts are hidden.
                followersCount: item.instagram?.followers ?? 0,
                avatar: item.profilePicture || null,
                instagramReach: item.instagram?.followers ?? null,
                engagementRate: item.instagram?.engagementRate ?? null,
                avgReelViews: item.instagram?.avgReelViews ?? null,
                startingRate: item.startingRate ?? null,
                // Verified YouTube channel only (subscribers refreshed from YouTube).
                youtubeReach: item.youtubeVerified ? (item.youtubeFollowers ?? null) : null,
                instagramVerified: Boolean(item.instagramVerified ?? item.isVerified),
                youtubeVerified: Boolean(item.youtubeVerified),
            })) : []);
        } catch {
            setCreators([]);
        } finally {
            setLoading(false);
        }
    }, [token]);

    useEffect(() => {
        loadCreators();
    }, [loadCreators]);

    // Total count of applied filters across all tabs
    const totalAppliedCount = useMemo(() => {
        return Object.values(appliedFilters).reduce((acc, curr) => acc + curr.length, 0);
    }, [appliedFilters]);

    // Open Filter Modal
    const handleOpenFilters = () => {
        setDraftFilters(appliedFilters);
        setFilterTabSearch('');
        setShowFilterModal(true);
    };

    // Toggle single option
    const handleToggleOption = (tab: FilterTab, option: string) => {
        setDraftFilters((prev) => {
            const current = prev[tab];
            const exists = current.includes(option);
            const updated = exists ? current.filter((item) => item !== option) : [...current, option];
            return { ...prev, [tab]: updated };
        });
    };

    // Toggle Select All for current tab
    const currentTabOptions = FILTER_DATA[activeTab];
    const filteredTabOptions = useMemo(() => {
        if (!filterTabSearch.trim()) return currentTabOptions;
        return currentTabOptions.filter((opt) =>
            opt.toLowerCase().includes(filterTabSearch.trim().toLowerCase())
        );
    }, [currentTabOptions, filterTabSearch]);

    const isAllSelectedInCurrentTab = useMemo(() => {
        if (filteredTabOptions.length === 0) return false;
        return filteredTabOptions.every((opt) => draftFilters[activeTab].includes(opt));
    }, [filteredTabOptions, draftFilters, activeTab]);

    const handleToggleSelectAll = () => {
        setDraftFilters((prev) => {
            const current = prev[activeTab];
            if (isAllSelectedInCurrentTab) {
                const updated = current.filter((opt) => !filteredTabOptions.includes(opt));
                return { ...prev, [activeTab]: updated };
            } else {
                const combined = Array.from(new Set([...current, ...filteredTabOptions]));
                return { ...prev, [activeTab]: combined };
            }
        });
    };

    const handleClearAll = () => {
        setDraftFilters(emptyFilters());
        setFilterTabSearch('');
    };

    const handleApplyFilters = () => {
        setAppliedFilters(draftFilters);
        setShowFilterModal(false);
    };

    const handleRemoveFilterTag = (tab: FilterTab, val: string) => {
        setAppliedFilters((prev) => ({
            ...prev,
            [tab]: prev[tab].filter((item) => item !== val),
        }));
    };

    // Banner numbers, from the loaded creators (Instagram + YouTube followers).
    const totalReach = useMemo(
        () => creators.reduce((sum, c) => sum + (c.instagramReach || 0) + (c.youtubeReach || 0), 0),
        [creators],
    );
    const cityCount = useMemo(
        () => new Set(creators.map((c) => (c.location || '').split(',')[0].trim().toLowerCase()).filter(Boolean)).size,
        [creators],
    );

    // Filter main creators list
    const filteredCreators = useMemo(() => {
        return creators.filter((c) => {
            // Search query filter
            const matchesSearch =
                !searchQuery.trim() ||
                (c.name || '').toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
                (c.category || '').toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
                (c.location || '').toLowerCase().includes(searchQuery.trim().toLowerCase());

            // Categories filter
            const selectedCats = appliedFilters.Categories;
            const cats: string[] = c.categories || [];
            const matchesCategory =
                selectedCats.length === 0 ||
                selectedCats.some((cat) => categoryMatches(cats, cat));

            // Location filter
            const selectedLocs = appliedFilters.Location;
            const matchesLocation =
                selectedLocs.length === 0 ||
                selectedLocs.some((loc) => locationMatches(c.location, loc));

            // Platform filter (platforms the creator has linked)
            const selectedPlats = appliedFilters.Platform;
            const plats: string[] = c.platform || [];
            const matchesPlatform =
                selectedPlats.length === 0 ||
                selectedPlats.some((plat) => plats.includes(plat));

            // Followers filter (Instagram followers)
            const selectedFollowers = appliedFilters.Followers;
            const f = c.followersCount || 0;
            const inBucket = (b: string) => ({
                'Under 10K': f > 0 && f < 10_000,
                '10K - 50K': f >= 10_000 && f < 50_000,
                '50K - 100K': f >= 50_000 && f < 100_000,
                '100K - 500K': f >= 100_000 && f < 500_000,
                '500K - 1M': f >= 500_000 && f < 1_000_000,
                '1M+': f >= 1_000_000,
            } as Record<string, boolean>)[b] ?? true;
            const matchesFollowers = selectedFollowers.length === 0 || selectedFollowers.some(inBucket);

            // Engagement / reel views: verified Instagram stats; any picked threshold passes.
            const er = c.engagementRate;
            const matchesEngagement = appliedFilters.Engagement.length === 0 ||
                (er != null && appliedFilters.Engagement.some((b) => er >= parseFloat(b)));
            const views = c.avgReelViews;
            const viewsMin: Record<string, number> = { '1K+': 1_000, '10K+': 10_000, '50K+': 50_000, '100K+': 100_000 };
            const matchesViews = appliedFilters['Reel views'].length === 0 ||
                (views != null && appliedFilters['Reel views'].some((b) => views >= (viewsMin[b] ?? 0)));

            // Price: the creator's lowest rate-card price
            const price = c.startingRate;
            const inPrice = (b: string) => price != null && (({
                'Under ₹2K': price < 2_000,
                '₹2K - ₹10K': price >= 2_000 && price < 10_000,
                '₹10K - ₹50K': price >= 10_000 && price < 50_000,
                '₹50K+': price >= 50_000,
            } as Record<string, boolean>)[b] ?? false);
            const matchesPrice = appliedFilters.Price.length === 0 || appliedFilters.Price.some(inPrice);

            // Language filter
            const selectedLangs = appliedFilters.Language;
            const langs: string[] = c.languages || [];
            const matchesLanguage =
                selectedLangs.length === 0 ||
                selectedLangs.some((l) => langs.some((have) => have.toLowerCase() === l.toLowerCase()));

            return matchesSearch && matchesCategory && matchesLocation && matchesPlatform && matchesFollowers && matchesEngagement && matchesViews && matchesPrice && matchesLanguage;
        });
    }, [creators, searchQuery, appliedFilters]);

    const renderHeader = () => (
        <View style={styles.headerContainer}>
            {/* Top Back & Gradient Header */}
            <LinearGradient
                colors={['#2563EB', '#1E40AF', '#09090B']}
                start={{ x: 0.1, y: 0 }}
                end={{ x: 0.9, y: 1 }}
                style={styles.gradientBannerHeader}
            >
                <View style={styles.topBarRow}>
                    <TouchableOpacity
                        onPress={() => router.back()}
                        style={styles.backButton}
                        activeOpacity={0.7}
                    >
                        <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
                    </TouchableOpacity>
                </View>

                <View style={styles.titleSection}>
                    <Image source={imgAllCreator} style={styles.headerIcon} resizeMode="contain" />
                    <Text style={styles.headerTitle}>All creators</Text>
                </View>
            </LinearGradient>

            {/* Promo Banner Card */}
            <View style={styles.promoCardWrapper}>
                <LinearGradient
                    colors={['#4C1D95', '#6D28D9', '#C026D3', '#DB2777']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.promoCard}
                >
                    <View style={styles.promoContentLeft}>
                        <View style={styles.creatorHubBadge}>
                            <Ionicons name="sparkles" size={12} color="#FFFFFF" />
                            <Text style={styles.creatorHubBadgeText}>Creator Hub</Text>
                        </View>

                        <Text style={styles.promoTitle}>
                            Create.{'\n'}Connect.{'\n'}
                            <Text style={{ color: '#F472B6' }}>Grow.</Text>
                        </Text>

                        <Text style={styles.promoSubtitle}>
                            Collaborate with brands, showcase your talent, and unlock new opportunities.
                        </Text>

                        <TouchableOpacity
                            style={styles.exploreBtn}
                            activeOpacity={0.8}
                            onPress={() => { if (!isNewUser || requireProfile('create a campaign')) router.push('/Brand-Create-Campaign' as any); }}
                        >
                            <Text style={styles.exploreBtnText}>Start a Campaign</Text>
                            <Ionicons name="arrow-forward" size={14} color="#FFFFFF" style={{ marginLeft: 4 }} />
                        </TouchableOpacity>
                    </View>

                    {/* Banner Graphic Stats Overlays */}
                    <View style={styles.promoGraphicsRight}>
                        <View style={styles.miniStatCardTop}>
                            <Text style={styles.miniStatLabel}>Total Reach</Text>
                            <View style={styles.miniStatValueRow}>
                                <Text style={styles.miniStatValue}>{loading ? '–' : compact(totalReach)}</Text>
                            </View>
                        </View>

                        <View style={styles.miniStatCardMiddle}>
                            <Text style={styles.miniStatLabel}>Creators</Text>
                            <View style={styles.miniStatValueRow}>
                                <Text style={styles.miniStatValue}>{loading ? '–' : compact(creators.length)}</Text>
                            </View>
                        </View>

                        <View style={styles.miniStatCardBottom}>
                            <Text style={styles.miniStatValue}>{loading ? '–' : cityCount}</Text>
                            <Text style={styles.miniStatSubtext}>{cityCount === 1 ? 'City' : 'Cities'}</Text>
                        </View>
                    </View>
                </LinearGradient>
            </View>

            {/* Search and Filter Row */}
            <View style={styles.controlsRow}>
                <GlassSearchBar
                    containerStyle={{ flex: 1 }}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder="Search here for"
                    trailing={searchQuery.length > 0 && (
                        <TouchableOpacity onPress={() => setSearchQuery('')}>
                            <Ionicons name="close-circle" size={18} color="#C6C6CA" />
                        </TouchableOpacity>
                    )}
                />

                <TouchableOpacity
                    style={styles.filterButton}
                    onPress={handleOpenFilters}
                    activeOpacity={0.8}
                >
                    <Ionicons name="options-outline" size={18} color="#000000" />
                    <Text style={styles.filterButtonText}>Filter</Text>
                    {totalAppliedCount > 0 && (
                        <View style={styles.filterBadge}>
                            <Text style={styles.filterBadgeText}>{totalAppliedCount}</Text>
                        </View>
                    )}
                </TouchableOpacity>
            </View>

            {/* Applied Active Filter Chips */}
            {totalAppliedCount > 0 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.appliedChipsScrollView}>
                    <View style={styles.appliedChipsContainer}>
                        {FILTER_TABS.map((tab) =>
                            appliedFilters[tab].map((val) => (
                                <View key={`${tab}-${val}`} style={styles.activeFilterChip}>
                                    <Text style={styles.activeFilterChipText}>{tab === 'Engagement' ? `Eng. ${val}` : tab === 'Reel views' ? `${val} views` : val}</Text>
                                    <TouchableOpacity
                                        onPress={() => handleRemoveFilterTag(tab, val)}
                                        style={{ marginLeft: 6 }}
                                    >
                                        <Ionicons name="close" size={14} color="#FFFFFF" />
                                    </TouchableOpacity>
                                </View>
                            ))
                        )}
                        <TouchableOpacity onPress={() => setAppliedFilters(emptyFilters())}>
                            <Text style={styles.clearAllTagsText}>Clear all</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            )}
        </View>
    );

    return (
        <SafeAreaView style={styles.safeArea} edges={['top']}>
            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={palette.textPrimary} />
                </View>
            ) : (
                <FlatList
                    data={filteredCreators}
                    keyExtractor={(item) => item.id}
                    numColumns={2}
                    columnWrapperStyle={styles.columnWrapper}
                    contentContainerStyle={styles.listContent}
                    ListHeaderComponent={renderHeader()}
                    keyboardShouldPersistTaps="handled"
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Ionicons name="people-outline" size={40} color="#6B7280" />
                            <Text style={styles.emptyText}>No creators found matching criteria</Text>
                        </View>
                    }
                    renderItem={({ item }) => (
                        <TouchableOpacity
                            style={styles.creatorCard}
                            activeOpacity={0.85}
                            onPress={() =>
                                router.push({
                                    pathname: '/creator-details',
                                    params: { userId: item.id },
                                } as any)
                            }
                        >
                            <View style={styles.cardHeader}>
                                <Image
                                    source={
                                        typeof item.avatar === 'string'
                                            ? { uri: item.avatar }
                                            : item.avatar || imgDefaultAvatar
                                    }
                                    style={styles.avatar}
                                />
                                {/* Decoration: the whole card opens the profile (a nested button here swallowed that tap) */}
                                <View style={styles.arrowBtn} pointerEvents="none">
                                    <Ionicons
                                        name="arrow-up-outline"
                                        size={16}
                                        color="#FFFFFF"
                                        style={{ transform: [{ rotate: '45deg' }] }}
                                    />
                                </View>
                            </View>

                            <Text style={styles.creatorName} numberOfLines={1}>
                                {item.name}
                            </Text>
                            <RatingPill summary={item.rating} size={11} style={{ marginTop: 2 }} />

                            <View style={styles.categoryBadge}>
                                <Text style={styles.categoryBadgeText} numberOfLines={1}>
                                    {item.category}
                                </Text>
                            </View>

                            {/* Only verified accounts, with the numbers the platform gave */}
                            {(item.instagramVerified || item.youtubeVerified) && (
                                <View style={styles.socialStatsRow}>
                                    {item.instagramVerified && (
                                        <View style={styles.socialStatItem}>
                                            <Ionicons name="logo-instagram" size={14} color="#E1306C" />
                                            <Text style={styles.socialStatText}>{item.instagramReach != null ? formatCount(item.instagramReach) : 'Verified'}</Text>
                                        </View>
                                    )}
                                    {item.youtubeVerified && (
                                        <View style={styles.socialStatItem}>
                                            <Ionicons name="logo-youtube" size={14} color="#FF0000" />
                                            <Text style={styles.socialStatText}>{item.youtubeReach != null ? formatCount(item.youtubeReach) : 'Verified'}</Text>
                                        </View>
                                    )}
                                </View>
                            )}
                            <StartingRateLine rate={item.startingRate} size={11} style={{ marginTop: 6 }} />
                            {(item.engagementRate != null || item.avgReelViews != null) && (
                                <Text style={[styles.socialStatText, { marginTop: 6, color: '#A0A0B0' }]} numberOfLines={1}>
                                    {[
                                        item.engagementRate != null ? `${formatEngagement(item.engagementRate)} eng.` : null,
                                        item.avgReelViews != null ? `${formatCount(item.avgReelViews)} avg views` : null,
                                    ].filter(Boolean).join(' · ')}
                                </Text>
                            )}
                        </TouchableOpacity>
                    )}
                />
            )}

            {/* Figma-Matched Filter Modal */}
            <Modal
                visible={showFilterModal}
                transparent={false}
                animationType="slide"
                statusBarTranslucent
                onRequestClose={() => setShowFilterModal(false)}
            >
                <SafeAreaView style={styles.filterModalSafeArea} edges={['top', 'bottom']}>
                    {/* Modal Top Header */}
                    <View style={styles.filterModalHeader}>
                        <Text style={styles.filterModalTitle}>Filters</Text>
                        <TouchableOpacity onPress={handleClearAll} activeOpacity={0.7}>
                            <Text style={styles.filterClearAllText}>CLEAR ALL</Text>
                        </TouchableOpacity>
                    </View>

                    {/* 2-Column Body */}
                    <View style={styles.filterSplitBody}>
                        {/* Left Category Tabs Navigation Column */}
                        <View style={styles.filterLeftSidebar}>
                            {FILTER_TABS.map((tab) => {
                                const isActive = activeTab === tab;
                                const selectedCount = draftFilters[tab].length;
                                return (
                                    <TouchableOpacity
                                        key={tab}
                                        style={[
                                            styles.filterTabItem,
                                            isActive && styles.filterTabItemActive,
                                        ]}
                                        onPress={() => {
                                            setActiveTab(tab);
                                            setFilterTabSearch('');
                                        }}
                                        activeOpacity={0.8}
                                    >
                                        <Text
                                            style={[
                                                styles.filterTabText,
                                                isActive && styles.filterTabTextActive,
                                            ]}
                                        >
                                            {tab}
                                        </Text>
                                        {selectedCount > 0 && (
                                            <View style={styles.filterTabBadge}>
                                                <Text style={styles.filterTabBadgeText}>{selectedCount}</Text>
                                            </View>
                                        )}
                                    </TouchableOpacity>
                                );
                            })}
                        </View>

                        {/* Right Content Options Column */}
                        <View style={styles.filterRightContent}>
                            {/* Search Field inside Filter tab */}
                            <GlassSearchBar
                                height={40}
                                containerStyle={{ marginBottom: 12 }}
                                value={filterTabSearch}
                                onChangeText={setFilterTabSearch}
                                placeholder="Search"
                                trailing={filterTabSearch.length > 0 && (
                                    <TouchableOpacity onPress={() => setFilterTabSearch('')}>
                                        <Ionicons name="close-circle" size={16} color="#C6C6CA" />
                                    </TouchableOpacity>
                                )}
                            />

                            {/* Select All Option */}
                            <TouchableOpacity
                                style={styles.selectAllRow}
                                onPress={handleToggleSelectAll}
                                activeOpacity={0.7}
                            >
                                <View style={[styles.checkboxSquare, isAllSelectedInCurrentTab && styles.checkboxSquareSelected]}>
                                    {isAllSelectedInCurrentTab && <Ionicons name="checkmark" size={12} color="#000000" />}
                                </View>
                                <Text style={styles.selectAllText}>
                                    Select All ({filteredTabOptions.length})
                                </Text>
                            </TouchableOpacity>

                            {/* List of Filter Items */}
                            <ScrollView style={styles.filterOptionsList} showsVerticalScrollIndicator={false}>
                                {filteredTabOptions.map((item) => {
                                    const isSelected = draftFilters[activeTab].includes(item);
                                    return (
                                        <TouchableOpacity
                                            key={item}
                                            style={styles.optionItemRow}
                                            onPress={() => handleToggleOption(activeTab, item)}
                                            activeOpacity={0.7}
                                        >
                                            <View style={styles.optionCheckSlot}>
                                                {isSelected && <Ionicons name="checkmark" size={18} color="#FFFFFF" />}
                                            </View>
                                            <Text
                                                style={[
                                                    styles.optionItemText,
                                                    isSelected && styles.optionItemTextSelected,
                                                ]}
                                            >
                                                {item}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </ScrollView>
                        </View>
                    </View>

                    {/* Bottom Modal Actions */}
                    <View style={styles.filterModalFooter}>
                        <TouchableOpacity
                            style={styles.filterFooterBtn}
                            onPress={() => setShowFilterModal(false)}
                            activeOpacity={0.7}
                        >
                            <Text style={styles.filterCloseText}>CLOSE</Text>
                        </TouchableOpacity>

                        <View style={styles.filterFooterDivider} />

                        <TouchableOpacity
                            style={styles.filterFooterBtn}
                            onPress={handleApplyFilters}
                            activeOpacity={0.7}
                        >
                            <Text style={styles.filterApplyText}>APPLY</Text>
                        </TouchableOpacity>
                    </View>
                </SafeAreaView>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#09090B',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#09090B',
    },
    listContent: {
        paddingBottom: 40,
    },
    headerContainer: {
        marginBottom: 16,
    },
    gradientBannerHeader: {
        paddingHorizontal: 20,
        paddingTop: 12,
        paddingBottom: 24,
        borderBottomLeftRadius: 32,
        borderBottomRightRadius: 32,
    },
    topBarRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    backButton: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    titleSection: {
        alignItems: 'flex-start',
        gap: 8,
    },
    headerIcon: {
        width: 44,
        height: 44,
    },
    headerTitle: {
        fontSize: 30,
        fontFamily: fonts.bold,
        color: '#FFFFFF',
        letterSpacing: -0.5,
    },
    promoCardWrapper: {
        paddingHorizontal: 16,
        marginTop: -16,
    },
    promoCard: {
        borderRadius: 24,
        padding: 18,
        flexDirection: 'row',
        justifyContent: 'space-between',
        overflow: 'hidden',
    },
    promoContentLeft: {
        flex: 1,
        paddingRight: 10,
    },
    creatorHubBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        alignSelf: 'flex-start',
        marginBottom: 10,
        gap: 4,
    },
    creatorHubBadgeText: {
        color: '#FFFFFF',
        fontSize: 11,
        fontFamily: fonts.medium,
    },
    promoTitle: {
        color: '#FFFFFF',
        fontSize: 24,
        fontFamily: fonts.bold,
        lineHeight: 28,
        marginBottom: 8,
    },
    promoSubtitle: {
        color: 'rgba(255, 255, 255, 0.8)',
        fontSize: 11,
        fontFamily: fonts.regular,
        lineHeight: 15,
        marginBottom: 14,
    },
    exploreBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.25)',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        alignSelf: 'flex-start',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.3)',
    },
    exploreBtnText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontFamily: fonts.medium,
    },
    promoGraphicsRight: {
        width: 130,
        justifyContent: 'space-between',
        alignItems: 'flex-end',
    },
    miniStatCardTop: {
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
        borderRadius: 12,
        padding: 8,
        width: '100%',
        marginBottom: 6,
    },
    miniStatCardMiddle: {
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
        borderRadius: 12,
        padding: 8,
        width: '100%',
        marginBottom: 6,
    },
    miniStatCardBottom: {
        backgroundColor: 'rgba(0, 0, 0, 0.3)',
        borderRadius: 12,
        padding: 8,
        width: '100%',
    },
    miniStatLabel: {
        color: 'rgba(255, 255, 255, 0.7)',
        fontSize: 9,
        fontFamily: fonts.regular,
    },
    miniStatValueRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 2,
    },
    miniStatValue: {
        color: '#FFFFFF',
        fontSize: 13,
        fontFamily: fonts.bold,
    },
    miniStatSubtext: {
        color: 'rgba(255, 255, 255, 0.6)',
        fontSize: 9,
        fontFamily: fonts.regular,
        marginTop: 1,
    },
    miniBadgeGreen: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(16, 185, 129, 0.2)',
        paddingHorizontal: 4,
        paddingVertical: 2,
        borderRadius: 6,
    },
    miniBadgeGreenText: {
        color: '#10B981',
        fontSize: 8,
        fontFamily: fonts.semibold,
        marginLeft: 1,
    },
    controlsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        marginTop: 18,
        gap: 12,
    },
    filterButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        paddingHorizontal: 18,
        height: 48,
        gap: 6,
        position: 'relative',
    },
    filterButtonText: {
        color: '#000000',
        fontSize: 14,
        fontFamily: fonts.semibold,
    },
    filterBadge: {
        backgroundColor: '#EF4444',
        borderRadius: 10,
        paddingHorizontal: 6,
        paddingVertical: 2,
        marginLeft: 2,
    },
    filterBadgeText: {
        color: '#FFFFFF',
        fontSize: 10,
        fontFamily: fonts.bold,
    },
    appliedChipsScrollView: {
        paddingHorizontal: 16,
        marginTop: 12,
    },
    appliedChipsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    activeFilterChip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#27272A',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
    },
    activeFilterChipText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontFamily: fonts.medium,
    },
    clearAllTagsText: {
        color: '#EF4444',
        fontSize: 12,
        fontFamily: fonts.semibold,
        marginLeft: 6,
    },
    columnWrapper: {
        paddingHorizontal: 16,
        gap: 12,
        marginBottom: 12,
    },
    creatorCard: {
        flex: 1,
        backgroundColor: '#18181B',
        borderRadius: 20,
        padding: 14,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
        justifyContent: 'space-between',
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    avatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#27272A',
    },
    arrowBtn: {
        width: 24,
        height: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    creatorName: {
        color: '#FFFFFF',
        fontSize: 15,
        fontFamily: fonts.semibold,
        marginTop: 10,
    },
    categoryBadge: {
        backgroundColor: '#27272A',
        alignSelf: 'flex-start',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 10,
        marginTop: 6,
    },
    categoryBadgeText: {
        color: '#9CA3AF',
        fontSize: 11,
        fontFamily: fonts.regular,
    },
    socialStatsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 12,
        gap: 12,
    },
    socialStatItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    socialStatText: {
        color: '#D1D5DB',
        fontSize: 11,
        fontFamily: fonts.medium,
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
        gap: 8,
    },
    emptyText: {
        color: '#9CA3AF',
        fontSize: 14,
        fontFamily: fonts.regular,
    },

    /* ── Figma Filter Modal Styles ── */
    filterModalSafeArea: {
        flex: 1,
        backgroundColor: '#000000',
    },
    filterModalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 16,
        backgroundColor: '#000000',
        borderBottomWidth: 1,
        borderBottomColor: '#1C1C1E',
    },
    filterModalTitle: {
        color: '#FFFFFF',
        fontSize: 20,
        fontFamily: fonts.semibold,
    },
    filterClearAllText: {
        color: '#EF4444',
        fontSize: 14,
        fontFamily: fonts.semibold,
        letterSpacing: 0.5,
    },
    filterSplitBody: {
        flex: 1,
        flexDirection: 'row',
        backgroundColor: '#000000',
    },
    filterLeftSidebar: {
        width: 140,
        backgroundColor: '#18181D',
        borderRightWidth: 1,
        borderRightColor: '#1C1C1E',
    },
    filterTabItem: {
        paddingVertical: 18,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    },
    filterTabItemActive: {
        backgroundColor: '#000000',
        borderLeftWidth: 3,
        borderLeftColor: '#FFFFFF',
    },
    filterTabText: {
        color: '#8E8E93',
        fontSize: 15,
        fontFamily: fonts.regular,
    },
    filterTabTextActive: {
        color: '#FFFFFF',
        fontFamily: fonts.semibold,
    },
    filterTabBadge: {
        backgroundColor: '#EF4444',
        borderRadius: 8,
        paddingHorizontal: 5,
        paddingVertical: 1,
    },
    filterTabBadgeText: {
        color: '#FFFFFF',
        fontSize: 10,
        fontFamily: fonts.bold,
    },
    filterRightContent: {
        flex: 1,
        backgroundColor: '#000000',
        paddingHorizontal: 16,
        paddingTop: 12,
    },
    selectAllRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#1C1C1E',
        marginBottom: 8,
    },
    checkboxSquare: {
        width: 18,
        height: 18,
        borderRadius: 3,
        borderWidth: 1.5,
        borderColor: '#8E8E93',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    checkboxSquareSelected: {
        backgroundColor: '#FFFFFF',
        borderColor: '#FFFFFF',
    },
    selectAllText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontFamily: fonts.medium,
    },
    filterOptionsList: {
        flex: 1,
    },
    optionItemRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: '#141416',
    },
    optionCheckSlot: {
        width: 24,
        alignItems: 'center',
        marginRight: 8,
    },
    optionItemText: {
        color: '#8E8E93',
        fontSize: 15,
        fontFamily: fonts.regular,
    },
    optionItemTextSelected: {
        color: '#FFFFFF',
        fontFamily: fonts.medium,
    },
    filterModalFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 60,
        backgroundColor: '#000000',
        borderTopWidth: 1,
        borderTopColor: '#1C1C1E',
    },
    filterFooterBtn: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
    },
    filterFooterDivider: {
        width: 1,
        height: 28,
        backgroundColor: '#2C2C2E',
    },
    filterCloseText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontFamily: fonts.bold,
        letterSpacing: 0.5,
    },
    filterApplyText: {
        color: '#EF4444',
        fontSize: 15,
        fontFamily: fonts.bold,
        letterSpacing: 0.5,
    },
});

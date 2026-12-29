import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Circle, Defs, RadialGradient, Stop, Svg } from 'react-native-svg';
import GlassSearchBar from '../Components/ui/GlassSearchBar';
import { useAuth } from '../context/AuthContext';
import { getYoutubeChannels } from '../services/userService';
import { PAGE_SIZE, toPage, usePagedList } from '../services/usePagedList';
import { openChannelSignup } from '../services/channelSignup';
import { fonts, palette } from '../theme/colors';
import { backOrHome } from '../services/homeNavigation';

const imgDefaultAvatar = require('../assets/defaultavatar.png');

// Same accent as BrandHome — kept local rather than exported since it's
// specific to the Brand screens' own palette, not theme/colors.ts's
// CREATOR|FREELANCER rolePalettes.
const BRAND_PRIMARY = '#4F46E5';

const YT_FILTER_CHIPS = ['All', 'Podcast', 'Tech', 'Education', 'Others'];
// A channel's category is free text set by the admin ("Tech & Gadgets", "Podcasts"), so the named
// chips match a category that contains them, and "Others" is every channel none of them match
// (it used to need the literal category "Others", so it showed almost nothing).
const NAMED_YT_CHIPS = YT_FILTER_CHIPS.filter((c) => c !== 'All' && c !== 'Others');
function channelInChip(category: string | null | undefined, chip: string): boolean {
    const cat = (category || '').toLowerCase();
    if (chip === 'Others') return !NAMED_YT_CHIPS.some((c) => cat.includes(c.toLowerCase()));
    return cat.includes(chip.toLowerCase());
}


function formatCount(n?: number | null) {
    if (!n) return '0';
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
    return String(n);
}

// Ambient glow — SVG radial gradient (not RN's shadow* props) so it renders
// identically on iOS and Android, same technique used across the app's
// other screens (Home, post-detail, creator-details).
const GlowCircle = ({ size, color, opacity = 1, style }: { size: number; color: string; opacity?: number; style?: any }) => {
    const gradId = React.useMemo(() => `glow_${Math.random().toString(36).slice(2, 10)}`, []);
    return (
        <View pointerEvents="none" style={[{ width: size, height: size }, style]}>
            <Svg width={size} height={size}>
                <Defs>
                    <RadialGradient id={gradId} cx="50%" cy="50%" r="50%">
                        <Stop offset="0%" stopColor={color} stopOpacity={opacity} />
                        <Stop offset="55%" stopColor={color} stopOpacity={opacity * 0.45} />
                        <Stop offset="100%" stopColor={color} stopOpacity={0} />
                    </RadialGradient>
                </Defs>
                <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${gradId})`} />
            </Svg>
        </View>
    );
};

/**
 * Full "Youtube channels" browse screen — opened from Brand Home's
 * "Top youtube channels" section View all button. Re-fetches its own data
 * (same getYoutubeChannels call BrandHome already makes) rather than taking
 * it via route params, since Expo Router params can't carry arrays cleanly.
 */
export default function YoutubeChannelsScreen() {
    const router = useRouter();
    const { token } = useAuth();

    const [filter, setFilter] = useState('All');
    const [query, setQuery] = useState('');

    // 20 at a time; the next page loads as the grid nears its end. (Chips
    // and search filter what's loaded so far.)
    const paged = usePagedList<any>(
        async (page) => toPage(await getYoutubeChannels(token!, { page, limit: PAGE_SIZE })),
        { enabled: !!token, keyOf: (it: any) => (it?.id != null ? String(it.id) : undefined) },
    );
    const channels = paged.items;
    const loading = paged.loading;

    const filteredChannels = useMemo(() => {
        let list = filter === 'All'
            ? channels
            : channels.filter((c) => channelInChip(c.category, filter));
        if (query.trim()) {
            const q = query.trim().toLowerCase();
            list = list.filter((c) => (c.name || '').toLowerCase().includes(q));
        }
        return list;
    }, [channels, filter, query]);

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={['top']}>
            <GlowCircle
                size={420}
                color={BRAND_PRIMARY}
                opacity={0.4}
                style={{ position: 'absolute', top: -160, left: -140 }}
            />
            <GlowCircle
                size={380}
                color="#0F5132"
                opacity={0.4}
                style={{ position: 'absolute', bottom: -120, right: -160 }}
            />

            {/* Header */}
            <View className="flex-row items-center px-4 pt-2 pb-4" style={{ gap: 14 }}>
                <TouchableOpacity
                    onPress={() => backOrHome(router)}
                    style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}
                >
                    <Ionicons name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity>
                <Text style={{ color: '#fff', fontSize: 24, fontFamily: fonts.bold }}>Youtube channels</Text>
            </View>

            <FlatList
                data={filteredChannels}
                onEndReached={paged.loadMore}
                onEndReachedThreshold={0.5}
                ListFooterComponent={paged.loadingMore ? <ActivityIndicator style={{ marginVertical: 16 }} color="#fff" /> : null}
                keyExtractor={(item) => item.id}
                numColumns={3}
                columnWrapperStyle={{ gap: 12 }}
                contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32, gap: 12 }}
                showsVerticalScrollIndicator={false}
                ListHeaderComponent={
                    <View style={{ marginBottom: 16 }}>
                        {/* Channel owners: list yourself (website form, TeamC approves) */}
                        <TouchableOpacity
                            activeOpacity={0.85}
                            onPress={openChannelSignup}
                            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, marginBottom: 14, borderRadius: 18, backgroundColor: 'rgba(255,61,61,0.1)', borderWidth: 1, borderColor: 'rgba(255,92,92,0.35)' }}
                        >
                            <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: '#FF3D3D', alignItems: 'center', justifyContent: 'center' }}>
                                <Ionicons name="logo-youtube" size={22} color="#fff" />
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={{ color: '#fff', fontSize: 14, fontFamily: fonts.semibold }}>Own a YouTube or TV channel?</Text>
                                <Text style={{ color: '#C9D0E0', fontSize: 12, fontFamily: fonts.regular, marginTop: 1 }}>List it on DigiTag and get paid brand ads.</Text>
                            </View>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: 12, height: 30, borderRadius: 15, backgroundColor: '#fff' }}>
                                <Text style={{ color: '#1a1046', fontSize: 12, fontFamily: fonts.semibold }}>List it</Text>
                                <Ionicons name="chevron-forward" size={13} color="#1a1046" />
                            </View>
                        </TouchableOpacity>

                        {/* Search bar */}
                        <GlassSearchBar
                            value={query}
                            onChangeText={setQuery}
                            placeholder="Search here for Channels"
                        />

                        {/* Filter chips */}
                        <FlatList
                            horizontal
                            data={YT_FILTER_CHIPS}
                            keyExtractor={(c) => c}
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={{ gap: 10, marginTop: 16 }}
                            renderItem={({ item: chip }) => {
                                const active = filter === chip;
                                return (
                                    <TouchableOpacity
                                        onPress={() => setFilter(chip)}
                                        className="rounded-full border"
                                        style={{
                                            paddingHorizontal: 20,
                                            paddingVertical: 10,
                                            borderColor: BRAND_PRIMARY,
                                            backgroundColor: active ? BRAND_PRIMARY : 'transparent',
                                        }}
                                    >
                                        <Text
                                            style={{
                                                fontFamily: fonts.semibold,
                                                fontSize: 13,
                                                color: active ? '#fff' : BRAND_PRIMARY,
                                            }}
                                        >
                                            {chip}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            }}
                        />

                        <Text style={{ color: '#fff', fontSize: 20, fontFamily: fonts.bold, marginTop: 20 }}>
                            All Channels
                        </Text>
                    </View>
                }
                ListEmptyComponent={
                    !loading ? (
                        <View style={{ alignItems: 'center', marginTop: 60, gap: 10 }}>
                            <Ionicons name="logo-youtube" size={40} color={palette.borderStrong} />
                            <Text style={{ color: palette.textMuted, fontSize: 14, fontFamily: fonts.regular, textAlign: 'center', paddingHorizontal: 24 }}>
                                {!token ? 'Log in to see channels'
                                    : paged.error ? "Couldn't load channels. Check your connection."
                                    : channels.length ? 'No channels match this filter'
                                    : 'No YouTube channels listed yet. New channels appear here once the DigiTag team approves them.'}
                            </Text>
                            {!!token && paged.error && (
                                <TouchableOpacity onPress={paged.refresh} activeOpacity={0.85} style={{ marginTop: 6, backgroundColor: BRAND_PRIMARY, borderRadius: 999, paddingHorizontal: 22, paddingVertical: 10 }}>
                                    <Text style={{ color: '#fff', fontSize: 13, fontFamily: fonts.semibold }}>Try again</Text>
                                </TouchableOpacity>
                            )}
                            {!!token && !paged.error && !channels.length && (
                                <TouchableOpacity onPress={openChannelSignup} activeOpacity={0.85} style={{ marginTop: 6, borderWidth: 1, borderColor: '#FF5C5C', borderRadius: 999, paddingHorizontal: 22, paddingVertical: 10 }}>
                                    <Text style={{ color: '#fff', fontSize: 13, fontFamily: fonts.semibold }}>Own a channel? List it</Text>
                                </TouchableOpacity>
                            )}
                            {!token && (
                                <TouchableOpacity onPress={() => router.push('/login' as any)} activeOpacity={0.85} style={{ marginTop: 6, backgroundColor: BRAND_PRIMARY, borderRadius: 999, paddingHorizontal: 22, paddingVertical: 10 }}>
                                    <Text style={{ color: '#fff', fontSize: 13, fontFamily: fonts.semibold }}>Log in</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    ) : (
                        <View style={{ alignItems: 'center', marginTop: 60 }}>
                            <ActivityIndicator color={BRAND_PRIMARY} size="large" />
                        </View>
                    )
                }
                renderItem={({ item }) => (
                    <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() =>
                            router.push({
                                pathname: '/youtube-channel-detail',
                                params: {
                                    channelId: item.id,
                                    name: item.name,
                                    subscriberCount: item.subscriberCount,
                                    category: item.category,
                                    logoUrl: item.logoUrl,
                                },
                            } as any)
                        }
                        style={{
                            flex: 1,
                            alignItems: 'center',
                            borderRadius: 20,
                            borderWidth: 1,
                            borderColor: 'rgba(255,255,255,0.1)',
                            backgroundColor: 'rgba(255,255,255,0.03)',
                            paddingVertical: 20,
                            paddingHorizontal: 8,
                        }}
                    >
                        <View
                            style={{
                                width: 56,
                                height: 56,
                                borderRadius: 28,
                                borderWidth: 2,
                                borderColor: 'rgba(255,255,255,0.15)',
                                overflow: 'hidden',
                            }}
                        >
                            <Image
                                source={item.logoUrl ? { uri: item.logoUrl } : imgDefaultAvatar}
                                style={{ width: '100%', height: '100%' }}
                            />
                        </View>
                        <Text
                            style={{ color: '#fff', fontSize: 15, fontFamily: fonts.semibold, marginTop: 10, textAlign: 'center' }}
                            numberOfLines={1}
                        >
                            {item.name}
                        </Text>
                        <Text style={{ color: palette.textMuted, fontSize: 12, fontFamily: fonts.regular, marginTop: 2 }}>
                            {formatCount(item.subscriberCount)} Subs
                        </Text>
                        {!!item.category && (
                            <View className="flex-row items-center mt-1.5" style={{ gap: 4 }}>
                                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: palette.success }} />
                                <Text style={{ color: palette.textMuted, fontSize: 11, fontFamily: fonts.regular }}>
                                    {item.category}
                                </Text>
                            </View>
                        )}
                    </TouchableOpacity>
                )}
            />
        </SafeAreaView>
    );
}
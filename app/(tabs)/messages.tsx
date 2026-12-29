import { Feather, Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Linking,
    RefreshControl,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import { SafeAreaView } from 'react-native-safe-area-context';
import GlassSearchBar from '../../Components/ui/GlassSearchBar';
import { useAuth } from '../../context/AuthContext';
import { useProfileGate } from '../../context/ProfileGateContext';
import { useHardwareBackToHome } from '../../services/homeNavigation';
import { isAgencyRole, TEAMC_EMAIL, TEAMC_PHONE, TEAMC_WHATSAPP } from '../../services/roles';
import { listConversations, openConversationWith, searchProfiles } from '../../services/userService';
import { PAGE_SIZE, toPage, usePagedList } from '../../services/usePagedList';
import { useRoleTheme } from '../../theme/useRoleTheme';
import { useActiveRoleTab } from '../../Components/welcome/activeRoleTab';
import { chatRoleFilter, setMessageUnreadFromList } from '../../services/messageUnread';

// Messages follows the role tab picked on Home: on the Brand tab only chats with brands show,
// on the Freelancer tab only chats with freelancers, and so on. Your own role's tab shows them all.
const TAB_LABEL: Record<string, string> = { CREATOR: 'creator', FREELANCER: 'freelancer', BRAND: 'brand', AGENCY: 'agency' };


function formatTime(dateStr: string | null | undefined) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const now = new Date();
    const sameDay = d.toDateString() === now.toDateString();
    if (sameDay) return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const diffDays = Math.floor((now.getTime() - d.getTime()) / (24 * 60 * 60 * 1000));
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    return d.toLocaleDateString();
}

// Agencies have no in-app chats: their Messages tab is a TeamC contact card.
export default function MessagesTab() {
    const { userRole } = useAuth();
    return isAgencyRole(userRole) ? <AgencyMessages /> : <MessagesList />;
}

function AgencyMessages() {
    useHardwareBackToHome();
    const open = (url: string) => Linking.openURL(url).catch(() => {});
    const msg = encodeURIComponent("Hi TeamC, I'm reaching out from my agency account on Digitag.");
    const rows: { icon: React.ComponentProps<typeof Ionicons>['name']; title: string; sub: string; url: string }[] = [
        { icon: 'logo-whatsapp', title: 'WhatsApp TeamC', sub: 'Fastest reply', url: `https://wa.me/${TEAMC_WHATSAPP}?text=${msg}` },
        { icon: 'call-outline', title: 'Call TeamC', sub: TEAMC_PHONE, url: `tel:${TEAMC_PHONE}` },
        { icon: 'mail-outline', title: 'Email TeamC', sub: TEAMC_EMAIL, url: `mailto:${TEAMC_EMAIL}?subject=${encodeURIComponent('Agency enquiry')}` },
    ];
    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#0b0d14' }} edges={['top']}>
            <View style={{ padding: 24, gap: 10 }}>
                <Text style={{ color: '#fff', fontSize: 22, fontFamily: 'Poppins_600SemiBold' }}>Messages</Text>
                <View style={{ marginTop: 12, padding: 20, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(242,196,107,0.35)', backgroundColor: 'rgba(232,176,74,0.10)', gap: 8 }}>
                    <Ionicons name="people-circle-outline" size={40} color="#F2C46B" />
                    <Text style={{ color: '#fff', fontSize: 17, fontFamily: 'Poppins_600SemiBold' }}>Your TeamC team handles every intro</Text>
                    <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13, lineHeight: 20, fontFamily: 'Poppins_400Regular' }}>
                        Agencies do not message creators, freelancers or brands directly. Shortlist people from your campaign responses, or reach out to us, and TeamC sets up the collab.
                    </Text>
                </View>
                {rows.map((r) => (
                    <TouchableOpacity key={r.title} onPress={() => open(r.url)} activeOpacity={0.8}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' }}>
                        <View style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(232,176,74,0.18)' }}>
                            <Ionicons name={r.icon} size={20} color="#F2C46B" />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={{ color: '#fff', fontSize: 15, fontFamily: 'Poppins_500Medium' }}>{r.title}</Text>
                            <Text style={{ color: 'rgba(255,255,255,0.55)', fontSize: 12, fontFamily: 'Poppins_400Regular' }}>{r.sub}</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color="rgba(255,255,255,0.4)" />
                    </TouchableOpacity>
                ))}
            </View>
        </SafeAreaView>
    );
}

function MessagesList() {
    const router = useRouter();
    useHardwareBackToHome();
    const { token, isGuest, userRole, needsRoleSelection } = useAuth();
    const { requireProfile } = useProfileGate();

    // Conversations load 20 at a time (most recent first); the rest load as
    // the list scrolls.
    const signedIn = !!token && !isGuest;
    const paged = usePagedList<any>(
        async (page) => toPage(await listConversations(token!, { page, limit: PAGE_SIZE })),
        { enabled: signedIn },
    );
    const conversations = signedIn ? paged.items : [];
    const { loading, refreshing } = paged;
    const [search, setSearch] = useState('');
    const [profileResults, setProfileResults] = useState<any[]>([]);
    const [profileLoading, setProfileLoading] = useState(false);
    const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Refetch on every return to this tab — messages read while a chat was
    // open update the server's unread counts, but this tab's own state was
    // last fetched before that and won't otherwise pick up the change. (The
    // first focus is the mount, where page 1 is already loading.)
    const firstFocus = useRef(true);
    useFocusEffect(useCallback(() => {
        if (firstFocus.current) { firstFocus.current = false; return; }
        if (signedIn) paged.reload();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [signedIn]));

    useEffect(() => {
        if (searchDebounce.current) clearTimeout(searchDebounce.current);
        if (!search.trim()) { setProfileResults([]); setProfileLoading(false); return; }
        setProfileLoading(true);
        searchDebounce.current = setTimeout(async () => {
            if (!token) { setProfileLoading(false); return; }
            const res = await searchProfiles(token, search.trim());
            setProfileResults(res.success && Array.isArray(res.data?.users) ? res.data.users : []);
            setProfileLoading(false);
        }, 350);
        return () => { if (searchDebounce.current) clearTimeout(searchDebounce.current); };
    }, [search, token]);

    const onRefresh = paged.refresh;

    // Role of the Home tab in use (the account's own role until a tab is picked).
    const pickedTab = useActiveRoleTab();
    const tabRole = chatRoleFilter(pickedTab, userRole);
    const [showAll, setShowAll] = useState(false);
    useEffect(() => { setShowAll(false); }, [tabRole]);
    const roleFilter = showAll ? null : tabRole;
    const roleLabel = roleFilter ? TAB_LABEL[roleFilter] : null;
    // The list loads 20 at a time; with a role filter keep loading so older chats with that role still show.
    useEffect(() => {
        if (roleFilter && signedIn && paged.hasMore && !paged.loading && !paged.loadingMore) paged.loadMore();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [roleFilter, signedIn, paged.hasMore, paged.loading, paged.loadingMore, conversations.length]);

    // Keep the nav badge in step with what this list just loaded (all pages loaded so far).
    useEffect(() => {
        if (signedIn && !paged.loading && !paged.hasMore) setMessageUnreadFromList(conversations);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [conversations, signedIn, paged.loading, paged.hasMore]);

    const filtered = conversations.filter((c) => {
        if (roleFilter && c.other?.role !== roleFilter) return false;
        if (!search.trim()) return true;
        const q = search.trim().toLowerCase();
        const name = (c.other?.name || '').toLowerCase();
        const msg = (c.lastMessage?.content || '').toLowerCase();
        return name.includes(q) || msg.includes(q);
    });

    const handleOpen = (conv: any) => {
        if (needsRoleSelection && !requireProfile('open this conversation')) return;
        router.push({ pathname: '/chat/[id]', params: { id: conv.id } } as any);
    };

    // UI colors based on viewer's role
    const theme = useRoleTheme();
    const accentColor = theme.primary;

    return (
        <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
            <StatusBar translucent barStyle="light-content" backgroundColor="transparent" />
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.headerIconBtn}
                    onPress={() => router.dismissTo('/welcome' as any)}
                >
                    <Ionicons name="arrow-back" size={20} color="#fff" />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                    <Text style={styles.title}>Messages</Text>
                    <Text style={styles.subtitle}>
                        {roleLabel ? `Your chats with ${roleLabel}s` : 'Your Collab Conversations'}
                    </Text>
                </View>
            </View>

            <View style={styles.searchWrap}>
                <GlassSearchBar
                    placeholder="Search chats or find people..."
                    value={search}
                    onChangeText={setSearch}
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="search"
                    trailing={search.length > 0 && (
                        <TouchableOpacity onPress={() => setSearch('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                            <Feather name="x" size={16} color="#C6C6CA" />
                        </TouchableOpacity>
                    )}
                />

                {/* PROFILE SEARCH RESULTS */}
                {search.trim().length > 0 && (
                    <View style={styles.profileResultsPanel}>
                        <Text style={styles.profileResultsLabel}>People</Text>
                        {profileLoading ? (
                            <ActivityIndicator size="small" color={accentColor} style={{ paddingVertical: 14 }} />
                        ) : profileResults.length === 0 ? (
                            <Text style={styles.noResultsText}>No profiles found for &quot;{search}&quot;</Text>
                        ) : (
                            profileResults.map((item) => (
                                <TouchableOpacity
                                    key={`${item.role}-${item.userId}`}
                                    style={styles.profileResultItem}
                                    activeOpacity={0.75}
                                    onPress={async () => {
                                        if (needsRoleSelection && !requireProfile('message this person')) return;
                                        if (!token) { router.push('/role-selection' as any); return; }
                                        setSearch('');
                                        const res = await openConversationWith(token, item.userId);
                                        if (res.success && res.data?.id) {
                                            router.push(`/chat/${res.data.id}` as any);
                                        }
                                    }}
                                >
                                    <Image source={item.profilePicture ? { uri: item.profilePicture } : require('../../assets/images/icon.png')} style={styles.profileResultAvatar} resizeMode="cover" />
                                    <View style={styles.profileResultText}>
                                        <Text style={styles.profileResultName} numberOfLines={1} ellipsizeMode="tail">{item.name}</Text>
                                        <Text style={styles.profileResultMeta}>
                                            {item.role.charAt(0) + item.role.slice(1).toLowerCase()}
                                            {item.category ? ` · ${item.category}` : ''}
                                        </Text>
                                    </View>
                                    <Ionicons name="chatbubble-ellipses-outline" size={18} color={accentColor} />
                                </TouchableOpacity>
                            ))
                        )}
                    </View>
                )}
            </View>

            {loading ? (
                <View style={styles.centerWrap}>
                    <ActivityIndicator color={accentColor} size="large" />
                </View>
            ) : filtered.length === 0 ? (
                <View style={styles.emptyBox}>
                    <Ionicons name="chatbubbles-outline" size={48} color="#3A3A47" />
                    <Text style={styles.emptyTitle}>{roleLabel ? `No ${roleLabel} chats yet` : 'No conversations yet'}</Text>
                    <Text style={styles.emptySubtitle}>
                        {roleFilter === 'AGENCY'
                            ? 'Agencies connect with you through the TeamC team, so their chats don’t show here.'
                            : roleLabel
                                ? `Chats with ${roleLabel}s show here once a collab request is accepted. Switch the role tab on Home to see your other chats.`
                                : 'Accepted collab requests open a chat here. Send or accept a request to get started.'}
                    </Text>
                    {roleFilter && conversations.length > 0 && (
                        <TouchableOpacity onPress={() => setShowAll(true)} style={{ marginTop: 16, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 99, borderWidth: 1, borderColor: accentColor }}>
                            <Text style={{ color: accentColor, fontFamily: 'Poppins_500Medium', fontSize: 13 }}>Show all chats</Text>
                        </TouchableOpacity>
                    )}
                </View>
            ) : (
                <FlatList
                    data={filtered}
                    keyExtractor={(c) => c.id}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={accentColor} />}
                    contentContainerStyle={{ paddingBottom: 120 }}
                    onEndReached={() => { if (!search.trim()) paged.loadMore(); }}
                    onEndReachedThreshold={0.5}
                    ListFooterComponent={paged.loadingMore ? <ActivityIndicator style={{ marginVertical: 16 }} color={accentColor} /> : null}
                    renderItem={({ item }) => {
                        const name = item.other?.name || (item.other?.role === 'FREELANCER' ? 'Freelancer' : 'Creator');
                        const pic = item.other?.profilePicture || null;
                        const last = item.lastMessage;
                        const preview = last
                            ? (last.isDeleted
                                ? '🚫 Message deleted'
                                : last.content || (last.imageUrl ? '📷 Photo' : (last.locationLat != null ? '📍 Location' : '')))
                            : 'Say hi to start the conversation';
                        const when = formatTime(item.lastMessageAt || item.createdAt);
                        const unread = item.unreadCount || 0;
                        return (
                            <TouchableOpacity style={styles.row} activeOpacity={0.8} onPress={() => handleOpen(item)}>
                                <Image source={pic ? { uri: pic } : require('../../assets/images/icon.png')} style={styles.avatar} resizeMode="cover" />
                                <View style={styles.rowBody}>
                                    <Text style={styles.rowName} numberOfLines={1}>{name}</Text>
                                    <Text style={styles.rowPreview} numberOfLines={1}>{preview}</Text>
                                </View>
                                <View style={styles.rowRight}>
                                    <Text style={styles.rowTime}>{when}</Text>
                                    {unread > 0 ? (
                                        <View style={[styles.unreadBadge, { backgroundColor: accentColor }]}>
                                            <Text style={styles.unreadText}>{unread}</Text>
                                        </View>
                                    ) : null}
                                </View>
                            </TouchableOpacity>
                        );
                    }}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: '#0A0A10' },

    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 10,
        gap: 10,
        marginTop: 20
    },
    headerIconBtn: {
        width: 36,
        height: 36,
        paddingBottom: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: { color: '#fff', fontSize: 24, fontFamily: 'Poppins_600SemiBold', lineHeight: 33, },
    subtitle: { color: '#E2E2E2', fontSize: 12, fontFamily: 'Poppins_400Regular', marginTop: 2, lineHeight: 18 },

    searchWrap: { paddingHorizontal: 16, paddingBottom: 14, borderRadius: 12, marginTop: 15 },
    centerWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', },

    emptyBox: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 40,
        gap: 10,
    },
    emptyTitle: { color: '#fff', fontSize: 16, fontFamily: 'Poppins_600SemiBold', marginTop: 10 },
    emptySubtitle: { color: '#8A8A99', fontSize: 13, fontFamily: 'Poppins_400Regular', textAlign: 'center', lineHeight: 20 },

    row: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        gap: 12,
    },
    avatar: { width: 52, height: 52, borderRadius: 52, backgroundColor: '#2A2A32' },
    initialsAvatar: { alignItems: 'center', justifyContent: 'center' },
    initialsText: { color: '#fff', fontFamily: 'Poppins_600SemiBold', fontSize: 14 },

    rowBody: { flex: 1 },
    rowName: { color: '#fff', fontSize: 18, fontFamily: 'Poppins_400Regular', lineHeight: 20, letterSpacing: -0.50 },
    rowPreview: { color: '#8A8A99', fontSize: 13, fontFamily: 'Poppins_400Regular', marginTop: 3 },

    rowRight: { alignItems: 'flex-end', gap: 6 },
    rowTime: { color: '#FFF', fontSize: 12, fontFamily: 'Poppins_400Regular', letterSpacing: -0.50 },
    unreadBadge: {
        minWidth: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 6,
    },
    unreadText: { color: '#fff', fontSize: 11, fontFamily: 'Poppins_600SemiBold' },

    profileResultsPanel: {
        backgroundColor: '#13131A',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: 'rgba(156,156,156,0.2)',
        marginTop: 10,
        overflow: 'hidden',
        paddingTop: 4,
    },
    profileResultsLabel: {
        color: '#6B6B7A',
        fontSize: 11,
        fontFamily: 'Poppins_600SemiBold',
        letterSpacing: 0.8,
        textTransform: 'uppercase',
        paddingHorizontal: 14,
        paddingTop: 10,
        paddingBottom: 6,
    },
    profileResultItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 10,
        gap: 12,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: 'rgba(255,255,255,0.06)',
    },
    profileResultAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        overflow: 'hidden',
    },
    profileResultAvatarFallback: {
        backgroundColor: 'rgba(255,255,255,0.1)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    profileResultInitial: {
        color: '#fff',
        fontSize: 16,
        fontFamily: 'Poppins_600SemiBold',
    },
    profileResultText: { flex: 1 },
    profileResultName: {
        color: '#fff',
        fontSize: 14,
        fontFamily: 'Poppins_600SemiBold',
    },
    profileResultMeta: {
        color: '#6B6B7A',
        fontSize: 12,
        fontFamily: 'Poppins_400Regular',
        marginTop: 1,
    },
    noResultsText: {
        color: '#6B6B7A',
        fontSize: 13,
        textAlign: 'center',
        paddingVertical: 18,
        paddingHorizontal: 16,
        fontFamily: 'Poppins_400Regular',
    },
});

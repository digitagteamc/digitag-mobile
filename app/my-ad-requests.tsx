import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Linking, Platform, RefreshControl, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { addAdRequestNote, cancelAdRequest, getAdRequestById, listMyAdRequests } from '../services/userService';
import { PAGE_SIZE, toPage, usePagedList } from '../services/usePagedList';
import { fonts, palette } from '../theme/colors';

const BLUE = '#1A8CFF';

// How each AdRequestStatus reads to the brand. The channel moves requests
// through these from its portal after contacting the brand.
const STATUS: Record<string, { label: string; color: string }> = {
    PENDING: { label: 'Sent · awaiting channel', color: '#F59E0B' },
    UNDER_REVIEW: { label: 'In discussion', color: '#60A5FA' },
    ACCEPTED: { label: 'Confirmed', color: '#00C853' },
    REJECTED: { label: 'Declined by channel', color: '#EF4444' },
    CANCELLED: { label: 'Cancelled', color: '#8A8A99' },
    IN_PROGRESS: { label: 'Live', color: '#00E5C3' },
    COMPLETED: { label: 'Completed', color: '#B8B8C6' },
};

const CANCELLABLE = ['PENDING', 'UNDER_REVIEW'];
// The brand can keep talking to the channel until the request is closed.
const CAN_REPLY = ['PENDING', 'UNDER_REVIEW', 'ACCEPTED', 'IN_PROGRESS'];

function rupees(v: any): string {
    const n = Number(v);
    return Number.isFinite(n) ? `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}` : '—';
}

function fmtDate(v?: string | null): string {
    return v ? new Date(v).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
}

/** Brand's quotation requests to TV / YouTube channels, with each one's status trail. */
export default function MyAdRequestsScreen() {
    const router = useRouter();
    const { token } = useAuth();
    // Opened from an AD_REQUEST_UPDATE push → expand that request.
    const { requestId } = useLocalSearchParams<{ requestId?: string }>();
    const openedFromPush = useRef<string | null>(null);
    const [drafts, setDrafts] = useState<Record<string, string>>({});
    const [sendingId, setSendingId] = useState<string | null>(null);
    const [openId, setOpenId] = useState<string | null>(null);
    const [details, setDetails] = useState<Record<string, any>>({});
    const [busyId, setBusyId] = useState<string | null>(null);

    // 20 at a time; older requests load as the list scrolls.
    const paged = usePagedList<any>(
        async (page) => toPage(await listMyAdRequests(token!, undefined, { page, limit: PAGE_SIZE })),
        { enabled: !!token },
    );
    const { items, setItems, loading, refreshing } = paged;

    // Refetch on focus (status changes arrive while away). The first focus
    // is the mount, where page 1 is already loading.
    const firstFocus = useRef(true);
    useFocusEffect(useCallback(() => {
        if (firstFocus.current) { firstFocus.current = false; return; }
        if (token) paged.reload();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token]));

    const toggle = async (id: string) => {
        if (openId === id) { setOpenId(null); return; }
        setOpenId(id);
        if (!token) return;
        const res = await getAdRequestById(token, id);
        if (res.success) setDetails((prev) => ({ ...prev, [id]: res.data }));
    };

    useEffect(() => {
        if (!requestId || loading || openedFromPush.current === requestId) return;
        openedFromPush.current = requestId;
        if (items.some((r) => r.id === requestId)) toggle(requestId);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [requestId, loading, items]);

    const sendNote = async (id: string) => {
        const note = (drafts[id] || '').trim();
        if (!note || !token) return;
        setSendingId(id);
        const res = await addAdRequestNote(token, id, note);
        setSendingId(null);
        if (!res.success) { Alert.alert('Could not send', res.error || 'Please try again.'); return; }
        setDrafts((prev) => ({ ...prev, [id]: '' }));
        if (res.data) setDetails((prev) => ({ ...prev, [id]: res.data }));
    };

    const cancel = (id: string) => {
        Alert.alert('Cancel this request?', 'The channel will be told you no longer need this quote.', [
            { text: 'Keep it', style: 'cancel' },
            {
                text: 'Cancel request',
                style: 'destructive',
                onPress: async () => {
                    if (!token) return;
                    setBusyId(id);
                    const res = await cancelAdRequest(token, id);
                    setBusyId(null);
                    if (!res.success) { Alert.alert('Could not cancel', res.error || 'Please try again.'); return; }
                    setItems((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'CANCELLED' } : r)));
                    const fresh = await getAdRequestById(token, id);
                    if (fresh.success) setDetails((prev) => ({ ...prev, [id]: fresh.data }));
                },
            },
        ]);
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={['top']}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 10 }}>
                <TouchableOpacity onPress={() => router.back()} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name="chevron-back" size={20} color="#fff" />
                </TouchableOpacity>
                <Text style={{ color: '#fff', fontSize: 16, fontFamily: fonts.semibold, flex: 1, textAlign: 'center' }}>My Ad Requests</Text>
                <View style={{ width: 36 }} />
            </View>

            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            {loading ? (
                <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                    <ActivityIndicator color={BLUE} size="large" />
                </View>
            ) : (
                <FlatList
                    data={items}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={paged.refresh} tintColor={BLUE} />}
                    onEndReached={paged.loadMore}
                    onEndReachedThreshold={0.5}
                    ListFooterComponent={paged.loadingMore ? <ActivityIndicator style={{ marginVertical: 16 }} color={BLUE} /> : null}
                    ListEmptyComponent={
                        <View style={{ alignItems: 'center', marginTop: 80, gap: 10, paddingHorizontal: 24 }}>
                            <Ionicons name="tv-outline" size={40} color={palette.borderStrong} />
                            <Text style={{ color: palette.textMuted, fontSize: 14, fontFamily: fonts.regular, textAlign: 'center' }}>
                                No ad requests yet. Open a TV or YouTube channel and tap Collab to request a quote.
                            </Text>
                        </View>
                    }
                    renderItem={({ item }) => {
                        const st = STATUS[item.status] || { label: item.status, color: '#fff' };
                        const d = details[item.id];
                        const isOpen = openId === item.id;
                        return (
                            <TouchableOpacity activeOpacity={0.85} onPress={() => toggle(item.id)} style={{ backgroundColor: '#1A1A1A', borderRadius: 16, padding: 14 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                                    <Image
                                        source={item.channel?.logoUrl ? { uri: item.channel.logoUrl } : require('../assets/defaultavatar.png')}
                                        style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: palette.surfaceAlt }}
                                    />
                                    <View style={{ flex: 1 }}>
                                        <Text style={{ color: '#fff', fontSize: 14, fontFamily: fonts.semibold }} numberOfLines={1}>{item.channel?.name || 'Channel'}</Text>
                                        <Text style={{ color: palette.textMuted, fontSize: 11, fontFamily: fonts.regular }} numberOfLines={1}>
                                            {item.campaignName || 'Ad request'} · {fmtDate(item.createdAt)}
                                        </Text>
                                    </View>
                                    <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={18} color={palette.textMuted} />
                                </View>

                                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#272728', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5 }}>
                                        <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: st.color }} />
                                        <Text style={{ color: '#fff', fontSize: 11, fontFamily: fonts.medium }}>{st.label}</Text>
                                    </View>
                                    <Text style={{ color: '#fff', fontSize: 13, fontFamily: fonts.semibold }}>{rupees(item.totalAmount)}</Text>
                                </View>

                                {isOpen && (
                                    !d ? (
                                        <ActivityIndicator color={BLUE} style={{ marginTop: 14 }} />
                                    ) : (
                                        <View style={{ marginTop: 14, gap: 12 }}>
                                            <View style={{ gap: 6 }}>
                                                {d.items?.map((it: any) => (
                                                    <View key={it.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
                                                        <Text style={{ color: palette.textSecondary, fontSize: 12, fontFamily: fonts.regular, flex: 1 }}>
                                                            {it.adTypeName} · {it.itemName} × {it.quantity}
                                                        </Text>
                                                        <Text style={{ color: palette.textSecondary, fontSize: 12, fontFamily: fonts.regular }}>{rupees(it.lineTotal)}</Text>
                                                    </View>
                                                ))}
                                            </View>
                                            {!!d.brief && <Text style={{ color: palette.textMuted, fontSize: 12, fontFamily: fonts.regular, lineHeight: 17 }}>{d.brief}</Text>}
                                            {!!d.channel?.contact && (d.channel.contact.contactPhone || d.channel.contact.contactEmail) && (
                                                <View style={{ backgroundColor: 'rgba(0,200,83,0.1)', borderRadius: 12, padding: 12, gap: 8 }}>
                                                    <Text style={{ color: '#5BE38F', fontSize: 11, fontFamily: fonts.semibold }}>Confirmed — contact {d.channel.name} directly</Text>
                                                    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                                                        {!!d.channel.contact.contactPhone && (
                                                            <TouchableOpacity onPress={() => Linking.openURL(`tel:${d.channel.contact.contactPhone}`).catch(() => {})} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#272728', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 7 }}>
                                                                <Ionicons name="call-outline" size={14} color="#fff" />
                                                                <Text style={{ color: '#fff', fontSize: 12, fontFamily: fonts.medium }}>{d.channel.contact.contactPhone}</Text>
                                                            </TouchableOpacity>
                                                        )}
                                                        {!!d.channel.contact.contactEmail && (
                                                            <TouchableOpacity onPress={() => Linking.openURL(`mailto:${d.channel.contact.contactEmail}`).catch(() => {})} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#272728', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 7 }}>
                                                                <Ionicons name="mail-outline" size={14} color="#fff" />
                                                                <Text style={{ color: '#fff', fontSize: 12, fontFamily: fonts.medium }} numberOfLines={1}>{d.channel.contact.contactEmail}</Text>
                                                            </TouchableOpacity>
                                                        )}
                                                    </View>
                                                </View>
                                            )}

                                            {/* Thread: status changes as small lines, messages as bubbles */}
                                            <View style={{ gap: 8 }}>
                                                {d.events?.map((e: any) => {
                                                    const mine = e.actor === 'BRAND';
                                                    return (
                                                        <View key={e.id} style={{ gap: 4 }}>
                                                            {!!e.toStatus && (
                                                                <Text style={{ color: palette.textMuted, fontSize: 11, fontFamily: fonts.regular, textAlign: 'center' }}>
                                                                    {fmtDate(e.createdAt)} · {STATUS[e.toStatus]?.label || e.toStatus}
                                                                </Text>
                                                            )}
                                                            {!!e.note && !(e.toStatus === 'PENDING' && e.note === d.brief) && (
                                                                <View style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '85%', backgroundColor: mine ? 'rgba(26,140,255,0.18)' : '#272728', borderRadius: 12, paddingHorizontal: 11, paddingVertical: 8 }}>
                                                                    <Text style={{ color: mine ? '#9CC9FF' : '#B8B8C6', fontSize: 10.5, fontFamily: fonts.medium }}>
                                                                        {mine ? 'You' : e.actorName || d.channel?.name || 'Channel'} · {fmtDate(e.createdAt)}
                                                                    </Text>
                                                                    <Text style={{ color: '#fff', fontSize: 12.5, fontFamily: fonts.regular, marginTop: 2, lineHeight: 17 }}>{e.note}</Text>
                                                                </View>
                                                            )}
                                                        </View>
                                                    );
                                                })}
                                            </View>

                                            {CAN_REPLY.includes(item.status) && (
                                                <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
                                                    <TextInput
                                                        value={drafts[item.id] || ''}
                                                        onChangeText={(t) => setDrafts((prev) => ({ ...prev, [item.id]: t }))}
                                                        placeholder={`Message ${item.channel?.name || 'the channel'}…`}
                                                        placeholderTextColor={palette.textMuted}
                                                        multiline
                                                        maxLength={2000}
                                                        style={{ flex: 1, minHeight: 40, maxHeight: 110, backgroundColor: '#272728', borderRadius: 14, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 10, color: '#fff', fontSize: 13, fontFamily: fonts.regular }}
                                                    />
                                                    <TouchableOpacity
                                                        onPress={() => sendNote(item.id)}
                                                        disabled={!((drafts[item.id] || '').trim()) || sendingId === item.id}
                                                        style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: (drafts[item.id] || '').trim() ? BLUE : '#272728' }}
                                                    >
                                                        {sendingId === item.id ? <ActivityIndicator size="small" color="#fff" /> : <Ionicons name="send" size={16} color="#fff" />}
                                                    </TouchableOpacity>
                                                </View>
                                            )}
                                            {item.status === 'PENDING' && (
                                                <Text style={{ color: palette.textMuted, fontSize: 11, fontFamily: fonts.regular }}>
                                                    The channel has been emailed. If they don&apos;t reply within 2 days, the DigiTag team follows up for you.
                                                </Text>
                                            )}
                                            {CANCELLABLE.includes(item.status) && (
                                                <TouchableOpacity
                                                    onPress={() => cancel(item.id)}
                                                    disabled={busyId === item.id}
                                                    style={{ alignSelf: 'flex-start', borderWidth: 1, borderColor: 'rgba(239,68,68,0.6)', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 7 }}
                                                >
                                                    {busyId === item.id
                                                        ? <ActivityIndicator size="small" color="#EF4444" />
                                                        : <Text style={{ color: '#EF4444', fontSize: 12, fontFamily: fonts.medium }}>Cancel request</Text>}
                                                </TouchableOpacity>
                                            )}
                                        </View>
                                    )
                                )}
                            </TouchableOpacity>
                        );
                    }}
                    keyboardShouldPersistTaps="handled"
                />
            )}
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

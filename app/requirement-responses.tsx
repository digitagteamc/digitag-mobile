import { confirmDialog } from '@/Components/ui/ConfirmDialog';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    KeyboardAvoidingView,
    Linking,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import VerifiedBadge from '../Components/ui/VerifiedBadge';
import { useAuth } from '../context/AuthContext';
import { companyAccent, contactTeamC, isAgencyRole } from '../services/roles';
import {
    declineRemainingResponses,
    getCampaignResponses,
    openConversationWith,
    respondCollaboration,
    saveCampaignResponse,
    type CampaignResponse,
    type ResponsesSort,
    type ResponsesTab,
} from '../services/userService';
import { fonts, palette } from '../theme/colors';

const TABS: { key: ResponsesTab; label: string }[] = [
    { key: 'new', label: 'New' },
    { key: 'saved', label: 'Saved' },
    { key: 'hired', label: 'Hired' },
    { key: 'declined', label: 'Declined' },
];

const SORTS: { key: ResponsesSort; label: string }[] = [
    { key: 'match', label: 'Best match' },
    { key: 'quote', label: 'Lowest quote' },
    { key: 'followers', label: 'Most followers' },
    { key: 'rating', label: 'Top rated' },
    { key: 'newest', label: 'Newest' },
];

const QUICK_NOTES = [
    "Thanks! We've filled this campaign.",
    'Not the right fit this time.',
    'Your quote is above our budget.',
];

const FIT: Record<string, { text: string; color: string; bg: string }> = {
    within: { text: 'Within budget', color: '#22C55E', bg: 'rgba(34,197,94,0.14)' },
    below: { text: 'Below budget', color: '#38BDF8', bg: 'rgba(56,189,248,0.14)' },
    above: { text: 'Above budget', color: '#FFB13B', bg: 'rgba(255,177,59,0.14)' },
};

const compact = (n: number) =>
    n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(n >= 1e4 ? 0 : 1)}K` : String(n);
const inr = (n: number) => `₹${Number(n).toLocaleString('en-IN')}`;
const withScheme = (url: string) => (/^https?:\/\//.test(url) ? url : `https://${url}`);
const host = (url: string) => {
    try { return new URL(withScheme(url)).hostname.replace(/^www\./, ''); } catch { return url; }
};
const ago = (iso: string) => {
    const h = (Date.now() - new Date(iso).getTime()) / 36e5;
    if (h < 1) return 'just now';
    if (h < 24) return `${Math.floor(h)}h ago`;
    const d = Math.floor(h / 24);
    return d === 1 ? 'yesterday' : `${d}d ago`;
};

/**
 * Brand / Agency "View responses" for one campaign: tabs (New / Saved / Hired /
 * Declined), sort, everything needed to decide on the card itself, and bulk
 * "Decline all remaining" once enough people are hired.
 */
export default function RequirementResponsesScreen() {
    const router = useRouter();
    const { token, userRole } = useAuth();
    const { requirementId } = useLocalSearchParams<{ requirementId: string }>();
    const isAgency = isAgencyRole(userRole);
    const accent = companyAccent(userRole);

    const [tab, setTab] = useState<ResponsesTab>('new');
    const [sort, setSort] = useState<ResponsesSort>('match');
    const [items, setItems] = useState<CampaignResponse[]>([]);
    const [counts, setCounts] = useState<Record<ResponsesTab, number>>({ new: 0, saved: 0, hired: 0, declined: 0 });
    const [campaign, setCampaign] = useState<{ title: string | null; creatorCountMax: number | null } | null>(null);
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [expanded, setExpanded] = useState<Record<string, boolean>>({});
    // Decline sheet: one response, or "all remaining" (id = null).
    const [declining, setDeclining] = useState<{ id: string | null; name?: string } | null>(null);

    const load = useCallback(async () => {
        if (!token || !requirementId) { setLoading(false); return; }
        const res = await getCampaignResponses(token, requirementId, tab, sort);
        if (res.success && res.data) {
            setItems(res.data.items);
            setCounts(res.data.counts);
            setCampaign(res.data.campaign);
        }
        setLoading(false);
    }, [token, requirementId, tab, sort]);

    useFocusEffect(useCallback(() => { load(); }, [load]));

    const accept = async (r: CampaignResponse) => {
        if (!token) return;
        setBusyId(r.id);
        const res = await respondCollaboration(token, r.id, 'ACCEPT');
        setBusyId(null);
        if (!res.success) { Alert.alert('Could not accept', res.error || 'Please try again.'); return; }
        load();
        if (isAgency) {
            // Agencies shortlist instead of chatting: the TeamC team makes the intro.
            confirmDialog({ title: 'Shortlisted', message: 'TeamC will contact them and set up the collab for you.', confirmLabel: 'Contact TeamC', cancelLabel: 'OK', tone: 'success', icon: 'checkmark-circle-outline' }).then((ok) => { if (ok) (() => contactTeamC('a shortlisted response'))(); });
            return;
        }
        const openRes = await openConversationWith(token, r.applicant.id);
        if (openRes.success && openRes.data?.id) {
            confirmDialog({ title: 'Hired!', message: `You can now chat with ${r.applicant.name || 'them'}.`, confirmLabel: 'Open chat', cancelLabel: 'Later', tone: 'success', icon: 'checkmark-circle-outline' }).then((ok) => { if (ok) (() => router.push({ pathname: '/chat/[id]', params: { id: openRes.data.id } } as any))(); });
        }
    };

    const toggleSave = async (r: CampaignResponse) => {
        if (!token || !requirementId) return;
        setBusyId(r.id);
        const res = await saveCampaignResponse(token, requirementId, r.id, !r.savedAt);
        setBusyId(null);
        if (!res.success) { Alert.alert('Could not update', res.error || 'Please try again.'); return; }
        load();
    };

    const openChat = async (r: CampaignResponse) => {
        if (!token) return;
        const openRes = await openConversationWith(token, r.applicant.id);
        if (openRes.success && openRes.data?.id) router.push({ pathname: '/chat/[id]', params: { id: openRes.data.id } } as any);
    };

    const hired = counts.hired;
    const max = campaign?.creatorCountMax ?? null;
    const showBulk = tab === 'new' && counts.new > 0;

    const renderItem = ({ item: r }: { item: CampaignResponse }) => {
        const a = r.applicant;
        const fit = r.quoteFit ? FIT[r.quoteFit] : null;
        const open = !!expanded[r.id];
        const busy = busyId === r.id;
        const goProfile = () => router.push({ pathname: '/creator-details', params: { userId: a.id } } as any);
        return (
            <View style={styles.card}>
                {/* Who */}
                <TouchableOpacity activeOpacity={0.8} onPress={goProfile} style={styles.whoRow}>
                    {a.picture ? (
                        <Image source={{ uri: a.picture }} style={styles.avatar} />
                    ) : (
                        <View style={[styles.avatar, { alignItems: 'center', justifyContent: 'center' }]}>
                            <Text style={{ color: '#fff', fontFamily: fonts.semibold }}>{(a.name || '?').slice(0, 1).toUpperCase()}</Text>
                        </View>
                    )}
                    <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <Text style={styles.name} numberOfLines={1}>{a.name || 'DigiTag member'}</Text>
                            <VerifiedBadge isPremium={a.isPremium} size={13} />
                        </View>
                        <Text style={styles.sub} numberOfLines={1}>
                            {[a.role ? a.role.charAt(0) + a.role.slice(1).toLowerCase() : null, a.location, ago(r.createdAt)].filter(Boolean).join(' · ')}
                        </Text>
                    </View>
                    {r.matchScore != null && (
                        <View style={[styles.match, r.matchScore >= 75 && { backgroundColor: 'rgba(34,197,94,0.14)' }]}>
                            <Text style={[styles.matchText, r.matchScore >= 75 && { color: '#22C55E' }]}>{r.matchScore}% match</Text>
                        </View>
                    )}
                </TouchableOpacity>

                {/* Numbers to decide on */}
                <View style={styles.metrics}>
                    <Metric icon="people-outline" value={a.followers ? compact(a.followers) : '—'} label="followers" />
                    <Metric
                        icon="star"
                        iconColor="#FFB800"
                        value={a.rating?.average != null ? a.rating.average.toFixed(1) : 'New'}
                        label={a.rating?.count ? `${a.rating.count} review${a.rating.count === 1 ? '' : 's'}` : 'no reviews'}
                    />
                    <View style={{ flex: 1.3 }}>
                        <Text style={styles.quote}>{r.quoteAmount != null ? inr(r.quoteAmount) : 'No quote'}</Text>
                        {fit ? (
                            <View style={[styles.fit, { backgroundColor: fit.bg }]}><Text style={[styles.fitText, { color: fit.color }]}>{fit.text}</Text></View>
                        ) : <Text style={styles.metricLabel}>quote</Text>}
                    </View>
                </View>

                {/* Pitch (tap to expand) */}
                {!!r.message && (
                    <Text style={styles.message} numberOfLines={open ? undefined : 3} onPress={() => setExpanded((e) => ({ ...e, [r.id]: !open }))}>
                        {r.message}
                    </Text>
                )}

                {/* Samples — tap to open */}
                {r.sampleLinks.length > 0 && (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginTop: 10 }}>
                        {r.sampleLinks.map((url) => (
                            <TouchableOpacity key={url} style={styles.sample} activeOpacity={0.8} onPress={() => Linking.openURL(withScheme(url)).catch(() => {})}>
                                <Ionicons name="link-outline" size={13} color="#C9D6F2" />
                                <Text style={styles.sampleText} numberOfLines={1}>{host(url)}</Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                )}

                {r.status === 'DECLINED' && !!r.responseNote && (
                    <Text style={styles.note}>Your note: “{r.responseNote}”</Text>
                )}

                {/* Actions */}
                {r.status === 'PENDING' ? (
                    <View style={styles.actions}>
                        <TouchableOpacity style={[styles.btn, styles.btnGhost]} disabled={busy} onPress={() => setDeclining({ id: r.id, name: a.name || undefined })}>
                            <Text style={styles.btnGhostText}>Decline</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.iconBtn, !!r.savedAt && { borderColor: accent }]} disabled={busy} onPress={() => toggleSave(r)}>
                            <Ionicons name={r.savedAt ? 'bookmark' : 'bookmark-outline'} size={18} color={r.savedAt ? accent : '#fff'} />
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.btn, { backgroundColor: accent, flex: 1.4 }]} disabled={busy} onPress={() => accept(r)}>
                            {busy ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.btnText}>{isAgency ? 'Shortlist' : 'Accept'}</Text>}
                        </TouchableOpacity>
                    </View>
                ) : r.status === 'ACCEPTED' || r.status === 'COMPLETED' ? (
                    isAgency ? (
                        <Text style={[styles.note, { color: '#E8B04A', fontStyle: 'normal' }]}>Shortlisted · TeamC is connecting you</Text>
                    ) : (
                        <TouchableOpacity style={[styles.btn, styles.btnGhost, { marginTop: 12 }]} onPress={() => openChat(r)}>
                            <Ionicons name="chatbubble-ellipses-outline" size={15} color="#fff" />
                            <Text style={styles.btnGhostText}>{r.status === 'COMPLETED' ? 'Completed · Open chat' : 'Open chat'}</Text>
                        </TouchableOpacity>
                    )
                ) : null}
            </View>
        );
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.back}>
                    <Ionicons name="chevron-back" size={20} color="#fff" />
                </TouchableOpacity>
                <View style={{ flex: 1, alignItems: 'center' }}>
                    <Text style={styles.title}>Responses</Text>
                    {!!campaign && (
                        <Text style={styles.headerSub} numberOfLines={1}>
                            {[campaign.title, max ? `${hired} of ${max} ${isAgency ? 'shortlisted' : 'hired'}` : `${hired} ${isAgency ? 'shortlisted' : 'hired'}`].filter(Boolean).join(' · ')}
                        </Text>
                    )}
                </View>
                {/* Campaign results: Instagram numbers of what hired creators delivered */}
                {hired > 0 && !isAgency ? (
                    <TouchableOpacity
                        onPress={() => router.push({ pathname: '/campaign-results', params: { id: requirementId } } as any)}
                        style={styles.back}
                        accessibilityLabel="Campaign results"
                    >
                        <Ionicons name="stats-chart" size={17} color={accent} />
                    </TouchableOpacity>
                ) : (
                    <View style={{ width: 36 }} />
                )}
            </View>

            {/* Tabs */}
            <View style={styles.tabs}>
                {TABS.map((t) => {
                    const on = tab === t.key;
                    return (
                        <TouchableOpacity key={t.key} style={styles.tab} onPress={() => { if (!on) { setTab(t.key); setLoading(true); } }} activeOpacity={0.8}>
                            <Text style={[styles.tabText, on && { color: '#fff' }]}>
                                {t.key === 'hired' && isAgency ? 'Shortlisted' : t.label}{counts[t.key] ? ` ${counts[t.key]}` : ''}
                            </Text>
                            <View style={[styles.tabLine, { backgroundColor: on ? accent : 'transparent' }]} />
                        </TouchableOpacity>
                    );
                })}
            </View>

            {/* Sort */}
            {(tab === 'new' || tab === 'saved') && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={styles.sorts}>
                    {SORTS.map((s) => (
                        <TouchableOpacity key={s.key} onPress={() => setSort(s.key)} style={[styles.pill, sort === s.key && { backgroundColor: '#fff', borderColor: '#fff' }]}>
                            <Text style={[styles.pillText, sort === s.key && { color: '#0B0B10' }]}>{s.label}</Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            )}

            {loading ? (
                <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                    <ActivityIndicator color={palette.textPrimary} size="large" />
                </View>
            ) : (
                <FlatList
                    data={items}
                    keyExtractor={(item) => item.id}
                    renderItem={renderItem}
                    contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: showBulk ? 110 : 40, paddingTop: 8 }}
                    ListEmptyComponent={
                        <View style={{ alignItems: 'center', marginTop: 70, gap: 10, paddingHorizontal: 30 }}>
                            <Ionicons name="mail-open-outline" size={40} color={palette.borderStrong} />
                            <Text style={{ color: palette.textMuted, fontSize: 14, fontFamily: fonts.regular, textAlign: 'center' }}>
                                {{
                                    new: counts.saved ? 'All caught up. Check your saved responses.' : 'No new responses yet.',
                                    saved: 'Tap the bookmark on a response to set it aside and compare later.',
                                    hired: isAgency ? 'People you shortlist show up here.' : 'People you accept show up here.',
                                    declined: 'Nobody declined yet.',
                                }[tab]}
                            </Text>
                        </View>
                    }
                />
            )}

            {/* Bulk: decline everyone still waiting */}
            {showBulk && !loading && (
                <View style={styles.bulkBar}>
                    <Text style={styles.bulkText} numberOfLines={2}>
                        {max && hired >= max ? `All ${max} spots filled. ` : ''}{counts.new} waiting{counts.saved ? `, ${counts.saved} saved` : ''}
                    </Text>
                    <TouchableOpacity style={styles.bulkBtn} onPress={() => setDeclining({ id: null })}>
                        <Text style={styles.bulkBtnText}>Decline all remaining</Text>
                    </TouchableOpacity>
                </View>
            )}

            <DeclineSheet
                target={declining}
                savedCount={counts.saved}
                waitingCount={counts.new}
                accent={accent}
                onClose={() => setDeclining(null)}
                onSubmit={async (note, includeSaved) => {
                    if (!token || !requirementId || !declining) return;
                    if (declining.id) {
                        const res = await respondCollaboration(token, declining.id, 'DECLINE', note);
                        if (!res.success) { Alert.alert('Could not decline', res.error || 'Please try again.'); return; }
                        setDeclining(null);
                        load();
                    } else {
                        const res = await declineRemainingResponses(token, requirementId, { note, includeSaved });
                        if (!res.success) { Alert.alert('Could not decline', res.error || 'Please try again.'); return; }
                        setDeclining(null);
                        load();
                        Alert.alert('Done', `${res.declined} response${res.declined === 1 ? '' : 's'} declined. Each person was notified.`);
                    }
                }}
            />
        </SafeAreaView>
    );
}

function Metric({ icon, iconColor = '#A1A2A4', value, label }: { icon: React.ComponentProps<typeof Ionicons>['name']; iconColor?: string; value: string; label: string }) {
    return (
        <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Ionicons name={icon} size={13} color={iconColor} />
                <Text style={styles.metricValue}>{value}</Text>
            </View>
            <Text style={styles.metricLabel}>{label}</Text>
        </View>
    );
}

/** Decline one response, or everyone still waiting — with an optional short note. */
function DeclineSheet({ target, savedCount, waitingCount, accent, onClose, onSubmit }: {
    target: { id: string | null; name?: string } | null;
    savedCount: number;
    waitingCount: number;
    accent: string;
    onClose: () => void;
    onSubmit: (note: string, includeSaved: boolean) => Promise<void>;
}) {
    const insets = useSafeAreaInsets();
    const [note, setNote] = useState('');
    const [includeSaved, setIncludeSaved] = useState(false);
    const [busy, setBusy] = useState(false);
    const bulk = target?.id === null;

    useEffect(() => { if (target) { setNote(''); setIncludeSaved(false); setBusy(false); } }, [target]);

    const total = waitingCount + (includeSaved ? savedCount : 0);
    return (
        <Modal visible={!!target} transparent animationType="slide" onRequestClose={onClose}>
            <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
                <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' }} onPress={onClose} />
                <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom }]}>
                    <Text style={styles.sheetTitle}>{bulk ? `Decline ${total} response${total === 1 ? '' : 's'}?` : `Decline ${target?.name || 'this response'}?`}</Text>
                    <Text style={styles.sheetSub}>
                        {bulk ? 'Everyone gets a polite notification. ' : 'They get a notification. '}Add a short note if you like.
                    </Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                        {QUICK_NOTES.map((q) => (
                            <TouchableOpacity key={q} onPress={() => setNote(q)} style={[styles.pill, note === q && { borderColor: accent }]}>
                                <Text style={[styles.pillText, note === q && { color: '#fff' }]}>{q}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                    <TextInput
                        value={note}
                        onChangeText={setNote}
                        placeholder="Optional note"
                        placeholderTextColor="#6E7180"
                        maxLength={300}
                        multiline
                        style={styles.noteInput}
                    />
                    {bulk && savedCount > 0 && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
                            <Text style={{ flex: 1, color: '#D6D6D6', fontSize: 13, fontFamily: fonts.regular }}>Also decline {savedCount} saved for later</Text>
                            <Switch value={includeSaved} onValueChange={setIncludeSaved} trackColor={{ true: accent, false: '#3A3A44' }} thumbColor="#fff" />
                        </View>
                    )}
                    <View style={[styles.actions, { marginTop: 16 }]}>
                        <TouchableOpacity style={[styles.btn, styles.btnGhost]} onPress={onClose} disabled={busy}>
                            <Text style={styles.btnGhostText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.btn, { backgroundColor: '#E5484D', flex: 1.4, opacity: bulk && total === 0 ? 0.5 : 1 }]}
                            disabled={busy || (bulk && total === 0)}
                            onPress={async () => { setBusy(true); await onSubmit(note, includeSaved); setBusy(false); }}
                        >
                            {busy ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.btnText}>Decline</Text>}
                        </TouchableOpacity>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, gap: 10 },
    back: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
    title: { color: '#fff', fontSize: 16, fontFamily: fonts.semibold },
    headerSub: { color: '#A1A2A4', fontSize: 12, fontFamily: fonts.regular, marginTop: 1 },
    tabs: { flexDirection: 'row', paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
    tab: { flex: 1, alignItems: 'center', paddingTop: 10 },
    tabText: { color: '#8A8A99', fontSize: 13.5, fontFamily: fonts.semibold },
    tabLine: { height: 2, borderRadius: 1, alignSelf: 'stretch', marginTop: 9 },
    sorts: { gap: 8, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
    pill: { height: 32, paddingHorizontal: 12, borderRadius: 16, justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
    pillText: { color: '#C9CACD', fontSize: 12, fontFamily: fonts.medium },
    card: { backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)', padding: 14, marginBottom: 12 },
    whoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#24242E' },
    name: { color: '#fff', fontSize: 15, fontFamily: fonts.semibold, flexShrink: 1 },
    sub: { color: '#8A8A99', fontSize: 12, fontFamily: fonts.regular, marginTop: 1 },
    match: { paddingHorizontal: 8, height: 24, borderRadius: 12, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)' },
    matchText: { color: '#C9CACD', fontSize: 11, fontFamily: fonts.semibold },
    metrics: { flexDirection: 'row', marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)', gap: 8 },
    metricValue: { color: '#fff', fontSize: 14, fontFamily: fonts.semibold },
    metricLabel: { color: '#8A8A99', fontSize: 11, fontFamily: fonts.regular, marginTop: 2 },
    quote: { color: '#fff', fontSize: 14, fontFamily: fonts.semibold },
    fit: { alignSelf: 'flex-start', marginTop: 3, paddingHorizontal: 7, height: 18, borderRadius: 9, justifyContent: 'center' },
    fitText: { fontSize: 10, fontFamily: fonts.semibold },
    message: { color: '#D6D6DC', fontSize: 13, lineHeight: 19, fontFamily: fonts.regular, marginTop: 12 },
    sample: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 28, paddingHorizontal: 10, borderRadius: 14, backgroundColor: 'rgba(56,120,255,0.14)', maxWidth: 200 },
    sampleText: { color: '#C9D6F2', fontSize: 12, fontFamily: fonts.medium },
    note: { color: '#A1A2A4', fontSize: 12, fontFamily: fonts.regular, marginTop: 10, fontStyle: 'italic' },
    actions: { flexDirection: 'row', gap: 8, marginTop: 14 },
    btn: { flex: 1, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 },
    btnText: { color: '#fff', fontSize: 14, fontFamily: fonts.semibold },
    btnGhost: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
    btnGhostText: { color: '#fff', fontSize: 14, fontFamily: fonts.medium },
    iconBtn: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
    bulkBar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 28, backgroundColor: '#111115', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' },
    bulkText: { flex: 1, color: '#C9CACD', fontSize: 12.5, fontFamily: fonts.regular },
    bulkBtn: { height: 38, paddingHorizontal: 14, borderRadius: 19, borderWidth: 1, borderColor: 'rgba(229,72,77,0.6)', justifyContent: 'center' },
    bulkBtnText: { color: '#FF8A8E', fontSize: 13, fontFamily: fonts.semibold },
    sheet: { backgroundColor: '#121214', borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 18 },
    sheetTitle: { color: '#fff', fontSize: 17, fontFamily: fonts.semibold },
    sheetSub: { color: '#A1A2A4', fontSize: 13, fontFamily: fonts.regular, marginTop: 4 },
    noteInput: { marginTop: 12, minHeight: 70, borderRadius: 12, borderWidth: 1, borderColor: '#333340', backgroundColor: 'rgba(255,255,255,0.06)', color: '#fff', padding: 12, fontSize: 14, textAlignVertical: 'top' },
});

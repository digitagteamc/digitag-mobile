import { confirmDialog, noticeDialog } from '@/Components/ui/ConfirmDialog';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Linking,
    Modal,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from '@/Components/ui/AppImage';
import { deadlineLabel, rupees } from '../Components/gigs/GigCard';
import { useAuth } from '../context/AuthContext';
import {
    cancelCollaboration,
    getGig,
    openConversationWith,
    respondCollaboration,
    sendCollaboration,
    setGigStatus,
    type Gig,
    type GigPerson,
} from '../services/userService';
import { fonts, palette } from '../theme/colors';
import { useRoleTheme } from '../theme/useRoleTheme';

// One gig. Freelancers apply with a quote and a note; the creator who posted
// it sees the applicants and hires one (that opens the chat and the collab
// tracker in My Collabs, and fills the gig).

function Avatar({ person, size, accent }: { person: GigPerson | null | undefined; size: number; accent: string }) {
    if (person?.profilePicture) {
        return <Image source={{ uri: person.profilePicture }} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: '#24242E' }} />;
    }
    return (
        <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: '#24242E', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: accent, fontFamily: fonts.bold, fontSize: size * 0.4 }}>{(person?.name || '?').slice(0, 1).toUpperCase()}</Text>
        </View>
    );
}

export default function GigDetailScreen() {
    const router = useRouter();
    const { token, userRole } = useAuth();
    const theme = useRoleTheme();
    const { id, posted } = useLocalSearchParams<{ id: string; posted?: string }>();
    const [gig, setGig] = useState<Gig | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState<string | null>(null);
    // Apply sheet
    const [applyOpen, setApplyOpen] = useState(false);
    const [quote, setQuote] = useState('');
    const [note, setNote] = useState('');

    const isFreelancer = userRole?.toUpperCase() === 'FREELANCER';

    const load = useCallback(async () => {
        if (!token || !id) return;
        const res = await getGig(token, id);
        if (res.success && res.data) {
            setGig(res.data);
            setError(null);
        } else {
            setError(res.error || 'Could not load this gig.');
        }
        setLoading(false);
        setRefreshing(false);
    }, [token, id]);

    useFocusEffect(useCallback(() => { load(); }, [load]));

    const openChat = async (person: GigPerson) => {
        if (!token) return;
        const res = await openConversationWith(token, person.id);
        if (res.success && res.data?.id) router.push({ pathname: '/chat/[id]', params: { id: res.data.id } } as any);
        else noticeDialog('Could not open chat', res.error || 'Please try again.', 'danger');
    };

    const apply = async () => {
        if (!token || !gig) return;
        const q = Number(quote.replace(/[^0-9]/g, ''));
        if (!q || q < 100) { noticeDialog('Add your quote', 'Enter your price for this task (₹100 or more).'); return; }
        if (note.trim().length < 10) { noticeDialog('Add a short note', 'Tell them why you are a good fit (10+ letters).'); return; }
        setBusy('apply');
        const res = await sendCollaboration(token, { receiverId: gig.owner.id, postId: gig.id, quoteAmount: q, message: note.trim() });
        setBusy(null);
        if (!res.success) { noticeDialog('Could not apply', res.error || 'Please try again.', 'danger'); return; }
        setApplyOpen(false);
        noticeDialog('Applied!', `${gig.owner.name} will see your quote. You'll get a notification when they reply.`, 'success', 'checkmark-circle-outline');
        load();
    };

    const withdraw = () => {
        const appId = gig?.myApplicationDetail?.id;
        if (!token || !appId) return;
        confirmDialog({ title: 'Withdraw application?', message: 'You can apply again later while the gig is open.', confirmLabel: 'Withdraw', cancelLabel: 'Keep', tone: 'danger' }).then((ok) => { if (ok) (async () => {
                    setBusy('withdraw');
                    const res = await cancelCollaboration(token, appId);
                    setBusy(null);
                    if (!res.success) noticeDialog('Could not withdraw', res.error || 'Please try again.', 'danger');
                    load();
                })(); });
    };

    const respond = (collabId: string, person: GigPerson, action: 'ACCEPT' | 'DECLINE') => {
        if (!token) return;
        const run = async () => {
            setBusy(collabId);
            const res = await respondCollaboration(token, collabId, action);
            setBusy(null);
            if (!res.success) { noticeDialog('Could not update', res.error || 'Please try again.', 'danger'); return; }
            await load();
            if (action === 'ACCEPT') {
                confirmDialog({ title: 'Hired!', message: `${person.name} is hired. Chat to share the details; track the work in My Collabs.`, confirmLabel: 'Open chat', cancelLabel: 'Later', tone: 'success', icon: 'checkmark-circle-outline' }).then((ok) => { if (ok) (() => openChat(person))(); });
            }
        };
        if (action === 'ACCEPT') {
            confirmDialog({ title: `Hire ${person.name}?`, message: 'The gig stops taking new applications once you hire.', confirmLabel: 'Hire', tone: 'success' }).then((ok) => { if (ok) (run)(); });
        } else {
            run();
        }
    };

    const toggleOpen = async () => {
        if (!token || !gig) return;
        const next = gig.status === 'CLOSED' ? 'OPEN' : 'CLOSED';
        setBusy('status');
        const res = await setGigStatus(token, gig.id, next);
        setBusy(null);
        if (res.success && res.data) setGig(res.data);
        else noticeDialog('Could not update', res.error || 'Please try again.', 'danger');
    };

    const due = gig ? deadlineLabel(gig) : null;
    const canApply = !!gig && isFreelancer && !gig.isMine && gig.status === 'OPEN' && !gig.deadlinePassed
        && (!gig.myApplication || gig.myApplication === 'DECLINED' || gig.myApplication === 'CANCELLED');

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={['top', 'bottom']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => (router.canGoBack() ? router.back() : router.replace('/gigs' as any))} style={styles.iconBtn}>
                    <Ionicons name="chevron-back" size={20} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.headerTitle} pointerEvents="none">Gig</Text>
                {gig?.isMine && gig.status !== 'COMPLETED' ? (
                    <TouchableOpacity onPress={toggleOpen} disabled={busy === 'status'} style={styles.textBtn}>
                        <Text style={{ color: gig.status === 'CLOSED' ? theme.primary : '#EF4444', fontFamily: fonts.semibold, fontSize: 13 }}>
                            {gig.status === 'CLOSED' ? 'Reopen gig' : 'Close gig'}
                        </Text>
                    </TouchableOpacity>
                ) : (
                    <View style={{ width: 36 }} />
                )}
            </View>

            {loading ? (
                <View style={styles.center}><ActivityIndicator size="large" color={theme.primary} /></View>
            ) : error || !gig ? (
                <View style={styles.center}><Text style={styles.muted}>{error || 'Gig not found.'}</Text></View>
            ) : (
                <>
                    <ScrollView
                        contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
                        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={theme.primary} />}
                    >
                        {posted === '1' && gig.isMine && (
                            <View style={[styles.banner, { borderColor: theme.border, backgroundColor: theme.soft }]}>
                                <Ionicons name="checkmark-circle" size={18} color={theme.primary} />
                                <Text style={styles.bannerText}>Gig posted. Freelancers with matching skills get an alert, and everyone can find it in Gigs.</Text>
                            </View>
                        )}

                        <View style={[styles.skill, { borderColor: theme.primary }]}>
                            <Text style={{ color: theme.primary, fontSize: 12, fontFamily: fonts.semibold }}>{gig.skill}</Text>
                        </View>
                        <Text style={styles.title}>{gig.title}</Text>

                        <View style={styles.facts}>
                            <View style={styles.fact}>
                                <Text style={styles.factValue}>{rupees(gig.budget)}</Text>
                                <Text style={styles.factLabel}>Price</Text>
                            </View>
                            <View style={styles.fact}>
                                <Text style={[styles.factValue, gig.deadlinePassed && { color: '#EF4444' }]}>{due?.replace('Due ', '') || '—'}</Text>
                                <Text style={styles.factLabel}>{gig.deadlinePassed ? 'Deadline' : 'Due'}</Text>
                            </View>
                            <View style={styles.fact}>
                                <Text style={styles.factValue} numberOfLines={1}>{gig.remoteOk ? 'Remote' : gig.location?.split(',')[0] || 'On-site'}</Text>
                                <Text style={styles.factLabel}>{gig.remoteOk && gig.location ? gig.location.split(',')[0] : 'Where'}</Text>
                            </View>
                        </View>

                        <Text style={styles.section}>Details</Text>
                        <Text style={styles.body}>{gig.description}</Text>

                        {!gig.isMine && (
                            <>
                                <Text style={styles.section}>Posted by</Text>
                                <TouchableOpacity
                                    activeOpacity={0.8}
                                    onPress={() => router.push({ pathname: '/creator-details', params: { userId: gig.owner.id } } as any)}
                                    style={styles.personRow}
                                >
                                    <Avatar person={gig.owner} size={44} accent={theme.primary} />
                                    <View style={{ flex: 1 }}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                            <Text style={styles.name}>{gig.owner.name}</Text>
                                            {gig.owner.instagramVerified && <Ionicons name="checkmark-circle" size={14} color="#1A8CFF" />}
                                        </View>
                                        <Text style={styles.muted}>Creator{gig.owner.location ? ` · ${gig.owner.location.split(',')[0]}` : ''}</Text>
                                    </View>
                                    <Ionicons name="chevron-forward" size={16} color="#8A8A99" />
                                </TouchableOpacity>
                                {!!gig.reasons?.length && (
                                    <View style={[styles.chipsRow, { marginTop: 12 }]}>
                                        {gig.reasons.map((r) => (
                                            <View key={r} style={[styles.reason, { backgroundColor: theme.soft }]}>
                                                <Text style={{ color: theme.primary, fontSize: 11.5, fontFamily: fonts.semibold }}>{r}</Text>
                                            </View>
                                        ))}
                                    </View>
                                )}
                            </>
                        )}

                        {/* Owner: applicants */}
                        {gig.isMine && (
                            <>
                                <Text style={styles.section}>
                                    Applicants{gig.applicants?.length ? ` · ${gig.applicants.length}` : ''}
                                </Text>
                                {!gig.applicants?.length ? (
                                    <Text style={styles.muted}>
                                        {gig.status === 'CLOSED' ? 'This gig is closed.' : 'No applications yet. Freelancers with matching skills get an alert, and others can find it in Gigs.'}
                                    </Text>
                                ) : gig.applicants.map((a) => {
                                    const hired = a.status === 'ACCEPTED' || a.status === 'COMPLETED';
                                    return (
                                        <View key={a.collabId} style={[styles.applicant, hired && { borderColor: '#10B981' }]}>
                                            <TouchableOpacity
                                                activeOpacity={0.8}
                                                onPress={() => router.push({ pathname: '/creator-details', params: { userId: a.person.id } } as any)}
                                                style={styles.personRow}
                                            >
                                                <Avatar person={a.person} size={40} accent={theme.primary} />
                                                <View style={{ flex: 1 }}>
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                                        <Text style={styles.name} numberOfLines={1}>{a.person.name}</Text>
                                                        {a.person.instagramVerified && <Ionicons name="checkmark-circle" size={14} color="#1A8CFF" />}
                                                    </View>
                                                    <Text style={styles.muted} numberOfLines={1}>
                                                        {a.person.skills.slice(0, 3).join(' · ') || 'Freelancer'}
                                                    </Text>
                                                </View>
                                                <Text style={styles.quote}>{rupees(a.quoteAmount)}</Text>
                                            </TouchableOpacity>
                                            {!!a.message && <Text style={[styles.body, { marginTop: 10, fontSize: 13 }]}>{a.message}</Text>}
                                            {a.sampleLinks?.map((l) => (
                                                <TouchableOpacity key={l} onPress={() => Linking.openURL(l).catch(() => {})}>
                                                    <Text style={{ color: theme.primary, fontSize: 12.5, fontFamily: fonts.regular, marginTop: 4 }} numberOfLines={1}>{l}</Text>
                                                </TouchableOpacity>
                                            ))}
                                            {a.status === 'PENDING' ? (
                                                <View style={styles.actions}>
                                                    <TouchableOpacity
                                                        onPress={() => respond(a.collabId, a.person, 'DECLINE')}
                                                        disabled={busy === a.collabId}
                                                        style={[styles.actionBtn, { borderWidth: 1, borderColor: '#2A2A2A' }]}
                                                    >
                                                        <Text style={{ color: '#C9C9D6', fontFamily: fonts.medium, fontSize: 13 }}>Decline</Text>
                                                    </TouchableOpacity>
                                                    <TouchableOpacity
                                                        onPress={() => respond(a.collabId, a.person, 'ACCEPT')}
                                                        disabled={busy === a.collabId || gig.status === 'COMPLETED'}
                                                        style={[styles.actionBtn, { backgroundColor: theme.primary, opacity: gig.status === 'COMPLETED' ? 0.4 : 1 }]}
                                                    >
                                                        {busy === a.collabId
                                                            ? <ActivityIndicator color="#fff" size="small" />
                                                            : <Text style={{ color: '#fff', fontFamily: fonts.semibold, fontSize: 13 }}>Hire</Text>}
                                                    </TouchableOpacity>
                                                </View>
                                            ) : hired ? (
                                                <View style={styles.actions}>
                                                    {a.status === 'COMPLETED' ? (
                                                        <View style={[styles.actionBtn, { backgroundColor: 'rgba(16,185,129,0.15)' }]}>
                                                            <Text style={{ color: '#10B981', fontFamily: fonts.semibold, fontSize: 13 }}>Completed ✓</Text>
                                                        </View>
                                                    ) : (
                                                        <TouchableOpacity onPress={() => openChat(a.person)} style={[styles.actionBtn, { borderWidth: 1, borderColor: '#10B981' }]}>
                                                            <Text style={{ color: '#10B981', fontFamily: fonts.semibold, fontSize: 13 }}>Chat</Text>
                                                        </TouchableOpacity>
                                                    )}
                                                    <TouchableOpacity onPress={() => router.push('/my-collabs' as any)} style={[styles.actionBtn, { borderWidth: 1, borderColor: '#2A2A2A' }]}>
                                                        <Text style={{ color: '#C9C9D6', fontFamily: fonts.medium, fontSize: 13 }}>Track work</Text>
                                                    </TouchableOpacity>
                                                </View>
                                            ) : (
                                                <Text style={[styles.muted, { marginTop: 8 }]}>
                                                    {a.status === 'DECLINED' ? 'Declined' : a.status === 'CANCELLED' ? 'Withdrawn' : a.status.toLowerCase()}
                                                </Text>
                                            )}
                                        </View>
                                    );
                                })}
                            </>
                        )}
                    </ScrollView>

                    {/* Freelancer: apply / status */}
                    {!gig.isMine && (
                        <View style={styles.bottom}>
                            {canApply ? (
                                <TouchableOpacity
                                    onPress={() => { setQuote(String(gig.budget || '')); setNote(''); setApplyOpen(true); }}
                                    style={[styles.cta, { backgroundColor: theme.primary }]}
                                >
                                    <Text style={styles.ctaText}>{gig.myApplication ? 'Apply again' : 'Apply with your quote'}</Text>
                                </TouchableOpacity>
                            ) : gig.myApplication === 'PENDING' ? (
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                                    <Text style={[styles.muted, { flex: 1 }]}>
                                        Applied with {rupees(gig.myApplicationDetail?.quoteAmount)} · waiting for {gig.owner.name}
                                    </Text>
                                    <TouchableOpacity onPress={withdraw} disabled={busy === 'withdraw'}>
                                        <Text style={{ color: '#EF4444', fontFamily: fonts.semibold, fontSize: 13 }}>Withdraw</Text>
                                    </TouchableOpacity>
                                </View>
                            ) : gig.myApplication === 'ACCEPTED' || gig.myApplication === 'COMPLETED' ? (
                                <View style={{ flexDirection: 'row', gap: 10 }}>
                                    {gig.myApplication === 'COMPLETED' ? (
                                        // Chat closes when the work is signed off: don't offer it.
                                        <View style={[styles.cta, { flex: 1, backgroundColor: 'rgba(16,185,129,0.15)' }]}>
                                            <Text style={[styles.ctaText, { color: '#10B981' }]}>Work completed ✓</Text>
                                        </View>
                                    ) : (
                                        <TouchableOpacity onPress={() => openChat(gig.owner)} style={[styles.cta, { flex: 1, backgroundColor: '#10B981' }]}>
                                            <Text style={styles.ctaText}>You're hired · Chat</Text>
                                        </TouchableOpacity>
                                    )}
                                    <TouchableOpacity onPress={() => router.push('/my-collabs' as any)} style={[styles.cta, { flex: 1, borderWidth: 1, borderColor: '#2A2A2A' }]}>
                                        <Text style={[styles.ctaText, { color: '#C9C9D6' }]}>My Collabs</Text>
                                    </TouchableOpacity>
                                </View>
                            ) : (
                                <Text style={[styles.muted, { textAlign: 'center' }]}>
                                    {!isFreelancer
                                        ? 'Only freelancers can apply to gigs.'
                                        : gig.status !== 'OPEN'
                                            ? 'This gig is no longer taking applications.'
                                            : gig.deadlinePassed ? 'The deadline for this gig has passed.' : ''}
                                </Text>
                            )}
                        </View>
                    )}
                </>
            )}

            {/* Apply sheet */}
            <Modal visible={applyOpen} transparent animationType="fade" onRequestClose={() => setApplyOpen(false)}>
                <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
                    <TouchableOpacity activeOpacity={1} onPress={() => setApplyOpen(false)} style={styles.sheetBackdrop}>
                        <TouchableOpacity activeOpacity={1} style={styles.sheet}>
                            <Text style={styles.sheetTitle}>Apply to this gig</Text>
                            <Text style={styles.muted}>{gig?.owner.name} offered {rupees(gig?.budget)}. Send your own price if it's different.</Text>
                            <Text style={styles.sheetLabel}>Your quote</Text>
                            <View style={[styles.input, { flexDirection: 'row', alignItems: 'center', paddingVertical: 0 }]}>
                                <Text style={{ color: '#fff', fontSize: 16, fontFamily: fonts.semibold, marginRight: 4 }}>₹</Text>
                                <TextInput
                                    value={quote}
                                    onChangeText={(v) => setQuote(v.replace(/[^0-9]/g, '').slice(0, 7))}
                                    keyboardType="number-pad"
                                    style={{ flex: 1, color: '#fff', fontSize: 16, fontFamily: fonts.semibold, paddingVertical: 12 }}
                                />
                            </View>
                            <Text style={styles.sheetLabel}>Why you?</Text>
                            <TextInput
                                value={note}
                                onChangeText={setNote}
                                multiline
                                maxLength={500}
                                placeholder="Similar work you've done, how fast you can deliver…"
                                placeholderTextColor="#6E6E7A"
                                style={[styles.input, { minHeight: 90, textAlignVertical: 'top' }]}
                            />
                            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
                                <TouchableOpacity onPress={() => setApplyOpen(false)} style={[styles.cta, { flex: 1, borderWidth: 1, borderColor: '#2A2A2A' }]}>
                                    <Text style={[styles.ctaText, { color: '#C9C9D6' }]}>Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity onPress={apply} disabled={busy === 'apply'} style={[styles.cta, { flex: 1, backgroundColor: theme.primary, opacity: busy === 'apply' ? 0.6 : 1 }]}>
                                    {busy === 'apply' ? <ActivityIndicator color="#fff" /> : <Text style={styles.ctaText}>Send</Text>}
                                </TouchableOpacity>
                            </View>
                        </TouchableOpacity>
                    </TouchableOpacity>
                </KeyboardAvoidingView>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10 },
    iconBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
    textBtn: { minWidth: 36, height: 36, alignItems: 'flex-end', justifyContent: 'center' },
    headerTitle: { position: 'absolute', left: 0, right: 0, textAlign: 'center', color: '#fff', fontSize: 16, fontFamily: fonts.semibold },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
    muted: { color: '#8A8A99', fontSize: 12.5, fontFamily: fonts.regular, lineHeight: 19 },
    banner: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 14, borderWidth: 1, marginBottom: 16 },
    bannerText: { flex: 1, color: '#fff', fontSize: 13, fontFamily: fonts.regular },
    skill: { alignSelf: 'flex-start', borderWidth: 1, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3 },
    title: { color: '#fff', fontSize: 22, fontFamily: fonts.bold, marginTop: 10 },
    facts: { flexDirection: 'row', marginTop: 16, paddingVertical: 14, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.05)' },
    fact: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
    factValue: { color: '#fff', fontSize: 16, fontFamily: fonts.semibold },
    factLabel: { color: '#8A8A99', fontSize: 11.5, fontFamily: fonts.regular, marginTop: 2 },
    section: { color: '#fff', fontSize: 15, fontFamily: fonts.semibold, marginTop: 22, marginBottom: 8 },
    body: { color: '#D0D0DA', fontSize: 14, fontFamily: fonts.regular, lineHeight: 21 },
    personRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    name: { color: '#fff', fontSize: 14, fontFamily: fonts.semibold, flexShrink: 1 },
    chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    reason: { borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
    applicant: { padding: 14, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', marginBottom: 10 },
    quote: { color: '#fff', fontSize: 15, fontFamily: fonts.bold },
    actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
    actionBtn: { flex: 1, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
    bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, paddingBottom: 28, backgroundColor: '#0B0B10', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' },
    cta: { height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
    ctaText: { color: '#fff', fontSize: 14.5, fontFamily: fonts.semibold },
    sheetBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 24 },
    sheet: { backgroundColor: '#151518', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: '#2A2A2A' },
    sheetTitle: { color: '#fff', fontSize: 17, fontFamily: fonts.semibold, marginBottom: 6 },
    sheetLabel: { color: '#fff', fontSize: 13, fontFamily: fonts.semibold, marginTop: 14, marginBottom: 6 },
    input: { color: '#fff', fontSize: 14, fontFamily: fonts.regular, borderWidth: 1, borderColor: '#2A2A2A', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: '#0E0E10' },
});

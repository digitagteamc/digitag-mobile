import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { getInviteOptions, inviteToCampaign, type InviteOption } from '../../services/userService';

const STATE_LABEL: Record<InviteOption['state'], string> = {
    CAN_INVITE: 'Invite',
    INVITED: 'Invited',
    APPLIED: 'Applied',
    NOT_OPEN_TO_ROLE: 'Not open to them',
};

const closesLabel = (iso: string | null) => {
    if (!iso) return null;
    const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const days = Math.round((startOf(new Date(iso)) - startOf(new Date())) / 86400000);
    return days <= 0 ? 'Closes today' : days === 1 ? 'Closes tomorrow' : `Closes in ${days} days`;
};

/**
 * "Invite to campaign" — a Brand / Agency viewing a Creator or Freelancer picks one of
 * its live campaigns; the person gets a push and opens the campaign to apply.
 */
export default function InviteToCampaignSheet({ visible, onClose, inviteeId, inviteeName, accent }: {
    visible: boolean;
    onClose: () => void;
    inviteeId: string;
    inviteeName: string;
    accent: string;
}) {
    const { token } = useAuth();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const [options, setOptions] = useState<InviteOption[] | null>(null);
    const [busy, setBusy] = useState<string | null>(null);
    const [error, setError] = useState('');

    const load = useCallback(async () => {
        if (!token) return;
        setOptions(null);
        setError('');
        const res = await getInviteOptions(token, inviteeId);
        if (!res.success) setError(res.error || 'Could not load your campaigns.');
        setOptions(res.data);
    }, [token, inviteeId]);

    useEffect(() => { if (visible) load(); }, [visible, load]);

    const invite = async (o: InviteOption) => {
        if (!token || busy) return;
        setBusy(o.id);
        setError('');
        const res = await inviteToCampaign(token, o.id, inviteeId);
        setBusy(null);
        if (!res.success) { setError(res.error || 'Could not send the invite.'); return; }
        setOptions((prev) => prev?.map((x) => (x.id === o.id ? { ...x, state: 'INVITED' } : x)) ?? prev);
    };

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <Pressable style={styles.backdrop} onPress={onClose}>
                <Pressable style={[styles.sheet, { paddingBottom: 20 + insets.bottom }]}>
                    <View style={styles.grabber} />
                    <Text style={styles.title}>Invite {inviteeName}</Text>
                    <Text style={styles.sub}>Pick a live campaign. They get a notification and can apply straight away.</Text>

                    {options === null ? (
                        <ActivityIndicator color={accent} style={{ marginVertical: 30 }} />
                    ) : options.length === 0 ? (
                        <View style={styles.empty}>
                            <Text style={styles.emptyTitle}>No live campaigns</Text>
                            <Text style={styles.sub}>Post a campaign first, then invite people to it.</Text>
                            <TouchableOpacity
                                onPress={() => { onClose(); router.push('/Brand-Create-Campaign' as any); }}
                                style={[styles.cta, { backgroundColor: accent }]}
                                activeOpacity={0.85}
                            >
                                <Text style={styles.ctaText}>Create campaign</Text>
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <ScrollView style={{ maxHeight: 380 }} contentContainerStyle={{ gap: 10, paddingTop: 6 }}>
                            {options.map((o) => {
                                const can = o.state === 'CAN_INVITE';
                                const meta = [o.category, o.budget, closesLabel(o.applyBy)].filter(Boolean).join(' · ');
                                return (
                                    <View key={o.id} style={styles.row}>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.rowTitle} numberOfLines={1}>{o.title || 'Campaign'}</Text>
                                            {!!meta && <Text style={styles.rowMeta} numberOfLines={1}>{meta}</Text>}
                                        </View>
                                        <TouchableOpacity
                                            disabled={!can || !!busy}
                                            onPress={() => invite(o)}
                                            style={[styles.pill, can ? { backgroundColor: accent } : styles.pillDone]}
                                            activeOpacity={0.85}
                                        >
                                            {busy === o.id ? (
                                                <ActivityIndicator size="small" color="#fff" />
                                            ) : (
                                                <>
                                                    {o.state === 'INVITED' && <Ionicons name="checkmark" size={13} color="#C9C9D6" />}
                                                    <Text style={[styles.pillText, !can && { color: '#C9C9D6' }]}>{STATE_LABEL[o.state]}</Text>
                                                </>
                                            )}
                                        </TouchableOpacity>
                                    </View>
                                );
                            })}
                        </ScrollView>
                    )}
                    {!!error && <Text style={styles.error}>{error}</Text>}
                </Pressable>
            </Pressable>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
    sheet: { backgroundColor: '#14141B', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
    grabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)', marginBottom: 14 },
    title: { color: '#fff', fontSize: 18, fontFamily: 'Poppins_600SemiBold' },
    sub: { color: 'rgba(255,255,255,0.6)', fontSize: 12.5, lineHeight: 18, fontFamily: 'Poppins_400Regular', marginTop: 4, marginBottom: 10 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
    rowTitle: { color: '#fff', fontSize: 14, fontFamily: 'Poppins_500Medium' },
    rowMeta: { color: 'rgba(255,255,255,0.55)', fontSize: 12, fontFamily: 'Poppins_400Regular', marginTop: 2 },
    pill: { minWidth: 84, height: 34, borderRadius: 17, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 4 },
    pillDone: { backgroundColor: 'rgba(255,255,255,0.08)' },
    pillText: { color: '#fff', fontSize: 12.5, fontFamily: 'Poppins_600SemiBold' },
    empty: { alignItems: 'center', paddingVertical: 18, gap: 4 },
    emptyTitle: { color: '#fff', fontSize: 15, fontFamily: 'Poppins_600SemiBold' },
    cta: { marginTop: 10, height: 44, borderRadius: 22, paddingHorizontal: 24, alignItems: 'center', justifyContent: 'center' },
    ctaText: { color: '#fff', fontSize: 14, fontFamily: 'Poppins_600SemiBold' },
    error: { color: '#FF6B6B', fontSize: 12.5, fontFamily: 'Poppins_400Regular', marginTop: 10, textAlign: 'center' },
});

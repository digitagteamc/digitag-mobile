import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { updateBrandRequirement } from '../../services/userService';
import DeliverablePicker, { parseDeliverables } from './DeliverablePicker';
import { BUDGET_RANGES, DEADLINE_OPTIONS } from './options';

export type EditableCampaign = {
    id: string;
    status?: string;
    budget?: string | null;
    creatorCountMin?: number | null;
    creatorCountMax?: number | null;
    filledCount?: number;
    deliverables?: string | null;
    message?: string | null;
    freelancersCanSee?: boolean;
    applyBy?: string | null;
};

const KEEP = -1; // "Keep current deadline"

/**
 * Edit a campaign after launch: budget, spots, deadline, who can see it, brief.
 * On a closed campaign it can also reopen it in the same save.
 */
export default function EditCampaignSheet({ visible, campaign, accent, onClose, onSaved }: {
    visible: boolean;
    campaign: EditableCampaign | null;
    accent: string;
    onClose: () => void;
    onSaved: (message: string) => void;
}) {
    const { token } = useAuth();
    const insets = useSafeAreaInsets();
    const [budget, setBudget] = useState('');
    const [spots, setSpots] = useState(0);
    const [deadline, setDeadline] = useState(KEEP);
    const [freelancers, setFreelancers] = useState(true);
    const [deliverables, setDeliverables] = useState('');
    const [message, setMessage] = useState('');
    const [reopen, setReopen] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const c = campaign;
    const filled = c?.filledCount ?? 0;
    const isClosed = c?.status === 'CLOSED';
    const deadlinePassed = !!c?.applyBy && new Date(c.applyBy).getTime() <= Date.now();
    const hasLiveDeadline = !!c?.applyBy && !deadlinePassed;

    useEffect(() => {
        if (!visible || !c) return;
        setBudget(c.budget || '');
        setSpots(c.creatorCountMax ?? c.creatorCountMin ?? 0);
        // A passed deadline can't be kept if they want to reopen — preselect a week.
        setDeadline(hasLiveDeadline || !c.applyBy ? KEEP : 7);
        setFreelancers(c.freelancersCanSee !== false);
        setDeliverables(c.deliverables || '');
        setMessage(c.message || '');
        setReopen(true);
        setError('');
    }, [visible, c?.id]); // eslint-disable-line react-hooks/exhaustive-deps

    if (!c) return null;

    const minSpots = Math.max(filled, 1);
    const spotsFull = spots > 0 && filled >= spots;

    const save = async () => {
        if (!token) return;
        setError('');
        if (isClosed && reopen && spotsFull) { setError(`All ${spots} spots are filled. Add more spots to reopen.`); return; }
        if (isClosed && reopen && deadline === KEEP && deadlinePassed) { setError('Pick a new deadline to reopen.'); return; }
        const body: Parameters<typeof updateBrandRequirement>[2] = {};
        if (budget !== (c.budget || '')) body.budget = budget;
        const oldSpots = c.creatorCountMax ?? c.creatorCountMin ?? 0;
        if (spots !== oldSpots) {
            body.creatorCountMax = spots;
            if ((c.creatorCountMin ?? 0) > spots) body.creatorCountMin = spots;
        }
        if (deadline !== KEEP) body.applyBy = deadline === 0 ? null : new Date(Date.now() + deadline * 86400000).toISOString();
        if (freelancers !== (c.freelancersCanSee !== false)) body.freelancersCanSee = freelancers;
        if (deliverables.trim() !== (c.deliverables || '')) body.deliverables = deliverables.trim();
        if (message.trim() !== (c.message || '')) body.message = message.trim();
        if (isClosed && reopen) body.reopen = true;
        if (!Object.keys(body).length) { onClose(); return; }

        setSaving(true);
        const res = await updateBrandRequirement(token, c.id, body);
        setSaving(false);
        if (!res.success) { setError(res.error || 'Could not save. Please try again.'); return; }
        onSaved(body.reopen ? 'Campaign updated and reopened.' : 'Campaign updated.');
    };

    const Chip = ({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) => (
        <TouchableOpacity onPress={onPress} activeOpacity={0.8} style={[styles.chip, on && { backgroundColor: accent, borderColor: accent }]}>
            <Text style={[styles.chipText, on && { color: '#fff' }]}>{label}</Text>
        </TouchableOpacity>
    );

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
                <Pressable style={styles.backdrop} onPress={onClose} />
                <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom }]}>
                    <View style={styles.handle} />
                    <View style={styles.headerRow}>
                        <Text style={styles.title}>Edit campaign</Text>
                        <TouchableOpacity onPress={onClose} hitSlop={10}><Ionicons name="close" size={22} color="#A1A2A4" /></TouchableOpacity>
                    </View>
                    <ScrollView style={{ maxHeight: 520 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                        <Text style={styles.label}>Budget per creator</Text>
                        <View style={styles.wrap}>
                            {BUDGET_RANGES.map((b) => <Chip key={b} label={b} on={budget === b} onPress={() => setBudget(b)} />)}
                        </View>

                        <Text style={styles.label}>Spots</Text>
                        <View style={styles.stepRow}>
                            <TouchableOpacity style={styles.stepBtn} onPress={() => setSpots((n) => Math.max(minSpots, n - 1))} disabled={spots <= minSpots}>
                                <Ionicons name="remove" size={18} color={spots <= minSpots ? '#555' : '#fff'} />
                            </TouchableOpacity>
                            <Text style={styles.stepValue}>{spots || '—'}</Text>
                            <TouchableOpacity style={styles.stepBtn} onPress={() => setSpots((n) => Math.min(500, (n || 0) + 1))}>
                                <Ionicons name="add" size={18} color="#fff" />
                            </TouchableOpacity>
                            <Text style={styles.hint}>{filled} hired so far{spotsFull ? ' · full' : ''}</Text>
                        </View>

                        <Text style={styles.label}>Applications close in</Text>
                        <View style={styles.wrap}>
                            {(hasLiveDeadline || !c.applyBy) && (
                                <Chip label={c.applyBy ? `Keep (${new Date(c.applyBy).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })})` : 'Keep (no deadline)'} on={deadline === KEEP} onPress={() => setDeadline(KEEP)} />
                            )}
                            {DEADLINE_OPTIONS.map((o) => <Chip key={o.days} label={o.label} on={deadline === o.days} onPress={() => setDeadline(o.days)} />)}
                        </View>

                        <View style={styles.switchRow}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.switchTitle}>Freelancers can also see this</Text>
                                <Text style={styles.hint}>Editors, photographers, designers and more</Text>
                            </View>
                            <Switch value={freelancers} onValueChange={setFreelancers} trackColor={{ true: accent, false: '#3A3A44' }} thumbColor="#fff" />
                        </View>

                        <Text style={styles.label}>Deliverables</Text>
                        <DeliverablePicker value={parseDeliverables(deliverables)} onChange={(next) => setDeliverables(next.join(' + '))} accent={accent} />

                        <Text style={styles.label}>Brief</Text>
                        <TextInput style={[styles.input, { height: 110, textAlignVertical: 'top', paddingTop: 12 }]} value={message} onChangeText={setMessage} multiline placeholder="What's the campaign about?" placeholderTextColor="#6E7180" />

                        {isClosed && (
                            <View style={styles.switchRow}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.switchTitle}>Reopen for applications</Text>
                                    <Text style={styles.hint}>This campaign is closed right now</Text>
                                </View>
                                <Switch value={reopen} onValueChange={setReopen} trackColor={{ true: accent, false: '#3A3A44' }} thumbColor="#fff" />
                            </View>
                        )}
                    </ScrollView>

                    {!!error && <Text style={styles.error}>{error}</Text>}
                    <TouchableOpacity onPress={save} disabled={saving} activeOpacity={0.85} style={[styles.saveBtn, { backgroundColor: accent, opacity: saving ? 0.6 : 1 }]}>
                        {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveText}>{isClosed && reopen ? 'Save & reopen' : 'Save changes'}</Text>}
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
    sheet: { backgroundColor: '#121214', borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingHorizontal: 18, paddingTop: 10 },
    handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#3A3A44', marginBottom: 10 },
    headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
    title: { color: '#fff', fontSize: 18, fontFamily: 'Poppins_600SemiBold' },
    label: { color: '#D6D6D6', fontSize: 13, fontFamily: 'Poppins_500Medium', marginTop: 16, marginBottom: 8 },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { height: 34, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: '#404052', backgroundColor: '#24242E', justifyContent: 'center' },
    chipText: { color: '#E2E2E8', fontSize: 12, fontFamily: 'Poppins_500Medium' },
    stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    stepBtn: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: '#404052', alignItems: 'center', justifyContent: 'center' },
    stepValue: { color: '#fff', fontSize: 18, fontFamily: 'Poppins_600SemiBold', minWidth: 32, textAlign: 'center' },
    hint: { color: '#8A8A99', fontSize: 12, fontFamily: 'Poppins_400Regular' },
    switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 18 },
    switchTitle: { color: '#fff', fontSize: 14, fontFamily: 'Poppins_500Medium' },
    input: { backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: '#333340', borderRadius: 12, height: 48, paddingHorizontal: 14, color: '#fff', fontSize: 14 },
    error: { color: '#FF5A5F', fontSize: 13, marginTop: 10, fontFamily: 'Poppins_400Regular' },
    saveBtn: { height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginTop: 14 },
    saveText: { color: '#fff', fontSize: 16, fontFamily: 'Poppins_600SemiBold' },
});

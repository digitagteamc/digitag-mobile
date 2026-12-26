import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { GIG_SKILLS, createGig } from '../services/userService';
import { fonts, palette } from '../theme/colors';
import { useRoleTheme } from '../theme/useRoleTheme';

// Post a gig: one task, a fixed price, a deadline. Matching freelancers get
// a notification and apply with their quote.

const DEADLINES = [
    { label: '2 days', days: 2 },
    { label: '1 week', days: 7 },
    { label: '2 weeks', days: 14 },
    { label: '1 month', days: 30 },
];

/** Local date N days from today as YYYY-MM-DD. */
function dateInDays(days: number): string {
    const d = new Date();
    d.setDate(d.getDate() + days);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mm}-${dd}`;
}

export default function GigCreateScreen() {
    const router = useRouter();
    const { token, userRole } = useAuth();
    const theme = useRoleTheme();
    const [title, setTitle] = useState('');
    const [skill, setSkill] = useState<string | null>(null);
    const [budget, setBudget] = useState('');
    const [days, setDays] = useState<number>(7);
    const [location, setLocation] = useState('');
    const [remoteOk, setRemoteOk] = useState(true);
    const [description, setDescription] = useState('');
    const [saving, setSaving] = useState(false);

    const budgetNum = Number(budget.replace(/[^0-9]/g, ''));
    const canPost = title.trim().length >= 3 && !!skill && budgetNum >= 100 && description.trim().length >= 10 && (remoteOk || location.trim().length > 0);

    const submit = async () => {
        if (!token) return;
        if (userRole?.toUpperCase() !== 'CREATOR') {
            Alert.alert('Creators only', 'Switch to your Creator profile to post a gig.');
            return;
        }
        if (!canPost) {
            Alert.alert(
                'A few details missing',
                [
                    title.trim().length < 3 ? '• A title (3+ letters)' : null,
                    !skill ? '• The skill you need' : null,
                    budgetNum < 100 ? '• Your price (₹100 or more)' : null,
                    description.trim().length < 10 ? '• What needs doing (10+ letters)' : null,
                    !remoteOk && !location.trim() ? '• A location, or turn on Remote OK' : null,
                ].filter(Boolean).join('\n'),
            );
            return;
        }
        setSaving(true);
        const res = await createGig(token, {
            title: title.trim(),
            description: description.trim(),
            skill: skill!,
            budget: budgetNum,
            deadline: dateInDays(days),
            location: location.trim() || null,
            remoteOk,
        });
        setSaving(false);
        if (!res.success || !res.data) {
            Alert.alert('Could not post', res.error || 'Please try again.');
            return;
        }
        router.replace({ pathname: '/gig-detail', params: { id: res.data.id, posted: '1' } } as any);
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={['top', 'bottom']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
                    <Ionicons name="close" size={20} color="#fff" />
                </TouchableOpacity>
                <Text style={styles.title}>Post a gig</Text>
                <View style={{ width: 36 }} />
            </View>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
                    <Text style={styles.label}>What do you need?</Text>
                    <TextInput
                        value={title}
                        onChangeText={setTitle}
                        maxLength={100}
                        placeholder="e.g. Edit 3 travel reels"
                        placeholderTextColor="#6E6E7A"
                        style={styles.input}
                    />

                    <Text style={styles.label}>Skill</Text>
                    <View style={styles.chips}>
                        {GIG_SKILLS.map((s) => {
                            const on = skill === s;
                            return (
                                <TouchableOpacity
                                    key={s}
                                    onPress={() => setSkill(s)}
                                    style={[styles.chip, on && { backgroundColor: theme.primary, borderColor: theme.primary }]}
                                >
                                    <Text style={[styles.chipText, on && { color: '#fff' }]}>{s}</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    <Text style={styles.label}>Your price</Text>
                    <View style={[styles.input, { flexDirection: 'row', alignItems: 'center', paddingVertical: 0 }]}>
                        <Text style={{ color: '#fff', fontSize: 16, fontFamily: fonts.semibold, marginRight: 4 }}>₹</Text>
                        <TextInput
                            value={budget}
                            onChangeText={(v) => setBudget(v.replace(/[^0-9]/g, '').slice(0, 7))}
                            keyboardType="number-pad"
                            placeholder="2000"
                            placeholderTextColor="#6E6E7A"
                            style={{ flex: 1, color: '#fff', fontSize: 16, fontFamily: fonts.semibold, paddingVertical: 12 }}
                        />
                    </View>
                    <Text style={styles.hint}>Freelancers can send a different quote. You pick who to hire.</Text>

                    <Text style={styles.label}>Deadline</Text>
                    <View style={styles.chips}>
                        {DEADLINES.map((d) => {
                            const on = days === d.days;
                            return (
                                <TouchableOpacity
                                    key={d.days}
                                    onPress={() => setDays(d.days)}
                                    style={[styles.chip, on && { backgroundColor: theme.primary, borderColor: theme.primary }]}
                                >
                                    <Text style={[styles.chipText, on && { color: '#fff' }]}>{d.label}</Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    <View style={styles.switchRow}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.switchTitle}>Remote OK</Text>
                            <Text style={styles.hint}>Turn off if they must come to you (e.g. a shoot).</Text>
                        </View>
                        <Switch value={remoteOk} onValueChange={setRemoteOk} trackColor={{ true: theme.primary, false: '#333' }} thumbColor="#fff" />
                    </View>

                    <Text style={styles.label}>City {remoteOk ? '(optional)' : ''}</Text>
                    <TextInput
                        value={location}
                        onChangeText={setLocation}
                        maxLength={120}
                        placeholder="e.g. Hyderabad"
                        placeholderTextColor="#6E6E7A"
                        style={styles.input}
                    />

                    <Text style={styles.label}>Details</Text>
                    <TextInput
                        value={description}
                        onChangeText={setDescription}
                        maxLength={1000}
                        multiline
                        placeholder="What's the task, how many pieces, style, references, what you'll send them…"
                        placeholderTextColor="#6E6E7A"
                        style={[styles.input, { minHeight: 110, textAlignVertical: 'top' }]}
                    />
                    <Text style={[styles.hint, { textAlign: 'right' }]}>{description.length}/1000</Text>

                    <TouchableOpacity
                        onPress={submit}
                        disabled={saving}
                        style={[styles.submit, { backgroundColor: theme.primary, opacity: saving ? 0.6 : canPost ? 1 : 0.55 }]}
                    >
                        {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitText}>Post gig</Text>}
                    </TouchableOpacity>
                    <Text style={[styles.hint, { textAlign: 'center', marginTop: 10 }]}>
                        Freelancers with matching skills get notified right away.
                    </Text>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, gap: 12 },
    iconBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
    title: { flex: 1, textAlign: 'center', color: '#fff', fontSize: 16, fontFamily: fonts.semibold },
    label: { color: '#fff', fontSize: 14, fontFamily: fonts.semibold, marginTop: 18, marginBottom: 8 },
    input: { color: '#fff', fontSize: 14, fontFamily: fonts.regular, borderWidth: 1, borderColor: '#2A2A2A', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: '#0E0E10' },
    hint: { color: '#8A8A99', fontSize: 12, fontFamily: fonts.regular, marginTop: 6 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 99, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
    chipText: { color: '#C9CACD', fontSize: 12.5, fontFamily: fonts.medium },
    switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20, padding: 14, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.04)' },
    switchTitle: { color: '#fff', fontSize: 14, fontFamily: fonts.semibold },
    submit: { marginTop: 24, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
    submitText: { color: '#fff', fontSize: 15, fontFamily: fonts.semibold },
});

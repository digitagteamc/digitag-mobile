import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { reviewCollab } from '../../services/userService';

const WORDS = ['', 'Poor', 'Okay', 'Good', 'Great', 'Excellent'];

/** "Rate your collab" — 1–5 stars + optional note, once a collab is completed. */
export default function RateCollabSheet({ visible, onClose, onSaved, collaborationId, otherName, initial, accent = '#FFB800' }: {
    visible: boolean;
    onClose: () => void;
    onSaved: (r: { rating: number; comment: string | null }) => void;
    collaborationId: string;
    otherName: string;
    initial?: { rating: number; comment: string | null } | null;
    accent?: string;
}) {
    const { token } = useAuth();
    const insets = useSafeAreaInsets();
    const [rating, setRating] = useState(initial?.rating ?? 0);
    const [comment, setComment] = useState(initial?.comment ?? '');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (visible) { setRating(initial?.rating ?? 0); setComment(initial?.comment ?? ''); setError(''); }
    }, [visible, initial?.rating, initial?.comment]);

    const save = async () => {
        if (!token || !rating || saving) return;
        setSaving(true);
        const res = await reviewCollab(token, collaborationId, rating, comment);
        setSaving(false);
        if (!res.success) { setError(res.error || 'Could not save your rating.'); return; }
        onSaved({ rating, comment: comment.trim() || null });
        onClose();
    };

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
                <Pressable style={styles.backdrop} onPress={onClose}>
                    <Pressable style={[styles.sheet, { paddingBottom: 20 + insets.bottom }]}>
                        <View style={styles.grabber} />
                        <Text style={styles.title}>Rate your collab with {otherName}</Text>
                        <Text style={styles.sub}>Your stars show on their profile and help everyone pick the right people.</Text>
                        <View style={styles.stars}>
                            {[1, 2, 3, 4, 5].map((n) => (
                                <TouchableOpacity key={n} onPress={() => setRating(n)} hitSlop={6} activeOpacity={0.7}>
                                    <Ionicons name={n <= rating ? 'star' : 'star-outline'} size={36} color={n <= rating ? '#FFB800' : 'rgba(255,255,255,0.35)'} />
                                </TouchableOpacity>
                            ))}
                        </View>
                        <Text style={styles.word}>{WORDS[rating] || 'Tap a star'}</Text>
                        <TextInput
                            value={comment}
                            onChangeText={setComment}
                            placeholder="What was it like working together? (optional)"
                            placeholderTextColor="rgba(255,255,255,0.4)"
                            multiline
                            maxLength={500}
                            style={styles.input}
                        />
                        {!!error && <Text style={styles.error}>{error}</Text>}
                        <TouchableOpacity
                            disabled={!rating || saving}
                            onPress={save}
                            style={[styles.cta, { backgroundColor: accent, opacity: rating ? 1 : 0.5 }]}
                            activeOpacity={0.85}
                        >
                            {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.ctaText}>{initial ? 'Update rating' : 'Submit rating'}</Text>}
                        </TouchableOpacity>
                    </Pressable>
                </Pressable>
            </KeyboardAvoidingView>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
    sheet: { backgroundColor: '#14141B', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingTop: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
    grabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)', marginBottom: 14 },
    title: { color: '#fff', fontSize: 17, fontFamily: 'Poppins_600SemiBold' },
    sub: { color: 'rgba(255,255,255,0.6)', fontSize: 12.5, lineHeight: 18, fontFamily: 'Poppins_400Regular', marginTop: 4 },
    stars: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginTop: 18 },
    word: { color: '#fff', textAlign: 'center', marginTop: 8, fontSize: 13, fontFamily: 'Poppins_500Medium' },
    input: { marginTop: 14, minHeight: 84, borderRadius: 14, padding: 12, color: '#fff', fontSize: 14, fontFamily: 'Poppins_400Regular', backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', textAlignVertical: 'top' },
    error: { color: '#FF6B6B', fontSize: 12.5, marginTop: 8, textAlign: 'center' },
    cta: { marginTop: 16, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
    ctaText: { color: '#fff', fontSize: 15, fontFamily: 'Poppins_600SemiBold' },
});

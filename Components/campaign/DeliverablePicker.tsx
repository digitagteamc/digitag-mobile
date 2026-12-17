import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { fonts } from '../../theme/colors';
import { ALL_DELIVERABLES, DELIVERABLE_GROUPS } from './options';

const MAX_LEN = 500;

/** Split a stored "Story + Collab Reel" string into items. */
export function parseDeliverables(value?: string | null): string[] {
    return String(value || '').split(/\s*\+\s*/).map((s) => s.trim()).filter(Boolean);
}

/**
 * Grouped chips for what the campaign needs, plus custom entries. Custom items
 * (anything not in the preset list) show in their own "Custom" row with a remove x.
 */
export default function DeliverablePicker({ value, onChange, accent }: {
    value: string[];
    onChange: (next: string[]) => void;
    accent: string;
}) {
    const [draft, setDraft] = useState('');
    const custom = value.filter((v) => !ALL_DELIVERABLES.includes(v));
    const toggle = (item: string) => onChange(value.includes(item) ? value.filter((v) => v !== item) : [...value, item]);

    const addCustom = () => {
        const item = draft.replace(/\+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
        if (!item) return;
        const exists = value.find((v) => v.toLowerCase() === item.toLowerCase());
        if (!exists && [...value, item].join(' + ').length <= MAX_LEN) onChange([...value, item]);
        setDraft('');
    };

    const Chip = ({ item, removable }: { item: string; removable?: boolean }) => {
        const on = value.includes(item);
        return (
            <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => toggle(item)}
                style={[styles.chip, on && { backgroundColor: `${accent}26`, borderColor: accent }]}
            >
                {on && !removable && <Ionicons name="checkmark" size={13} color={accent} />}
                <Text style={[styles.chipText, on && { color: '#fff' }]}>{item}</Text>
                {removable && <Ionicons name="close" size={13} color="#C9D6F2" />}
            </TouchableOpacity>
        );
    };

    return (
        <View>
            <Text style={styles.count}>
                {value.length ? `${value.length} selected` : 'Pick everything this campaign needs'}
            </Text>

            {DELIVERABLE_GROUPS.map((g) => (
                <View key={g.title} style={styles.group}>
                    <Text style={styles.groupTitle}>{g.title}</Text>
                    <View style={styles.wrap}>
                        {g.items.map((item) => <Chip key={item} item={item} />)}
                    </View>
                </View>
            ))}

            {custom.length > 0 && (
                <View style={styles.group}>
                    <Text style={styles.groupTitle}>Custom</Text>
                    <View style={styles.wrap}>
                        {custom.map((item) => <Chip key={item} item={item} removable />)}
                    </View>
                </View>
            )}

            <View style={styles.addRow}>
                <TextInput
                    value={draft}
                    onChangeText={setDraft}
                    onSubmitEditing={addCustom}
                    placeholder="Add your own, e.g. Blog post"
                    placeholderTextColor="#6E7180"
                    returnKeyType="done"
                    maxLength={40}
                    style={styles.input}
                />
                <TouchableOpacity onPress={addCustom} activeOpacity={0.8} disabled={!draft.trim()} style={[styles.addBtn, { backgroundColor: draft.trim() ? accent : '#2A2A33' }]}>
                    <Ionicons name="add" size={20} color="#fff" />
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    count: { color: '#8E9CC2', fontSize: 12, fontFamily: fonts.regular, marginBottom: 4 },
    group: { marginTop: 10 },
    groupTitle: { color: '#A9B0C2', fontSize: 12, fontFamily: fonts.semibold, marginBottom: 8, letterSpacing: 0.3 },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: {
        flexDirection: 'row', alignItems: 'center', gap: 5, height: 34, paddingHorizontal: 13, borderRadius: 17,
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', backgroundColor: '#1A1A22',
    },
    chipText: { color: '#C9D0E0', fontSize: 13, fontFamily: fonts.regular },
    addRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
    input: {
        flex: 1, height: 44, borderRadius: 12, paddingHorizontal: 14, color: '#fff', fontSize: 14, fontFamily: fonts.regular,
        backgroundColor: '#1A1A22', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    },
    addBtn: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});

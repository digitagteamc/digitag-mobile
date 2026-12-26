import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fonts } from '../theme/colors';
import { useRoleTheme } from '../theme/useRoleTheme';

// What the + button opens for Creators: share a post (Home feed), or hire a
// freelancer for one task (a gig: skill, price, deadline, quotes).
// Drawn as a modal over the current screen (mounted once in app/_layout.tsx),
// so the screen underneath stays visible behind the dimmed backdrop.

const OPTIONS = [
    {
        key: 'post',
        icon: 'create-outline' as const,
        title: 'Share a post',
        body: 'Your work, an update or an idea. Shows in the Home feed.',
        route: '/create-post',
    },
    {
        key: 'gig',
        icon: 'briefcase-outline' as const,
        title: 'Hire for a task',
        body: 'Need a reel editor, designer or shooter? Set a price and deadline, get quotes.',
        route: '/gig-create',
    },
];

const listeners = new Set<(open: boolean) => void>();

/** Opens the Create sheet over whatever screen is showing. */
export function openCreateChooser() {
    listeners.forEach((l) => l(true));
}

export function CreateChooserHost() {
    const router = useRouter();
    const theme = useRoleTheme();
    const insets = useSafeAreaInsets();
    const [open, setOpen] = useState(false);

    useEffect(() => {
        listeners.add(setOpen);
        return () => { listeners.delete(setOpen); };
    }, []);

    const pick = (route: string) => {
        setOpen(false);
        router.push(route as any);
    };

    return (
        <Modal visible={open} transparent animationType="slide" statusBarTranslucent onRequestClose={() => setOpen(false)}>
            <View style={styles.root}>
                <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} accessibilityLabel="Close" />
                <View style={[styles.sheet, { paddingBottom: 20 + insets.bottom }]}>
                    <View style={styles.handle} />
                    <Text style={styles.title}>Create</Text>
                    {OPTIONS.map((o) => (
                        <TouchableOpacity key={o.key} activeOpacity={0.85} onPress={() => pick(o.route)} style={styles.option}>
                            <View style={[styles.icon, { backgroundColor: theme.soft, borderColor: theme.border }]}>
                                <Ionicons name={o.icon} size={22} color={theme.primary} />
                            </View>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.optionTitle}>{o.title}</Text>
                                <Text style={styles.optionBody}>{o.body}</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={18} color="#8A8A99" />
                        </TouchableOpacity>
                    ))}
                    <TouchableOpacity onPress={() => setOpen(false)} style={styles.cancel}>
                        <Text style={styles.cancelText}>Cancel</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.55)' },
    sheet: { backgroundColor: '#141418', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 18, paddingTop: 10, borderWidth: 1, borderColor: '#24242C' },
    handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#3A3A44', marginBottom: 14 },
    title: { color: '#fff', fontSize: 18, fontFamily: fonts.semibold, marginBottom: 10 },
    option: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)', marginBottom: 10 },
    icon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
    optionTitle: { color: '#fff', fontSize: 15, fontFamily: fonts.semibold },
    optionBody: { color: '#A0A0AE', fontSize: 12.5, fontFamily: fonts.regular, marginTop: 2, lineHeight: 18 },
    cancel: { alignItems: 'center', paddingVertical: 12, marginTop: 2 },
    cancelText: { color: '#C9C9D6', fontSize: 14, fontFamily: fonts.medium },
});

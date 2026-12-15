import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import IconButton from '../Components/ui/IconButton';
import StatusBadge from '../Components/ui/StatusBadge';
import { completeProfilePath } from '../Components/ui/ProfileTypeDropdown';
import { useAuth } from '../context/AuthContext';
import { fonts, palette, rolePalettes, spacing } from '../theme/colors';
import { switchRole as apiSwitchRole } from '../services/userService';

type SwitchRole = 'CREATOR' | 'FREELANCER' | 'BRAND' | 'AGENCY';

// Card colours per profile type (Brand / Agency aren't in rolePalettes).
const ROLE_COLORS: Record<SwitchRole, { primary: string; soft: string }> = {
    CREATOR: { primary: rolePalettes.CREATOR.primary, soft: rolePalettes.CREATOR.soft },
    FREELANCER: { primary: rolePalettes.FREELANCER.primary, soft: rolePalettes.FREELANCER.soft },
    BRAND: { primary: '#4F8CFF', soft: 'rgba(79, 140, 255, 0.12)' },
    AGENCY: { primary: '#E8C88F', soft: 'rgba(232, 200, 143, 0.12)' },
};

const ROLE_CARDS: { role: SwitchRole; label: string; description: string }[] = [
    { role: 'CREATOR', label: 'Creator', description: 'Content makers, influencers and brand collaborators.' },
    { role: 'FREELANCER', label: 'Freelancer', description: 'Video editors, designers, photographers, writers.' },
    { role: 'BRAND', label: 'Brand', description: 'Run campaigns and hire creators and freelancers.' },
    { role: 'AGENCY', label: 'Agency', description: 'Manage creators and campaigns for your clients.' },
];

/**
 * Switch / add profile. One phone number is one account; each profile type is a separate
 * profile under it, and one is active at a time. Opened from Profile → Switch / Add Profile.
 *
 *   - Type with a completed profile → "Switch to <Type>" (activates it, back to Home)
 *   - Type with no profile → "Add <Type> profile" (activates it, opens its Complete Profile form)
 *   - Agency → coming soon
 */
export default function SwitchRoleScreen() {
    const router = useRouter();
    const { token, userRole, profiles, login, userPhone } = useAuth();
    const [busy, setBusy] = useState<SwitchRole | null>(null);
    const activeRole = userRole?.toUpperCase();

    const choose = async (role: SwitchRole) => {
        if (busy || role === activeRole) return;
        if (role === 'AGENCY') {
            router.push('/agency-coming-soon' as any);
            return;
        }
        if (!token) {
            Alert.alert('Sign in required', 'Please sign in to switch profiles.');
            return;
        }
        setBusy(role);
        const res = await apiSwitchRole(token, role);
        setBusy(null);
        if (!res.success || !res.data) {
            Alert.alert('Could not switch', res.error || 'Please try again.');
            return;
        }

        // Update local session state and storage with the new profile's tokens
        login({
            phone: userPhone || res.data.user.mobileNumber,
            token: res.data.tokens.accessToken,
            refreshToken: res.data.tokens.refreshToken,
            role: res.data.activeRole,
            id: res.data.user.id,
            isProfileCompleted: res.data.isProfileCompleted,
            profiles: res.data.profiles,
        });

        // Existing profile: straight to Home in that role. New one: its Complete Profile form.
        if (res.data.profiles?.[role]) router.replace('/welcome');
        else router.replace(completeProfilePath(role) as any);
    };

    return (
        <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
            <View style={styles.header}>
                <IconButton onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/profile'))}>
                    <Ionicons name="chevron-back" size={20} color="#fff" />
                </IconButton>
                <Text style={styles.headerTitle}>Switch / Add Profile</Text>
                <View style={{ width: 36 }} />
            </View>

            <ScrollView contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
                <Text style={styles.subtitle}>
                    One number, many profiles. Keep a separate profile for each thing you do and switch between them anytime. Each profile keeps its own details, posts and chats.
                </Text>

                {ROLE_CARDS.map((c) => (
                    <RoleCard
                        key={c.role}
                        role={c.role}
                        label={c.label}
                        description={c.description}
                        active={activeRole === c.role}
                        hasProfile={c.role !== 'AGENCY' && Boolean(profiles?.[c.role as keyof typeof profiles])}
                        comingSoon={c.role === 'AGENCY'}
                        busy={busy === c.role}
                        onPress={() => choose(c.role)}
                    />
                ))}
            </ScrollView>
        </SafeAreaView>
    );
}

function RoleCard({
    role,
    label,
    description,
    active,
    hasProfile,
    comingSoon,
    busy,
    onPress,
}: {
    role: SwitchRole;
    label: string;
    description: string;
    active: boolean;
    hasProfile: boolean;
    comingSoon?: boolean;
    busy: boolean;
    onPress: () => void;
}) {
    const theme = ROLE_COLORS[role];

    return (
        <TouchableOpacity
            activeOpacity={0.88}
            onPress={onPress}
            disabled={busy || active}
            style={[
                styles.card,
                {
                    borderColor: active ? theme.primary : palette.border,
                    backgroundColor: active ? theme.soft : palette.surface,
                },
            ]}
        >
            <LinearGradient
                colors={[theme.soft, 'transparent']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
            />
            <View style={[styles.cardDot, { backgroundColor: theme.primary }]} />
            <View style={{ flex: 1 }}>
                <View style={styles.cardTitleRow}>
                    <Text style={[styles.cardTitle, { color: theme.primary }]}>{label}</Text>
                    {active ? (
                        <StatusBadge label="Active" tone="info" size="sm" />
                    ) : comingSoon ? (
                        <StatusBadge label="Coming soon" tone="neutral" size="sm" />
                    ) : hasProfile ? (
                        <StatusBadge label="Ready" tone="success" size="sm" />
                    ) : (
                        <StatusBadge label="Not set up" tone="warning" size="sm" />
                    )}
                </View>
                <Text style={styles.cardDesc}>{description}</Text>
                <Text style={[styles.cardCta, { color: theme.primary }]}>
                    {busy ? 'Switching…' : active ? 'Currently active' : comingSoon ? 'Coming soon' : hasProfile ? `Switch to ${label}` : `Add ${label} profile`}
                </Text>
            </View>
            {busy ? (
                <ActivityIndicator color={theme.primary} />
            ) : active ? null : (
                <Ionicons name="chevron-forward" size={20} color={theme.primary} />
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: palette.background },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        justifyContent: 'space-between',
    },
    headerTitle: { color: palette.textPrimary, fontSize: 17, fontFamily: fonts.semibold },
    subtitle: {
        color: palette.textMuted,
        fontSize: 13,
        fontFamily: fonts.regular,
        paddingHorizontal: spacing.xl,
        marginBottom: spacing.lg,
        lineHeight: 20,
    },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        marginHorizontal: spacing.xl,
        marginBottom: spacing.md,
        padding: 16,
        borderRadius: 18,
        borderWidth: 1,
        overflow: 'hidden',
    },
    cardDot: { width: 10, height: 10, borderRadius: 5 },
    cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
    cardTitle: { fontSize: 17, fontFamily: fonts.bold },
    cardDesc: { color: palette.textSecondary, fontSize: 12, fontFamily: fonts.regular, lineHeight: 18 },
    cardCta: { fontSize: 12, fontFamily: fonts.semibold, marginTop: 8 },
});

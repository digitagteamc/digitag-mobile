import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';

export type ProfileType = 'CREATOR' | 'FREELANCER' | 'BRAND' | 'AGENCY';

const OPTIONS: { key: ProfileType; label: string; hint: string; icon: keyof typeof Ionicons.glyphMap; soon?: boolean }[] = [
    { key: 'CREATOR', label: 'Creator', hint: 'Share your content and work with brands', icon: 'videocam-outline' },
    { key: 'FREELANCER', label: 'Freelancer', hint: 'Offer editing, design, writing and more', icon: 'briefcase-outline' },
    { key: 'BRAND', label: 'Brand', hint: 'Run campaigns with creators', icon: 'bag-handle-outline' },
    { key: 'AGENCY', label: 'Agency', hint: 'Manage creators and campaigns', icon: 'business-outline', soon: true },
];

/** The Complete Profile form for each profile type. */
export function completeProfilePath(role: string | null | undefined): string {
    const r = role?.toUpperCase();
    return r === 'BRAND' ? '/Brands-completeprofile' : r === 'FREELANCER' ? '/signup/freelancer' : '/signup/creator';
}

/**
 * "Profile type" picker at the top of the Complete Profile forms, replacing the separate
 * role-selection screen. Picking another type switches the account to it and opens that
 * type's form. Hidden once the profile is complete, so editing never changes the type.
 */
export default function ProfileTypeDropdown({ current }: { current: Exclude<ProfileType, 'AGENCY'> }) {
    const router = useRouter();
    const { completeSignupRole, isProfileCompleted } = useAuth();
    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState(false);

    if (isProfileCompleted) return null;

    const selected = OPTIONS.find((o) => o.key === current)!;

    const choose = async (key: ProfileType) => {
        if (busy) return;
        setOpen(false);
        if (key === current) return;
        if (key === 'AGENCY') {
            router.push('/agency-coming-soon' as any);
            return;
        }
        setBusy(true);
        const ok = await completeSignupRole(key);
        setBusy(false);
        if (!ok) {
            Alert.alert('Could not switch', 'Please check your connection and try again.');
            return;
        }
        router.replace(completeProfilePath(key) as any);
    };

    return (
        <View style={{ marginBottom: 20, zIndex: 10 }}>
            <Text style={{ color: '#fff', fontSize: 14, fontFamily: 'Poppins_500Medium', marginBottom: 8 }}>
                I am a <Text style={{ color: '#E92E4A' }}>*</Text>
            </Text>
            <Pressable
                onPress={() => setOpen((v) => !v)}
                disabled={busy}
                accessibilityRole="button"
                accessibilityLabel={`Profile type: ${selected.label}`}
                style={{
                    height: 56, borderRadius: 12, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center',
                    backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: open ? '#ED2A91' : 'rgba(64,64,64,0.5)',
                }}
            >
                <Ionicons name={selected.icon} size={20} color="#ED2A91" />
                <Text style={{ color: '#fff', fontSize: 16, fontFamily: 'Poppins_500Medium', marginLeft: 10, flex: 1 }}>{selected.label}</Text>
                {busy ? <ActivityIndicator color="#fff" /> : <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color="#9aa0ae" />}
            </Pressable>
            {open && (
                <View style={{ marginTop: 6, borderRadius: 12, overflow: 'hidden', backgroundColor: '#1c1a22', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' }}>
                    {OPTIONS.map((o, i) => {
                        const active = o.key === current;
                        return (
                            <Pressable
                                key={o.key}
                                onPress={() => choose(o.key)}
                                style={({ pressed }) => ({
                                    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12,
                                    backgroundColor: active ? 'rgba(237,42,145,0.12)' : pressed ? 'rgba(255,255,255,0.05)' : 'transparent',
                                    borderTopWidth: i === 0 ? 0 : 1, borderTopColor: 'rgba(255,255,255,0.06)',
                                })}
                            >
                                <Ionicons name={o.icon} size={20} color={active ? '#ED2A91' : '#9aa0ae'} />
                                <View style={{ marginLeft: 12, flex: 1 }}>
                                    <Text style={{ color: '#fff', fontSize: 15, fontFamily: 'Poppins_500Medium' }}>{o.label}</Text>
                                    <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12, fontFamily: 'Poppins_400Regular' }}>{o.hint}</Text>
                                </View>
                                {o.soon && (
                                    <Text style={{ color: '#E8C88F', fontSize: 11, fontFamily: 'Poppins_500Medium' }}>Coming soon</Text>
                                )}
                                {active && <Ionicons name="checkmark" size={20} color="#ED2A91" />}
                            </Pressable>
                        );
                    })}
                </View>
            )}
        </View>
    );
}

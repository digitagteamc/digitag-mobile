import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';

export type ProfileType = 'CREATOR' | 'FREELANCER' | 'BRAND' | 'AGENCY';

const OPTIONS: { key: ProfileType; label: string; hint: string; icon: keyof typeof Ionicons.glyphMap; soon?: boolean }[] = [
    { key: 'CREATOR', label: 'Creator', hint: 'Share your content and work with brands', icon: 'videocam-outline' },
    { key: 'FREELANCER', label: 'Freelancer', hint: 'Offer editing, design, writing and more', icon: 'briefcase-outline' },
    { key: 'BRAND', label: 'Brand', hint: 'Run campaigns with creators', icon: 'bag-handle-outline' },
    { key: 'AGENCY', label: 'Agency', hint: 'Run campaigns for your clients', icon: 'business-outline' },
];

/** The Complete Profile form for each profile type. */
import { completeProfilePath } from '../../services/roles';
export { completeProfilePath };

/**
 * "Profile type" picker at the top of the Complete Profile forms, replacing the separate
 * role-selection screen. Picking another type switches the account to it and opens that
 * type's form. Hidden once the profile is complete, so editing never changes the type.
 */
export default function ProfileTypeDropdown({ current }: { current: ProfileType }) {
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
        setBusy(true);
        const ok = await completeSignupRole(key);
        setBusy(false);
        if (!ok) {
            Alert.alert('Could not switch', 'Please check your connection and try again.');
            return;
        }
        router.replace(completeProfilePath(key) as any);
    };

    // Match the select fields of the form this sits in: Creator/Freelancer and Brand/Agency
    // use different field styles. The Brand form spaces its fields itself (gap-4).
    const isBrandForm = current === 'BRAND' || current === 'AGENCY';
    const field = isBrandForm
        ? { height: 56, borderRadius: 12, paddingHorizontal: 16, backgroundColor: 'rgba(255,255,255,0.1)', borderColor: 'rgba(64,64,64,0.5)' }
        : { height: 64, borderRadius: 16, paddingHorizontal: 20, backgroundColor: '#131313', borderColor: '#1E1E1E' };

    // Row styles are plain objects on purpose: NativeWind can drop a Pressable's
    // `style={({ pressed }) => ...}`, which loses the row layout.
    return (
        <View style={{ marginBottom: isBrandForm ? 0 : 20 }}>
            <Text
                style={{
                    color: '#fff', marginBottom: 8,
                    fontSize: isBrandForm ? 14 : 13,
                    fontFamily: isBrandForm ? undefined : 'Poppins_400Regular',
                    marginLeft: isBrandForm ? 0 : 4,
                }}
            >
                I am a <Text style={{ color: isBrandForm ? '#E92E4A' : '#EF4444' }}>*</Text>
            </Text>
            <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setOpen((v) => !v)}
                disabled={busy}
                accessibilityRole="button"
                accessibilityLabel={`Profile type: ${selected.label}`}
                accessibilityState={{ expanded: open, busy }}
                style={{ ...field, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: open ? '#ED2A91' : field.borderColor }}
            >
                <View style={{ width: 24, alignItems: 'center' }}>
                    <Ionicons name={selected.icon} size={20} color="#ED2A91" />
                </View>
                <Text numberOfLines={1} style={{ flex: 1, marginLeft: 12, color: '#fff', fontSize: 15, fontFamily: 'Poppins_400Regular' }}>
                    {selected.label}
                </Text>
                <View style={{ width: 24, alignItems: 'center' }}>
                    {busy
                        ? <ActivityIndicator size="small" color="#fff" />
                        : <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={20} color="#fff" />}
                </View>
            </TouchableOpacity>
            {open && (
                <View style={{ marginTop: 8, padding: 6, gap: 2, borderRadius: 16, backgroundColor: '#1A1A1A', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' }}>
                    {OPTIONS.map((o) => {
                        const active = o.key === current;
                        return (
                            <TouchableOpacity
                                key={o.key}
                                activeOpacity={0.7}
                                onPress={() => choose(o.key)}
                                accessibilityRole="button"
                                accessibilityState={{ selected: active }}
                                style={{
                                    flexDirection: 'row', alignItems: 'center', minHeight: 60, borderRadius: 10,
                                    // Panel padding + this inset = the field's inset, so the icons line up.
                                    paddingHorizontal: field.paddingHorizontal - 6, paddingVertical: 10,
                                    backgroundColor: active ? 'rgba(237,42,145,0.15)' : 'transparent',
                                }}
                            >
                                <View style={{ width: 24, alignItems: 'center' }}>
                                    <Ionicons name={o.icon} size={20} color={active ? '#ED2A91' : '#9aa0ae'} />
                                </View>
                                <View style={{ flex: 1, marginLeft: 12 }}>
                                    <Text style={{ color: active ? '#ED2A91' : '#fff', fontSize: 15, lineHeight: 22, fontFamily: 'Poppins_500Medium' }}>{o.label}</Text>
                                    <Text style={{ color: 'rgba(255,255,255,0.55)', fontSize: 12, lineHeight: 18, fontFamily: 'Poppins_400Regular' }}>{o.hint}</Text>
                                </View>
                                {o.soon && (
                                    <Text style={{ marginLeft: 8, color: '#E8C88F', fontSize: 11, fontFamily: 'Poppins_500Medium' }}>Coming soon</Text>
                                )}
                                <View style={{ width: 24, marginLeft: 8, alignItems: 'center' }}>
                                    {active && <Ionicons name="checkmark" size={20} color="#ED2A91" />}
                                </View>
                            </TouchableOpacity>
                        );
                    })}
                </View>
            )}
        </View>
    );
}

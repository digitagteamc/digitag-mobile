import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';
import type { MatchItem } from '../../services/userService';
import { fonts } from '../../theme/colors';

export type MatchAction = 'open' | 'invite' | 'dismiss';

const ROLE_LABEL: Record<string, string> = { CREATOR: 'Creator', FREELANCER: 'Freelancer', BRAND: 'Brand', AGENCY: 'Agency' };

function Avatar({ uri, name, size }: { uri?: string | null; name?: string | null; size: number }) {
    if (uri) return <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: '#222' }} />;
    return (
        <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: 'rgba(240,44,140,0.18)', alignItems: 'center', justifyContent: 'center' }}>
            <Text allowFontScaling={false} style={{ color: '#F7A8CF', fontFamily: fonts.bold, fontSize: size * 0.38 }}>
                {(name || '?').slice(0, 2).toUpperCase()}
            </Text>
        </View>
    );
}

/**
 * One Smart Match: a campaign (for Creators / Freelancers) or a person (for
 * everyone), with the "why this match" reasons and one main action.
 * `state`: 'invited' after a Brand's invite went through, 'busy' while it's sending.
 */
export default function MatchCard({
    item,
    width,
    accent = '#F02C8C',
    state,
    onAction,
}: {
    item: MatchItem;
    width: number;
    accent?: string;
    state?: 'busy' | 'invited';
    onAction: (a: MatchAction) => void;
}) {
    const isCampaign = item.kind === 'CAMPAIGN';
    const c = item.campaign;
    const p = item.person;

    const avatarUri = isCampaign ? c?.owner.profilePicture : p?.profilePicture;
    const name = isCampaign ? c?.owner.name || 'A brand' : p?.name || ROLE_LABEL[p?.role || ''] || 'Someone';
    const sub = isCampaign
        ? `${ROLE_LABEL[c?.owner.role || ''] || 'Brand'} campaign`
        : [ROLE_LABEL[p?.role || ''], p?.categoryNames?.[0]].filter(Boolean).join(' · ');
    const headline = isCampaign
        ? c?.title || c?.category || c?.description || 'Campaign'
        : item.forCampaign
            ? `Fits "${item.forCampaign.title}"`
            : p?.location?.split(',')[0] || '';

    const cta = isCampaign
        ? 'View & apply'
        : item.forCampaign
            ? state === 'invited' ? 'Invited' : 'Invite to campaign'
            : 'View profile';
    const ctaAction: MatchAction = !isCampaign && item.forCampaign && state !== 'invited' ? 'invite' : 'open';

    return (
        <Pressable
            onPress={() => onAction('open')}
            style={{
                width,
                borderRadius: 18,
                padding: 14,
                backgroundColor: 'rgba(255,255,255,0.06)',
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.10)',
            }}
        >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Avatar uri={avatarUri} name={name} size={40} />
                <View style={{ flex: 1 }}>
                    <Text allowFontScaling={false} numberOfLines={1} style={{ color: '#fff', fontFamily: fonts.medium, fontSize: 14 }}>{name}</Text>
                    {!!sub && <Text allowFontScaling={false} numberOfLines={1} style={{ color: '#9A9AAA', fontFamily: fonts.regular, fontSize: 11.5 }}>{sub}</Text>}
                </View>
                <Pressable onPress={() => onAction('dismiss')} hitSlop={10} accessibilityLabel="Not interested">
                    <Ionicons name="close" size={18} color="#7A7A8A" />
                </Pressable>
            </View>

            {!!headline && (
                <Text allowFontScaling={false} numberOfLines={2} style={{ color: '#EDEDF3', fontFamily: fonts.regular, fontSize: 13, marginTop: 10, minHeight: 36 }}>
                    {headline}
                </Text>
            )}

            {/* Why this match */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8, height: 50, overflow: 'hidden' }}>
                {item.reasons.slice(0, 4).map((r) => (
                    <View key={r} style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.08)' }}>
                        <Text allowFontScaling={false} numberOfLines={1} style={{ color: '#D6D6E0', fontFamily: fonts.regular, fontSize: 11 }}>{r}</Text>
                    </View>
                ))}
            </View>

            <Pressable
                onPress={() => onAction(ctaAction)}
                disabled={state === 'busy' || (state === 'invited' && !isCampaign)}
                style={{
                    marginTop: 10,
                    height: 36,
                    borderRadius: 99,
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'row',
                    gap: 6,
                    backgroundColor: state === 'invited' ? 'rgba(52,211,153,0.15)' : accent,
                }}
            >
                {state === 'busy' ? (
                    <ActivityIndicator size="small" color="#fff" />
                ) : (
                    <>
                        {state === 'invited' && <Ionicons name="checkmark" size={15} color="#34D399" />}
                        <Text allowFontScaling={false} style={{ color: state === 'invited' ? '#34D399' : '#fff', fontFamily: fonts.medium, fontSize: 13 }}>{cta}</Text>
                    </>
                )}
            </Pressable>
        </Pressable>
    );
}

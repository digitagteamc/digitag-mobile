import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { fonts } from '../../theme/colors';
import MatchCard from './MatchCard';
import { useSmartMatches } from './useSmartMatches';

/** Height of the strip in home-page design units (the page shifts down by this). */
export const MATCH_STRIP_HEIGHT = 340;
const CARD_W = 256;

/**
 * Home "Today's matches": a horizontal row of the user's best matches, drawn
 * in the 440pt home canvas right under the hero. Reports whether it has
 * anything to show (onVisible) so the page can make room for it.
 */
export default function SmartMatchStrip({
    token,
    enabled,
    isCompany,
    accent,
    gigRole = null,
    onVisible,
}: {
    token: string | null | undefined;
    enabled: boolean;
    isCompany: boolean;
    accent: string;
    /** Creators get a "Post a gig" card, Freelancers a "Gigs for you" card. */
    gigRole?: 'CREATOR' | 'FREELANCER' | null;
    onVisible: (visible: boolean) => void;
}) {
    const router = useRouter();
    const { items, hasCampaigns, loaded, states, onAction } = useSmartMatches(token, 8, enabled);
    const showCampaignPrompt = isCompany && hasCampaigns === false;
    const visible = enabled && loaded && (items.length > 0 || showCampaignPrompt || !!gigRole);

    useEffect(() => {
        onVisible(visible);
    }, [visible, onVisible]);

    if (!visible) return null;

    return (
        <View style={{ height: MATCH_STRIP_HEIGHT, width: 440, paddingTop: 22, backgroundColor: '#07090f' }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 20, marginBottom: 14 }}>
                <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Ionicons name="sparkles" size={18} color={accent} />
                        <Text allowFontScaling={false} style={{ color: '#fff', fontFamily: fonts.bold, fontSize: 22 }}>Today's matches</Text>
                    </View>
                    <Text allowFontScaling={false} style={{ color: '#9A9AAA', fontFamily: fonts.regular, fontSize: 12.5, marginTop: 2 }}>
                        {isCompany ? 'People who fit your campaigns, picked daily' : 'Picked for you from your profile, updated daily'}
                    </Text>
                </View>
                {items.length > 0 && (
                    <Pressable onPress={() => router.push('/matches' as any)} hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Text allowFontScaling={false} style={{ color: accent, fontFamily: fonts.medium, fontSize: 13 }}>See all</Text>
                        <Ionicons name="chevron-forward" size={15} color={accent} />
                    </Pressable>
                )}
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
                {showCampaignPrompt && (
                    <Pressable
                        onPress={() => router.push('/Brand-Create-Campaign' as any)}
                        style={{
                            width: CARD_W,
                            borderRadius: 18,
                            padding: 16,
                            justifyContent: 'center',
                            borderWidth: 1,
                            borderStyle: 'dashed',
                            borderColor: accent,
                            backgroundColor: 'rgba(255,255,255,0.03)',
                        }}
                    >
                        <Ionicons name="megaphone-outline" size={26} color={accent} />
                        <Text allowFontScaling={false} style={{ color: '#fff', fontFamily: fonts.medium, fontSize: 15, marginTop: 10 }}>
                            Post a campaign
                        </Text>
                        <Text allowFontScaling={false} style={{ color: '#A0A0AE', fontFamily: fonts.regular, fontSize: 12.5, marginTop: 4 }}>
                            Tell us what you need and we'll match creators to it every day, with a one-tap invite.
                        </Text>
                    </Pressable>
                )}
                {!!gigRole && (
                    <Pressable
                        onPress={() => router.push((gigRole === 'CREATOR' ? '/gig-create' : '/gigs') as any)}
                        style={{
                            width: items.length ? 180 : CARD_W,
                            borderRadius: 18,
                            padding: 16,
                            justifyContent: 'center',
                            borderWidth: 1,
                            borderStyle: 'dashed',
                            borderColor: accent,
                            backgroundColor: 'rgba(255,255,255,0.03)',
                        }}
                    >
                        <Ionicons name="briefcase-outline" size={26} color={accent} />
                        <Text allowFontScaling={false} style={{ color: '#fff', fontFamily: fonts.medium, fontSize: 15, marginTop: 10 }}>
                            {gigRole === 'CREATOR' ? 'Post a gig' : 'Gigs for you'}
                        </Text>
                        <Text allowFontScaling={false} style={{ color: '#A0A0AE', fontFamily: fonts.regular, fontSize: 12.5, marginTop: 4 }}>
                            {gigRole === 'CREATOR'
                                ? 'Need a reel editor or designer? Post a task with your price and get quotes.'
                                : 'Paid tasks from creators: editing, design, shoots. Apply with your quote.'}
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
                            <Text allowFontScaling={false} style={{ color: accent, fontFamily: fonts.medium, fontSize: 13 }}>
                                {gigRole === 'CREATOR' ? 'Post now' : 'Browse gigs'}
                            </Text>
                            <Ionicons name="chevron-forward" size={14} color={accent} />
                        </View>
                    </Pressable>
                )}
                {items.map((item) => (
                    <MatchCard key={item.id} item={item} width={CARD_W} accent={accent} state={states[item.id]} onAction={(a) => onAction(item, a)} />
                ))}
            </ScrollView>
        </View>
    );
}

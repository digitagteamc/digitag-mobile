import { agencyCampaignChat, blockAgencyContact } from '../services/roles';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
    Alert, FlatList, NativeScrollEvent, NativeSyntheticEvent, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View,
} from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useAuth } from '../context/AuthContext';
import { getOpenRequirements, openConversationWith, sendCollaboration } from '../services/userService';
import { fonts } from '../theme/colors';
import BrandPostCard, { SECTION_BG } from './BrandPostCard';
import { BRAND_COLLAB_SVGS } from './brandCollabSvgs';

/**
 * Sends a Creator/Freelancer's "I'm Interested" on a brand post and opens the
 * chat once the brand has accepted. Shared by the Home strip and the full
 * Brand Posts screen so both keep each card's interest status in sync.
 */
export function useBrandPostActions(setItems: React.Dispatch<React.SetStateAction<any[]>>) {
    const { token } = useAuth();
    const router = useRouter();
    const [busyId, setBusyId] = useState<string | null>(null);

    const sendInterest = async (requirement: any) => {
        if (blockAgencyContact()) return; // Agencies go through TeamC
        if (!token || busyId) return;
        setBusyId(requirement.id);
        const res = await sendCollaboration(token, {
            receiverId: requirement.brandUser?.id,
            requirementId: requirement.id,
        });
        setBusyId(null);
        if (res.success) {
            setItems((prev) => prev.map((r) => (r.id === requirement.id ? { ...r, myInterestStatus: 'PENDING' } : r)));
        } else {
            Alert.alert('Could not send', res.error || 'Please try again.');
        }
    };

    const openChat = async (requirement: any) => {
        if (blockAgencyContact()) return; // Agencies go through TeamC
        if (agencyCampaignChat(requirement?.brandUser)) return;
        if (!token || !requirement.brandUser?.id) return;
        const res = await openConversationWith(token, requirement.brandUser.id);
        if (res.success && res.data?.id) router.push({ pathname: '/chat/[id]', params: { id: res.data.id } } as any);
    };

    return { busyId, sendInterest, openChat };
}

/**
 * "Brand Collabs" (Figma 13730:5368) — Creator/Freelancer-facing counterpart to the brand's
 * requirement composer. Only ever mounted from index.tsx, which itself only
 * renders for CREATOR/FREELANCER (BRAND dispatches to BrandHome earlier) —
 * the backend already limits the list to posts open to the viewer's role
 * (freelancers only see posts the brand ticked "Freelancers can also see").
 * Hidden entirely when there are no open posts, rather than showing a
 * permanent empty state on every Home screen.
 */
export default function OpportunitiesSection() {
    const { token } = useAuth();
    const router = useRouter();
    const { width: screenWidth } = useWindowDimensions();
    const [requirements, setRequirements] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [active, setActive] = useState(0);
    const { busyId, openChat } = useBrandPostActions(setRequirements);
    const openApply = (item: any) => router.push({ pathname: '/apply-collab', params: { id: item.id } } as any);

    const load = useCallback(async () => {
        if (!token) { setLoading(false); return; }
        const res = await getOpenRequirements(token);
        if (res.success) setRequirements(res.data);
        setLoading(false);
    }, [token]);

    useFocusEffect(useCallback(() => { load(); }, [load]));

    if (loading || requirements.length === 0) return null;

    // Home shows the newest few as a carousel; "View all" has the rest.
    const shown = requirements.slice(0, MAX_ON_HOME);

    // Ticket is 368 wide in the design; on narrower phones it shrinks so the
    // next ticket still peeks in from the right.
    const sectionWidth = screenWidth - SECTION_MARGIN * 2;
    const cardWidth = Math.min(368, sectionWidth - EDGE - PEEK);

    const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
        const i = Math.round(e.nativeEvent.contentOffset.x / (cardWidth + GAP));
        setActive(Math.max(0, Math.min(shown.length - 1, i)));
    };

    return (
        <View style={styles.section}>
            <View pointerEvents="none" style={styles.glow}>
                <SvgXml xml={BRAND_COLLAB_SVGS.glow} width={460} height={380} />
            </View>

            <View style={styles.headerRow}>
                <View style={{ flex: 1 }}>
                    <Text style={styles.title}>Brand Collabs</Text>
                    <Text style={styles.subtitle}>Get paid to create content for brands</Text>
                </View>
                <TouchableOpacity onPress={() => router.push('/brand-posts' as any)} style={styles.viewAll} activeOpacity={0.7}>
                    <Text style={styles.viewAllText}>View all</Text>
                    <SvgXml xml={BRAND_COLLAB_SVGS.arrow} width={12} height={12} />
                </TouchableOpacity>
            </View>

            <FlatList
                horizontal
                showsHorizontalScrollIndicator={false}
                data={shown}
                keyExtractor={(item) => item.id}
                style={{ marginTop: 26 }}
                contentContainerStyle={{ paddingHorizontal: EDGE, gap: GAP }}
                snapToInterval={cardWidth + GAP}
                decelerationRate="fast"
                onScroll={onScroll}
                scrollEventThrottle={32}
                renderItem={({ item }) => (
                    <BrandPostCard
                        item={item}
                        width={cardWidth}
                        busy={busyId === item.id}
                        onInterested={() => openApply(item)}
                        onOpenChat={() => openChat(item)}
                    />
                )}
            />

            {shown.length > 1 && (
                <View style={styles.dots}>
                    {shown.map((r, i) => (
                        <View key={r.id} style={[styles.dot, i === active && styles.dotActive]} />
                    ))}
                </View>
            )}
        </View>
    );
}

const SECTION_MARGIN = 10;
const EDGE = 15;
const GAP = 12;
const PEEK = 32;
const MAX_ON_HOME = 6;

const styles = StyleSheet.create({
    section: {
        marginHorizontal: SECTION_MARGIN,
        marginTop: 24,
        paddingBottom: 20,
        backgroundColor: SECTION_BG,
        borderWidth: 1,
        borderColor: 'rgba(26,140,255,0.6)',
        borderRadius: 28,
        overflow: 'hidden',
    },
    // Blurred blue ellipse bleeding in from the top-right corner.
    glow: { position: 'absolute', top: -181, right: -169, width: 460, height: 380 },
    headerRow: { flexDirection: 'row', alignItems: 'flex-start', paddingLeft: EDGE, paddingRight: 16, paddingTop: 20 },
    title: { color: '#fff', fontSize: 20, lineHeight: 26, fontFamily: fonts.semibold },
    subtitle: { color: '#A9B8DA', fontSize: 12, lineHeight: 16, fontFamily: fonts.regular, marginTop: 2 },
    viewAll: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 7,
        height: 30,
        paddingLeft: 13,
        paddingRight: 10,
        marginTop: 2,
        borderRadius: 15,
        borderWidth: 1,
        borderColor: '#3B4E8C',
        backgroundColor: '#121C42',
    },
    viewAllText: { color: '#fff', fontSize: 12, fontFamily: 'Poppins_500Medium' },
    dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 14 },
    dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.3)' },
    dotActive: { width: 18, backgroundColor: '#fff' },
});

import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { fonts } from '../theme/colors';
import { formatBudget, pickBySeed, postedAgo } from './BrandPostCard';
import { PAID_COLLAB_LOGO_SVGS, PAID_COLLAB_SVGS } from './paidCollabSvgs';
import { closesIn } from './campaign/deadline';
import { RatingPill } from './reviews/ProfileReviews';

// Figma "Paid Collabs – View All" (13428:32265) — Collab Card tokens.
const MEDIUM = 'Poppins_500Medium';
const MATCH_TRACK = 150;

/** Button label once the creator has already responded (Collaboration status). */
const STATUS_LABEL: Record<string, string> = {
    PENDING: 'Applied',
    ACCEPTED: 'Open Chat',
    COMPLETED: 'Completed',
    DECLINED: 'Not selected',
};

type Props = {
    item: any;
    busy: boolean;
    /** Top result under "Best match" — blue border + green badge. */
    highlighted?: boolean;
    /** Opens Apply to Collab. */
    onApply: () => void;
    onOpenChat?: () => void;
};

/** One brand post in the Paid Collabs list (Creator/Freelancer "View all"). */
export default function CollabListCard({ item, busy, highlighted, onApply, onOpenChat }: Props) {
    const brandName: string = item.brandUser?.brandProfile?.name || (item?.brandUser?.role === 'AGENCY' ? 'Agency' : 'Brand');
    const brandAvatar = item.brandUser?.brandProfile?.profilePicture;
    const subtitle = item.brandUser?.brandProfile?.industry || item.category;
    const amount = formatBudget(item.budget);
    const posted = postedAgo(item.createdAt);
    const spotsLeft: number | null = typeof item.spotsLeft === 'number' ? item.spotsLeft : null;
    const match: number | null = typeof item.matchScore === 'number' ? item.matchScore : null;
    const closing = closesIn(item.applyBy);

    const status: string | null = item.myInterestStatus || null;
    // A cancelled request can be sent again; anything else is settled.
    const canSend = !status || status === 'CANCELLED';
    const canChat = status === 'ACCEPTED' && !!onOpenChat;

    return (
        <TouchableOpacity activeOpacity={0.9} onPress={onApply}>
        <LinearGradient
            colors={['#121A3D', '#0B1028']}
            style={[styles.card, highlighted ? styles.cardHighlighted : null]}
        >
            {highlighted && (
                <View style={styles.badge}>
                    <Text style={styles.badgeText}>★ Best match</Text>
                </View>
            )}

            {/* Brand + payout */}
            <View style={styles.topRow}>
                {brandAvatar ? (
                    <Image source={{ uri: brandAvatar }} style={styles.logo} />
                ) : (
                    <View style={styles.logo}>
                        <SvgXml xml={pickBySeed(item.brandUser?.id || brandName, PAID_COLLAB_LOGO_SVGS)} width={40} height={40} />
                        <Text style={styles.logoInitial}>{brandName.trim().charAt(0).toUpperCase()}</Text>
                    </View>
                )}
                <View style={{ flex: 1 }}>
                    <View style={styles.nameRow}>
                        <Text style={styles.brandName} numberOfLines={1}>{brandName}</Text>
                        <SvgXml xml={PAID_COLLAB_SVGS.verified} width={14} height={14} />
                        {item?.brandUser?.role === 'AGENCY' && (
                            <View style={{ marginLeft: 6, paddingHorizontal: 6, height: 18, borderRadius: 9, justifyContent: 'center', backgroundColor: 'rgba(232,176,74,0.18)' }}>
                                <Text style={{ color: '#E8B04A', fontSize: 10, fontFamily: 'Poppins_600SemiBold' }}>AGENCY</Text>
                            </View>
                        )}
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        {!!subtitle && <Text style={[styles.subtitle, { flexShrink: 1 }]} numberOfLines={1}>{subtitle}</Text>}
                        <RatingPill summary={item.brandRating} size={11} />
                    </View>
                </View>
                {!!amount && (
                    <View style={[styles.payout, highlighted && { marginTop: 13.6, marginBottom: -13.6 }]}>
                        <Text style={styles.amount} numberOfLines={1}>{amount}</Text>
                        <Text style={styles.perCreator}>per creator</Text>
                    </View>
                )}
            </View>

            <Text style={styles.title} numberOfLines={1}>{item.title || item.message || 'Brand collaboration'}</Text>

            {/* Info chips */}
            <View style={styles.chips}>
                {!!item.invited && canSend && (
                    <View style={[styles.chip, { backgroundColor: 'rgba(34,197,94,0.15)' }]}>
                        <Text style={[styles.chipText, { color: '#22C55E' }]}>✉ You&apos;re invited</Text>
                    </View>
                )}
                {!!closing && (
                    <View style={styles.chip}>
                        <Text style={[styles.chipText, { color: closing.urgent ? '#FF5A5F' : '#C9CCE0' }]}>{closing.label}</Text>
                    </View>
                )}
                {!!item.deliverables && (
                    <View style={[styles.chip, { flexShrink: 1 }]}>
                        <Text style={styles.chipText} numberOfLines={1}>{item.deliverables}</Text>
                    </View>
                )}
                {spotsLeft !== null && (
                    <View style={styles.chip}>
                        <Text style={[styles.chipText, { color: '#FFB13B' }]}>
                            {spotsLeft > 0 ? `${spotsLeft} ${spotsLeft === 1 ? 'spot' : 'spots'} left` : 'All spots filled'}
                        </Text>
                    </View>
                )}
                {!!posted && (
                    <View style={styles.chip}>
                        <Text style={styles.chipText}>{posted}</Text>
                    </View>
                )}
            </View>

            {/* Match + action */}
            <View style={styles.bottomRow}>
                <View style={{ flex: 1 }}>
                    {match !== null && (
                        <>
                            <Text style={styles.matchText}>{match}% profile match</Text>
                            <View style={styles.matchTrack}>
                                <LinearGradient
                                    colors={['#1A8CFF', '#22C55E']}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 0 }}
                                    style={[styles.matchFill, { width: (MATCH_TRACK * match) / 100 }]}
                                />
                            </View>
                        </>
                    )}
                </View>

                {canSend || canChat ? (
                    <TouchableOpacity
                        onPress={canSend ? onApply : onOpenChat}
                        disabled={busy}
                        activeOpacity={0.85}
                        style={styles.applyShadow}
                    >
                        <LinearGradient colors={['#1A8CFF', '#6C47FF']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.applyBtn}>
                            {busy
                                ? <ActivityIndicator size="small" color="#fff" />
                                : <Text style={styles.applyText}>{canSend ? 'Apply Now' : STATUS_LABEL.ACCEPTED}</Text>}
                        </LinearGradient>
                    </TouchableOpacity>
                ) : (
                    <View style={[styles.applyBtn, styles.applyBtnDone]}>
                        <Text style={[styles.applyText, { fontSize: 12 }]} numberOfLines={1} adjustsFontSizeToFit>
                            {STATUS_LABEL[status || ''] || 'Applied'}
                        </Text>
                    </View>
                )}
            </View>
        </LinearGradient>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: {
        height: 176,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        paddingHorizontal: 15,
        paddingTop: 14,
        overflow: 'hidden',
    },
    cardHighlighted: { borderWidth: 1.4, borderColor: '#1A8CFF', paddingHorizontal: 14.6, paddingTop: 13.6 },
    badge: {
        position: 'absolute',
        top: 0,
        right: 0,
        height: 22,
        paddingHorizontal: 10,
        justifyContent: 'center',
        backgroundColor: '#22C55E',
        borderBottomLeftRadius: 12,
    },
    badgeText: { color: '#0B1533', fontSize: 10, lineHeight: 16, fontFamily: fonts.semibold },

    topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
    logo: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    logoInitial: { position: 'absolute', color: '#fff', fontSize: 17, fontFamily: fonts.semibold },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    brandName: { color: '#fff', fontSize: 14, lineHeight: 20, fontFamily: fonts.semibold, flexShrink: 1 },
    subtitle: { color: '#A9B8DA', fontSize: 11, lineHeight: 16, fontFamily: fonts.regular, marginTop: 1 },
    payout: { alignItems: 'flex-end' },
    amount: { color: '#22C55E', fontSize: 15, lineHeight: 20, fontFamily: fonts.bold },
    perCreator: { color: '#A9B8DA', fontSize: 10, lineHeight: 14, fontFamily: fonts.regular, marginTop: 1 },

    title: { color: '#fff', fontSize: 14, lineHeight: 20, fontFamily: MEDIUM, marginTop: 12 },

    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
    chip: { height: 24, borderRadius: 12, paddingHorizontal: 9, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)' },
    chipText: { color: '#C9D6F2', fontSize: 10.5, lineHeight: 16, fontFamily: MEDIUM },

    bottomRow: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 8 },
    matchText: { color: '#A9B8DA', fontSize: 10.5, lineHeight: 14, fontFamily: fonts.regular },
    matchTrack: { width: MATCH_TRACK, height: 5, borderRadius: 3, marginTop: 6, marginBottom: 3, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' },
    matchFill: { height: 5, borderRadius: 3 },

    applyShadow: {
        borderRadius: 18,
        shadowColor: '#1A8CFF',
        shadowOpacity: 0.3,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 4 },
        elevation: 4,
    },
    applyBtn: { width: 110, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
    applyText: { color: '#fff', fontSize: 13, lineHeight: 20, fontFamily: fonts.semibold },
    applyBtnDone: { backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
});

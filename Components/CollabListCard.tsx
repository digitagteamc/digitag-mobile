import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import { SvgXml } from 'react-native-svg';
import { fonts } from '../theme/colors';
import { formatBudget, pickBySeed, postedAgo } from './BrandPostCard';
import { closesIn } from './campaign/deadline';
import { PAID_COLLAB_LOGO_SVGS, PAID_COLLAB_SVGS } from './paidCollabSvgs';

/** Button label once the creator has already responded (Collaboration status). */
const STATUS_LABEL: Record<string, string> = {
    PENDING: 'Applied',
    ACCEPTED: 'Open Chat',
    COMPLETED: 'Completed',
    DECLINED: 'Not selected',
};

const GOLD = '#E8B04A';

type Props = {
    item: any;
    busy: boolean;
    /** Top result under "Best match" — blue ring + badge. */
    highlighted?: boolean;
    /** Opens Apply to Collab. */
    onApply: () => void;
    onOpenChat?: () => void;
};

/**
 * One brand / agency campaign in Paid Collabs and the Explore "Brands" tab.
 * Grows with its content (no fixed height): optional cover photo, who's hiring,
 * the title, a payout + deadline strip, deliverable tags, then match + Apply.
 */
export default function CollabListCard({ item, busy, highlighted, onApply, onOpenChat }: Props) {
    const isAgency = item.brandUser?.role === 'AGENCY';
    const brandName: string = item.brandUser?.brandProfile?.name || (isAgency ? 'Agency' : 'Brand');
    const brandAvatar = item.brandUser?.brandProfile?.profilePicture;
    const industry = item.brandUser?.brandProfile?.industry || item.category;
    const amount = formatBudget(item.budget);
    const cover: string | null = Array.isArray(item.imageUrls) && item.imageUrls.length ? item.imageUrls[0] : null;
    const spotsLeft: number | null = typeof item.spotsLeft === 'number' ? item.spotsLeft : null;
    const match: number | null = typeof item.matchScore === 'number' ? item.matchScore : null;
    const closing = closesIn(item.applyBy);
    const rating = item.brandRating?.count && item.brandRating.average != null ? item.brandRating : null;
    const deliverables: string[] = String(item.deliverables || '').split(/\s*\+\s*/).map((s: string) => s.trim()).filter(Boolean);

    const status: string | null = item.myInterestStatus || null;
    // A cancelled request can be sent again; anything else is settled.
    const canSend = !status || status === 'CANCELLED';
    const canChat = status === 'ACCEPTED' && !!onOpenChat;
    const invited = !!item.invited && canSend;

    return (
        <TouchableOpacity activeOpacity={0.92} onPress={onApply} style={[styles.card, highlighted && styles.cardHighlighted]}>
            {/* Cover photo (campaign images) */}
            {cover ? (
                <View style={styles.coverWrap}>
                    <Image source={{ uri: cover }} style={styles.cover} resizeMode="cover" />
                    <LinearGradient colors={['transparent', 'rgba(11,16,40,0.95)']} style={styles.coverFade} />
                    {item.imageUrls.length > 1 && (
                        <View style={styles.photoCount}>
                            <Ionicons name="images-outline" size={11} color="#fff" />
                            <Text style={styles.photoCountText}>{item.imageUrls.length}</Text>
                        </View>
                    )}
                </View>
            ) : null}

            <View style={styles.body}>
                {/* Ribbons */}
                {(highlighted || invited) && (
                    <View style={styles.ribbonRow}>
                        {highlighted && (
                            <View style={[styles.ribbon, { backgroundColor: 'rgba(34,197,94,0.16)' }]}>
                                <Ionicons name="sparkles" size={11} color="#22C55E" />
                                <Text style={[styles.ribbonText, { color: '#22C55E' }]}>Best match</Text>
                            </View>
                        )}
                        {invited && (
                            <View style={[styles.ribbon, { backgroundColor: 'rgba(26,140,255,0.16)' }]}>
                                <Ionicons name="mail-open-outline" size={11} color="#5AB0FF" />
                                <Text style={[styles.ribbonText, { color: '#5AB0FF' }]}>You&apos;re invited</Text>
                            </View>
                        )}
                    </View>
                )}

                {/* Who's hiring */}
                <View style={styles.whoRow}>
                    {brandAvatar ? (
                        <Image source={{ uri: brandAvatar }} style={styles.logo} />
                    ) : (
                        <View style={styles.logo}>
                            <SvgXml xml={pickBySeed(item.brandUser?.id || brandName, PAID_COLLAB_LOGO_SVGS)} width={40} height={40} />
                            <Text style={styles.logoInitial}>{brandName.trim().charAt(0).toUpperCase()}</Text>
                        </View>
                    )}
                    <View style={{ flex: 1, minWidth: 0 }}>
                        <View style={styles.nameRow}>
                            <Text style={styles.brandName} numberOfLines={1}>{brandName}</Text>
                            <SvgXml xml={PAID_COLLAB_SVGS.verified} width={14} height={14} />
                            {isAgency && (
                                <View style={styles.agencyTag}><Text style={styles.agencyTagText}>AGENCY</Text></View>
                            )}
                        </View>
                        <View style={styles.metaRow}>
                            {!!industry && <Text style={styles.meta} numberOfLines={1}>{industry}</Text>}
                            {!!rating && (
                                <View style={styles.ratingRow}>
                                    {!!industry && <Text style={styles.metaDot}>·</Text>}
                                    <Ionicons name="star" size={11} color="#FFB800" />
                                    <Text style={styles.ratingText}>{Number(rating.average).toFixed(1)}</Text>
                                    <Text style={styles.meta}>({rating.count})</Text>
                                </View>
                            )}
                        </View>
                    </View>
                </View>

                {/* What it is */}
                <Text style={styles.title} numberOfLines={2}>{item.title || item.message || 'Brand collaboration'}</Text>

                {/* Payout + timing */}
                <View style={styles.payStrip}>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.payLabel}>You earn</Text>
                        <Text style={styles.payAmount} numberOfLines={1}>
                            {amount || 'Discussed in chat'}
                            {!!amount && <Text style={styles.payPer}>  per creator</Text>}
                        </Text>
                    </View>
                    <View style={styles.payRight}>
                        {closing ? (
                            <View style={styles.timeRow}>
                                <Ionicons name="time-outline" size={12} color={closing.urgent ? '#FF6B70' : '#A9B8DA'} />
                                <Text style={[styles.timeText, closing.urgent && { color: '#FF6B70' }]}>{closing.label}</Text>
                            </View>
                        ) : (
                            <Text style={styles.timeText}>{postedAgo(item.createdAt) || ''}</Text>
                        )}
                        {spotsLeft !== null && (
                            <Text style={[styles.spots, spotsLeft === 0 && { color: '#A9B8DA' }]}>
                                {spotsLeft > 0 ? `${spotsLeft} ${spotsLeft === 1 ? 'spot' : 'spots'} left` : 'All spots filled'}
                            </Text>
                        )}
                    </View>
                </View>

                {/* Deliverables */}
                {deliverables.length > 0 && (
                    <View style={styles.tags}>
                        {deliverables.map((d) => (
                            <View key={d} style={styles.tag}><Text style={styles.tagText}>{d}</Text></View>
                        ))}
                    </View>
                )}

                {/* Match + action */}
                <View style={styles.footer}>
                    <View style={{ flex: 1, paddingRight: 12 }}>
                        {match !== null && (
                            <>
                                <Text style={styles.matchText}><Text style={styles.matchStrong}>{match}%</Text> profile match</Text>
                                <View style={styles.matchTrack}>
                                    <LinearGradient
                                        colors={match >= 75 ? ['#22C55E', '#4ADE80'] : ['#1A8CFF', '#6C47FF']}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 0 }}
                                        style={[styles.matchFill, { width: `${Math.max(match, 4)}%` }]}
                                    />
                                </View>
                            </>
                        )}
                    </View>

                    {canSend || canChat ? (
                        <TouchableOpacity onPress={canSend ? onApply : onOpenChat} disabled={busy} activeOpacity={0.85} style={styles.applyShadow}>
                            <LinearGradient colors={isAgency ? ['#F2C46B', '#D9932A'] : ['#1A8CFF', '#6C47FF']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.applyBtn}>
                                {busy
                                    ? <ActivityIndicator size="small" color="#fff" />
                                    : <Text style={[styles.applyText, isAgency && { color: '#1A1206' }]}>{canSend ? 'Apply now' : STATUS_LABEL.ACCEPTED}</Text>}
                            </LinearGradient>
                        </TouchableOpacity>
                    ) : (
                        <View style={[styles.applyBtn, styles.applyBtnDone]}>
                            <Ionicons
                                name={status === 'DECLINED' ? 'close-circle-outline' : 'checkmark-circle-outline'}
                                size={14}
                                color={status === 'DECLINED' ? '#A9B8DA' : '#22C55E'}
                            />
                            <Text style={[styles.applyText, { fontSize: 12.5, color: '#D6E0F5' }]} numberOfLines={1}>
                                {STATUS_LABEL[status || ''] || 'Applied'}
                            </Text>
                        </View>
                    )}
                </View>
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: {
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.09)',
        backgroundColor: '#0E1533',
        overflow: 'hidden',
    },
    cardHighlighted: { borderColor: 'rgba(26,140,255,0.7)' },

    coverWrap: { height: 132, backgroundColor: '#141A33' },
    cover: { width: '100%', height: '100%' },
    coverFade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 56 },
    photoCount: {
        position: 'absolute', top: 10, right: 10, flexDirection: 'row', alignItems: 'center', gap: 4,
        height: 22, paddingHorizontal: 8, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.55)',
    },
    photoCountText: { color: '#fff', fontSize: 11, fontFamily: fonts.semibold },

    body: { padding: 14 },

    ribbonRow: { flexDirection: 'row', gap: 6, marginBottom: 10 },
    ribbon: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 22, paddingHorizontal: 8, borderRadius: 11 },
    ribbonText: { fontSize: 11, fontFamily: fonts.semibold },

    whoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    logo: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: '#1B2452' },
    logoInitial: { position: 'absolute', color: '#fff', fontSize: 17, fontFamily: fonts.semibold },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    brandName: { color: '#fff', fontSize: 14.5, lineHeight: 20, fontFamily: fonts.semibold, flexShrink: 1 },
    agencyTag: { marginLeft: 2, paddingHorizontal: 6, height: 17, borderRadius: 9, justifyContent: 'center', backgroundColor: 'rgba(232,176,74,0.18)' },
    agencyTagText: { color: GOLD, fontSize: 9.5, fontFamily: fonts.bold, letterSpacing: 0.4 },
    metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 1 },
    meta: { color: '#8E9CC2', fontSize: 11.5, lineHeight: 16, fontFamily: fonts.regular, flexShrink: 1 },
    metaDot: { color: '#5F6B8F', marginHorizontal: 5 },
    ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
    ratingText: { color: '#fff', fontSize: 11.5, fontFamily: fonts.semibold },

    title: { color: '#fff', fontSize: 16, lineHeight: 22, fontFamily: fonts.semibold, marginTop: 12 },

    payStrip: {
        flexDirection: 'row', alignItems: 'center', marginTop: 12, paddingVertical: 10, paddingHorizontal: 12,
        borderRadius: 14, backgroundColor: 'rgba(34,197,94,0.07)', borderWidth: 1, borderColor: 'rgba(34,197,94,0.18)',
    },
    payLabel: { color: '#8E9CC2', fontSize: 10.5, fontFamily: fonts.regular },
    payAmount: { color: '#22C55E', fontSize: 17, lineHeight: 23, fontFamily: fonts.bold, marginTop: 1 },
    payPer: { color: '#8E9CC2', fontSize: 11, fontFamily: fonts.regular },
    payRight: { alignItems: 'flex-end', gap: 3 },
    timeRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    timeText: { color: '#A9B8DA', fontSize: 11.5, fontFamily: fonts.medium },
    spots: { color: '#FFB13B', fontSize: 11.5, fontFamily: fonts.semibold },

    tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
    tag: { height: 26, borderRadius: 13, paddingHorizontal: 10, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
    tagText: { color: '#C9D6F2', fontSize: 11.5, fontFamily: fonts.medium },

    footer: { flexDirection: 'row', alignItems: 'center', marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.07)' },
    matchText: { color: '#8E9CC2', fontSize: 11.5, fontFamily: fonts.regular },
    matchStrong: { color: '#fff', fontFamily: fonts.semibold },
    matchTrack: { height: 5, borderRadius: 3, marginTop: 6, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' },
    matchFill: { height: 5, borderRadius: 3 },

    applyShadow: {
        borderRadius: 20,
        shadowColor: '#1A8CFF',
        shadowOpacity: 0.3,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 4 },
        elevation: 4,
    },
    applyBtn: { minWidth: 118, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, flexDirection: 'row', gap: 6 },
    applyText: { color: '#fff', fontSize: 14, fontFamily: fonts.semibold },
    applyBtnDone: { backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
});

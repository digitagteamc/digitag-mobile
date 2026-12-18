import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import { SvgXml } from 'react-native-svg';
import { fonts } from '../theme/colors';
import { BRAND_COLLAB_SVGS, BRAND_LOGO_SVGS } from './brandCollabSvgs';

// Figma "Section / Earn with Brands" (13730:5368) — ticket tokens.
export const SECTION_BG = '#0B1230';
const TICKET_BG = '#18224D';
const STUB_WIDTH = 116;
const TICKET_HEIGHT = 152;
const MEDIUM = 'Poppins_500Medium';

/** Label on the stub button once the creator has already responded (Collaboration status). */
const STATUS_LABEL: Record<string, string> = {
    PENDING: 'Applied',
    ACCEPTED: 'Chat',
    COMPLETED: 'Completed',
    DECLINED: 'Not selected',
};

type Props = {
    item: any;
    busy: boolean;
    /** Ticket width; omit to fill the parent (full-width lists). */
    width?: number;
    /** Colour behind the ticket — the half-circle notches are cut out in it. */
    notchColor?: string;
    /** Opens Apply to Collab (whole ticket and the Apply button). */
    onInterested: () => void;
    onOpenChat?: () => void;
};

/** "₹10,000" → 10000; "₹1,00,000" → 100000. */
const toNumber = (s: string) => Number(s.replace(/[^\d.]/g, ''));

/** 25000 → "25K", 250000 → "2.5L" (Indian units, like the budget picker). */
export function compact(n: number) {
    const trim = (v: number) => String(Number(v.toFixed(1)));
    if (n >= 10000000) return `${trim(n / 10000000)}Cr`;
    if (n >= 100000) return `${trim(n / 100000)}L`;
    if (n >= 1000) return `${trim(n / 1000)}K`;
    return String(n);
}

/** "₹10,000 - ₹25,000" → "₹10K–25K", "₹5,00,000+" → "₹5L+"; anything else is shown as-is. */
export function formatBudget(budget?: string | null) {
    if (!budget) return null;
    const parts = budget.split(/\s*[-–]\s*/).map(toNumber).filter((n) => n > 0);
    if (parts.length === 2) return `₹${compact(parts[0])}–${compact(parts[1])}`;
    if (parts.length === 1) return `₹${compact(parts[0])}${budget.trim().endsWith('+') ? '+' : ''}`;
    return budget;
}

export function postedAgo(dateStr?: string) {
    if (!dateStr) return null;
    const mins = Math.max(0, Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000));
    if (mins < 60) return mins <= 1 ? 'Posted just now' : `Posted ${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `Posted ${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 30) return `Posted ${days}d ago`;
    return `Posted ${new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;
}

/** Stable pick from a list by string seed — same brand, same fallback gradient. */
export function pickBySeed<T>(seed: string, list: T[]): T {
    let h = 0;
    for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
    return list[Math.abs(h) % list.length];
}

const logoFor = (seed: string) => pickBySeed(seed, BRAND_LOGO_SVGS);

/**
 * One brand requirement as a Creator/Freelancer sees it under "Brand Collabs",
 * drawn as a ticket: details on the left, a gradient stub with the payout and
 * "Apply" on the right. Apply sends a collaboration request on the post; the
 * brand sees it in its Campaign tab and accepting it opens chat between the two.
 */
export default function BrandPostCard({ item, busy, width, notchColor = SECTION_BG, onInterested, onOpenChat }: Props) {
    const brandName: string = item.brandUser?.brandProfile?.name || 'Brand';
    const brandAvatar = item.brandUser?.brandProfile?.profilePicture;
    const status: string | null = item.myInterestStatus || null;
    // A cancelled request can be sent again; anything else is settled.
    const canSend = !status || status === 'CANCELLED';
    const canChat = status === 'ACCEPTED' && !!onOpenChat;
    const amount = formatBudget(item.budget);
    const posted = postedAgo(item.createdAt);
    const spotsLeft: number | null = typeof item.spotsLeft === 'number' ? item.spotsLeft : null;
    const notchXml = notchColor === SECTION_BG ? BRAND_COLLAB_SVGS.notch : BRAND_COLLAB_SVGS.notch.replace('#0B1230', notchColor);

    return (
        <TouchableOpacity activeOpacity={0.9} onPress={onInterested} style={[styles.ticket, width ? { width } : null]}>
            {/* Left: brand + post details */}
            <View style={styles.body}>
                <View style={styles.brandRow}>
                    {brandAvatar ? (
                        <Image source={{ uri: brandAvatar }} style={styles.logo} />
                    ) : (
                        <View style={styles.logo}>
                            <SvgXml xml={logoFor(item.brandUser?.id || brandName)} width={40} height={40} />
                            <Text style={styles.logoInitial}>{brandName.trim().charAt(0).toUpperCase()}</Text>
                        </View>
                    )}
                    <View style={{ flex: 1 }}>
                        <View style={styles.nameRow}>
                            <Text style={styles.brandName} numberOfLines={1}>{brandName}</Text>
                            <SvgXml xml={BRAND_COLLAB_SVGS.verified} width={14} height={14} />
                        </View>
                        {!!item.category && <Text style={styles.category} numberOfLines={1}>{item.category}</Text>}
                    </View>
                </View>

                <Text style={styles.title} numberOfLines={1}>{item.title || item.message || 'Brand collaboration'}</Text>

                {!!item.deliverables && (
                    <View style={[styles.infoRow, { marginTop: 8 }]}>
                        <SvgXml xml={BRAND_COLLAB_SVGS.deliverables} width={18} height={18} />
                        <Text style={styles.infoText} numberOfLines={1}>{item.deliverables}</Text>
                    </View>
                )}
                {(!!posted || spotsLeft !== null) && (
                    <View style={[styles.infoRow, { marginTop: 7 }]}>
                        <SvgXml xml={BRAND_COLLAB_SVGS.deadline} width={18} height={18} />
                        <Text style={styles.infoText} numberOfLines={1}>
                            {posted}
                            {spotsLeft !== null && (
                                <Text style={styles.spots}>
                                    {posted ? ' · ' : ''}{spotsLeft > 0 ? `${spotsLeft} ${spotsLeft === 1 ? 'spot' : 'spots'} left` : 'All spots filled'}
                                </Text>
                            )}
                        </Text>
                    </View>
                )}
            </View>

            {/* Right: payout stub */}
            <LinearGradient colors={['#1A8CFF', '#6C47FF']} locations={[0, 0.714]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.stub}>
                {amount ? (
                    <>
                        <Text style={styles.earnLabel}>You earn</Text>
                        <Text style={styles.amount} numberOfLines={1} adjustsFontSizeToFit>{amount}</Text>
                        <Text style={styles.perCreator}>per creator</Text>
                    </>
                ) : (
                    <Text style={styles.earnLabel}>Paid collab</Text>
                )}

                {canSend ? (
                    <TouchableOpacity style={styles.applyBtn} onPress={onInterested} disabled={busy} activeOpacity={0.85}>
                        {busy ? <ActivityIndicator size="small" color="#2A3FD6" /> : <Text style={styles.applyText}>Apply</Text>}
                    </TouchableOpacity>
                ) : canChat ? (
                    <TouchableOpacity style={styles.applyBtn} onPress={onOpenChat} activeOpacity={0.85}>
                        <Text style={styles.applyText}>{STATUS_LABEL.ACCEPTED}</Text>
                    </TouchableOpacity>
                ) : (
                    <View style={[styles.applyBtn, styles.applyBtnDone]}>
                        <Text style={[styles.applyText, styles.applyTextDone]} numberOfLines={1} adjustsFontSizeToFit>
                            {STATUS_LABEL[status || ''] || 'Applied'}
                        </Text>
                    </View>
                )}
            </LinearGradient>

            {/* Perforation + notches where the stub tears off */}
            <View pointerEvents="none" style={styles.perforation}>
                <SvgXml xml={BRAND_COLLAB_SVGS.perforation} width={2} height={TICKET_HEIGHT} />
            </View>
            <View pointerEvents="none" style={[styles.notch, { top: -10 }]}>
                <SvgXml xml={notchXml} width={18} height={18} />
            </View>
            <View pointerEvents="none" style={[styles.notch, { top: TICKET_HEIGHT - 10 }]}>
                <SvgXml xml={notchXml} width={18} height={18} />
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    ticket: {
        height: TICKET_HEIGHT,
        flexDirection: 'row',
        backgroundColor: TICKET_BG,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.16)',
        borderRadius: 18,
        overflow: 'hidden',
    },
    body: { flex: 1, paddingLeft: 15, paddingRight: 11, paddingTop: 15 },
    brandRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
    logo: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    logoInitial: { position: 'absolute', color: '#fff', fontSize: 17, fontFamily: fonts.semibold },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    brandName: { color: '#fff', fontSize: 15, lineHeight: 20, fontFamily: fonts.semibold, flexShrink: 1 },
    category: { color: '#B9C6E4', fontSize: 12, lineHeight: 16, fontFamily: fonts.regular, marginTop: 1 },
    title: { color: '#fff', fontSize: 14.5, lineHeight: 20, fontFamily: fonts.semibold, marginTop: 12 },
    infoRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    infoText: { color: '#E6ECFA', fontSize: 12.5, lineHeight: 18, fontFamily: fonts.regular, flexShrink: 1 },
    spots: { color: '#FFB547', fontFamily: MEDIUM },

    stub: { width: STUB_WIDTH, alignItems: 'center', paddingTop: 21, paddingHorizontal: 8 },
    earnLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 11, lineHeight: 16, fontFamily: MEDIUM },
    amount: { color: '#fff', fontSize: 16, lineHeight: 24, fontFamily: fonts.bold, marginTop: 2 },
    perCreator: { color: 'rgba(255,255,255,0.85)', fontSize: 10.5, lineHeight: 14, fontFamily: fonts.regular },
    applyBtn: {
        position: 'absolute',
        top: 101,
        width: 92,
        height: 34,
        borderRadius: 17,
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 8,
    },
    applyText: { color: '#2A3FD6', fontSize: 13, lineHeight: 20, fontFamily: fonts.semibold },
    applyBtnDone: { backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
    applyTextDone: { color: '#fff', fontSize: 12 },

    perforation: { position: 'absolute', right: STUB_WIDTH - 2, top: -1, width: 2, height: TICKET_HEIGHT },
    notch: { position: 'absolute', right: STUB_WIDTH - 10, width: 18, height: 18 },
});

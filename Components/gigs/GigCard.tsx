import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import type { Gig } from '../../services/userService';
import { fonts } from '../../theme/colors';

export function rupees(n: number | null | undefined): string {
    if (n == null) return '—';
    return `₹${n.toLocaleString('en-IN')}`;
}

/** "Due today", "Due tomorrow", "Due 3 Jan", or "Deadline passed". */
export function deadlineLabel(g: Pick<Gig, 'deadline' | 'deadlinePassed'>): string | null {
    if (!g.deadline) return null;
    if (g.deadlinePassed) return 'Deadline passed';
    const d = new Date(g.deadline);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const day = new Date(d);
    day.setHours(0, 0, 0, 0);
    const diff = Math.round((day.getTime() - today.getTime()) / 86400000);
    if (diff <= 0) return 'Due today';
    if (diff === 1) return 'Due tomorrow';
    return `Due ${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;
}

const APPLICATION_LABEL: Record<string, { text: string; color: string }> = {
    PENDING: { text: 'Applied', color: '#F5B301' },
    ACCEPTED: { text: 'Hired', color: '#10B981' },
    COMPLETED: { text: 'Done', color: '#8A8A99' },
    DECLINED: { text: 'Not selected', color: '#EF4444' },
    CANCELLED: { text: 'Withdrawn', color: '#8A8A99' },
};

export default function GigCard({ gig, accent, onPress }: { gig: Gig; accent: string; onPress: () => void }) {
    const due = deadlineLabel(gig);
    const app = gig.myApplication ? APPLICATION_LABEL[gig.myApplication] : null;
    const ownerStatus = gig.isMine
        ? gig.status === 'COMPLETED'
            ? { text: 'Hired', color: '#10B981' }
            : gig.status === 'CLOSED'
                ? { text: 'Closed', color: '#8A8A99' }
                : gig.pendingCount
                    ? { text: `${gig.pendingCount} new`, color: accent }
                    : { text: 'Open', color: '#10B981' }
        : null;
    const chip = app || ownerStatus;

    return (
        <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={styles.card}>
            <View style={styles.top}>
                <View style={[styles.skill, { borderColor: accent }]}>
                    <Text style={[styles.skillText, { color: accent }]}>{gig.skill}</Text>
                </View>
                {chip && (
                    <View style={[styles.status, { backgroundColor: `${chip.color}22` }]}>
                        <Text style={[styles.statusText, { color: chip.color }]}>{chip.text}</Text>
                    </View>
                )}
            </View>
            <Text style={styles.title} numberOfLines={2}>{gig.title}</Text>
            <Text style={styles.desc} numberOfLines={2}>{gig.description}</Text>
            <View style={styles.meta}>
                <Text style={styles.price}>{rupees(gig.budget)}</Text>
                {!!due && (
                    <View style={styles.metaItem}>
                        <Ionicons name="time-outline" size={13} color={gig.deadlinePassed ? '#EF4444' : '#A0A0AE'} />
                        <Text style={[styles.metaText, gig.deadlinePassed && { color: '#EF4444' }]}>{due}</Text>
                    </View>
                )}
                <View style={styles.metaItem}>
                    <Ionicons name={gig.remoteOk ? 'globe-outline' : 'location-outline'} size={13} color="#A0A0AE" />
                    <Text style={styles.metaText} numberOfLines={1}>
                        {gig.remoteOk ? (gig.location ? `Remote · ${gig.location.split(',')[0]}` : 'Remote') : gig.location?.split(',')[0] || 'On-site'}
                    </Text>
                </View>
            </View>
            <View style={styles.footer}>
                {gig.isMine ? (
                    <Text style={styles.metaText}>
                        {gig.applicantCount} applicant{gig.applicantCount === 1 ? '' : 's'}
                    </Text>
                ) : (
                    <View style={styles.owner}>
                        {gig.owner?.profilePicture ? (
                            <Image source={{ uri: gig.owner.profilePicture }} style={styles.avatar} />
                        ) : (
                            <View style={[styles.avatar, { alignItems: 'center', justifyContent: 'center' }]}>
                                <Text style={{ color: accent, fontSize: 10, fontFamily: fonts.bold }}>{(gig.owner?.name || '?').slice(0, 1)}</Text>
                            </View>
                        )}
                        <Text style={styles.metaText} numberOfLines={1}>{gig.owner?.name}</Text>
                        {gig.owner?.instagramVerified && <Ionicons name="checkmark-circle" size={13} color="#1A8CFF" />}
                    </View>
                )}
                {!!gig.reasons?.length && !gig.isMine && (
                    <Text style={[styles.reason, { color: accent }]} numberOfLines={1}>{gig.reasons[0]}</Text>
                )}
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: { padding: 14, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', marginBottom: 12 },
    top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    skill: { borderWidth: 1, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3 },
    skillText: { fontSize: 11.5, fontFamily: fonts.semibold },
    status: { borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 },
    statusText: { fontSize: 11, fontFamily: fonts.semibold },
    title: { color: '#fff', fontSize: 16, fontFamily: fonts.semibold, marginTop: 10 },
    desc: { color: '#A0A0AE', fontSize: 13, fontFamily: fonts.regular, marginTop: 4, lineHeight: 19 },
    meta: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 12, flexWrap: 'wrap' },
    price: { color: '#fff', fontSize: 16, fontFamily: fonts.bold },
    metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: 160 },
    metaText: { color: '#A0A0AE', fontSize: 12, fontFamily: fonts.regular },
    footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)' },
    owner: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
    avatar: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#24242E' },
    reason: { fontSize: 11.5, fontFamily: fonts.semibold, marginLeft: 8 },
});

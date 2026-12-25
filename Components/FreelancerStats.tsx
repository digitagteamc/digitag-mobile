import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { fonts } from '../theme/colors';

// A freelancer's work record for cards and their profile: experience level,
// finished projects (completed collabs), collab rating and hourly rate. Only
// what exists is shown; someone with no finished work and no rating reads
// "New on Digitag" rather than "0 projects".

export type FreelancerWork = {
    experienceLevel?: string | null;
    completedCollabs?: number | null;
    rating?: { average: number | null; count: number } | null;
    hourlyRate?: number | string | null;
};

export type FreelancerPart = 'experience' | 'projects' | 'rating' | 'rate';
const ALL_PARTS: FreelancerPart[] = ['experience', 'projects', 'rating', 'rate'];

export function experienceLabel(level?: string | null): string | null {
    if (!level) return null;
    const v = String(level).toLowerCase();
    return v.charAt(0).toUpperCase() + v.slice(1);
}

export function rateLabel(rate?: number | string | null): string | null {
    const n = Number(rate);
    if (!rate || !Number.isFinite(n) || n <= 0) return null;
    return `₹${Math.round(n).toLocaleString('en-IN')}/hr`;
}

export function projectsLabel(w: FreelancerWork): string | null {
    const done = Number(w.completedCollabs) || 0;
    if (done > 0) return `${done} project${done === 1 ? '' : 's'} done`;
    return w.rating?.count ? null : 'New on Digitag';
}

function ratingLabel(w: FreelancerWork): string | null {
    const r = w.rating;
    if (!r?.count || r.average == null) return null;
    return `★ ${r.average.toFixed(1)} (${r.count})`;
}

/** e.g. "Expert · 3 projects done · ★ 4.8 (9) · ₹500/hr" */
export function freelancerStatsText(w: FreelancerWork, parts: FreelancerPart[] = ALL_PARTS): string | null {
    const out = parts.map((p) => {
        if (p === 'experience') return experienceLabel(w.experienceLevel);
        if (p === 'projects') return projectsLabel(w);
        if (p === 'rating') return ratingLabel(w);
        return rateLabel(w.hourlyRate);
    }).filter(Boolean);
    return out.length ? out.join(' · ') : null;
}

export function FreelancerStatsLine({
    work,
    parts,
    center = false,
    size = 11,
    style,
}: {
    work: FreelancerWork;
    parts?: FreelancerPart[];
    center?: boolean;
    size?: number;
    style?: StyleProp<ViewStyle>;
}) {
    const text = freelancerStatsText(work, parts);
    if (!text) return null;
    return (
        <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: center ? 'center' : 'flex-start', maxWidth: '100%' }, style]}>
            <Ionicons name="briefcase-outline" size={size + 1} color="#FF9A4D" />
            <Text numberOfLines={1} style={{ flexShrink: 1, color: '#C9C9D6', fontSize: size, fontFamily: fonts.regular }}>{text}</Text>
        </View>
    );
}

/** Freelancer profile: Projects done · Rating · Experience · Rate. */
export function FreelancerWorkCard({ work, width }: { work: FreelancerWork; width: number }) {
    const done = Number(work.completedCollabs) || 0;
    const cells = [
        { label: 'Projects done', value: done > 0 ? String(done) : 'New' },
        { label: work.rating?.count ? `Rating (${work.rating.count})` : 'Rating', value: work.rating?.count && work.rating.average != null ? `★ ${work.rating.average.toFixed(1)}` : '—' },
        { label: 'Experience', value: experienceLabel(work.experienceLevel) || '—' },
        ...(rateLabel(work.hourlyRate) ? [{ label: 'Rate', value: rateLabel(work.hourlyRate) as string }] : []),
    ];
    return (
        <View style={[styles.card, { width }]}>
            <View style={styles.header}>
                <Ionicons name="briefcase-outline" size={16} color="#FF9A4D" />
                <Text style={styles.title}>Work record</Text>
            </View>
            <View style={styles.row}>
                {cells.map((c, i) => (
                    <React.Fragment key={c.label}>
                        {i > 0 && <View style={styles.divider} />}
                        <View style={styles.cell}>
                            <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>{c.value}</Text>
                            <Text style={styles.label} numberOfLines={1} adjustsFontSizeToFit>{c.label}</Text>
                        </View>
                    </React.Fragment>
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: 'rgba(255, 255, 255, 0.10)',
        borderRadius: 20,
        paddingVertical: 16,
        paddingHorizontal: 12,
        marginBottom: 20,
        borderWidth: 1,
        borderColor: 'rgba(64, 64, 64, 0.50)',
        alignSelf: 'center',
    },
    header: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 14, paddingHorizontal: 4 },
    title: { color: '#fff', fontSize: 15, fontFamily: fonts.medium },
    row: { flexDirection: 'row', alignItems: 'center' },
    cell: { flex: 1, alignItems: 'center', gap: 6, paddingHorizontal: 2 },
    value: { color: '#fff', fontSize: 18, fontFamily: fonts.regular },
    label: { color: '#A0A0A0', fontSize: 12, fontFamily: fonts.small },
    divider: { width: 1, height: 32, backgroundColor: 'rgba(255, 255, 255, 0.1)' },
});

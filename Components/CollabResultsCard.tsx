import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Text, View } from 'react-native';
import type { CollabResults } from '../services/userService';
import { compact } from './welcome/liveData';

// Campaign results for one collab: the delivered Instagram post's public
// numbers, read on day 0, 1, 3 and 7 by the backend.

/** True for an Instagram post / reel link (the only kind we can measure). */
export function isInstagramPostLink(link?: string | null): boolean {
    return /instagram\.com\/(?:[A-Za-z0-9._]+\/)?(?:p|reel|reels|tv)\/[A-Za-z0-9_-]{5,}/i.test(link || '');
}

const num = (n: number | null | undefined) => (n == null ? '—' : compact(n));

/** (likes + comments) ÷ views, as a percent, when both are known. */
export function viewEngagement(r: Pick<CollabResults, 'views' | 'likes' | 'comments'>): string | null {
    if (!r.views || r.likes == null) return null;
    const pct = ((r.likes + (r.comments || 0)) / r.views) * 100;
    return `${pct < 1 ? pct.toFixed(2) : pct.toFixed(1)}%`;
}

function Stat({ label, value }: { label: string; value: string }) {
    return (
        <View style={{ flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.04)' }}>
            <Text style={{ color: '#fff', fontSize: 16, fontFamily: 'Poppins_600SemiBold' }}>{value}</Text>
            <Text style={{ color: '#8A8A99', fontSize: 11, fontFamily: 'Poppins_400Regular', marginTop: 1 }}>{label}</Text>
        </View>
    );
}

export default function CollabResultsCard({ results, color }: { results: CollabResults | null | undefined; color: string }) {
    if (!results) return null;

    if (results.status === 'NOT_FOUND') {
        return (
            <View style={{ marginTop: 10, flexDirection: 'row', gap: 8, padding: 10, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.04)' }}>
                <Ionicons name="alert-circle-outline" size={16} color="#8A8A99" />
                <Text style={{ flex: 1, color: '#8A8A99', fontSize: 12, fontFamily: 'Poppins_400Regular', lineHeight: 18 }}>
                    No results report: this post wasn't found on the verified Instagram account.
                </Text>
            </View>
        );
    }

    const history = results.history || [];
    const last = history[history.length - 1];
    const done = results.status === 'DONE';
    const title = done ? `Results · ${last ? `${last.day}-day report` : 'final'}` : last ? `Results · day ${last.day} of 7` : 'Results';

    return (
        <View style={{ marginTop: 10, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', backgroundColor: 'rgba(255,255,255,0.03)' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="stats-chart" size={14} color={color} />
                <Text style={{ color: '#fff', fontSize: 13, fontFamily: 'Poppins_600SemiBold', flex: 1 }}>{title}</Text>
                {!done && <Text style={{ color: '#8A8A99', fontSize: 11, fontFamily: 'Poppins_400Regular' }}>Updates on day 1, 3, 7</Text>}
            </View>
            {!last ? (
                <Text style={{ color: '#8A8A99', fontSize: 12, fontFamily: 'Poppins_400Regular', marginTop: 6, lineHeight: 18 }}>
                    We're reading this post's views and likes from Instagram. First numbers in about an hour.
                </Text>
            ) : (
                <>
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                        <Stat label="Views" value={num(results.views)} />
                        <Stat label="Likes" value={num(results.likes)} />
                        <Stat label="Comments" value={num(results.comments)} />
                    </View>
                    {(viewEngagement(results) || history.length > 1) && (
                        <Text style={{ color: '#A0A0AE', fontSize: 12, fontFamily: 'Poppins_400Regular', marginTop: 8 }}>
                            {[
                                viewEngagement(results) ? `${viewEngagement(results)} of viewers engaged` : null,
                                history.length > 1 && history.some((h) => h.views != null)
                                    ? history.map((h) => `D${h.day} ${num(h.views)}`).join(' → ')
                                    : null,
                            ].filter(Boolean).join('  ·  ')}
                        </Text>
                    )}
                </>
            )}
        </View>
    );
}

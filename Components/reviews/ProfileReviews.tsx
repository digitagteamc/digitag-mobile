import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { getUserReviews, type ReviewSummary, type UserReview } from '../../services/userService';

/** "★ 4.8 · 12 reviews" — compact, for cards and headers. */
export function RatingPill({ summary, size = 12, chip = false, hideEmpty = false, style }: {
    summary?: ReviewSummary | null;
    size?: number;
    /** Dark translucent backing, for sitting on photos. */
    chip?: boolean;
    /** Render nothing (instead of a grey "No ratings") when the user is unrated. */
    hideEmpty?: boolean;
    style?: StyleProp<ViewStyle>;
}) {
    if (!summary || !summary.count || summary.average == null) {
        if (hideEmpty) return null;
        return (
            <View style={[styles.pill, chip && styles.pillChip, style]}>
                <Ionicons name="star-outline" size={size} color="rgba(255,255,255,0.45)" />
                <Text numberOfLines={1} style={[styles.pillCount, { fontSize: size - 1 }]}>No ratings</Text>
            </View>
        );
    }
    return (
        <View style={[styles.pill, chip && styles.pillChip, style]}>
            <Ionicons name="star" size={size} color="#FFB800" />
            <Text style={[styles.pillText, { fontSize: size }]}>{summary.average.toFixed(1)}</Text>
            <Text style={[styles.pillCount, { fontSize: size - 1 }]}>({summary.count})</Text>
        </View>
    );
}

const ROLE = (r?: string) => (r ? r.charAt(0) + r.slice(1).toLowerCase() : '');

/** Profile section: average stars + the latest reviews. Renders nothing until there's at least one. */
/** RatingPill that loads the user's summary itself — for screens whose data has no rating. */
export function UserRatingPill({ userId, size = 12, style }: { userId?: string | null; size?: number; style?: StyleProp<ViewStyle> }) {
    const { token } = useAuth();
    const [summary, setSummary] = useState<ReviewSummary | null>(null);
    const [loaded, setLoaded] = useState(false);
    useEffect(() => {
        if (!token || !userId) return;
        let live = true;
        setLoaded(false);
        getUserReviews(token, userId).then((res) => {
            if (!live || !res.success) return;
            setSummary(res.summary);
            setLoaded(true);
        });
        return () => { live = false; };
    }, [token, userId]);
    // Stay hidden until the summary arrives so "No ratings" never flashes before real stars.
    return <RatingPill summary={summary} size={size} hideEmpty={!loaded} style={style} />;
}

export default function ProfileReviews({ userId }: { userId: string }) {
    const { token } = useAuth();
    const [summary, setSummary] = useState<ReviewSummary | null>(null);
    const [items, setItems] = useState<UserReview[]>([]);

    useEffect(() => {
        if (!token || !userId) return;
        let live = true;
        getUserReviews(token, userId).then((res) => {
            if (!live || !res.success) return;
            setSummary(res.summary);
            setItems(res.data.slice(0, 5));
        });
        return () => { live = false; };
    }, [token, userId]);

    if (!summary?.count) return null;
    return (
        <View style={styles.box}>
            <View style={styles.head}>
                <Text style={styles.title}>Reviews</Text>
                <RatingPill summary={summary} size={14} />
            </View>
            {items.map((r) => (
                <View key={r.id} style={styles.review}>
                    <View style={styles.reviewHead}>
                        {r.reviewer?.picture
                            ? <Image source={{ uri: r.reviewer.picture }} style={styles.avatar} />
                            : <View style={[styles.avatar, styles.avatarEmpty]}><Text style={styles.initial}>{(r.reviewer?.name || '?').charAt(0).toUpperCase()}</Text></View>}
                        <View style={{ flex: 1 }}>
                            <Text style={styles.name} numberOfLines={1}>{r.reviewer?.name || 'Digitag user'} <Text style={styles.role}>· {ROLE(r.reviewer?.role)}</Text></Text>
                            <View style={{ flexDirection: 'row', gap: 2, marginTop: 2 }}>
                                {[1, 2, 3, 4, 5].map((n) => <Ionicons key={n} name={n <= r.rating ? 'star' : 'star-outline'} size={11} color="#FFB800" />)}
                            </View>
                        </View>
                    </View>
                    {!!r.comment && <Text style={styles.comment}>{r.comment}</Text>}
                </View>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    pill: { flexDirection: 'row', alignItems: 'center', gap: 3 },
    pillChip: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.55)' },
    pillText: { color: '#fff', fontFamily: 'Poppins_600SemiBold' },
    pillCount: { color: 'rgba(255,255,255,0.55)', fontFamily: 'Poppins_400Regular' },
    box: { marginTop: 16, padding: 16, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', gap: 12 },
    head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    title: { color: '#fff', fontSize: 16, fontFamily: 'Poppins_600SemiBold' },
    review: { gap: 6 },
    reviewHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    avatar: { width: 32, height: 32, borderRadius: 16 },
    avatarEmpty: { backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
    initial: { color: '#fff', fontFamily: 'Poppins_600SemiBold', fontSize: 13 },
    name: { color: '#fff', fontSize: 13, fontFamily: 'Poppins_500Medium' },
    role: { color: 'rgba(255,255,255,0.5)', fontFamily: 'Poppins_400Regular' },
    comment: { color: 'rgba(255,255,255,0.75)', fontSize: 13, lineHeight: 19, fontFamily: 'Poppins_400Regular' },
});

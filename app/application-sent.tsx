import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, ScrollView, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import { pickBySeed } from '../Components/BrandPostCard';
import { APPLICATION_SENT_SVGS } from '../Components/applicationSentSvgs';
import { PAID_COLLAB_LOGO_SVGS } from '../Components/paidCollabSvgs';
import { fonts } from '../theme/colors';
import { goHome } from '../services/homeNavigation';

// Figma "Application Sent" (13428:32552). Design frame is 440 wide with a 68px status bar.
const MEDIUM = 'Poppins_500Medium';
const DESIGN_W = 440;
const STATUS_H = 68;

// Easings from the Figma keyframes.
const EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1);
const BACK_OUT = Easing.bezier(0.34, 1.56, 0.64, 1);

/** Confetti pieces: design x/y (top-left), size, colour, rotation, and when it starts rising (ms). */
const CONFETTI = [
    { x: 70, y: 110, w: 10, h: 4, color: '#22C55E', rotate: '0deg', delay: 300 },
    { x: 120, y: 66, w: 8, h: 8, color: '#FF7AB6', rotate: '-30deg', delay: 340 },
    { x: 330, y: 81.34, w: 10, h: 4, color: '#1A8CFF', rotate: '-60deg', delay: 380 },
    { x: 370, y: 147.26, w: 8, h: 8, color: '#22C55E', rotate: '-20deg', delay: 420 },
    { x: 90, y: 212.93, w: 10, h: 4, color: '#6C47FF', rotate: '-45deg', delay: 460 },
    { x: 350, y: 222.27, w: 8, h: 8, color: '#FF7AB6', rotate: '-75deg', delay: 500 },
    { x: 200, y: 57.41, w: 10, h: 4, color: '#FFB13B', rotate: '-15deg', delay: 540 },
    { x: 260, y: 242.12, w: 8, h: 8, color: '#22C55E', rotate: '-80deg', delay: 580 },
];

// No in-app payments yet: payment terms are agreed directly, so promise nothing more.
const BRAND_STEPS = [
    { title: 'Application sent', sub: 'Just now', done: true },
    { title: 'Brand reviews your profile', sub: "We'll notify you when they reply", done: false },
    { title: 'Get hired', sub: 'Chat opens with the brand', done: false },
    { title: 'Create & deliver', sub: 'Payment as agreed with the brand', done: false },
];
// Agencies never chat in the app: TeamC makes the introduction.
const AGENCY_STEPS = [
    { title: 'Application sent', sub: 'Just now', done: true },
    { title: 'Agency reviews your profile', sub: "We'll notify you if you're shortlisted", done: false },
    { title: 'Get shortlisted', sub: 'The TeamC team contacts you', done: false },
    { title: 'Create & deliver', sub: 'Terms agreed through TeamC', done: false },
];

function appliedOn(iso?: string) {
    const d = iso ? new Date(iso) : new Date();
    const day = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    return `${day}, ${time}`;
}

/** Plays a 0→1 timing once on mount. */
function useEntrance(delay: number, duration: number, easing: (t: number) => number) {
    const v = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        Animated.timing(v, { toValue: 1, delay, duration, easing, useNativeDriver: true }).start();
    }, [v, delay, duration, easing]);
    return v;
}

function Confetti({ piece, left, top }: { piece: (typeof CONFETTI)[number]; left: number; top: number }) {
    const rise = useEntrance(piece.delay, 800, EASE_OUT);
    const fade = useEntrance(piece.delay, 300, EASE_OUT);
    return (
        <Animated.View
            pointerEvents="none"
            style={{
                position: 'absolute',
                left,
                top,
                width: piece.w,
                height: piece.h,
                borderRadius: 2,
                backgroundColor: piece.color,
                opacity: fade,
                transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }, { rotate: piece.rotate }],
            }}
        />
    );
}

/**
 * Shown after "Submit Application" on Apply to Collab. Everything it shows
 * comes in as route params from that screen, so there's no extra fetch.
 */
export default function ApplicationSentScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { width } = useWindowDimensions();
    const params = useLocalSearchParams<{
        brandId?: string; brandName?: string; brandAvatar?: string; title?: string;
        deliverables?: string; quote?: string; appliedAt?: string; ownerRole?: string;
    }>();
    const isAgency = params.ownerRole === 'AGENCY';
    const STEPS = isAgency ? AGENCY_STEPS : BRAND_STEPS;

    const brandName = params.brandName || 'The brand';
    const quote = Number(params.quote) || 0;
    // Design x positions are on a 440-wide frame; keep the hero centred on any width.
    const dx = (width - DESIGN_W) / 2;
    const y = (designY: number) => insets.top + designY - STATUS_H;

    // Ring/check timings (ms) from the Figma timeline.
    const ring2 = useEntrance(300, 500, EASE_OUT);
    const ring1 = useEntrance(400, 500, EASE_OUT);
    const checkScale = useEntrance(0, 500, BACK_OUT);
    const checkFade = useEntrance(0, 250, EASE_OUT);
    const scale = checkScale.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] });

    const explore = () => router.dismissTo('/brand-posts' as any);
    const home = () => goHome(router, 'dismiss');

    return (
        <View style={styles.screen}>
            <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }} bounces={false}>
                {/* Hero: glow, confetti, rings and check */}
                <View style={{ height: y(256) }}>
                    <View pointerEvents="none" style={{ position: 'absolute', left: dx - 30, top: y(-50) }}>
                        <SvgXml xml={APPLICATION_SENT_SVGS.glow} width={500} height={480} />
                    </View>
                    {CONFETTI.map((c, i) => (
                        <Confetti key={i} piece={c} left={dx + c.x} top={y(c.y)} />
                    ))}
                    <Animated.View style={{ position: 'absolute', left: dx + 150, top: y(90), opacity: ring2 }}>
                        <SvgXml xml={APPLICATION_SENT_SVGS.ring2} width={140} height={140} />
                    </Animated.View>
                    <Animated.View style={{ position: 'absolute', left: dx + 165, top: y(105), opacity: ring1 }}>
                        <SvgXml xml={APPLICATION_SENT_SVGS.ring1} width={110} height={110} />
                    </Animated.View>
                    {/* 80px circle; its SVG carries a drop shadow so it overflows the box (-24/-16). */}
                    <Animated.View
                        style={{ position: 'absolute', left: dx + 180, top: y(120), width: 80, height: 80, opacity: checkFade, transform: [{ scale }] }}
                    >
                        <View style={{ position: 'absolute', left: -24, top: -16 }}>
                            <SvgXml xml={APPLICATION_SENT_SVGS.checkCircle} width={128} height={128} />
                        </View>
                    </Animated.View>
                    <Animated.View
                        style={{ position: 'absolute', left: dx + 200, top: y(140), opacity: checkFade, transform: [{ scale }] }}
                    >
                        <SvgXml xml={APPLICATION_SENT_SVGS.check} width={40} height={40} />
                    </Animated.View>
                </View>

                <View style={styles.body}>
                    <Text style={styles.title}>Application sent!</Text>
                    <Text style={styles.subtitle}>
                        {brandName} will review it.{'\n'}We&apos;ll notify you the moment they reply.
                    </Text>

                    {/* Summary */}
                    <LinearGradient colors={['#121A3D', '#0B1028']} style={styles.summary}>
                        <View style={styles.summaryTop}>
                            {params.brandAvatar ? (
                                <Image source={{ uri: params.brandAvatar }} style={styles.logo} />
                            ) : (
                                <View style={styles.logo}>
                                    <SvgXml
                                        xml={pickBySeed(params.brandId || brandName, [APPLICATION_SENT_SVGS.logo, ...PAID_COLLAB_LOGO_SVGS.slice(1)])}
                                        width={40}
                                        height={40}
                                    />
                                    <Text style={styles.logoInitial}>{brandName.trim().charAt(0).toUpperCase()}</Text>
                                </View>
                            )}
                            <View style={{ flex: 1 }}>
                                <Text style={styles.brandName} numberOfLines={1}>{brandName}</Text>
                                {!!params.title && <Text style={styles.postTitle} numberOfLines={1}>{params.title}</Text>}
                            </View>
                            <View style={styles.statusPill}>
                                <SvgXml xml={APPLICATION_SENT_SVGS.dot} width={6} height={6} />
                                <Text style={styles.statusText}>Under review</Text>
                            </View>
                        </View>
                        <View style={styles.divider} />
                        {quote > 0 && (
                            <View style={styles.row}>
                                <Text style={styles.rowLabel}>Your quote</Text>
                                <Text style={[styles.rowValue, { color: '#22C55E' }]}>₹{quote.toLocaleString('en-IN')}</Text>
                            </View>
                        )}
                        {!!params.deliverables && (
                            <View style={styles.row}>
                                <Text style={styles.rowLabel}>Deliverables</Text>
                                <Text style={styles.rowValue} numberOfLines={1}>{params.deliverables}</Text>
                            </View>
                        )}
                        <View style={styles.row}>
                            <Text style={styles.rowLabel}>Applied on</Text>
                            <Text style={styles.rowValue}>{appliedOn(params.appliedAt)}</Text>
                        </View>
                    </LinearGradient>

                    {/* What happens next */}
                    <Text style={styles.heading}>What happens next</Text>
                    <View>
                        <View style={styles.stepLine} />
                        {STEPS.map((s) => (
                            <View key={s.title} style={styles.step}>
                                {s.done ? (
                                    <View>
                                        <SvgXml xml={APPLICATION_SENT_SVGS.stepDone} width={20} height={20} />
                                        <View style={StyleSheet.absoluteFill}>
                                            <SvgXml xml={APPLICATION_SENT_SVGS.tick} width={20} height={20} />
                                        </View>
                                    </View>
                                ) : (
                                    <SvgXml xml={APPLICATION_SENT_SVGS.step} width={20} height={20} />
                                )}
                                <View style={{ flex: 1, marginTop: -1 }}>
                                    <Text style={[styles.stepTitle, s.done && styles.stepTitleDone]}>{s.title}</Text>
                                    <Text style={styles.stepSub}>{s.sub}</Text>
                                </View>
                            </View>
                        ))}
                    </View>

                    {/* Actions */}
                    <TouchableOpacity onPress={explore} activeOpacity={0.85} style={styles.primaryShadow}>
                        <LinearGradient colors={['#1A8CFF', '#6C47FF']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.primaryBtn}>
                            <Text style={styles.primaryText}>Explore more collabs</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={home} activeOpacity={0.8} style={styles.secondaryBtn}>
                        <Text style={styles.secondaryText}>Back to Home</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: '#000' },
    body: { paddingHorizontal: 16 },

    title: { color: '#fff', fontSize: 24, lineHeight: 32, fontFamily: fonts.semibold, textAlign: 'center' },
    subtitle: { color: '#A9B8DA', fontSize: 13, lineHeight: 20, fontFamily: fonts.regular, textAlign: 'center', marginTop: 8 },

    summary: {
        marginTop: 28,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        paddingHorizontal: 14,
        paddingTop: 14,
        paddingBottom: 17,
    },
    summaryTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
    logo: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    logoInitial: { position: 'absolute', color: '#fff', fontSize: 17, fontFamily: fonts.semibold },
    brandName: { color: '#fff', fontSize: 14, lineHeight: 20, fontFamily: fonts.semibold },
    postTitle: { color: '#A9B8DA', fontSize: 11, lineHeight: 16, fontFamily: fonts.regular, marginTop: 1 },
    statusPill: {
        height: 24,
        borderRadius: 12,
        paddingHorizontal: 10,
        marginTop: 6,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: 'rgba(255,177,59,0.14)',
    },
    statusText: { color: '#FFB13B', fontSize: 10.5, lineHeight: 16, fontFamily: MEDIUM },
    divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.08)', marginTop: 16, marginBottom: 7 },
    row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: 6 },
    rowLabel: { color: '#A9B8DA', fontSize: 12, lineHeight: 18, fontFamily: fonts.regular },
    rowValue: { color: '#fff', fontSize: 12, lineHeight: 18, fontFamily: fonts.semibold, flexShrink: 1, textAlign: 'right' },

    heading: { color: '#fff', fontSize: 15, lineHeight: 22, fontFamily: fonts.semibold, marginTop: 22, marginBottom: 14 },
    // Connector behind the dots: from the first dot's centre-ish to the last.
    stepLine: { position: 'absolute', left: 11, top: 8, height: 150, width: 2, backgroundColor: 'rgba(255,255,255,0.12)' },
    step: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, height: 50, paddingLeft: 2 },
    stepTitle: { color: '#DCE2F2', fontSize: 13, lineHeight: 18, fontFamily: MEDIUM },
    stepTitleDone: { color: '#fff', fontFamily: fonts.semibold },
    stepSub: { color: '#7C89AD', fontSize: 11, lineHeight: 16, fontFamily: fonts.regular, marginTop: 1 },

    primaryShadow: {
        marginTop: 12,
        borderRadius: 27,
        shadowColor: '#1A8CFF',
        shadowOpacity: 0.4,
        shadowRadius: 9,
        shadowOffset: { width: 0, height: 6 },
        elevation: 6,
    },
    primaryBtn: { height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
    primaryText: { color: '#fff', fontSize: 15, lineHeight: 24, fontFamily: fonts.semibold },
    secondaryBtn: {
        height: 54,
        borderRadius: 27,
        marginTop: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    secondaryText: { color: '#fff', fontSize: 15, lineHeight: 24, fontFamily: MEDIUM },
});

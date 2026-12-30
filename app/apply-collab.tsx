import { noticeDialog } from '@/Components/ui/ConfirmDialog';
import { Ionicons } from '@expo/vector-icons';
import { agencyCampaignChat, blockAgencyContact } from '../services/roles';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Linking,
    Modal,
    Pressable,
    ScrollView,
    Share,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    useWindowDimensions,
    View,
} from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import { compact, pickBySeed } from '../Components/BrandPostCard';
import { APPLY_COLLAB_SVGS } from '../Components/applyCollabSvgs';
import { PAID_COLLAB_LOGO_SVGS, PAID_COLLAB_SVGS } from '../Components/paidCollabSvgs';
import { useAuth } from '../context/AuthContext';
import { useProfileGate } from '../context/ProfileGateContext';
import { closesIn } from '../Components/campaign/deadline';
import { RatingPill } from '../Components/reviews/ProfileReviews';
import { getBrandRequirementById, openConversationWith, sendCollaboration } from '../services/userService';
import { fonts } from '../theme/colors';

// Figma "Apply to Collab" (13428:32421).
const MEDIUM = 'Poppins_500Medium';
const PITCH_MAX = 300;
const MAX_SAMPLES = 6;
const CARD_BG = ['#121A3D', '#0B1028'] as const;
const SAMPLE_GRADIENTS = [['#FF7AB6', '#8B5CFF'], ['#1A8CFF', '#6C47FF']] as const;

/** "₹10,000 - ₹25,000" → { min: 10000, max: 25000 }; "₹5,00,000+" → { min: 500000, max: Infinity }. */
function budgetRange(budget?: string | null) {
    if (!budget) return null;
    const nums = budget.split(/\s*[-–]\s*/).map((s) => Number(s.replace(/[^\d.]/g, ''))).filter((n) => n > 0);
    if (nums.length >= 2) return { min: nums[0], max: nums[1] };
    if (nums.length === 1) return { min: nums[0], max: budget.trim().endsWith('+') ? Infinity : nums[0] };
    return null;
}

/** Hero amount, spaced like the design: "₹15K – ₹25K". */
function heroAmount(range: { min: number; max: number } | null, raw?: string | null) {
    if (!range) return raw || null;
    if (range.max === Infinity) return `₹${compact(range.min)}+`;
    if (range.max === range.min) return `₹${compact(range.min)}`;
    return `₹${compact(range.min)} – ₹${compact(range.max)}`;
}

/** One line under each deliverable — only describes the format, never invents brief details. */
function deliverableHint(name: string) {
    const n = name.toLowerCase();
    if (n.includes('story')) return { icon: APPLY_COLLAB_SVGS.story, hint: '24-hour story, as per the brief' };
    if (n.includes('youtube') || n.includes('video')) return { icon: APPLY_COLLAB_SVGS.reel, hint: 'Video, as per the brief' };
    if (n.includes('post')) return { icon: APPLY_COLLAB_SVGS.reel, hint: 'Feed post, as per the brief' };
    return { icon: APPLY_COLLAB_SVGS.reel, hint: 'Short-form video, as per the brief' };
}

function linkLabel(url: string) {
    const host = url.replace(/^https?:\/\//i, '').split('/')[0].replace(/^www\./, '').toLowerCase();
    if (host.includes('instagram')) return url.includes('/reel') ? 'Instagram Reel' : 'Instagram';
    if (host.includes('youtu')) return 'YouTube';
    if (host.includes('tiktok')) return 'TikTok';
    return host || 'Link';
}

const formatINR = (n: number) => n.toLocaleString('en-IN');

const STATUS_CTA: Record<string, string> = {
    PENDING: 'Application sent',
    ACCEPTED: 'Open Chat',
    COMPLETED: 'Collab completed',
    DECLINED: 'Not selected',
};

/**
 * "Apply to Collab" — a brand post's details plus the creator's application
 * (quote, pitch, sample links). Opened from any Apply button or card on Home's
 * Brand Collabs strip and the Paid Collabs list.
 */
export default function ApplyCollabScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { width: screenWidth } = useWindowDimensions();
    const { id } = useLocalSearchParams<{ id: string }>();
    const { token } = useAuth();
    const { requireProfile } = useProfileGate();

    const [item, setItem] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [quote, setQuote] = useState('');
    const [quoteFocused, setQuoteFocused] = useState(false);
    const [pitch, setPitch] = useState('');
    const [samples, setSamples] = useState<string[]>([]);
    const [agreed, setAgreed] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [linkOpen, setLinkOpen] = useState(false);
    const [linkDraft, setLinkDraft] = useState('');

    useEffect(() => {
        if (!token || !id) return;
        (async () => {
            const res = await getBrandRequirementById(token, id);
            if (res.success && res.data) {
                setItem(res.data);
                const app = res.data.myApplication;
                if (app) {
                    if (app.quoteAmount != null) setQuote(String(app.quoteAmount));
                    if (app.message) setPitch(app.message);
                    if (app.sampleLinks?.length) setSamples(app.sampleLinks);
                    setAgreed(true);
                }
            }
            setLoading(false);
        })();
    }, [token, id]);

    const range = useMemo(() => budgetRange(item?.budget), [item?.budget]);
    const quoteNum = Number(quote.replace(/[^\d]/g, '')) || 0;
    const status: string | null = item?.myInterestStatus || null;
    const editable = !status || status === 'CANCELLED';

    const brandName: string = item?.brandUser?.brandProfile?.name || (item?.brandUser?.role === 'AGENCY' ? 'Agency' : 'Brand');
    const brandAvatar = item?.brandUser?.brandProfile?.profilePicture;
    const subtitle = [item?.brandUser?.brandProfile?.industry || item?.category, item?.brandUser?.brandProfile?.city]
        .filter(Boolean).join(' · ');
    const deliverables: string[] = (item?.deliverables || '').split(/\s*\+\s*/).map((s: string) => s.trim()).filter(Boolean);
    const reqs: { label: string; met: boolean | null }[] = item?.requirements || [];
    const known = reqs.filter((r) => r.met !== null);
    const metCount = known.filter((r) => r.met).length;
    const total = item?.creatorCountMax ?? null;
    const filled = item?.filledCount ?? 0;
    const tileWidth = (screenWidth - 32 - 24) / 3;

    const budgetBadge = (() => {
        if (!range || !quoteNum) return null;
        if (quoteNum < range.min) return { text: 'Below budget', ok: false };
        if (quoteNum > range.max) return { text: 'Above budget', ok: false };
        return { text: 'Within budget', ok: true };
    })();

    const addLink = () => {
        let url = linkDraft.trim();
        if (!url) return;
        if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
        if (!/^https?:\/\/[^\s/]+\.[^\s]+/i.test(url)) {
            noticeDialog('Check the link', 'Paste a full link to your Reel, video or post.');
            return;
        }
        setSamples((prev) => (prev.includes(url) ? prev : [...prev, url].slice(0, MAX_SAMPLES)));
        setLinkDraft('');
        setLinkOpen(false);
    };

    const share = () => {
        Share.share({ message: `${brandName} is looking for creators on DigiTag: ${item?.title || 'Paid collab'}` }).catch(() => {});
    };

    const openChat = async () => {
        if (blockAgencyContact()) return; // Agencies go through TeamC
        if (agencyCampaignChat(item?.brandUser)) return;
        if (!token || !item?.brandUser?.id) return;
        const res = await openConversationWith(token, item.brandUser.id);
        if (res.success && res.data?.id) router.push({ pathname: '/chat/[id]', params: { id: res.data.id } } as any);
    };

    const submit = async () => {
        if (blockAgencyContact()) return; // Agencies go through TeamC
        if (status === 'ACCEPTED') { openChat(); return; }
        if (!editable || submitting || !token || !item) return;
        // Brands / Agencies judge responses by the profile, so it has to be finished first.
        if (!requireProfile('apply to this campaign')) return;
        if (!quoteNum) { noticeDialog('Add your quote', 'Enter how much you want to charge for this collab.'); return; }
        if (pitch.trim().length < 10) { noticeDialog('Tell them why', 'Write a few lines on why you are a great fit.'); return; }
        if (!agreed) { noticeDialog('Agree to the terms', 'Tick the box to confirm you will deliver as per the brief.'); return; }
        setSubmitting(true);
        const res = await sendCollaboration(token, {
            receiverId: item.brandUser?.id,
            requirementId: item.id,
            message: pitch.trim(),
            quoteAmount: quoteNum,
            sampleLinks: samples,
        });
        setSubmitting(false);
        if (!res.success) {
            noticeDialog('Could not submit', res.error || 'Please try again.', 'danger');
            return;
        }
        router.replace({
            pathname: '/application-sent',
            params: {
                brandId: item.brandUser?.id || '',
                brandName,
                brandAvatar: brandAvatar || '',
                title: item.title || '',
                deliverables: item.deliverables || '',
                quote: String(quoteNum),
                appliedAt: res.data?.updatedAt || new Date().toISOString(),
                ownerRole: item.brandUser?.role || '',
            },
        } as any);
    };

    const ctaLabel = editable ? 'Submit Application' : STATUS_CTA[status || ''] || 'Application sent';
    const ctaActive = editable || status === 'ACCEPTED';

    return (
        <View style={styles.screen}>
            <View pointerEvents="none" style={styles.glow}>
                <SvgXml xml={PAID_COLLAB_SVGS.glow} width={540} height={460} />
            </View>

            {/* Top bar */}
            <View style={[styles.topBar, { paddingTop: insets.top }]}>
                <View pointerEvents="none" style={styles.glow}>
                    <SvgXml xml={PAID_COLLAB_SVGS.glow} width={540} height={460} />
                </View>
                <View style={styles.topRow}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.roundBtn} activeOpacity={0.8}>
                        <SvgXml xml={PAID_COLLAB_SVGS.back} width={24} height={24} />
                    </TouchableOpacity>
                    <Text style={styles.topTitle}>Apply to Collab</Text>
                    <TouchableOpacity onPress={share} disabled={!item} style={styles.roundBtn} activeOpacity={0.8}>
                        <SvgXml xml={APPLY_COLLAB_SVGS.share} width={24} height={24} />
                    </TouchableOpacity>
                </View>
            </View>

            {loading ? (
                <ActivityIndicator color="#1A8CFF" size="large" style={{ marginTop: 80 }} />
            ) : !item ? (
                <View style={styles.missing}>
                    <Text style={styles.missingTitle}>This collab isn&apos;t available</Text>
                    <Text style={styles.missingText}>The brand may have closed it.</Text>
                </View>
            ) : (
                <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
                    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                        {/* Hero */}
                        <LinearGradient
                            colors={['#173A9E', '#3D34D1', '#6C47FF']}
                            locations={[0.074, 0.519, 0.815]}
                            start={{ x: 0.15, y: 0.1 }}
                            end={{ x: 0.85, y: 0.9 }}
                            style={styles.hero}
                        >
                            <View pointerEvents="none" style={styles.heroDeco}>
                                <SvgXml xml={APPLY_COLLAB_SVGS.deco} width={408} height={196} />
                            </View>
                            <View style={styles.brandRow}>
                                {brandAvatar ? (
                                    <Image source={{ uri: brandAvatar }} style={styles.logo} />
                                ) : (
                                    <View style={styles.logo}>
                                        <SvgXml
                                            xml={pickBySeed(item.brandUser?.id || brandName, [APPLY_COLLAB_SVGS.logo, ...PAID_COLLAB_LOGO_SVGS.slice(1)])}
                                            width={44}
                                            height={44}
                                        />
                                        <Text style={styles.logoInitial}>{brandName.trim().charAt(0).toUpperCase()}</Text>
                                    </View>
                                )}
                                <View style={{ flex: 1 }}>
                                    <View style={styles.nameRow}>
                                        <Text style={styles.brandName} numberOfLines={1}>{brandName}</Text>
                                        <SvgXml xml={PAID_COLLAB_SVGS.verified} width={14} height={14} />
                                        {!!item?.removed && (
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, backgroundColor: 'rgba(255,90,95,0.12)' }}>
                                    <Ionicons name="information-circle-outline" size={15} color="#FF8A8E" />
                                    <Text style={{ color: '#FF8A8E', fontSize: 11.5, flex: 1, fontFamily: 'Poppins_400Regular' }}>
                                        The brand removed this campaign. Your collab still continues, and the brief and images stay here until it&apos;s completed.
                                    </Text>
                                </View>
                            )}
                            {item?.brandUser?.role === 'AGENCY' && (
                                            <View style={{ marginLeft: 6, paddingHorizontal: 6, height: 18, borderRadius: 9, justifyContent: 'center', backgroundColor: 'rgba(232,176,74,0.18)' }}>
                                                <Text style={{ color: '#E8B04A', fontSize: 10, fontFamily: 'Poppins_600SemiBold' }}>AGENCY</Text>
                                            </View>
                                        )}
                                    </View>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                        {!!subtitle && <Text style={[styles.heroSub, { flexShrink: 1 }]} numberOfLines={1}>{subtitle}</Text>}
                                        <RatingPill summary={item.brandRating} size={11} />
                                    </View>
                                </View>
                            </View>
                            {item?.brandUser?.role === 'AGENCY' && (
                                <Text style={{ color: '#E8B04A', fontSize: 11.5, marginTop: 8, fontFamily: 'Poppins_400Regular' }}>
                                    Posted by an agency. If you&apos;re shortlisted, the TeamC team contacts you with next steps.
                                </Text>
                            )}
                            {(!!item.invited || !!closesIn(item.applyBy)) && (
                                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                                    {!!item.invited && (
                                        <View style={[styles.budgetBadge, { backgroundColor: 'rgba(34,197,94,0.18)' }]}>
                                            <Text style={styles.budgetBadgeText}>✉ {brandName} invited you</Text>
                                        </View>
                                    )}
                                    {!!closesIn(item.applyBy) && (
                                        <View style={[styles.budgetBadge, { backgroundColor: 'rgba(255,255,255,0.1)' }]}>
                                            <Text style={[styles.budgetBadgeText, { color: closesIn(item.applyBy)!.urgent ? '#FF5A5F' : '#E2E6F5' }]}>{closesIn(item.applyBy)!.label}</Text>
                                        </View>
                                    )}
                                </View>
                            )}
                            <Text style={styles.heroTitle} numberOfLines={1}>{item.title || 'Brand collaboration'}</Text>
                            <Text style={styles.heroSub}>You earn</Text>
                            <View style={styles.earnRow}>
                                <Text style={styles.heroAmount} numberOfLines={1}>{heroAmount(range, item.budget) || 'Discussed in chat'}</Text>
                                {!!range && <Text style={styles.heroPer}>per creator</Text>}
                            </View>
                            {/* In-flow row (was absolutely positioned and overlapped the amount
                                whenever the invite / closes-in badges pushed the content down). */}
                            <View style={styles.heroFoot}>
                            {total != null ? (
                                <View style={styles.spots}>
                                    <Text style={styles.spotsText}>{Math.min(filled, total)} of {total} spots filled</Text>
                                    <View style={styles.spotsTrack}>
                                        <View style={[styles.spotsFill, { width: (150 * Math.min(filled, total)) / Math.max(total, 1) }]} />
                                    </View>
                                </View>
                            ) : <View />}
                            <View style={styles.escrow}>
                                <SvgXml xml={APPLY_COLLAB_SVGS.shield} width={14} height={14} />
                                <Text style={styles.escrowText}>{item?.brandUser?.role === 'AGENCY' ? 'Verified agency' : 'Verified brand'}</Text>
                            </View>
                            </View>
                        </LinearGradient>

                        {/* Campaign images from the brand */}
                        {Array.isArray(item.imageUrls) && item.imageUrls.length > 0 && (
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingTop: 14 }}>
                                {item.imageUrls.map((url: string) => (
                                    <Image key={url} source={{ uri: url }} style={{ width: item.imageUrls.length === 1 ? 320 : 200, height: 200, borderRadius: 14, backgroundColor: '#141A33' }} resizeMode="cover" />
                                ))}
                            </ScrollView>
                        )}

                        {/* What you'll create */}
                        {deliverables.length > 0 && (
                            <>
                                <Text style={styles.heading}>What you&apos;ll create</Text>
                                <LinearGradient colors={CARD_BG} style={styles.card}>
                                    {deliverables.map((d, i) => {
                                        const { icon, hint } = deliverableHint(d);
                                        return (
                                            <View key={`${d}-${i}`}>
                                                {i > 0 && <View style={styles.rowDivider} />}
                                                <View style={styles.delivRow}>
                                                    <View style={styles.delivIcon}>
                                                        <SvgXml xml={icon} width={24} height={24} />
                                                    </View>
                                                    <View style={{ flex: 1 }}>
                                                        <Text style={styles.delivTitle} numberOfLines={1}>{d}</Text>
                                                        <Text style={styles.delivHint} numberOfLines={1}>{hint}</Text>
                                                    </View>
                                                </View>
                                            </View>
                                        );
                                    })}
                                </LinearGradient>
                            </>
                        )}

                        {/* Timeline */}
                        <Text style={styles.heading}>Timeline</Text>
                        <LinearGradient colors={CARD_BG} style={[styles.card, styles.timeline]}>
                            <View style={styles.timeCol}>
                                <Text style={styles.timeLabel}>Posted</Text>
                                <Text style={styles.timeValue}>
                                    {new Date(item.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                                </Text>
                            </View>
                            <View style={styles.timeDivider} />
                            <View style={styles.timeCol}>
                                <Text style={styles.timeLabel}>Content due</Text>
                                <Text style={styles.timeValue}>Set in chat</Text>
                            </View>
                            <View style={styles.timeDivider} />
                            <View style={styles.timeCol}>
                                <Text style={styles.timeLabel}>Get paid</Text>
                                <Text style={[styles.timeValue, { color: '#22C55E' }]}>As agreed</Text>
                            </View>
                        </LinearGradient>

                        {/* Requirements */}
                        {reqs.length > 0 && (
                            <>
                                <View style={styles.reqHeader}>
                                    <Text style={[styles.heading, { marginTop: 0, marginBottom: 0 }]}>Requirements</Text>
                                    {known.length > 0 && (
                                        <View style={styles.matchPill}>
                                            <Text style={styles.matchPillText}>✓ You match {metCount}/{known.length}</Text>
                                        </View>
                                    )}
                                </View>
                                <View style={styles.reqWrap}>
                                    {reqs.map((r) => (
                                        <View key={r.label} style={styles.reqChip}>
                                            <View style={{ opacity: r.met ? 1 : 0.35 }}>
                                                <SvgXml xml={APPLY_COLLAB_SVGS.check} width={14} height={14} />
                                            </View>
                                            <Text style={styles.reqText}>{r.label}</Text>
                                        </View>
                                    ))}
                                </View>
                            </>
                        )}

                        <View style={styles.sectionDivider} />

                        {/* Your application */}
                        <Text style={[styles.heading, { marginTop: 0 }]}>Your application</Text>
                        <View style={[styles.labelRow, { marginTop: 0 }]}>
                            <Text style={styles.fieldLabel}>Your quote</Text>
                            {!!item.budget && <Text style={styles.fieldHint}>Brand budget {heroAmount(range, item.budget)?.replace(/ – ₹/, '–')}</Text>}
                        </View>
                        <View style={[styles.quoteBox, (quoteFocused || !!quoteNum) && styles.quoteBoxActive]}>
                            <Text style={styles.rupee}>₹</Text>
                            <TextInput
                                value={quoteNum ? formatINR(quoteNum) : ''}
                                onChangeText={(t) => setQuote(t.replace(/[^\d]/g, '').slice(0, 9))}
                                onFocus={() => setQuoteFocused(true)}
                                onBlur={() => setQuoteFocused(false)}
                                editable={editable}
                                keyboardType="number-pad"
                                placeholder="0"
                                placeholderTextColor="#4D5A80"
                                style={styles.quoteInput}
                            />
                            {!!budgetBadge && (
                                <View style={[styles.budgetBadge, !budgetBadge.ok && styles.budgetBadgeWarn]}>
                                    <Text style={[styles.budgetBadgeText, !budgetBadge.ok && { color: '#FFB13B' }]}>{budgetBadge.text}</Text>
                                </View>
                            )}
                        </View>

                        <Text style={[styles.fieldLabel, { marginTop: 20 }]}>Why are you a great fit?</Text>
                        <View style={styles.pitchBox}>
                            <TextInput
                                value={pitch}
                                onChangeText={(t) => setPitch(t.slice(0, PITCH_MAX))}
                                editable={editable}
                                multiline
                                placeholder="Your audience, past brand work, recent reach…"
                                placeholderTextColor="#4D5A80"
                                style={styles.pitchInput}
                                textAlignVertical="top"
                            />
                            <Text style={styles.counter}>{pitch.length} / {PITCH_MAX}</Text>
                        </View>

                        <View style={[styles.labelRow, { marginTop: 20 }]}>
                            <Text style={styles.fieldLabel}>Sample work</Text>
                            <Text style={styles.optional}>Optional</Text>
                        </View>
                        <View style={styles.samples}>
                            {samples.map((url, i) => (
                                <TouchableOpacity key={url} activeOpacity={0.85} onPress={() => Linking.openURL(url).catch(() => {})}>
                                    <LinearGradient
                                        colors={SAMPLE_GRADIENTS[i % SAMPLE_GRADIENTS.length]}
                                        locations={[0, 0.714]}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 1 }}
                                        style={[styles.tile, { width: tileWidth }]}
                                    >
                                        <View style={styles.play}>
                                            <SvgXml xml={APPLY_COLLAB_SVGS.play} width={32} height={32} />
                                        </View>
                                        <Text style={styles.tileLabel} numberOfLines={1}>{linkLabel(url)}</Text>
                                        {editable && (
                                            <TouchableOpacity
                                                hitSlop={8}
                                                onPress={() => setSamples((prev) => prev.filter((u) => u !== url))}
                                                style={styles.tileRemove}
                                            >
                                                <Text style={styles.tileRemoveText}>×</Text>
                                            </TouchableOpacity>
                                        )}
                                    </LinearGradient>
                                </TouchableOpacity>
                            ))}
                            {editable && samples.length < MAX_SAMPLES && (
                                <TouchableOpacity activeOpacity={0.8} onPress={() => setLinkOpen(true)} style={[styles.tile, styles.addTile, { width: tileWidth }]}>
                                    <SvgXml xml={APPLY_COLLAB_SVGS.plus} width={24} height={24} />
                                    <Text style={styles.addText}>Add work</Text>
                                </TouchableOpacity>
                            )}
                        </View>

                        <TouchableOpacity
                            style={styles.agreeRow}
                            onPress={() => editable && setAgreed((a) => !a)}
                            activeOpacity={0.8}
                        >
                            {agreed
                                ? <SvgXml xml={APPLY_COLLAB_SVGS.checkbox} width={18} height={18} />
                                : <View style={styles.checkboxEmpty} />}
                            <Text style={styles.agreeText}>I agree to deliver as per the brief and DigiTag collab terms.</Text>
                        </TouchableOpacity>
                    </ScrollView>

                    {/* Submit bar */}
                    <LinearGradient
                        pointerEvents="box-none"
                        colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.92)', '#05070F']}
                        locations={[0, 0.25, 1]}
                        style={[styles.submitBar, { paddingBottom: Math.max(insets.bottom, 10) }]}
                    >
                        <TouchableOpacity onPress={submit} disabled={!ctaActive || submitting} activeOpacity={0.85} style={styles.submitShadow}>
                            <LinearGradient
                                colors={ctaActive ? ['#1A8CFF', '#6C47FF'] : ['#2A3350', '#2A3350']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={styles.submitBtn}
                            >
                                {submitting ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <>
                                        <Text style={styles.submitText}>{ctaLabel}</Text>
                                        {editable && <SvgXml xml={APPLY_COLLAB_SVGS.send} width={16} height={16} />}
                                    </>
                                )}
                            </LinearGradient>
                        </TouchableOpacity>
                        <Text style={styles.escrowNote}>{item?.brandUser?.role === 'AGENCY' ? 'The TeamC team connects you with the agency to agree payment and timeline' : 'You agree the payment and timeline with the brand in chat'}</Text>
                    </LinearGradient>
                </KeyboardAvoidingView>
            )}

            {/* Add sample link */}
            <Modal visible={linkOpen} transparent animationType="fade" onRequestClose={() => setLinkOpen(false)}>
                <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
                    <Pressable style={styles.sheetBackdrop} onPress={() => setLinkOpen(false)}>
                        <Pressable style={[styles.sheet, { paddingBottom: 20 + insets.bottom }]}>
                            <Text style={styles.sheetTitle}>Add sample work</Text>
                            <Text style={styles.sheetHint}>Paste a link to a Reel, video or post you made.</Text>
                            <TextInput
                                value={linkDraft}
                                onChangeText={setLinkDraft}
                                autoFocus
                                autoCapitalize="none"
                                autoCorrect={false}
                                keyboardType="url"
                                placeholder="https://instagram.com/reel/…"
                                placeholderTextColor="#4D5A80"
                                style={styles.linkInput}
                                onSubmitEditing={addLink}
                            />
                            <TouchableOpacity onPress={addLink} activeOpacity={0.85}>
                                <LinearGradient colors={['#1A8CFF', '#6C47FF']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.sheetBtn}>
                                    <Text style={styles.submitText}>Add link</Text>
                                </LinearGradient>
                            </TouchableOpacity>
                        </Pressable>
                    </Pressable>
                </KeyboardAvoidingView>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: '#000' },
    glow: { position: 'absolute', top: -250, right: -150, width: 540, height: 460 },

    topBar: { backgroundColor: '#000', overflow: 'hidden', borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)', zIndex: 1 },
    topRow: { height: 59, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 3 },
    roundBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.12)',
        backgroundColor: 'rgba(255,255,255,0.08)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    topTitle: { flex: 1, textAlign: 'center', color: '#fff', fontSize: 18, lineHeight: 24, fontFamily: fonts.semibold },

    missing: { alignItems: 'center', marginTop: 80, gap: 6, paddingHorizontal: 24 },
    missingTitle: { color: '#fff', fontSize: 15, fontFamily: fonts.semibold },
    missingText: { color: '#A9B8DA', fontSize: 12, fontFamily: fonts.regular },

    content: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 140 },

    hero: {
        minHeight: 196,
        paddingBottom: 14,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: 14,
        paddingTop: 14,
        overflow: 'hidden',
    },
    heroDeco: { position: 'absolute', left: -1, top: -1 },
    brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    logo: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    logoInitial: { position: 'absolute', color: '#fff', fontSize: 18, fontFamily: fonts.semibold },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    brandName: { color: '#fff', fontSize: 15, lineHeight: 20, fontFamily: fonts.semibold, flexShrink: 1 },
    heroSub: { color: '#D3E0FF', fontSize: 11, lineHeight: 16, fontFamily: fonts.regular, marginTop: 2 },
    heroTitle: { color: '#fff', fontSize: 17, lineHeight: 24, fontFamily: fonts.semibold, marginTop: 16, marginBottom: 6 },
    earnRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
    heroAmount: { color: '#fff', fontSize: 26, lineHeight: 34, fontFamily: fonts.bold, flexShrink: 1 },
    heroPer: { color: '#D3E0FF', fontSize: 11, lineHeight: 16, fontFamily: fonts.regular },
    heroFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 10 },
    spots: { flexShrink: 1 },
    spotsText: { color: '#D3E0FF', fontSize: 10.5, lineHeight: 14, fontFamily: fonts.regular },
    spotsTrack: { width: 150, height: 6, borderRadius: 3, marginTop: 2, backgroundColor: 'rgba(255,255,255,0.2)', overflow: 'hidden' },
    spotsFill: { height: 6, borderRadius: 3, backgroundColor: '#22C55E' },
    escrow: {
        height: 26,
        borderRadius: 13,
        paddingHorizontal: 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: 'rgba(10,18,54,0.45)',
    },
    escrowText: { color: '#fff', fontSize: 10.5, lineHeight: 16, fontFamily: MEDIUM },

    heading: { color: '#fff', fontSize: 15, lineHeight: 22, fontFamily: fonts.semibold, marginTop: 20, marginBottom: 10 },
    card: { borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 14, paddingVertical: 14 },

    delivRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    delivIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(26,140,255,0.16)' },
    delivTitle: { color: '#fff', fontSize: 13, lineHeight: 18, fontFamily: MEDIUM },
    delivHint: { color: '#A9B8DA', fontSize: 11, lineHeight: 16, fontFamily: fonts.regular, marginTop: 2 },
    rowDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.08)', marginTop: 7, marginBottom: 8 },

    timeline: { height: 84, flexDirection: 'row', alignItems: 'flex-start', paddingTop: 16, paddingBottom: 0 },
    timeCol: { flex: 1, paddingLeft: 0, gap: 4 },
    timeDivider: { width: 1, height: 44, marginTop: 2, backgroundColor: 'rgba(255,255,255,0.08)', marginRight: 11 },
    timeLabel: { color: '#A9B8DA', fontSize: 11, lineHeight: 16, fontFamily: fonts.regular },
    timeValue: { color: '#fff', fontSize: 14, lineHeight: 20, fontFamily: fonts.semibold },

    reqHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 24, marginBottom: 12 },
    matchPill: { height: 24, borderRadius: 12, paddingHorizontal: 10, justifyContent: 'center', backgroundColor: 'rgba(34,197,94,0.14)' },
    matchPillText: { color: '#22C55E', fontSize: 10.5, lineHeight: 16, fontFamily: fonts.semibold },
    reqWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    reqChip: {
        height: 32,
        borderRadius: 16,
        paddingLeft: 8,
        paddingRight: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.12)',
        backgroundColor: '#121A3D',
    },
    reqText: { color: '#fff', fontSize: 12, lineHeight: 18, fontFamily: MEDIUM },

    sectionDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.08)', marginTop: 20, marginBottom: 16 },

    labelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
    fieldLabel: { color: '#A9B8DA', fontSize: 12, lineHeight: 18, fontFamily: MEDIUM, marginBottom: 8 },
    fieldHint: { color: '#A9B8DA', fontSize: 11, lineHeight: 18, fontFamily: fonts.regular, marginBottom: 8 },
    optional: { color: '#7C89AD', fontSize: 11, lineHeight: 18, fontFamily: fonts.regular, marginBottom: 8 },

    quoteBox: {
        height: 52,
        borderRadius: 14,
        borderWidth: 1.4,
        borderColor: 'rgba(255,255,255,0.12)',
        backgroundColor: '#121A3D',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
    },
    quoteBoxActive: { borderColor: '#1A8CFF' },
    rupee: { color: '#A9B8DA', fontSize: 18, lineHeight: 26, fontFamily: MEDIUM, marginRight: 8 },
    quoteInput: { flex: 1, color: '#fff', fontSize: 18, fontFamily: fonts.semibold, paddingVertical: 0 },
    budgetBadge: { height: 24, borderRadius: 12, paddingHorizontal: 10, justifyContent: 'center', backgroundColor: 'rgba(34,197,94,0.14)' },
    budgetBadgeWarn: { backgroundColor: 'rgba(255,177,59,0.14)' },
    budgetBadgeText: { color: '#22C55E', fontSize: 10.5, lineHeight: 16, fontFamily: MEDIUM },

    pitchBox: {
        height: 120,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.12)',
        backgroundColor: '#121A3D',
        paddingHorizontal: 14,
        paddingTop: 12,
        paddingBottom: 28,
    },
    pitchInput: { flex: 1, color: '#fff', fontSize: 12.5, lineHeight: 20, fontFamily: fonts.regular, padding: 0 },
    counter: { position: 'absolute', right: 15, bottom: 13, color: '#7C89AD', fontSize: 10.5, lineHeight: 14, fontFamily: fonts.regular },

    samples: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    tile: { height: 96, borderRadius: 16, overflow: 'hidden', alignItems: 'center' },
    play: { width: 32, height: 32, borderRadius: 16, marginTop: 32, backgroundColor: 'rgba(0,0,0,0.35)' },
    tileLabel: { position: 'absolute', left: 10, right: 10, top: 72, color: '#fff', fontSize: 10, lineHeight: 14, fontFamily: MEDIUM },
    tileRemove: {
        position: 'absolute',
        top: 6,
        right: 6,
        width: 20,
        height: 20,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(0,0,0,0.4)',
    },
    tileRemoveText: { color: '#fff', fontSize: 14, lineHeight: 16, fontFamily: fonts.semibold },
    addTile: {
        justifyContent: 'center',
        gap: 8,
        borderWidth: 1.2,
        borderStyle: 'dashed',
        borderColor: 'rgba(255,255,255,0.25)',
        backgroundColor: '#121A3D',
    },
    addText: { color: '#8FC3FF', fontSize: 11, lineHeight: 16, fontFamily: MEDIUM },

    agreeRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 24 },
    checkboxEmpty: { width: 18, height: 18, borderRadius: 5, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.35)' },
    agreeText: { flex: 1, color: '#C9D6F2', fontSize: 11.5, lineHeight: 18, fontFamily: fonts.regular, marginTop: -1 },

    submitBar: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 24, paddingHorizontal: 16 },
    submitShadow: {
        borderRadius: 27,
        shadowColor: '#1A8CFF',
        shadowOpacity: 0.4,
        shadowRadius: 9,
        shadowOffset: { width: 0, height: 6 },
        elevation: 6,
    },
    submitBtn: { height: 54, borderRadius: 27, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    submitText: { color: '#fff', fontSize: 15, lineHeight: 24, fontFamily: fonts.semibold },
    escrowNote: { color: '#A9B8DA', fontSize: 10.5, lineHeight: 14, fontFamily: fonts.regular, textAlign: 'center', marginTop: 6 },

    sheetBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
    sheet: {
        backgroundColor: '#121A3D',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.12)',
        paddingHorizontal: 20,
        paddingTop: 18,
        gap: 12,
    },
    sheetTitle: { color: '#fff', fontSize: 16, fontFamily: fonts.semibold },
    sheetHint: { color: '#A9B8DA', fontSize: 12, fontFamily: fonts.regular, marginTop: -6 },
    linkInput: {
        height: 48,
        borderRadius: 14,
        borderWidth: 1.4,
        borderColor: '#1A8CFF',
        backgroundColor: '#0B1028',
        color: '#fff',
        paddingHorizontal: 14,
        fontSize: 13,
        fontFamily: fonts.regular,
    },
    sheetBtn: { height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});

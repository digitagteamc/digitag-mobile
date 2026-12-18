/**
 * Campaign Screen — Brand role
 * Design: Figma node 5529-1231
 *
 * Features:
 *  - Header with title "Campaign" & megaphone icon
 *  - Tab switcher: "Hire Agencies" | "Hire Creators"
 *  - List of campaigns with brand profile header, status tag ("Actively Reviewing"),
 *    view count, category badge, 2x2 requirement detail grid, excerpt text, and a "View Responses" gradient CTA
 *    that opens the creators/freelancers who tapped Interested (accepting one opens chat).
 */
import EditCampaignSheet from '../../Components/campaign/EditCampaignSheet';
import { companyAccent } from '../../services/roles';
import { closesIn } from '../../Components/campaign/deadline';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    ListRenderItemInfo,
    RefreshControl,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { deletePost, getMyBrandRequirements, updatePostStatus, type CampaignSummary } from '../../services/userService';
import { fonts, palette } from '../../theme/colors';

const BLUE = '#1A8CFF';
const PURPLE = '#6633E5';
const ACTIVE_BORDER = BLUE;
const CARD_BG = '#1A1A1A';
const GRID_CELL_BG = '#272728';
const STATUS_BG = '#2E2E2D';
const NAV_BAR_OFFSET = 24;

type TabKey = 'agencies' | 'creators';
type ManageAction = 'close' | 'reopen' | 'complete' | 'delete' | 'edit' | 'duplicate';
type StatusFilter = 'active' | 'closed' | 'done' | 'all';

interface Campaign {
    id: string;
    receiverId?: string;
    brandName?: string;
    brandAvatar?: string;
    jobTitle?: string;
    status?: string;
    viewCount?: number;
    category?: string;
    targetType?: 'AGENCIES' | 'CREATORS';
    brandCollabWith?: string;
    noOfCreators?: string;
    deliverables?: string;
    message?: string;
    pitchCount?: number;
    applyBy?: string | null;
    imageUrls?: string[];
    // Raw values for the Edit sheet.
    budget?: string | null;
    creatorCountMin?: number | null;
    creatorCountMax?: number | null;
    filledCount?: number;
    freelancersCanSee?: boolean;
    // Response counts + stats (GET /brand-requirements/mine).
    newCount?: number;
    savedCount?: number;
    hiredCount?: number;
    avgQuote?: number | null;
}

const DEFAULT_AVATAR = require('../../assets/defaultavatar.png');

function formatCampaign(raw: any): Campaign {
    const min = raw.creatorCountMin;
    const max = raw.creatorCountMax;
    const who = [raw.genderPreference && !/^any$/i.test(raw.genderPreference) ? raw.genderPreference : null, raw.targetType === 'AGENCIES' ? 'Agencies' : 'Creators']
        .filter(Boolean).join(' ');
    const count = min && max && min !== max ? `${min} - ${max}` : (max ?? min ?? null);
    return {
        id: raw.id,
        receiverId: raw.brandUser?.id ?? raw.brandUserId,
        brandName: raw.brandUser?.brandProfile?.name ?? 'Your brand',
        brandAvatar: raw.brandUser?.brandProfile?.profilePicture ?? undefined,
        jobTitle: raw.title ?? undefined,
        status: raw.status ?? 'ACTIVE',
        applyBy: raw.applyBy ?? null,
        imageUrls: Array.isArray(raw.imageUrls) ? raw.imageUrls : [],
        budget: raw.budget ?? null,
        creatorCountMin: raw.creatorCountMin ?? null,
        creatorCountMax: raw.creatorCountMax ?? null,
        filledCount: raw.filledCount ?? 0,
        freelancersCanSee: raw.freelancersCanSee !== false,
        newCount: raw.newCount ?? 0,
        savedCount: raw.savedCount ?? 0,
        hiredCount: raw.hiredCount ?? raw.filledCount ?? 0,
        avgQuote: raw.avgQuote ?? null,
        viewCount: raw.viewCount ?? 0,
        category: raw.category ?? undefined,
        targetType: raw.targetType ?? 'CREATORS',
        brandCollabWith: raw.freelancersCanSee
            ? 'Visible to creators & freelancers'
            : 'Visible only to creators',
        noOfCreators: count != null ? `${count} ${who}` : undefined,
        deliverables: raw.deliverables ?? undefined,
        message: raw.message ?? undefined,
        pitchCount: raw.pitchCount ?? 0,
    };
}

/* ─── Sub-components ──────────────────────────────────────────── */

function TabBar({ active, onPress }: { active: TabKey; onPress: (k: TabKey) => void }) {
    return (
        <View style={tbStyles.wrap}>
            {(['agencies', 'creators'] as TabKey[]).map((key) => {
                const label = key === 'agencies' ? 'Hire Agencies' : 'Hire Creators';
                const isActive = active === key;
                return (
                    <TouchableOpacity
                        key={key}
                        activeOpacity={0.8}
                        onPress={() => onPress(key)}
                        style={[tbStyles.tab, isActive && tbStyles.tabActive]}
                    >
                        <Text style={[tbStyles.label, isActive && tbStyles.labelActive]}>{label}</Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}

const tbStyles = StyleSheet.create({
    wrap: {
        flexDirection: 'row',
        backgroundColor: '#272728',
        borderRadius: 16,
        marginHorizontal: 16,
        marginBottom: 16,
        overflow: 'hidden',
    },
    tab: {
        flex: 1,
        paddingVertical: 14,
        alignItems: 'center',
        justifyContent: 'center',
    },
    tabActive: {
        borderBottomWidth: 3,
        borderBottomColor: ACTIVE_BORDER,
        borderRadius: 12,
    },
    label: {
        fontSize: 14,
        fontFamily: fonts.regular,
        color: 'rgba(255,255,255,0.6)',
    },
    labelActive: {
        color: '#FFFFFF',
    },
});

/* ── Grid Cell ──
   Content only — no background or corner radius of its own. The divider
   lines between cells live on the wrapping grid (see cardStyles.grid /
   gridRow), so the 2x2 layout reads as one card split by a cross rather
   than 4 separately-boxed tiles with gaps between them. `last` drops the
   right-hand border for the second cell in each row. */
function GridCell({ title, value, last }: { title: string; value: string; last?: boolean }) {
    return (
        <View style={[gcStyles.cell, !last && gcStyles.cellDivider]}>
            <Text style={gcStyles.title} numberOfLines={1}>{title}</Text>
            <Text style={gcStyles.value} numberOfLines={2}>{value}</Text>
        </View>
    );
}

const gcStyles = StyleSheet.create({
    cell: {
        flex: 1,
        paddingHorizontal: 14,
        paddingVertical: 12,
        gap: 4,
        minHeight: 84,
        justifyContent: 'center',
    },
    cellDivider: {
        borderRightWidth: 1,
        borderRightColor: 'rgba(255,255,255,0.08)',
    },
    title: {
        fontSize: 11,
        fontFamily: fonts.regular,
        color: '#FFFFFF',
    },
    value: {
        fontSize: 14,
        fontFamily: fonts.regular,
        color: '#A1A2A4',
        lineHeight: 18,
    },
});

/* ── Campaign Card ── */
function CampaignCard({ item, onViewResponses, onManage }: {
    item: Campaign;
    onViewResponses: (id: string) => void;
    onManage: (item: Campaign, action: ManageAction) => void;
}) {
    const isActive = (item.status ?? 'ACTIVE') === 'ACTIVE';
    const closing = isActive ? closesIn(item.applyBy) : null;
    const statusLabel = isActive ? 'Actively Reviewing' : item.status === 'COMPLETED' ? 'Completed' : 'Closed';

    return (
        <View style={cardStyles.card}>
            {/* ── Top row: avatar + name + views ── */}
            <View style={cardStyles.topRow}>
                <Image
                    source={item.brandAvatar ? { uri: item.brandAvatar } : DEFAULT_AVATAR}
                    style={cardStyles.avatar}
                />
                <View style={cardStyles.brandInfo}>
                    <View style={cardStyles.nameRow}>
                        <Text style={cardStyles.brandName} numberOfLines={1}>{item.brandName}</Text>
                        <Ionicons name="shield-checkmark" size={14} color="#FFFFFF" style={{ marginLeft: 4 }} />
                    </View>
                    <View style={cardStyles.jobRow}>
                        <Ionicons name="briefcase-outline" size={12} color="#A1A2A4" />
                        <Text style={cardStyles.jobTitle} numberOfLines={1}>{item.jobTitle || 'Untitled campaign'}</Text>
                    </View>
                </View>
                <View style={cardStyles.viewsCol}>
                    <Ionicons name="eye" size={14} color="#A1A2A4" />
                    <Text style={cardStyles.viewsText}>{item.viewCount} views</Text>
                </View>
            </View>

            {/* ── Status badge ── */}
            <View style={cardStyles.statusRow}>
                <View style={[cardStyles.statusBadge, !isActive && cardStyles.statusBadgeClosed]}>
                    <Ionicons name="headset-outline" size={13} color={isActive ? '#00A401' : palette.textMuted} />
                    <Text style={[cardStyles.statusText, !isActive && cardStyles.statusTextClosed]}>
                        {statusLabel}
                    </Text>
                </View>
                {!!closing && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 10 }}>
                        <Ionicons name="time-outline" size={13} color={closing.urgent ? '#FF5A5F' : '#A1A2A4'} />
                        <Text style={{ fontSize: 12, fontFamily: fonts.medium, color: closing.urgent ? '#FF5A5F' : '#A1A2A4' }}>{closing.label}</Text>
                    </View>
                )}
            </View>

            {/* ── Activity: what needs attention + funnel ── */}
            <View style={cardStyles.statsStrip}>
                <StatCell label="Views" value={String(item.viewCount ?? 0)} />
                <StatCell label="Responses" value={String(item.pitchCount ?? 0)} />
                <StatCell
                    label="Hired"
                    value={item.creatorCountMax ? `${item.hiredCount ?? 0}/${item.creatorCountMax}` : String(item.hiredCount ?? 0)}
                />
                <StatCell label="Avg quote" value={item.avgQuote != null ? formatInr(item.avgQuote) : '—'} last />
            </View>
            {((item.newCount ?? 0) > 0 || (item.savedCount ?? 0) > 0) && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
                    {(item.newCount ?? 0) > 0 && (
                        <View style={cardStyles.newPill}>
                            <View style={cardStyles.newDot} />
                            <Text style={cardStyles.newPillText}>{item.newCount} new to review</Text>
                        </View>
                    )}
                    {(item.savedCount ?? 0) > 0 && (
                        <Text style={{ color: '#A1A2A4', fontSize: 12, fontFamily: fonts.medium }}>{item.savedCount} saved for later</Text>
                    )}
                </View>
            )}

            {/* ── Campaign images ── */}
            {!!item.imageUrls?.length && (
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                    {item.imageUrls.map((url) => (
                        <Image key={url} source={{ uri: url }} style={{ width: 64, height: 64, borderRadius: 10, backgroundColor: '#1c1c1c' }} />
                    ))}
                </View>
            )}

            {/* ── Looking for ── */}
            <View style={cardStyles.lookingContainer}>
                <Text style={cardStyles.lookingLabel}>Looking for</Text>
                <View style={cardStyles.categoryPill}>
                    <Ionicons name="shapes-outline" size={16} color="#FFFFFF" />
                    <Text style={cardStyles.categoryText}>{item.category || 'Any category'}</Text>
                </View>
            </View>

            {/* ── 2×2 Info grid ── */}
            <View style={cardStyles.grid}>
                <View style={[cardStyles.gridRow, cardStyles.gridRowDivider]}>
                    <GridCell title="Brand Collab with" value={item.brandCollabWith ?? '—'} />
                    <GridCell title="Category" value={item.category ?? 'Any'} last />
                </View>
                <View style={cardStyles.gridRow}>
                    <GridCell title="No.of Creators" value={item.noOfCreators ?? 'Not set'} />
                    <GridCell title="Deliverables" value={item.deliverables ?? 'Not set'} last />
                </View>
            </View>

            {/* ── Description / Pitch ── */}
            {!!item.message && (
                <View style={cardStyles.descBox}>
                    <Text style={cardStyles.descText} numberOfLines={3}>
                        <Text style={{ color: '#D1D2D4' }}>Hi,{'\n'}{item.message} </Text>
                        <Text style={cardStyles.seeMore}>See more</Text>
                    </Text>
                </View>
            )}

            {/* ── Manage ── */}
            <View style={cardStyles.manageRow}>
                {isActive ? (
                    <>
                        <TouchableOpacity style={cardStyles.manageBtn} activeOpacity={0.8} onPress={() => onManage(item, 'complete')}>
                            <Ionicons name="checkmark-done-outline" size={15} color="#FFFFFF" />
                            <Text style={cardStyles.manageText}>Mark done</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={cardStyles.manageBtn} activeOpacity={0.8} onPress={() => onManage(item, 'close')}>
                            <Ionicons name="pause-circle-outline" size={15} color="#FFFFFF" />
                            <Text style={cardStyles.manageText}>Close</Text>
                        </TouchableOpacity>
                    </>
                ) : (
                    <TouchableOpacity style={cardStyles.manageBtn} activeOpacity={0.8} onPress={() => onManage(item, 'reopen')}>
                        <Ionicons name="play-circle-outline" size={15} color="#FFFFFF" />
                        <Text style={cardStyles.manageText}>Reopen</Text>
                    </TouchableOpacity>
                )}
                {item.status !== 'COMPLETED' && (
                    <TouchableOpacity style={cardStyles.manageBtn} activeOpacity={0.8} onPress={() => onManage(item, 'edit')}>
                        <Ionicons name="create-outline" size={15} color="#FFFFFF" />
                        <Text style={cardStyles.manageText}>Edit</Text>
                    </TouchableOpacity>
                )}
                {!isActive && (
                    <TouchableOpacity style={cardStyles.manageBtn} activeOpacity={0.8} onPress={() => onManage(item, 'duplicate')}>
                        <Ionicons name="copy-outline" size={15} color="#FFFFFF" />
                        <Text style={cardStyles.manageText}>Post again</Text>
                    </TouchableOpacity>
                )}
                <TouchableOpacity style={[cardStyles.manageBtn, cardStyles.manageDanger]} activeOpacity={0.8} onPress={() => onManage(item, 'delete')}>
                    <Ionicons name="trash-outline" size={15} color="#FF5A5A" />
                    <Text style={[cardStyles.manageText, { color: '#FF5A5A' }]}>Delete</Text>
                </TouchableOpacity>
            </View>

            {/* ── CTA ── */}
            <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => onViewResponses(item.id)}
                style={cardStyles.ctaWrap}
            >
                <LinearGradient
                    colors={[BLUE, PURPLE]}
                    start={{ x: 0.2, y: 0 }}
                    end={{ x: 0.85, y: 0 }}
                    style={cardStyles.ctaGrad}
                >
                    <Text style={cardStyles.ctaText}>
                        {(item.newCount ?? 0) > 0
                            ? `Review ${item.newCount} new response${item.newCount === 1 ? '' : 's'}`
                            : `View Responses${item.pitchCount ? ` (${item.pitchCount})` : ''}`}
                    </Text>
                </LinearGradient>
            </TouchableOpacity>
        </View>
    );
}

const formatInr = (n: number) =>
    n >= 100000 ? `₹${(n / 100000).toFixed(n % 100000 ? 1 : 0)}L` : n >= 1000 ? `₹${Math.round(n / 1000)}K` : `₹${n}`;

function StatCell({ label, value, last }: { label: string; value: string; last?: boolean }) {
    return (
        <View style={[cardStyles.statCell, !last && cardStyles.statCellDivider]}>
            <Text style={cardStyles.statValue} numberOfLines={1}>{value}</Text>
            <Text style={cardStyles.statLabel} numberOfLines={1}>{label}</Text>
        </View>
    );
}

const cardStyles = StyleSheet.create({
    statsStrip: { flexDirection: 'row', marginTop: 12, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.04)', paddingVertical: 10 },
    statCell: { flex: 1, alignItems: 'center' },
    statCellDivider: { borderRightWidth: 1, borderRightColor: 'rgba(255,255,255,0.08)' },
    statValue: { color: '#FFFFFF', fontSize: 15, fontFamily: fonts.semibold },
    statLabel: { color: '#A1A2A4', fontSize: 11, fontFamily: fonts.regular, marginTop: 2 },
    newPill: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 26, paddingHorizontal: 10, borderRadius: 13, backgroundColor: 'rgba(255,90,95,0.14)' },
    newDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#FF5A5F' },
    newPillText: { color: '#FF8A8E', fontSize: 12, fontFamily: fonts.semibold },
    manageRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        marginTop: 14,
    },
    manageBtn: {
        flexGrow: 1,
        flexBasis: '45%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        height: 36,
        borderRadius: 18,
        backgroundColor: GRID_CELL_BG,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
    },
    manageDanger: {
        borderColor: 'rgba(255,90,90,0.35)',
        backgroundColor: 'rgba(255,90,90,0.08)',
    },
    manageText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontFamily: fonts.medium,
    },
    card: {
        backgroundColor: CARD_BG,
        borderRadius: 16,
        padding: 16,
        marginHorizontal: 16,
        marginBottom: 20,
        gap: 12,
    },
    topRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
    },
    avatar: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: '#2E2E2D',
    },
    brandInfo: {
        flex: 1,
        gap: 4,
        justifyContent: 'center',
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    brandName: {
        fontSize: 18,
        fontFamily: fonts.medium,
        color: '#FFFFFF',
    },
    jobRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    jobTitle: {
        fontSize: 12,
        fontFamily: fonts.regular,
        color: '#A1A2A4',
        flex: 1,
    },
    viewsCol: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginTop: 4,
    },
    viewsText: {
        fontSize: 12,
        fontFamily: fonts.small,
        color: '#A1A2A4',
    },
    statusRow: {
        flexDirection: 'row',
        marginTop: -4,
        marginLeft: 68,
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: STATUS_BG,
        borderRadius: 10,
        paddingHorizontal: 8,
        paddingVertical: 6,
    },
    statusBadgeClosed: {
        backgroundColor: 'rgba(255,255,255,0.06)',
    },
    statusText: {
        fontSize: 12,
        fontFamily: fonts.small,
        color: '#00A401',
    },
    statusTextClosed: {
        color: palette.textMuted,
    },
    lookingContainer: {
        marginTop: 6,
        gap: 6,
    },
    lookingLabel: {
        fontSize: 12,
        fontFamily: fonts.small,
        color: '#A9A9A9',
    },
    categoryPill: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#363636',
        borderWidth: 1,
        borderColor: '#535457',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
        gap: 10,
    },
    categoryText: {
        fontSize: 16,
        fontFamily: fonts.small,
        color: '#FFFFFF',
        flex: 1,
    },
    grid: {
        backgroundColor: GRID_CELL_BG,
        borderRadius: 16,
        marginTop: 4,
        overflow: 'hidden',
    },
    gridRow: {
        flexDirection: 'row',
    },
    gridRowDivider: {
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.08)',
    },
    descBox: {
        backgroundColor: '#363636',
        borderWidth: 1,
        borderColor: '#535457',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    descText: {
        fontSize: 12,
        fontFamily: fonts.small,
        lineHeight: 18,
    },
    seeMore: {
        color: '#F26930',
        fontFamily: fonts.regular,
    },
    ctaWrap: {
        borderRadius: 26,
        overflow: 'hidden',
        shadowColor: 'rgba(26,140,255,0.4)',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 1,
        shadowRadius: 18,
        elevation: 8,
        marginTop: 4,
    },
    ctaGrad: {
        height: 52,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 26,
    },
    ctaText: {
        fontSize: 16,
        fontFamily: fonts.medium,
        color: '#FFFFFF',
    },
});

/* ─── Empty state ──────────────────────────────────────────────── */
function EmptyState({ tab, filter }: { tab: TabKey; filter: StatusFilter }) {
    const title = { active: 'No live campaigns', closed: 'No closed campaigns', done: 'No finished campaigns', all: 'No campaigns yet' }[filter];
    const sub = filter === 'active' || filter === 'all'
        ? (tab === 'agencies' ? 'Post a campaign to hire an agency.' : 'Post a campaign and creators can start responding.')
        : 'Campaigns you close or mark done show up here.';
    return (
        <View style={emStyles.wrap}>
            <Ionicons name="megaphone-outline" size={48} color={palette.textMuted} />
            <Text style={emStyles.title}>{title}</Text>
            <Text style={emStyles.sub}>{sub}</Text>
        </View>
    );
}

const emStyles = StyleSheet.create({
    wrap: { alignItems: 'center', justifyContent: 'center', paddingTop: 60, gap: 12 },
    title: { fontSize: 16, fontFamily: fonts.semibold, color: palette.textSecondary },
    sub: { fontSize: 13, fontFamily: fonts.regular, color: palette.textMuted, textAlign: 'center', paddingHorizontal: 32 },
});

/* ─── Header ──────────────────────────────────────────────────── */
function PageHeader({ onBack }: { onBack: () => void }) {
    return (
        <View style={hdrStyles.wrap}>
            <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={hdrStyles.backBtn}>
                <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <View style={hdrStyles.iconWrap}>
                <Ionicons name="megaphone-outline" size={54} color="#FFFFFF" />
            </View>
            <Text style={hdrStyles.title}>Campaign</Text>
        </View>
    );
}

const hdrStyles = StyleSheet.create({
    wrap: {
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 16,
    },
    backBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 8,
    },
    iconWrap: {
        marginVertical: 4,
    },
    title: {
        fontSize: 28,
        fontFamily: fonts.semibold,
        color: '#FFFFFF',
    },
});

/* ─── Main Screen ─────────────────────────────────────────────── */
export default function CampaignScreen() {
    const router = useRouter();
    const { token, userRole } = useAuth();
    const [editing, setEditing] = useState<Campaign | null>(null);

    const [activeTab, setActiveTab] = useState<TabKey>('creators');
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [summary, setSummary] = useState<CampaignSummary | null>(null);
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('active');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const load = useCallback(async (silent = false) => {
        if (!token) {
            setCampaigns([]);
            setLoading(false);
            return;
        }
        if (!silent) setLoading(true);

        const targetType = activeTab === 'agencies' ? 'AGENCIES' : 'CREATORS';

        // The brand's own posted requirements — empty shows EmptyState rather
        // than sample cards, since every card here now opens real responses.
        const mineRes = await getMyBrandRequirements(token, {
            targetType,
            ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
        });
        const mineItems: Campaign[] = (mineRes.success ? mineRes.data : [])
            .filter((r: any) => r.targetType === targetType)
            .map(formatCampaign);

        setCampaigns(mineItems);
        if (mineRes.success) setSummary(mineRes.summary ?? null);
        setLoading(false);
        setRefreshing(false);
    }, [token, activeTab, statusFilter]);

    useEffect(() => { load(); }, [load]);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        load(true);
    }, [load]);

    const handleViewResponses = useCallback((id: string) => {
        router.push({ pathname: '/requirement-responses', params: { requirementId: id } } as any);
    }, [router]);

    const handleManage = useCallback((item: Campaign, action: ManageAction) => {
        if (!token) return;
        if (action === 'edit') { setEditing(item); return; }
        if (action === 'duplicate') {
            router.push({ pathname: '/Brand-Create-Campaign', params: { duplicateId: item.id } } as any);
            return;
        }
        // Reopening a campaign whose spots are all filled would close again straight away —
        // send them to Edit to add spots first.
        const max = item.creatorCountMax ?? 0;
        if (action === 'reopen' && item.status === 'CLOSED' && max > 0 && (item.filledCount ?? 0) >= max) {
            Alert.alert('All spots are filled', `You've hired ${item.filledCount} of ${max}. Add more spots to reopen this campaign.`, [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Add spots', onPress: () => setEditing(item) },
            ]);
            return;
        }
        const run = async (opts: { declinePending?: boolean } = {}) => {
            const res = action === 'delete'
                ? await deletePost(item.id, token)
                : await updatePostStatus(token, item.id, action === 'reopen' ? 'OPEN' : action === 'complete' ? 'COMPLETED' : 'CLOSED', opts);
            if (!res.success) {
                Alert.alert('Could not update campaign', res.error || 'Please try again.');
                return;
            }
            load(true);
        };
        if (action === 'close' && (item.pitchCount ?? 0) > 0) {
            Alert.alert(
                'Close this campaign?',
                'Creators will stop seeing it. What about people still waiting for your reply?\n\nIf you review later, anyone you haven\'t answered within 7 days is told the campaign closed.',
                [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Close, review later', onPress: () => run() },
                    { text: 'Close & decline waiting', style: 'destructive', onPress: () => run({ declinePending: true }) },
                ],
            );
            return;
        }
        const copy = {
            close: ['Close this campaign?', 'Creators will stop seeing it and can no longer respond. You can reopen it later.', 'Close'],
            complete: ['Mark campaign as done?', 'It moves to your past campaigns and stops taking new responses. Anyone still waiting is told the campaign has finished hiring.', 'Mark done'],
            delete: ['Delete this campaign?', 'It will be removed for everyone. Anyone still waiting is told it was closed; responses you already accepted stay in your chats.', 'Delete'],
            reopen: ['Reopen this campaign?', item.applyBy && new Date(item.applyBy).getTime() <= Date.now() ? 'Its deadline has passed, so it reopens with a new deadline 7 days from today.' : 'Creators will be able to see it and respond again.', 'Reopen'],
        }[action];
        Alert.alert(copy[0], copy[1], [
            { text: 'Cancel', style: 'cancel' },
            { text: copy[2], style: action === 'delete' ? 'destructive' : 'default', onPress: () => run() },
        ]);
    }, [token, load, router]);

    const renderItem = useCallback(({ item }: ListRenderItemInfo<Campaign>) => (
        <CampaignCard item={item} onViewResponses={handleViewResponses} onManage={handleManage} />
    ), [handleViewResponses, handleManage]);


    return (
        <SafeAreaView style={styles.safe} edges={['top']}>
            {/* Header */}
            <PageHeader onBack={() => router.back()} />

            {/* Tab switcher */}
            <TabBar active={activeTab} onPress={(k) => { setActiveTab(k); }} />

            {/* Quotation requests sent to TV / YouTube channels (Brand only: agencies have no channel access) */}
            {userRole !== 'AGENCY' && (
            <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => router.push('/my-ad-requests' as any)}
                style={styles.adRequestsLink}
            >
                <Ionicons name="tv-outline" size={16} color="#FFFFFF" />
                <Text style={styles.adRequestsText}>Channel ad requests & quotations</Text>
                <Ionicons name="chevron-forward" size={16} color="#A1A2A4" />
            </TouchableOpacity>
            )}

            {/* Dashboard: what needs attention across all campaigns */}
            {!!summary && (
                <View style={styles.dashRow}>
                    <DashTile value={summary.newResponses} label="New responses" hot={summary.newResponses > 0} />
                    <DashTile value={summary.live} label="Live" />
                    <DashTile value={summary.closingSoon} label="Closing soon" hot={summary.closingSoon > 0} />
                    <DashTile value={summary.hired} label="Hired" />
                </View>
            )}
            <View style={styles.filterRow}>
                {([
                    ['active', 'Active', summary?.byStatus.active],
                    ['closed', 'Closed', summary?.byStatus.closed],
                    ['done', 'Done', summary?.byStatus.done],
                    ['all', 'All', undefined],
                ] as [StatusFilter, string, number | undefined][]).map(([key, label, n]) => (
                    <TouchableOpacity
                        key={key}
                        onPress={() => setStatusFilter(key)}
                        activeOpacity={0.8}
                        style={[styles.filterPill, statusFilter === key && styles.filterPillOn]}
                    >
                        <Text style={[styles.filterText, statusFilter === key && styles.filterTextOn]}>
                            {label}{n ? ` ${n}` : ''}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* Content */}
            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={BLUE} />
                </View>
            ) : (
                <FlatList
                    data={campaigns}
                    keyExtractor={(item) => item.id}
                    renderItem={renderItem}
                    contentContainerStyle={{
                        paddingTop: 4,
                        paddingBottom: NAV_BAR_OFFSET + 16,
                    }}
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                            tintColor={BLUE}
                        />
                    }
                    ListEmptyComponent={<EmptyState tab={activeTab} filter={statusFilter} />}
                />
            )}

            {/* Brand Bottom Nav Bar */}
            <EditCampaignSheet
                visible={!!editing}
                campaign={editing}
                accent={companyAccent(userRole)}
                onClose={() => setEditing(null)}
                onSaved={(msg) => { setEditing(null); load(true); Alert.alert('Saved', msg); }}
            />
        </SafeAreaView>
    );
}

function DashTile({ value, label, hot }: { value: number; label: string; hot?: boolean }) {
    return (
        <View style={[styles.dashTile, hot && styles.dashTileHot]}>
            <Text style={[styles.dashValue, hot && { color: '#FF8A8E' }]}>{value}</Text>
            <Text style={styles.dashLabel} numberOfLines={1}>{label}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    dashRow: { flexDirection: 'row', gap: 8, marginHorizontal: 16, marginTop: 12 },
    dashTile: { flex: 1, borderRadius: 12, paddingVertical: 10, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' },
    dashTileHot: { backgroundColor: 'rgba(255,90,95,0.10)', borderColor: 'rgba(255,90,95,0.3)' },
    dashValue: { color: '#FFFFFF', fontSize: 18, fontFamily: fonts.semibold },
    dashLabel: { color: '#A1A2A4', fontSize: 10.5, fontFamily: fonts.regular, marginTop: 2 },
    filterRow: { flexDirection: 'row', gap: 8, marginHorizontal: 16, marginTop: 12, marginBottom: 8 },
    filterPill: { height: 32, paddingHorizontal: 14, borderRadius: 16, justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
    filterPillOn: { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
    filterText: { color: '#C9CACD', fontSize: 12.5, fontFamily: fonts.medium },
    filterTextOn: { color: '#0B0B10' },
    safe: {
        flex: 1,
        backgroundColor: palette.background,
    },
    center: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    adRequestsLink: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginHorizontal: 16,
        marginBottom: 14,
        paddingHorizontal: 14,
        paddingVertical: 12,
        borderRadius: 14,
        backgroundColor: CARD_BG,
        borderWidth: 1,
        borderColor: 'rgba(26,140,255,0.35)',
    },
    adRequestsText: {
        flex: 1,
        color: '#FFFFFF',
        fontSize: 13,
        fontFamily: fonts.medium,
    },
});

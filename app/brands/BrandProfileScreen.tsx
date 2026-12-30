/**
 * BrandProfileScreen — the Brand / Agency "Profile" tab.
 *
 * Cover banner + overlapping logo, identity line, quick actions, a profile-strength
 * nudge, one stats strip, About, social links, live campaigns (with new / hired
 * counts) and brand tools. Agencies get the gold accent, brands the blue one.
 * Data: GET /brands/profile, /brands/analytics, /brand-requirements/mine, reviews.
 */
import { confirmDialog } from '@/Components/ui/ConfirmDialog';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Linking,
    Platform,
    RefreshControl,
    ScrollView,
    Share,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { closesIn } from '../../Components/campaign/deadline';
import ListYourChannelBanner from '../../Components/ListYourChannelBanner';
import ProfileReviews from '../../Components/reviews/ProfileReviews';
import { compact } from '../../Components/welcome/liveData';
import { useAuth } from '../../context/AuthContext';
import { companyLabel } from '../../services/roles';
import {
  BrandAnalytics,
  getBrandAnalytics,
  getMyBrandProfile,
  getMyBrandRequirements,
  getUserReviews,
} from '../../services/userService';
import { displayHandle, instagramUrl, youtubeUrl } from '@/services/socialLinks';

const BG = '#07070D';
const CARD = 'rgba(255,255,255,0.045)';
const BORDER = 'rgba(255,255,255,0.08)';
const TEXT = '#FFFFFF';
const SUB = '#A3A8C3';
const MUTED = '#6B7090';

const F = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
};

type Theme = {
  accent: string;
  accentSoft: string;
  cta: readonly [string, string];
  ctaText: string;
  cover: readonly [string, string, string];
};

const BRAND_THEME: Theme = {
  accent: '#4C8DFF',
  accentSoft: 'rgba(76,141,255,0.14)',
  cta: ['#1A8CFF', '#6C47FF'],
  ctaText: '#FFFFFF',
  cover: ['#1A3FA8', '#4B2BC9', '#12103A'],
};
const AGENCY_THEME: Theme = {
  accent: '#E8B04A',
  accentSoft: 'rgba(232,176,74,0.14)',
  cta: ['#F2C46B', '#D9932A'],
  ctaText: '#1A1206',
  cover: ['#8A5A12', '#5A3A0C', '#1A1206'],
};

interface BrandProfile {
  id?: string;
  name?: string;
  businessName?: string;
  category?: string;
  industry?: string;
  location?: string;
  website?: string;
  bio?: string;
  profilePicture?: string;
  partnerSince?: string;
  instagramHandle?: string;
  instagramFollowers?: number;
  youtubeHandle?: string;
  youtubeFollowers?: number;
  approvalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED';
}

interface CampaignItem {
  id: string;
  title: string;
  posted: string;
  responses: number;
  newCount: number;
  hired: number;
  spots: number | null;
  applyBy: string | null;
  image: string | null;
  status: 'Active' | 'Completed' | 'Closed';
}

interface SocialLink {
  key: string;
  label: string;
  value: string;
  icon: keyof typeof Ionicons.glyphMap;
  colors: readonly [string, string];
  url: string;
}

const STATUS_STYLE: Record<CampaignItem['status'], { bg: string; fg: string }> = {
  Active: { bg: 'rgba(34,197,94,0.14)', fg: '#22C55E' },
  Completed: { bg: 'rgba(163,168,195,0.14)', fg: SUB },
  Closed: { bg: 'rgba(255,107,112,0.12)', fg: '#FF7A7F' },
};

/* ═══════════════════════════════════════════════════════════════ */
export default function BrandProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { token, logout, userRole, userId } = useAuth();
  const kind = companyLabel(userRole); // 'Brand' | 'Agency'
  const T = userRole === 'AGENCY' ? AGENCY_THEME : BRAND_THEME;

  const [profile, setProfile] = useState<BrandProfile | null>(null);
  const [analytics, setAnalytics] = useState<BrandAnalytics | null>(null);
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [rating, setRating] = useState<{ average: number; count: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<'Active' | 'Past'>('Active');
  const [menuOpen, setMenuOpen] = useState(false);

  const fetchAll = useCallback(async () => {
    if (!token) { setLoading(false); return; }
    try {
      const [res, statsRes, campRes, revRes] = await Promise.all([
        getMyBrandProfile(token),
        getBrandAnalytics(token),
        getMyBrandRequirements(token),
        userId ? getUserReviews(token, userId) : Promise.resolve(null),
      ]);
      if (res.success && res.data) setProfile(res.data);
      if (statsRes.success && statsRes.data) setAnalytics(statsRes.data);
      if (revRes && revRes.success && revRes.summary?.count && revRes.summary.average != null) {
        setRating({ average: revRes.summary.average, count: revRes.summary.count });
      }
      if (campRes.success && Array.isArray(campRes.data)) {
        setCampaigns(campRes.data.map((r: any): CampaignItem => ({
          id: r.id,
          title: r.title || 'Untitled campaign',
          posted: new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
          responses: r.pitchCount ?? 0,
          newCount: r.newCount ?? 0,
          hired: r.hiredCount ?? r.filledCount ?? 0,
          spots: typeof r.creatorCountMax === 'number' ? r.creatorCountMax : null,
          applyBy: r.applyBy ?? null,
          image: Array.isArray(r.imageUrls) && r.imageUrls.length ? r.imageUrls[0] : null,
          status: r.status === 'ACTIVE' ? 'Active' : r.status === 'COMPLETED' ? 'Completed' : 'Closed',
        })));
      }
    } catch (e) {
      console.warn('BrandProfileScreen fetch error:', e);
    } finally {
      setLoading(false);
    }
  }, [token, userId]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchAll();
    setRefreshing(false);
  }, [fetchAll]);

  /* ── derived ── */
  const name = profile?.businessName || profile?.name || `Your ${kind}`;
  const initials = name.split(' ').map((w) => w[0]).filter(Boolean).slice(0, 2).join('').toUpperCase();
  const industry = profile?.industry || profile?.category || '';
  const location = profile?.location || '';
  const website = profile?.website || '';
  const bio = profile?.bio?.trim() || '';
  const joined = profile?.partnerSince
    ? new Date(profile.partnerSince).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
    : '';
  const approval = profile?.approvalStatus;
  const editProfile = () => router.push('/Brands-completeprofile' as any);

  const socials: SocialLink[] = [];
  if (profile?.instagramHandle) {
    socials.push({
      key: 'ig', label: 'Instagram', icon: 'logo-instagram', colors: ['#F58529', '#DD2A7B'],
      value: profile.instagramFollowers ? `${compact(profile.instagramFollowers)} followers` : (displayHandle(profile.instagramHandle) || 'Instagram profile'),
      url: instagramUrl(profile.instagramHandle),
    });
  }
  if (profile?.youtubeHandle) {
    socials.push({
      key: 'yt', label: 'YouTube', icon: 'logo-youtube', colors: ['#FF4E45', '#C4302B'],
      value: profile.youtubeFollowers ? `${compact(profile.youtubeFollowers)} subscribers` : (displayHandle(profile.youtubeHandle) || 'YouTube channel'),
      url: youtubeUrl(profile.youtubeHandle),
    });
  }
  if (website) {
    socials.push({
      key: 'web', label: 'Website', icon: 'globe-outline', colors: T.cta,
      value: website.replace(/^https?:\/\//, '').replace(/\/$/, ''),
      url: website.startsWith('http') ? website : `https://${website}`,
    });
  }

  // Profile strength — what creators look at before applying.
  const checks = [
    { done: !!profile?.profilePicture, label: 'logo' },
    { done: !!bio, label: 'bio' },
    { done: !!industry, label: 'industry' },
    { done: !!location, label: 'city' },
    { done: socials.length > 0, label: 'a social link' },
  ];
  const strength = Math.round((checks.filter((c) => c.done).length / checks.length) * 100);
  const missing = checks.filter((c) => !c.done).map((c) => c.label);

  const stats = [
    { icon: 'megaphone-outline' as const, value: analytics ? compact(analytics.campaigns.total) : '–', label: 'Campaigns' },
    { icon: 'people-outline' as const, value: analytics ? compact(analytics.creatorsPartnered) : '–', label: 'Partnered' },
    { icon: 'chatbubbles-outline' as const, value: analytics ? compact(analytics.responses.total) : '–', label: 'Responses' },
    { icon: 'heart-outline' as const, value: analytics ? compact(analytics.followers.total) : '–', label: 'Followers' },
  ];

  const tools: { label: string; hint: string; icon: keyof typeof Ionicons.glyphMap; tint: string; route: string }[] = [
    { label: 'My Campaigns', hint: 'Manage & review', icon: 'megaphone', tint: '#4C8DFF', route: '/brands/campaign' },
    { label: 'Analytics', hint: 'Reach & responses', icon: 'stats-chart', tint: '#22C55E', route: '/analytics-brand' },
    { label: 'Ad Requests', hint: 'YouTube ad slots', icon: 'tv', tint: '#FF5A6E', route: '/my-ad-requests' },
    { label: 'Shortlist', hint: 'Saved creators', icon: 'bookmark', tint: '#A78BFA', route: '/shortlist' },
    { label: 'Celebrities', hint: 'Book star talent', icon: 'star', tint: '#FFB800', route: '/celebrities' },
  ];

  const liveCount = campaigns.filter((c) => c.status === 'Active').length;
  const shown = campaigns.filter((c) => (tab === 'Active' ? c.status === 'Active' : c.status !== 'Active')).slice(0, 4);

  const share = async () => {
    try { await Share.share({ message: `Check out ${name} on DigiTag!`, title: name }); } catch {}
  };

  if (loading) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={T.accent} />
      </View>
    );
  }

  const topPad = Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : insets.top;

  return (
    <View style={styles.root}>
      <StatusBar translucent barStyle="light-content" backgroundColor="transparent" />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 140 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={T.accent} />}
      >
        {/* ── COVER ── */}
        <View style={[styles.cover, { height: topPad + 150 }]}>
          <LinearGradient colors={T.cover} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <View style={[styles.ring, { width: 260, height: 260, right: -70, top: -60 }]} />
          <View style={[styles.ring, { width: 170, height: 170, right: -20, top: 10 }]} />
          <Text style={styles.coverMark} numberOfLines={1}>{kind.toUpperCase()}</Text>
          <LinearGradient colors={['transparent', BG]} style={styles.coverFade} />

          <View style={[styles.nav, { top: topPad + 6 }]}>
            <TouchableOpacity onPress={() => router.back()} style={styles.navBtn} hitSlop={8}>
              <Ionicons name="chevron-back" size={20} color={TEXT} />
            </TouchableOpacity>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity onPress={share} style={styles.navBtn} hitSlop={8}>
                <Ionicons name="share-outline" size={19} color={TEXT} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setMenuOpen((v) => !v)} style={styles.navBtn} hitSlop={8}>
                <Ionicons name="ellipsis-horizontal" size={20} color={TEXT} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {menuOpen && (
          <View style={[styles.menu, { top: topPad + 58 }]}>
            {[
              { icon: 'create-outline' as const, label: `Edit ${kind} Profile`, onPress: editProfile },
              { icon: 'swap-horizontal-outline' as const, label: 'Switch / Add Profile', onPress: () => router.push('/switch-role' as any) },
              { icon: 'settings-outline' as const, label: 'Settings', onPress: () => router.push('/settings' as any) },
            ].map((m) => (
              <TouchableOpacity key={m.label} style={styles.menuItem} activeOpacity={0.7} onPress={() => { setMenuOpen(false); m.onPress(); }}>
                <Ionicons name={m.icon} size={18} color={TEXT} />
                <Text style={styles.menuText}>{m.label}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={[styles.menuItem, { borderBottomWidth: 0 }]}
              activeOpacity={0.7}
              onPress={() => {
                setMenuOpen(false);
                confirmDialog({ title: 'Logout', message: 'Are you sure you want to logout?', confirmLabel: 'Logout', tone: 'danger' }).then((ok) => { if (ok) (() => { logout(); router.replace('/role-selection'); })(); });
              }}
            >
              <Ionicons name="log-out-outline" size={18} color="#FF5A5F" />
              <Text style={[styles.menuText, { color: '#FF5A5F' }]}>Logout</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ── IDENTITY ── */}
        <View style={styles.identity}>
          <View style={styles.logoRow}>
            <View style={[styles.logoRing, { borderColor: BG }]}>
              {profile?.profilePicture ? (
                <Image source={{ uri: profile.profilePicture }} style={styles.logo} />
              ) : (
                <LinearGradient colors={T.cta} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.logo, styles.logoFallback]}>
                  <Text style={[styles.logoInitials, { color: T.ctaText }]}>{initials}</Text>
                </LinearGradient>
              )}
            </View>
            {rating && (
              <View style={styles.ratingChip}>
                <Ionicons name="star" size={13} color="#FFB800" />
                <Text style={styles.ratingValue}>{rating.average.toFixed(1)}</Text>
                <Text style={styles.ratingCount}>({rating.count})</Text>
              </View>
            )}
          </View>

          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={2}>{name}</Text>
            {approval === 'APPROVED' && <Ionicons name="checkmark-circle" size={20} color={T.accent} />}
          </View>

          <View style={styles.badgeRow}>
            <View style={[styles.kindBadge, { backgroundColor: T.accentSoft }]}>
              <Ionicons name={userRole === 'AGENCY' ? 'business' : 'bag-handle'} size={11} color={T.accent} />
              <Text style={[styles.kindBadgeText, { color: T.accent }]}>{kind.toUpperCase()}</Text>
            </View>
            {!!industry && <View style={styles.chip}><Text style={styles.chipText}>{industry}</Text></View>}
            {approval && approval !== 'APPROVED' && (
              <View style={[styles.chip, { backgroundColor: approval === 'REJECTED' ? 'rgba(255,90,90,0.14)' : 'rgba(245,195,68,0.14)', borderColor: 'transparent' }]}>
                <Text style={[styles.chipText, { color: approval === 'REJECTED' ? '#FF7A7A' : '#F5C344' }]}>
                  {approval === 'REJECTED' ? 'Not approved' : 'Pending approval'}
                </Text>
              </View>
            )}
          </View>

          {(!!location || !!joined) && (
            <View style={styles.metaRow}>
              {!!location && (
                <View style={styles.metaItem}>
                  <Ionicons name="location-outline" size={14} color={MUTED} />
                  <Text style={styles.metaText} numberOfLines={1}>{location}</Text>
                </View>
              )}
              {!!joined && (
                <View style={styles.metaItem}>
                  <Ionicons name="calendar-outline" size={14} color={MUTED} />
                  <Text style={styles.metaText}>Joined {joined}</Text>
                </View>
              )}
            </View>
          )}

          {/* Actions */}
          <View style={styles.actions}>
            <TouchableOpacity activeOpacity={0.85} style={{ flex: 1 }} onPress={() => router.push('/Brand-Create-Campaign' as any)}>
              <LinearGradient colors={T.cta} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.primaryBtn}>
                <Ionicons name="add-circle" size={18} color={T.ctaText} />
                <Text style={[styles.primaryText, { color: T.ctaText }]}>Create Campaign</Text>
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.8} style={styles.secondaryBtn} onPress={editProfile}>
              <Ionicons name="create-outline" size={17} color={TEXT} />
              <Text style={styles.secondaryText}>Edit</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── PROFILE STRENGTH ── */}
        {strength < 100 && (
          <TouchableOpacity activeOpacity={0.85} onPress={editProfile} style={[styles.card, styles.strength]}>
            <View style={{ flex: 1 }}>
              <View style={styles.strengthHead}>
                <Text style={styles.strengthTitle}>Profile strength</Text>
                <Text style={[styles.strengthPct, { color: T.accent }]}>{strength}%</Text>
              </View>
              <View style={styles.track}>
                <LinearGradient colors={T.cta} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.fill, { width: `${Math.max(strength, 6)}%` }]} />
              </View>
              <Text style={styles.strengthHint} numberOfLines={2}>
                Add {missing.join(', ')} — complete profiles get more creator replies.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={MUTED} />
          </TouchableOpacity>
        )}

        {/* ── STATS ── */}
        <View style={[styles.card, styles.statsCard]}>
          {stats.map((s, i) => (
            <View key={s.label} style={[styles.stat, i > 0 && styles.statDivider]}>
              <View style={[styles.statIcon, { backgroundColor: T.accentSoft }]}>
                <Ionicons name={s.icon} size={15} color={T.accent} />
              </View>
              <Text style={styles.statValue}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* ── LIST YOUR CHANNEL ── */}
        <ListYourChannelBanner style={{ marginHorizontal: 16, marginTop: 16 }} />

        {/* ── ABOUT ── */}
        <Section title="About">
          {bio ? (
            <View style={styles.card}><Text style={styles.about}>{bio}</Text></View>
          ) : (
            <EmptyCard
              icon="document-text-outline"
              text="Tell creators who you are and what you're looking for."
              action="Add a bio"
              accent={T.accent}
              onPress={editProfile}
            />
          )}
        </Section>

        {/* ── SOCIALS ── */}
        <Section title="Find us on">
          {socials.length === 0 ? (
            <EmptyCard
              icon="link-outline"
              text="Add Instagram, YouTube or your website so creators can check you out."
              action="Add links"
              accent={T.accent}
              onPress={editProfile}
            />
          ) : (
            <View style={{ gap: 10 }}>
              {socials.map((s) => (
                <TouchableOpacity key={s.key} activeOpacity={0.8} style={[styles.card, styles.socialRow]} onPress={() => Linking.openURL(s.url).catch(() => {})}>
                  <LinearGradient colors={s.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.socialIcon}>
                    <Ionicons name={s.icon} size={18} color="#fff" />
                  </LinearGradient>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.socialLabel}>{s.label}</Text>
                    <Text style={styles.socialValue} numberOfLines={1}>{s.value}</Text>
                  </View>
                  <Ionicons name="open-outline" size={16} color={MUTED} />
                </TouchableOpacity>
              ))}
            </View>
          )}
        </Section>

        {/* ── CAMPAIGNS ── */}
        <Section
          title="Campaigns"
          right={campaigns.length > 0 ? (
            <TouchableOpacity onPress={() => router.push('/brands/campaign' as any)} hitSlop={8}>
              <Text style={[styles.seeAll, { color: T.accent }]}>Manage all</Text>
            </TouchableOpacity>
          ) : undefined}
        >
          <View style={styles.segment}>
            {(['Active', 'Past'] as const).map((t) => {
              const on = tab === t;
              return (
                <TouchableOpacity key={t} activeOpacity={0.8} onPress={() => setTab(t)} style={[styles.segmentBtn, on && { backgroundColor: T.accentSoft }]}>
                  <Text style={[styles.segmentText, on && { color: T.accent }]}>
                    {t === 'Active' ? `Live${liveCount ? ` · ${liveCount}` : ''}` : 'Past'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {shown.length === 0 ? (
            <EmptyCard
              icon="megaphone-outline"
              text={tab === 'Active' ? 'No live campaigns right now.' : 'No past campaigns yet.'}
              action={tab === 'Active' ? 'Create a campaign' : undefined}
              accent={T.accent}
              onPress={() => router.push('/Brand-Create-Campaign' as any)}
            />
          ) : (
            <View style={{ gap: 10 }}>
              {shown.map((c) => {
                const st = STATUS_STYLE[c.status];
                const closing = c.status === 'Active' ? closesIn(c.applyBy) : null;
                return (
                  <TouchableOpacity
                    key={c.id}
                    activeOpacity={0.85}
                    style={[styles.card, styles.campaign]}
                    onPress={() => router.push({ pathname: '/requirement-responses', params: { requirementId: c.id } } as any)}
                  >
                    {c.image ? (
                      <Image source={{ uri: c.image }} style={styles.thumb} />
                    ) : (
                      <LinearGradient colors={T.cta} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.thumb, styles.thumbFallback]}>
                        <Ionicons name="megaphone" size={20} color={T.ctaText} />
                      </LinearGradient>
                    )}
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <View style={styles.campaignTop}>
                        <Text style={styles.campaignTitle} numberOfLines={1}>{c.title}</Text>
                        {c.newCount > 0 && (
                          <View style={[styles.newPill, { backgroundColor: T.accent }]}>
                            <Text style={[styles.newPillText, { color: T.ctaText }]}>{c.newCount} new</Text>
                          </View>
                        )}
                      </View>
                      <View style={styles.campaignMetaRow}>
                        <Text style={styles.campaignMeta}>
                          {c.responses} {c.responses === 1 ? 'response' : 'responses'} · {c.spots ? `${c.hired}/${c.spots}` : c.hired} {userRole === 'AGENCY' ? 'shortlisted' : 'hired'}
                        </Text>
                      </View>
                      <View style={styles.campaignMetaRow}>
                        <View style={[styles.statusPill, { backgroundColor: st.bg }]}>
                          <View style={[styles.dot, { backgroundColor: st.fg }]} />
                          <Text style={[styles.statusText, { color: st.fg }]}>{c.status === 'Active' ? 'Live' : c.status}</Text>
                        </View>
                        <Text style={[styles.campaignMeta, closing?.urgent && { color: '#FF7A7F' }]}>
                          {closing ? closing.label : `Posted ${c.posted}`}
                        </Text>
                      </View>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={MUTED} />
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </Section>

        {/* ── TOOLS ── */}
        <Section title={`${kind} tools`}>
          <View style={styles.toolsGrid}>
            {tools.map((t) => (
              <TouchableOpacity key={t.label} activeOpacity={0.8} style={[styles.card, styles.tool]} onPress={() => router.push(t.route as any)}>
                <View style={[styles.toolIcon, { backgroundColor: `${t.tint}22` }]}>
                  <Ionicons name={t.icon} size={18} color={t.tint} />
                </View>
                <Text style={styles.toolLabel}>{t.label}</Text>
                <Text style={styles.toolHint}>{t.hint}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Section>

        {/* ── REVIEWS (only renders when there are some) ── */}
        {!!userId && (
          <View style={{ paddingHorizontal: 16, marginTop: 24 }}>
            <ProfileReviews userId={userId} />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

/* ─── small pieces ─────────────────────────────────────────────── */
function Section({ title, right, children }: { title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {right}
      </View>
      {children}
    </View>
  );
}

function EmptyCard({ icon, text, action, accent, onPress }: {
  icon: keyof typeof Ionicons.glyphMap;
  text: string;
  action?: string;
  accent: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity activeOpacity={action ? 0.85 : 1} onPress={action ? onPress : undefined} style={styles.empty}>
      <Ionicons name={icon} size={20} color={MUTED} />
      <Text style={styles.emptyText}>{text}</Text>
      {!!action && (
        <View style={styles.emptyAction}>
          <Ionicons name="add" size={15} color={accent} />
          <Text style={[styles.emptyActionText, { color: accent }]}>{action}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

/* ─── styles ───────────────────────────────────────────────────── */
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  center: { flex: 1, backgroundColor: BG, alignItems: 'center', justifyContent: 'center' },

  /* cover */
  cover: { overflow: 'hidden' },
  ring: { position: 'absolute', borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  coverMark: {
    position: 'absolute', left: 16, bottom: 18, color: 'rgba(255,255,255,0.06)',
    fontSize: 64, fontFamily: F.bold, letterSpacing: 4,
  },
  coverFade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 70 },
  nav: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' },
  navBtn: {
    width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.28)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)',
  },

  /* menu */
  menu: {
    position: 'absolute', right: 16, zIndex: 50, minWidth: 220, borderRadius: 16, overflow: 'hidden',
    backgroundColor: '#17172A', borderWidth: 1, borderColor: BORDER,
    shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 20,
  },
  menuItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: BORDER,
  },
  menuText: { color: TEXT, fontSize: 14, fontFamily: F.medium },

  /* identity */
  identity: { paddingHorizontal: 16, marginTop: -52 },
  logoRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  logoRing: { borderWidth: 4, borderRadius: 30, backgroundColor: BG },
  logo: { width: 92, height: 92, borderRadius: 26 },
  logoFallback: { alignItems: 'center', justifyContent: 'center' },
  logoInitials: { fontSize: 30, fontFamily: F.bold },
  ratingChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4, height: 32, paddingHorizontal: 12, borderRadius: 16,
    backgroundColor: CARD, borderWidth: 1, borderColor: BORDER, marginBottom: 6,
  },
  ratingValue: { color: TEXT, fontSize: 13, fontFamily: F.semibold },
  ratingCount: { color: SUB, fontSize: 12, fontFamily: F.regular },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
  name: { color: TEXT, fontSize: 24, lineHeight: 32, fontFamily: F.bold, flexShrink: 1 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  kindBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 24, paddingHorizontal: 9, borderRadius: 12 },
  kindBadgeText: { fontSize: 10.5, fontFamily: F.bold, letterSpacing: 0.6 },
  chip: { height: 24, paddingHorizontal: 10, borderRadius: 12, justifyContent: 'center', backgroundColor: CARD, borderWidth: 1, borderColor: BORDER },
  chipText: { color: SUB, fontSize: 11.5, fontFamily: F.medium },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 4, marginTop: 10 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: '100%' },
  metaText: { color: SUB, fontSize: 12.5, fontFamily: F.regular, flexShrink: 1 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 18 },
  primaryBtn: { height: 48, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryText: { fontSize: 14.5, fontFamily: F.semibold },
  secondaryBtn: {
    height: 48, paddingHorizontal: 20, borderRadius: 24, flexDirection: 'row', alignItems: 'center', gap: 6,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', backgroundColor: CARD,
  },
  secondaryText: { color: TEXT, fontSize: 14, fontFamily: F.medium },

  /* shared card */
  card: { backgroundColor: CARD, borderRadius: 18, borderWidth: 1, borderColor: BORDER, padding: 14 },

  /* strength */
  strength: { marginHorizontal: 16, marginTop: 18, flexDirection: 'row', alignItems: 'center', gap: 12 },
  strengthHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  strengthTitle: { color: TEXT, fontSize: 14, fontFamily: F.semibold },
  strengthPct: { fontSize: 14, fontFamily: F.bold },
  track: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.08)', marginTop: 8, overflow: 'hidden' },
  fill: { height: 6, borderRadius: 3 },
  strengthHint: { color: SUB, fontSize: 12, lineHeight: 17, fontFamily: F.regular, marginTop: 8 },

  /* stats */
  statsCard: { marginHorizontal: 16, marginTop: 14, flexDirection: 'row', paddingHorizontal: 4, paddingVertical: 16 },
  stat: { flex: 1, alignItems: 'center' },
  statDivider: { borderLeftWidth: 1, borderLeftColor: BORDER },
  statIcon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  statValue: { color: TEXT, fontSize: 19, lineHeight: 24, fontFamily: F.bold },
  statLabel: { color: SUB, fontSize: 11, fontFamily: F.regular, marginTop: 2 },

  /* sections */
  section: { paddingHorizontal: 16, marginTop: 26 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sectionTitle: { color: TEXT, fontSize: 18, fontFamily: F.semibold },
  seeAll: { fontSize: 13, fontFamily: F.semibold },
  about: { color: '#C9CDE0', fontSize: 13.5, lineHeight: 21, fontFamily: F.regular },

  empty: {
    alignItems: 'center', gap: 8, paddingVertical: 20, paddingHorizontal: 20, borderRadius: 18,
    borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.16)',
  },
  emptyText: { color: SUB, fontSize: 13, lineHeight: 19, fontFamily: F.regular, textAlign: 'center' },
  emptyAction: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  emptyActionText: { fontSize: 13, fontFamily: F.semibold },

  /* socials */
  socialRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  socialIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  socialLabel: { color: SUB, fontSize: 11.5, fontFamily: F.regular },
  socialValue: { color: TEXT, fontSize: 14, fontFamily: F.semibold },

  /* campaigns */
  segment: { flexDirection: 'row', gap: 6, padding: 4, borderRadius: 14, backgroundColor: CARD, borderWidth: 1, borderColor: BORDER, marginBottom: 12 },
  segmentBtn: { flex: 1, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  segmentText: { color: SUB, fontSize: 13, fontFamily: F.semibold },
  campaign: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  thumb: { width: 58, height: 58, borderRadius: 14 },
  thumbFallback: { alignItems: 'center', justifyContent: 'center' },
  campaignTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  campaignTitle: { color: TEXT, fontSize: 14, fontFamily: F.semibold, flexShrink: 1 },
  newPill: { height: 18, paddingHorizontal: 7, borderRadius: 9, justifyContent: 'center' },
  newPillText: { fontSize: 10, fontFamily: F.bold },
  campaignMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  campaignMeta: { color: SUB, fontSize: 12, fontFamily: F.regular },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 20, paddingHorizontal: 8, borderRadius: 10 },
  dot: { width: 5, height: 5, borderRadius: 3 },
  statusText: { fontSize: 10.5, fontFamily: F.semibold },

  /* tools */
  toolsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tool: { width: '48.4%', gap: 4 },
  toolIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  toolLabel: { color: TEXT, fontSize: 14, fontFamily: F.semibold },
  toolHint: { color: SUB, fontSize: 11.5, fontFamily: F.regular },
});

import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { fonts, palette } from '../theme/colors';
import { backOrHome } from '../services/homeNavigation';
import { useAuth } from '../context/AuthContext';
import { BrandAnalytics, getBrandAnalytics } from '../services/userService';
import { compact } from '../Components/welcome/liveData';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 40) / 2; // grid of 2 columns with 8px gap and 16px margins

const ACCENTS = [
  { badge: ['rgba(108, 71, 255, 0.15)', 'rgba(108, 71, 255, 0.25)'], text: '#A78BFA' },
  { badge: ['rgba(0, 229, 195, 0.12)', 'rgba(0, 229, 195, 0.25)'], text: '#00E5C3' },
  { badge: ['rgba(237, 42, 145, 0.12)', 'rgba(237, 42, 145, 0.25)'], text: '#ED2A91' },
  { badge: ['rgba(245, 195, 68, 0.12)', 'rgba(245, 195, 68, 0.25)'], text: '#F5C344' },
];

const DAY_LETTER = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** "+12%" / "-5%" / "New" comparing this window to the one before it. */
function change(now: number, before: number): string {
  if (!before) return now ? 'New' : '—';
  const pct = Math.round(((now - before) / before) * 100);
  return `${pct >= 0 ? '+' : ''}${pct}%`;
}

const sumValues = (m: Record<string, number> = {}) => Object.values(m).reduce((a, b) => a + b, 0);

export default function BrandAnalyticsScreen() {
  const router = useRouter();
  const { token } = useAuth();
  const [days, setDays] = useState<7 | 30>(7);
  const [data, setData] = useState<BrandAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (d: 7 | 30) => {
    if (!token) { setLoading(false); setError('Log in to see your analytics.'); return; }
    const res = await getBrandAnalytics(token, d);
    if (res.success && res.data) { setData(res.data); setError(null); }
    else setError(res.error || 'Could not load analytics.');
    setLoading(false);
    setRefreshing(false);
  }, [token]);

  useFocusEffect(useCallback(() => { load(days); }, [load, days]));

  const goBack = () => backOrHome(router);

  const stats = data ? [
    { label: 'Campaign views', value: compact(data.campaignViews), note: `${data.campaigns.active} live` },
    { label: 'Responses', value: compact(data.responses.total), note: change(data.responses.inWindow, data.responses.previousWindow) },
    { label: 'Response rate', value: `${data.responses.responseRate}%`, note: `${data.responses.acceptRate}% accepted` },
    { label: 'Creators partnered', value: compact(data.creatorsPartnered), note: `${data.responses.accepted} accepted` },
    { label: 'Followers', value: compact(data.followers.total), note: `+${data.followers.newInWindow}` },
    { label: 'Profile views', value: compact(data.profileViews.total), note: `+${data.profileViews.inWindow}` },
  ] : [];

  const daily = data?.daily.responses ?? [];
  const maxDaily = Math.max(1, ...daily.map((d) => d.count));
  const byRole = data?.responses.byRole ?? {};
  const roleTotal = Math.max(1, sumValues(byRole));
  const roleRows = [
    { name: 'Creators', count: byRole.CREATOR || 0, color: '#6D5EF5' },
    { name: 'Freelancers', count: byRole.FREELANCER || 0, color: '#ED2A91' },
  ];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* ── Background Glowing Circles (Figma Style) ── */}
      <LinearGradient colors={['#6D5EF5', 'transparent']} style={[styles.glow, styles.glowTopLeft]} pointerEvents="none" />
      <LinearGradient colors={['#00E5C3', 'transparent']} style={[styles.glow, styles.glowBottomRight]} pointerEvents="none" />

      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* ── Header ── */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={goBack} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={styles.titleContainer}>
            <Text style={styles.headerTitle}>Analytics</Text>
            <Text style={styles.headerSubtitle}>All campaigns · last {days} days</Text>
          </View>
          <View style={styles.rangeRow}>
            {([7, 30] as const).map((d) => (
              <TouchableOpacity
                key={d}
                onPress={() => { if (d !== days) { setLoading(!data); setDays(d); } }}
                style={[styles.rangeChip, d === days && styles.rangeChipActive]}
                activeOpacity={0.8}
              >
                <Text style={[styles.rangeText, d === days && styles.rangeTextActive]}>{d}D</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {loading && !data ? (
          <View style={styles.center}><ActivityIndicator size="large" color="#6D5EF5" /></View>
        ) : error && !data ? (
          <View style={styles.center}>
            <Ionicons name="stats-chart-outline" size={40} color="#55556A" />
            <Text style={styles.emptyText}>{error}</Text>
            <TouchableOpacity onPress={() => { setLoading(true); load(days); }} style={styles.retryBtn}>
              <Text style={styles.retryText}>Try again</Text>
            </TouchableOpacity>
          </View>
        ) : data ? (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(days); }} tintColor="#6D5EF5" />}
          >
            {data.campaigns.total === 0 ? (
              <TouchableOpacity activeOpacity={0.85} onPress={() => router.push('/Brand-Create-Campaign' as any)} style={styles.hintCard}>
                <Ionicons name="megaphone-outline" size={20} color="#A78BFA" />
                <Text style={styles.hintText}>Post your first campaign to start getting responses from creators.</Text>
                <Ionicons name="chevron-forward" size={18} color="#8A8A99" />
              </TouchableOpacity>
            ) : null}

            {/* ── Stats Grid ── */}
            <View style={styles.statsGrid}>
              {stats.map((item, index) => {
                const a = ACCENTS[index % ACCENTS.length];
                return (
                  <LinearGradient
                    key={item.label}
                    colors={['rgba(28, 28, 36, 0.65)', 'rgba(18, 18, 24, 0.45)']}
                    style={styles.statCard}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <View style={styles.cardHeader}>
                      <Text style={styles.statValue}>{item.value}</Text>
                      <Text style={styles.statLabel}>{item.label}</Text>
                    </View>
                    <View style={[styles.badge, { backgroundColor: a.badge[0], borderColor: a.badge[1] }]}>
                      <Text style={[styles.badgeText, { color: a.text }]}>{item.note}</Text>
                    </View>
                  </LinearGradient>
                );
              })}
            </View>

            {/* ── Daily responses ── */}
            <Text style={styles.sectionTitle}>Responses per day</Text>
            <LinearGradient colors={['rgba(28, 28, 36, 0.55)', 'rgba(18, 18, 24, 0.35)']} style={styles.chartCard} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
              <View style={styles.chartContainer}>
                {daily.map((bar, idx) => {
                  const date = new Date(`${bar.date}T00:00:00`);
                  const showLabel = days === 7 || idx % 5 === 0 || idx === daily.length - 1;
                  return (
                    <View key={bar.date} style={[styles.barColumn, { flex: 1 }]}>
                      {days === 7 ? <Text style={styles.barCount}>{bar.count || ''}</Text> : null}
                      <View style={styles.barTrack}>
                        <LinearGradient
                          colors={['#8B5CF6', '#6D5EF5']}
                          style={[styles.barFill, { width: days === 7 ? 24 : 6, height: Math.max(3, (bar.count / maxDaily) * 100) }]}
                        />
                      </View>
                      <Text style={styles.barDayText}>
                        {showLabel ? (days === 7 ? DAY_LETTER[date.getDay()] : String(date.getDate())) : ' '}
                      </Text>
                    </View>
                  );
                })}
              </View>
              <Text style={styles.chartFoot}>
                {data.responses.inWindow} {data.responses.inWindow === 1 ? 'response' : 'responses'} in the last {days} days
                {data.responses.previousWindow ? ` · ${data.responses.previousWindow} the ${days} days before` : ''}
              </Text>
            </LinearGradient>

            {/* ── Who responded ── */}
            <Text style={styles.sectionTitle}>Who responded</Text>
            <LinearGradient colors={['rgba(28, 28, 36, 0.55)', 'rgba(18, 18, 24, 0.35)']} style={styles.breakdownCard} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
              <View style={styles.breakdownList}>
                {roleRows.map((item) => {
                  const pct = Math.round((item.count / roleTotal) * 100);
                  return (
                    <View key={item.name} style={styles.breakdownItem}>
                      <View style={styles.breakdownHeader}>
                        <Text style={styles.platformName}>{item.name} · {item.count}</Text>
                        <Text style={[styles.platformPct, { color: item.color }]}>{sumValues(byRole) ? `${pct}%` : '—'}</Text>
                      </View>
                      <View style={styles.progressTrack}>
                        <View style={[styles.progressFill, { width: `${sumValues(byRole) ? pct : 0}%`, backgroundColor: item.color }]} />
                      </View>
                    </View>
                  );
                })}
              </View>
            </LinearGradient>

            {/* ── Top campaigns ── */}
            {data.topCampaigns.length ? (
              <>
                <Text style={styles.sectionTitle}>Top campaigns</Text>
                {data.topCampaigns.map((c) => (
                  <TouchableOpacity
                    key={c.id}
                    activeOpacity={0.85}
                    onPress={() => router.push({ pathname: '/requirement-responses', params: { requirementId: c.id } } as any)}
                    style={styles.rowCard}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rowTitle} numberOfLines={1}>{c.title || 'Untitled campaign'}</Text>
                      <Text style={styles.rowMeta}>
                        {c.status === 'ACTIVE' ? 'Live' : c.status === 'COMPLETED' ? 'Completed' : 'Closed'} · {compact(c.viewCount)} views · {c.responses} responses
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="#8A8A99" />
                  </TouchableOpacity>
                ))}
              </>
            ) : null}

            {/* ── Requests ── */}
            <Text style={styles.sectionTitle}>Requests</Text>
            <TouchableOpacity activeOpacity={0.85} onPress={() => router.push('/my-ad-requests' as any)} style={styles.rowCard}>
              <Ionicons name="tv-outline" size={18} color="#00E5C3" style={{ marginRight: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>Channel ad requests</Text>
                <Text style={styles.rowMeta}>
                  {sumValues(data.adRequests)} sent{Object.entries(data.adRequests).map(([k, v]) => ` · ${v} ${k.toLowerCase().replace(/_/g, ' ')}`).join('')}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#8A8A99" />
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.85} onPress={() => router.push('/celebrities' as any)} style={styles.rowCard}>
              <Ionicons name="star-outline" size={18} color="#F5C344" style={{ marginRight: 12 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>Celebrity requests</Text>
                <Text style={styles.rowMeta}>
                  {sumValues(data.celebrityRequests)} sent{Object.entries(data.celebrityRequests).map(([k, v]) => ` · ${v} ${k.toLowerCase()}`).join('')}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#8A8A99" />
            </TouchableOpacity>
          </ScrollView>
        ) : null}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  emptyText: { color: '#8A8A99', fontSize: 14, fontFamily: fonts.regular, textAlign: 'center' },
  retryBtn: { marginTop: 6, paddingHorizontal: 20, paddingVertical: 9, borderRadius: 18, backgroundColor: '#6D5EF5' },
  retryText: { color: '#fff', fontFamily: fonts.semibold, fontSize: 13 },
  rangeRow: { flexDirection: 'row', gap: 6, marginLeft: 'auto' },
  rangeChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  rangeChipActive: { backgroundColor: '#6D5EF5', borderColor: '#6D5EF5' },
  rangeText: { color: '#8A8A99', fontSize: 12, fontFamily: fonts.semibold },
  rangeTextActive: { color: '#fff' },
  hintCard: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, padding: 14, borderRadius: 16, backgroundColor: 'rgba(108,71,255,0.12)', borderWidth: 1, borderColor: 'rgba(108,71,255,0.3)' },
  hintText: { flex: 1, color: '#D1D1E0', fontSize: 13, fontFamily: fonts.regular, lineHeight: 18 },
  barCount: { color: '#A78BFA', fontSize: 10, fontFamily: fonts.semibold, height: 14 },
  chartFoot: { color: '#8A8A99', fontSize: 12, fontFamily: fonts.regular, marginTop: 12 },
  rowCard: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 16, marginBottom: 8, backgroundColor: 'rgba(28, 28, 36, 0.6)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  rowTitle: { color: '#fff', fontSize: 14, fontFamily: fonts.medium },
  rowMeta: { color: '#8A8A99', fontSize: 12, fontFamily: fonts.regular, marginTop: 3 },
  container: {
    flex: 1,
    backgroundColor: palette.background,
  },
  glow: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 280,
  },
  glowTopLeft: {
    top: 10,
    left: -80,
    opacity: 0.15,
  },
  glowBottomRight: {
    bottom: -10,
    right: -80,
    opacity: 0.15,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  titleContainer: {
    justifyContent: 'center',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 24,
    fontFamily: fonts.semibold,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    color: '#8A8A99',
    fontSize: 13,
    fontFamily: fonts.regular,
    marginTop: 2,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 18,
  },
  statCard: {
    width: CARD_WIDTH - 4,
    height: 96,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    justifyContent: 'space-between',
    position: 'relative',
    overflow: 'hidden',
  },
  cardHeader: {
    flex: 1,
  },
  statValue: {
    color: '#fff',
    fontSize: 22,
    fontFamily: fonts.bold,
    letterSpacing: -0.5,
    lineHeight: 28,
  },
  statLabel: {
    color: '#6A6A9A',
    fontSize: 11,
    fontFamily: fonts.regular,
    marginTop: 1,
  },
  badge: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
    borderWidth: 0.6,
  },
  badgeText: {
    fontSize: 10,
    fontFamily: fonts.semibold,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 20,
    fontFamily: fonts.medium,
    marginTop: 26,
    marginBottom: 12,
    letterSpacing: -0.3,
  },
  chartCard: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  chartContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 140,
    paddingHorizontal: 8,
  },
  barColumn: {
    alignItems: 'center',
    gap: 8,
  },
  barTrack: {
    height: 110,
    justifyContent: 'flex-end',
  },
  barFill: {
    width: 24,
    borderRadius: 6,
  },
  barDayText: {
    color: '#8A8A99',
    fontSize: 11,
    fontFamily: fonts.regular,
  },
  breakdownCard: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  breakdownList: {
    gap: 16,
  },
  breakdownItem: {
    gap: 4,
  },
  breakdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  platformName: {
    color: '#fff',
    fontSize: 13,
    fontFamily: fonts.regular,
  },
  platformPct: {
    fontSize: 13,
    fontFamily: fonts.semibold,
  },
  progressTrack: {
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
});

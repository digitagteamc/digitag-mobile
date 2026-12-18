import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useRef } from 'react';
import {
    ActivityIndicator,
    Dimensions,
    Platform,
    RefreshControl,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { getSavedPosts, toggleSavePost } from '../services/userService';
import { useRoleTheme } from '../theme/useRoleTheme';
import { nearBottom, PAGE_SIZE, toPage, usePagedList } from '../services/usePagedList';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width - 32;

const LOGO = require('../assets/images/icon.png');

export default function SavedPostsScreen() {
  const router = useRouter();
  const { token, isGuest } = useAuth();
  const theme = useRoleTheme();
  const statusBarHeight = Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0;

  // Saved posts load 20 at a time; the next page loads near the end of the list.
  const signedIn = !!token && !isGuest;
  const paged = usePagedList<any>(
    async (page) => toPage(await getSavedPosts(token!, { page, limit: PAGE_SIZE })),
    { enabled: signedIn },
  );
  const posts = signedIn ? paged.items : [];
  const setPosts = paged.setItems;
  const { loading, refreshing } = paged;
  const onRefresh = paged.refresh;

  // Refetch on every focus — unsaving a post from the feed and coming back
  // here shouldn't still show it as saved. (The first focus is the mount,
  // where page 1 is already loading.)
  const firstFocus = useRef(true);
  useFocusEffect(useCallback(() => {
    if (firstFocus.current) { firstFocus.current = false; return; }
    if (signedIn) paged.reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn]));

  const handleUnsave = async (postId: string) => {
    if (!token) return;
    setPosts(prev => prev.filter(p => p.id !== postId)); // optimistic
    await toggleSavePost(postId, token, true);
  };

  // Backend shapePost returns a flat `owner` object: { id, role, name, profilePicture, location }.
  const getOwnerName = (owner: any) => {
    if (owner?.name) return owner.name;
    if (owner?.role === 'CREATOR') return 'Creator';
    if (owner?.role === 'FREELANCER') return 'Freelancer';
    return 'User';
  };

  const getTimeAgo = (dateStr: string) => {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const diffMins = Math.round(diffMs / 60000);
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHrs = Math.round(diffMins / 60);
    if (diffHrs < 24) return `${diffHrs}h ago`;
    return `${Math.round(diffHrs / 24)}d ago`;
  };

  return (
    <View style={styles.root}>
      <StatusBar translucent barStyle="light-content" backgroundColor="transparent" />

      <SafeAreaView style={styles.safe}>
        {/* ── HEADER ── */}
        <View style={[styles.header, { marginTop: statusBarHeight + 8 }]}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={20} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Saved Posts</Text>
          <View style={{ width: 36 }} />
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#7352DD" />
          </View>
        ) : posts.length === 0 ? (
          <View style={styles.center}>
            <Ionicons name="bookmark-outline" size={56} color="#3a3a4a" />
            <Text style={styles.emptyTitle}>No saved posts yet</Text>
            <Text style={styles.emptySubtitle}>
              Tap the bookmark icon on any post to save it here.
            </Text>
          </View>
        ) : (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={200}
            onScroll={(e) => { if (nearBottom(e)) paged.loadMore(); }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor="#7352DD"
              />
            }
          >
            {posts.map(post => {
              const owner = post.owner || {};
              const name = getOwnerName(owner);
              const initials = name.slice(0, 2).toUpperCase();
              const pic = owner.profilePicture || null;
              const banner = post.imageUrl ? { uri: post.imageUrl } : LOGO;

              return (
                <TouchableOpacity key={post.id} style={styles.card} activeOpacity={0.85} onPress={() => router.push({ pathname: '/post-detail', params: { postId: post.id } } as any)}>
                  {/* ── Hero image */}
                  <View style={styles.cardHero}>
                    <Image source={banner} style={styles.cardBanner} resizeMode={post.imageUrl ? 'cover' : 'contain'} />
                    <View style={styles.heroOverlay} />

                    {/* Unsave / filled bookmark */}
                    <TouchableOpacity
                      style={styles.bookmarkBtn}
                      onPress={() => handleUnsave(post.id)}
                    >
                      <Ionicons name="bookmark" size={16} color={theme.primary} />
                    </TouchableOpacity>

                    {/* Author row */}
                    <View style={styles.authorRow}>
                      <View style={styles.avatarCircle}>
                        <Image source={pic ? { uri: pic } : LOGO} style={styles.avatarImg} resizeMode="cover" />
                      </View>
                      <View style={{ flexShrink: 1 }}>
                        <Text style={styles.authorName} numberOfLines={1} ellipsizeMode="tail">{name}</Text>
                        <Text style={styles.authorRole}>
                          {owner.role ? owner.role.charAt(0) + owner.role.slice(1).toLowerCase() : 'User'}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* ── Card body */}
                  <View style={styles.cardBody}>
                    <Text style={styles.cardDesc} numberOfLines={2}>
                      {post.description}
                    </Text>
                    <View style={styles.cardMeta}>
                      <Text style={styles.interestCount}>
                        {post.collaborationType === 'PAID' ? 'Paid Collab' : 'Free Collab'}
                      </Text>
                      <View style={styles.timeRow}>
                        <Ionicons name="time-outline" size={12} color="#7a7a8a" />
                        <Text style={styles.timeText}> {getTimeAgo(post.createdAt)}</Text>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
            {paged.loadingMore && <ActivityIndicator style={{ marginVertical: 16 }} color="#7352DD" />}
            <View style={{ height: 40 }} />
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#060606' },
  safe: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 20, gap: 20 },

  // ── Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.08)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '500',
    letterSpacing: -0.3,
  },

  // ── States
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    gap: 12,
  },
  emptyTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptySubtitle: {
    color: '#9a9a9a',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },

  // ── Card
  card: {
    width: CARD_WIDTH,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(156,156,156,0.5)',
    overflow: 'hidden',
    backgroundColor: '#1e1e24',
  },
  cardHero: {
    height: 152,
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#111',
  },
  cardBanner: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  bookmarkBtn: {
    position: 'absolute',
    top: 14,
    right: 12,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  authorRow: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#efefef',
  },
  avatarImg: { width: '100%', height: '100%' },
  initialsCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  initialsText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  authorName: { color: '#fff', fontSize: 14, fontWeight: '600', letterSpacing: -0.3 },
  authorRole: { color: 'rgba(255,255,255,0.7)', fontSize: 11, fontWeight: '400' },

  // ── Body
  cardBody: { paddingHorizontal: 12, paddingVertical: 12 },
  cardDesc: { color: '#fff', fontSize: 13, lineHeight: 18, marginBottom: 8 },
  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  interestCount: { color: '#7352DD', fontSize: 12, fontWeight: '500' },
  timeRow: { flexDirection: 'row', alignItems: 'center' },
  timeText: { color: '#9a9a9a', fontSize: 11 },
});

import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { memo, startTransition, useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { BackHandler, Linking, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { useAnimatedScrollHandler, useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useProfileGate } from '../context/ProfileGateContext';
import { contactTeamC, isAgencyRole, isCompanyRole, TEAMC_PHONE, TEAMC_WHATSAPP } from '../services/roles';
import BottomNav from '../Components/welcome/BottomNav';
import SmartMatchStrip, { MATCH_STRIP_HEIGHT } from '../Components/matches/SmartMatchStrip';
import BrandCelebritiesSection from '../Components/welcome/BrandCelebritiesSection';
import BrandDealsCarousel from '../Components/welcome/BrandDealsCarousel';
import BrandFooterSection, { AgencyFooterSection } from '../Components/welcome/BrandFooterSection';
import BrandLocationSection, { AgencyLocationSection } from '../Components/welcome/BrandLocationSection';
import BrandStarCreatorsSection, { AgencyStarCreatorsSection } from '../Components/welcome/BrandStarCreatorsSection';
import BrandTopCreatorsSection, { AgencyTopCreatorsSection } from '../Components/welcome/BrandTopCreatorsSection';
import BrandYouTubeSection from '../Components/welcome/BrandYouTubeSection';
import AgencyBrandsSection from '../Components/welcome/AgencyBrandsSection';
import CategorySection from '../Components/welcome/CategorySection';
import CreatePostSection from '../Components/welcome/CreatePostSection';
import FooterManifesto from '../Components/welcome/FooterManifesto';
import FreelancerAdsCarousel from '../Components/welcome/FreelancerAdsCarousel';
import FreelancerCategorySection from '../Components/welcome/FreelancerCategorySection';
import FreelancerPostsSection from '../Components/welcome/FreelancerPostsSection';
import HeroPanel from '../Components/welcome/HeroPanel';
import { MotionClock, PageScrollingContext, SectionClock, ViewportContext } from '../Components/welcome/keyframes';
import PostButton from '../Components/welcome/PostButton';
import PostsSection from '../Components/welcome/PostsSection';
import { DESIGN_WIDTH, WelcomeCanvas, type WelcomeRoute } from '../Components/welcome/primitives';
import SpotlightCard, { SPOTLIGHT_VARIANTS } from '../Components/welcome/SpotlightCard';
import WelcomeHeader, { ROLE_TABS, RoleTab } from '../Components/welcome/WelcomeHeader';
import { navVariantFor, resetActiveRoleTabSync, setActiveRoleTab, syncActiveRoleTabToRole, TAB_FOR_ROLE, useActiveRoleTab } from '../Components/welcome/activeRoleTab';

// Figma frame "Home – Creator v3 (Illustrations)" is 440 x 3049; the content
// block starts at y=628, and the bottom nav + post button sit in the last 124pt.
const PAGE_HEIGHT = 3049;
const NAV_HEIGHT = 124;
const NAV_BOTTOM_PAD = 14;
// The design draws its own status bar in the top 44pt.
const DESIGN_STATUS_BAR = 44;

const INSTAGRAM_URL = 'https://www.instagram.com/digitagapp/';

// Vertical extent of each section in page design units (sections inside the content
// block are drawn 628pt down). Used to pause the animations of off-screen sections.
const CONTENT_TOP = 628;
const SECTION_BOUNDS = {
    header: [0, 640],
    category: [CONTENT_TOP + 0, CONTENT_TOP + 370],
    // The spotlight card (at 372 or 407, 190 tall) has its own bounds, so the posts' glows below it
    // don't run while only the card is near the screen.
    spotlight: [CONTENT_TOP + 372, CONTENT_TOP + 597],
    posts: [CONTENT_TOP + 598, CONTENT_TOP + 1150],
    brandDeals: [CONTENT_TOP + 1180, CONTENT_TOP + 1378],
    createPost: [CONTENT_TOP + 1418, CONTENT_TOP + 1758],
    footer: [CONTENT_TOP + 1814, CONTENT_TOP + 2394],
} as const;
const CONTENT_HEIGHT = 2394;

// Freelancer page ("Home – Freelancer v3", 440 x 3094): the posts block starts at page y 1226 and is
// taller than the Creator one, so everything after it sits 45pt lower and the page is 45pt longer.
// Its post cards are 99pt shorter than Figma's (no portfolio button), hence 45 - 99 = -54.
const FREELANCER_POSTS_TOP = 1226 - CONTENT_TOP;
const ROLE_LAYOUT = {
    creator: { lowerShift: 0, pageExtra: 0 },
    freelancer: { lowerShift: -54, pageExtra: -54 },
} as const;

// Brand page ("Home – Brand v3", 440 x 4127) has its own sections below the hero. Page y of each:
// YouTube 646, Celebrities 1018, Top Creators 1574, Star Creators 1950, Categories 2354,
// Location 2728, Freelancers by category 3172, Footer 3547, nav 4003.
const BRAND_SECTIONS = {
    youtube: [646, 998],
    celebrities: [1018, 1554],
    topCreators: [1574, 1930],
    starCreators: [1950, 2328],
    // Same frame as the Freelancer "Creators by category" (reuses that component).
    categories: [2354, 2702],
    location: [2728, 3146],
    // Same frame as the Creator "Freelancers by Category" (reuses CategorySection, whose layers sit 24pt into its block).
    freelancers: [3172, 3515],
    footer: [3547, 4027],
} as const;
const BRAND_PAGE_HEIGHT = 4127;

// Agency page (no Figma design): the Brand page's people sections in gold, without the Brand-only
// YouTube channels and celebrities, plus "Brands on Digitag". Same 20–26pt gaps as the Brand page.
const AGENCY_SECTIONS = {
    topCreators: [646, 1002],
    starCreators: [1022, 1400],
    categories: [1426, 1774],
    location: [1800, 2218],
    freelancers: [2244, 2587],
    brands: [2611, 2927],
    footer: [2951, 3431],
} as const;
const AGENCY_PAGE_HEIGHT = 3531;

// Where each design action goes once the user is logged in. Anything not listed
// opens the full app home. Pushed (not replaced) so Back returns here.
const LOGGED_IN_ROUTES: Record<string, string> = {
    'Hit/Explore': '/(tabs)/explore',
    'Hit/Messages': '/(tabs)/messages',
    'Hit/Profile': '/(tabs)/profile',
    'Log in': '/(tabs)/profile',
    Search: '/searchbar',
    'Hit/Shortlist': '/shortlist',
    Notifications: '/notifications',
    Chat: '/(tabs)/messages',
    'Post FAB': '/create-post',
    'Create Post Button': '/create-post',
    Composer: '/create-post',
    'My posts': '/my-posts',
    'Start a Campaign': '/Brand-Create-Campaign',
    Channel: '/youtube-channels',
    'Star Creator': '/celebrities',
    'View All creators': '/All-creators',
    'See all': '/(tabs)/explore',
};

// Signed in by number but no role yet: screens that only show things (posts, people, brands) stay
// open; anything else asks them to choose a role first (pop-up → Role Selection → Complete Profile).
const BROWSE_SCREENS = new Set([
    '/(tabs)/explore', '/(tabs)/messages', '/(tabs)/profile', '/searchbar', '/notifications',
    '/post-detail', '/creator-details', '/people-results', '/category-results', '/All-creators',
    '/brand-posts', '/celebrities', '/celebrity-profile', '/youtube-channels', '/youtube-channel-detail',
    '/choose-location',
]);
// What the pop-up says for the other screens ("You have to choose a role to …").
const ROLE_ACTION_LABELS: Record<string, string> = {
    '/create-post': 'create a post',
    '/my-posts': 'see your posts',
    '/shortlist': 'shortlist people',
    '/Brand-Create-Campaign': 'create a campaign',
};

// Category tile label (as drawn in Figma) → backend Category slug (GET /categories).
const CATEGORY_SLUGS: Record<string, string> = {
    // Freelancer services ("Freelancers by Category")
    Photography: 'photography',
    Editors: 'editors',
    Videography: 'videography',
    'Script Writers': 'script-writers',
    'Voice Over': 'voice-over',
    'Social Media': 'social-media-management',
    'Styling & Makeup': 'styling-makeup',
    'Fashion Design': 'fashion-designers',
    Models: 'models',
    'Property Rental': 'property-rental',
    'Growth Specialist': 'growth-specialist',
    'Content Writing': 'content-writing',
    // Creator niches ("Creators by category")
    Arts: 'arts',
    Automotive: 'automotive',
    Beauty: 'beauty',
    'Business & Startups': 'business-and-startups',
    'Comedy & Memes': 'comedy-and-memes',
    'Community Pages': 'community-pages',
    Education: 'education',
    Entertainment: 'entertainment',
    'Family, Kids & Pets': 'family-kids-and-pets',
    Fashion: 'fashion',
    'Finance & Investments': 'finance-and-investments',
    Fitness: 'fitness',
    Food: 'food',
    'Gaming & Anime': 'gaming-and-anime',
    Health: 'health',
    'Home & Decor': 'home-and-decor',
    'Law, Rights & Activism': 'law-rights-and-activism',
    Learning: 'learning',
    'Lifestyle & Living': 'lifestyle-living',
    'News, Media & Magazins': 'news-media-and-magazines',
    'Pets & Animals': 'pets-and-animals',
    Politics: 'politics',
    Sports: 'sports',
    Tech: 'tech',
    Travel: 'travel',
};

/**
 * Home landing page. Logged-out users see it before Role Selection, and any
 * action that needs an account sends them there. Logged-in users land here
 * straight after login (no role question): it opens on their own role's tab
 * and actions go to the real app screens.
 * Content is static (from Figma).
 */
export default function WelcomeScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { width, height } = useWindowDimensions();
    const scale = width / DESIGN_WIDTH;
    const { token, userRole, needsRoleSelection, loginAsGuest } = useAuth();
    const { requireProfile, isNewUser } = useProfileGate();
    const isLoggedIn = Boolean(token);
    // Picked role tab is shared app-wide (activeRoleTab) so the bottom nav on Explore / Messages /
    // Profile keeps that role's look; until one is picked it is the account's role (or Creator).
    const pickedTab = useActiveRoleTab();
    const activeTab: RoleTab = pickedTab ?? TAB_FOR_ROLE[userRole ?? ''] ?? 'Creator';
    const navVariant = navVariantFor(activeTab);
    // The signed-in account's own tab; any other tab is a preview of that role's home.
    const ownTab: RoleTab | null = isLoggedIn ? TAB_FOR_ROLE[userRole ?? ''] ?? null : null;
    const previewingOtherRole = Boolean(ownTab && activeTab !== ownTab);
    // Tapping a role tab updates the tabs, hero headline/colours and nav at once; the page sections and
    // banner videos below (the heavy part: every section of the new role mounts) follow as a deferred,
    // interruptible render, so the tap never waits for them.
    const contentTab = useDeferredValue(activeTab);
    const contentIsBrand = contentTab === 'Brand';
    const contentIsAgency = contentTab === 'Agency';
    const contentLayout = ROLE_LAYOUT[sectionDesignFor(contentTab)];

    // Role can arrive after first render (auth restore), so sync the tab once it does.
    useEffect(() => {
        if (isLoggedIn) syncActiveRoleTabToRole(userRole);
        else resetActiveRoleTabSync();
    }, [isLoggedIn, userRole]);

    useEffect(() => {
        const sub = BackHandler.addEventListener('hardwareBackPress', () => {
            // Logged in: this is the home screen, so Back leaves the app as usual.
            if (isLoggedIn) return false;
            router.replace('/onboarding/splash1?step=4');
            return true;
        });
        return () => sub.remove();
    }, [router, isLoggedIn]);

    const onAction = useCallback((name: string, route?: WelcomeRoute) => {
        if (name.startsWith('Tab/')) {
            setActiveRoleTab(name.slice(4) as RoleTab);
            return;
        }
        // Already here / in-page toggles with no separate destination
        if (name === 'Hit/Home' || name === 'Hit/Latest' || name === 'Hit/Verified') return;
        if (name === 'Instagram') {
            Linking.openURL(INSTAGRAM_URL).catch(() => {});
            return;
        }
        // Footer "Let's Talk" / Call reach the DigiTag (TeamC) team directly, for everyone.
        if ((name === 'WhatsApp' || name === 'Call') && !route) {
            const msg = encodeURIComponent('Hi DigiTag team, I have a question.');
            Linking.openURL(name === 'WhatsApp' ? `https://wa.me/${TEAMC_WHATSAPP}?text=${msg}` : `tel:${TEAMC_PHONE}`)
                .catch(() => router.push('/help-support' as any));
            return;
        }
        // No role yet, or a new user with no completed profile: they can look at everything; acting
        // (collab request, post, campaign…) shows the "choose your role" pop-up.
        if (isLoggedIn && (needsRoleSelection || isNewUser)) {
            if (name === 'Send Request') {
                requireProfile('send a collab request');
                return;
            }
            const label = name.startsWith('Category/') ? name.slice(9) : null;
            const target: WelcomeRoute | undefined = route ?? (label
                ? (CATEGORY_SLUGS[label]
                    ? { pathname: '/category-results', params: { slug: CATEGORY_SLUGS[label], label } }
                    : '/(tabs)/explore')
                : LOGGED_IN_ROUTES[name]);
            const path = typeof target === 'string' ? target : target?.pathname;
            if (path && BROWSE_SCREENS.has(path)) router.push(target as any);
            else requireProfile((path && ROLE_ACTION_LABELS[path]) || 'continue');
            return;
        }
        if (isLoggedIn) {
            // Agencies never contact people in-app: every chat / call goes to the TeamC team.
            if (isAgencyRole(userRole) && (name === 'WhatsApp' || name === 'Call' || name === 'Chat')) {
                contactTeamC();
                return;
            }
            // Brands and Agencies post campaigns, not feed posts: their + / composer / chips open Create Campaign.
            if (isCompanyRole(userRole) && (name === 'Post FAB' || name === 'Create Post Button' || name === 'Composer' || name.startsWith('Chip/'))) {
                if (requireProfile('create a campaign')) router.push('/Brand-Create-Campaign' as any);
                return;
            }
            if (route) {
                router.push(route as any);
                return;
            }
            if (name.startsWith('Category/')) {
                const label = name.slice(9);
                const slug = CATEGORY_SLUGS[label];
                router.push((slug
                    ? { pathname: '/category-results', params: { slug, label } }
                    : '/(tabs)/explore') as any);
                return;
            }
            router.push((LOGGED_IN_ROUTES[name] ?? '/(tabs)/explore') as any);
            return;
        }
        // Logged out. Explore is open to everyone (browse as a guest); Messages / Profile / Log in are
        // for people who already have an account, so they open Log in; anything else that needs an
        // account opens the role picker to sign up. All on top of home, so Back returns here.
        if (name === 'Hit/Explore') {
            loginAsGuest();
            router.push('/(tabs)/explore' as any);
            return;
        }
        if (name === 'Log in' || name === 'Hit/Messages' || name === 'Hit/Profile') {
            router.push('/login' as any);
            return;
        }
        router.push('/role-selection' as any);
    }, [router, isLoggedIn, needsRoleSelection, isNewUser, requireProfile, userRole, loginAsGuest]);

    // Push the canvas below the real status bar when the notch is taller than the design's.
    const topPad = Math.max(0, insets.top - DESIGN_STATUS_BAR * scale);
    const bottomOffset = Platform.OS === 'android' ? insets.bottom : 0;
    // BottomNav keeps 14pt of empty bar under its labels (content ends at 110 of 124) as
    // home-indicator room; on Android the system-button inset takes that place instead.
    const navLift = Math.max(0, bottomOffset - NAV_BOTTOM_PAD * scale);

    // Page scroll in design units, tracked on the UI thread for SectionClock.
    const scrollY = useSharedValue(0);
    // Dragging or gliding: the page's animations hold still (see PageScrollingContext).
    const dragging = useSharedValue(false);
    const gliding = useSharedValue(false);
    const scrolling = useDerivedValue(() => dragging.value || gliding.value);
    const onScroll = useAnimatedScrollHandler({
        onScroll: (e) => { scrollY.value = (e.contentOffset.y - topPad) / scale; },
        onBeginDrag: () => { dragging.value = true; },
        onEndDrag: () => { dragging.value = false; },
        onMomentumBegin: () => { gliding.value = true; },
        onMomentumEnd: () => { gliding.value = false; },
    }, [topPad, scale]);
    const viewport = useMemo(() => ({ y: scrollY, height: height / scale }), [scrollY, height, scale]);

    // Smart Match strip under the hero, on the signed-in user's own home only (not
    // a preview of another role, not before a profile exists). When it shows, every
    // section below moves down by its height, and their viewport is offset to match.
    const matchesEnabled = isLoggedIn && !!ownTab && !previewingOtherRole && !isNewUser && !needsRoleSelection;
    const [matchesVisible, setMatchesVisible] = useState(false);
    const stripH = matchesEnabled && matchesVisible ? MATCH_STRIP_HEIGHT : 0;
    const stripHShared = useSharedValue(0);
    useEffect(() => { stripHShared.value = stripH; }, [stripH, stripHShared]);
    const bodyY = useDerivedValue(() => scrollY.value - stripHShared.value);
    const bodyViewport = useMemo(() => ({ y: bodyY, height: height / scale }), [bodyY, height, scale]);
    const matchAccent = ownTab === 'Brand' ? '#1A8CFF' : ownTab === 'Agency' ? '#E8B04A' : ownTab === 'Freelancer' ? '#FF7A18' : '#F02C8C';
    const pageHeight = contentIsBrand ? BRAND_PAGE_HEIGHT : contentIsAgency ? AGENCY_PAGE_HEIGHT : PAGE_HEIGHT + contentLayout.pageExtra;

    return (
        <PageScrollingContext.Provider value={scrolling}>
        <MotionClock>
        <ViewportContext.Provider value={viewport}>
        <View style={styles.root}>
            <StatusBar style="light" />
            <Animated.ScrollView
                showsVerticalScrollIndicator={false}
                onScroll={onScroll}
                scrollEventThrottle={16}
                contentContainerStyle={{ paddingTop: topPad, paddingBottom: bottomOffset }}
            >
                <WelcomeCanvas height={pageHeight + stripH}>
                    <SectionClock top={SECTION_BOUNDS.header[0]} bottom={SECTION_BOUNDS.header[1]}>
                        <WelcomeHeader onAction={onAction} activeTab={activeTab} />
                    </SectionClock>
                    <ViewportContext.Provider value={bodyViewport}>
                        <View pointerEvents="box-none" style={[styles.bodyShift, { top: stripH, height: pageHeight }]}>
                            <WelcomeBody tab={contentTab} onAction={onAction} />
                        </View>
                    </ViewportContext.Provider>
                    <SectionClock top={SECTION_BOUNDS.header[0]} bottom={SECTION_BOUNDS.header[1]}>
                        <HeroPanel onAction={onAction} roleIndex={ROLE_TABS.indexOf(activeTab)} variant={heroVariantFor(activeTab)} bannerVariant={heroVariantFor(contentTab)} />
                    </SectionClock>
                    <View pointerEvents="box-none" style={styles.matchStrip}>
                        <SmartMatchStrip
                            token={token}
                            enabled={matchesEnabled}
                            isCompany={ownTab === 'Brand' || ownTab === 'Agency'}
                            accent={matchAccent}
                            onVisible={setMatchesVisible}
                        />
                    </View>
                </WelcomeCanvas>
            </Animated.ScrollView>
            {/* Viewing another role's home: say so, so nobody thinks their account role changed */}
            {previewingOtherRole && ownTab && (
                <View pointerEvents="box-none" style={[styles.previewWrap, { bottom: navLift + NAV_HEIGHT * scale + 6 }]}>
                    <View style={styles.previewPill}>
                        <Ionicons name="eye-outline" size={14} color="#fff" />
                        <Text style={styles.previewText} numberOfLines={1}>
                            Viewing the {activeTab} home · You're a {ownTab}
                        </Text>
                        <Pressable onPress={() => setActiveRoleTab(ownTab)} hitSlop={8} style={styles.previewBtn}>
                            <Text style={styles.previewBtnText}>Back to mine</Text>
                        </Pressable>
                    </View>
                </View>
            )}
            <View pointerEvents="box-none" style={[styles.nav, { paddingBottom: navLift }]}>
                {/* Bar colour under the Android system nav buttons, so there is no gap below the bar */}
                <View pointerEvents="none" style={[styles.navInset, { height: navLift }]} />
                <WelcomeCanvas height={NAV_HEIGHT}>
                    <BottomNav onAction={onAction} variant={navVariant} />
                    <PostButton onAction={onAction} variant={navVariant} />
                </WelcomeCanvas>
            </View>
        </View>
        </ViewportContext.Provider>
        </MotionClock>
        </PageScrollingContext.Provider>
    );
}

/**
 * Renders its children one step after the surrounding tree has been put on screen, as a transition
 * (low priority, interruptible). Used for the page sections below the fold, so a role switch first
 * shows what is on screen instead of waiting for every section to mount. Keyed by role tab, so each
 * switch stages again rather than updating the already-mounted sections in the same pass.
 */
function Later({ children }: { children: React.ReactNode }) {
    const [ready, setReady] = useState(false);
    useEffect(() => {
        startTransition(() => setReady(true));
    }, []);
    return ready ? <>{children}</> : null;
}

const heroVariantFor = (tab: RoleTab) => (tab === 'Brand' ? 'brand' : tab === 'Agency' ? 'agency' : tab === 'Freelancer' ? 'freelancer' : 'creator');

// Each tab now shows its own role's categories and posts, so the category + posts sections are
// drawn in the other page's design: the Creator tab uses the Freelancer page's sections ("Creators
// by category", pink post cards) and vice versa. The page layout (posts height, shift of the
// sections below) follows that design; everything else stays the tab's own.
const sectionDesignFor = (tab: RoleTab) => (tab === 'Freelancer' ? 'creator' : 'freelancer');

/** Everything below the hero for one role tab. Memoised so a tab tap's first (urgent) render skips it. */
const WelcomeBody = memo(function WelcomeBody({ tab, onAction }: { tab: RoleTab; onAction: (name: string, route?: WelcomeRoute) => void }) {
    const isFreelancer = tab === 'Freelancer';
    const isBrand = tab === 'Brand';
    const design = sectionDesignFor(tab);
    const layout = ROLE_LAYOUT[design];
    const ownRole = isFreelancer ? 'FREELANCER' : 'CREATOR';
    if (tab === 'Agency') return <AgencyBody onAction={onAction} />;
    return (
        <>
        {isBrand ? (
        <View pointerEvents="box-none" style={[styles.content, { height: BRAND_PAGE_HEIGHT - CONTENT_TOP }]}>
            <SectionClock top={BRAND_SECTIONS.youtube[0]} bottom={BRAND_SECTIONS.youtube[1]}>
                <BrandYouTubeSection onAction={onAction} top={BRAND_SECTIONS.youtube[0] - CONTENT_TOP} />
            </SectionClock>
            {/* Below the fold: mounts just after the part on screen */}
            <Later key={`${tab}/below`}>
            <SectionClock top={BRAND_SECTIONS.celebrities[0]} bottom={BRAND_SECTIONS.celebrities[1]}>
                <BrandCelebritiesSection onAction={onAction} top={BRAND_SECTIONS.celebrities[0] - CONTENT_TOP} />
            </SectionClock>
            <BrandTopCreatorsSection onAction={onAction} top={BRAND_SECTIONS.topCreators[0] - CONTENT_TOP} />
            <SectionClock top={BRAND_SECTIONS.starCreators[0]} bottom={BRAND_SECTIONS.starCreators[1]}>
                <BrandStarCreatorsSection onAction={onAction} top={BRAND_SECTIONS.starCreators[0] - CONTENT_TOP} />
            </SectionClock>
            <SectionClock top={BRAND_SECTIONS.categories[0]} bottom={BRAND_SECTIONS.categories[1]}>
                <FreelancerCategorySection onAction={onAction} top={BRAND_SECTIONS.categories[0] - CONTENT_TOP} />
            </SectionClock>
            <BrandLocationSection onAction={onAction} top={BRAND_SECTIONS.location[0] - CONTENT_TOP} />
            <SectionClock top={BRAND_SECTIONS.freelancers[0]} bottom={BRAND_SECTIONS.freelancers[1]}>
                <View pointerEvents="box-none" style={[styles.lower, { top: BRAND_SECTIONS.freelancers[0] - 24 - CONTENT_TOP, height: 367 }]}>
                    <CategorySection onAction={onAction} />
                </View>
            </SectionClock>
            <SectionClock top={BRAND_SECTIONS.footer[0]} bottom={BRAND_SECTIONS.footer[1]}>
                <BrandFooterSection onAction={onAction} top={BRAND_SECTIONS.footer[0] - CONTENT_TOP} />
            </SectionClock>
            </Later>
        </View>
        ) : (
        <View pointerEvents="box-none" style={[styles.content, { height: CONTENT_HEIGHT + layout.pageExtra }]}>
            {/* Drawn first so the sections around it paint over its glows */}
            <Later key={`${tab}/createPost`}>
            <View pointerEvents="box-none" style={[styles.lower, { top: layout.lowerShift }]}>
                <SectionClock top={SECTION_BOUNDS.createPost[0] + layout.lowerShift} bottom={SECTION_BOUNDS.createPost[1] + layout.lowerShift}>
                    <CreatePostSection onAction={onAction} variant={isFreelancer ? 'freelancer' : 'creator'} />
                </SectionClock>
            </View>
            </Later>
            <SectionClock top={SECTION_BOUNDS.category[0]} bottom={SECTION_BOUNDS.category[1]}>
                {design === 'freelancer'
                    ? <FreelancerCategorySection onAction={onAction} />
                    : <CategorySection onAction={onAction} withContentWriting={isFreelancer} />}
            </SectionClock>
            {/* Below the fold: mounts just after the part on screen */}
            <Later key={`${tab}/below`}>
            <SectionClock top={SECTION_BOUNDS.posts[0]} bottom={SECTION_BOUNDS.posts[1] + layout.lowerShift}>
                {design === 'freelancer'
                    ? <FreelancerPostsSection onAction={onAction} top={FREELANCER_POSTS_TOP} ownerRole={ownRole} theme={isFreelancer ? 'freelancer' : 'creator'} />
                    : <PostsSection onAction={onAction} ownerRole={ownRole} theme={isFreelancer ? 'freelancer' : 'creator'} />}
            </SectionClock>
            <SectionClock top={SECTION_BOUNDS.spotlight[0]} bottom={SECTION_BOUNDS.spotlight[1]}>
                {/* Tab's own card, placed under whichever category section is drawn */}
                <SpotlightCard onAction={onAction} variant={isFreelancer ? 'freelancer' : 'creator'} top={SPOTLIGHT_VARIANTS[design].top} />
            </SectionClock>
            {/* Sections below the posts move down on the Freelancer page (its posts block is taller) */}
            <View pointerEvents="box-none" style={[styles.lower, { top: layout.lowerShift }]}>
                <SectionClock top={SECTION_BOUNDS.brandDeals[0] + layout.lowerShift} bottom={SECTION_BOUNDS.brandDeals[1] + layout.lowerShift}>
                    {isFreelancer
                        // Freelancer design: page y 1857 = content 1229, minus Figma's 45pt lower-section shift,
                        // so it keeps the same spacing below whichever posts section is drawn.
                        ? <FreelancerAdsCarousel onAction={onAction} top={1229 - 45} />
                        : <BrandDealsCarousel onAction={onAction} />}
                </SectionClock>
                <SectionClock top={SECTION_BOUNDS.footer[0] + layout.lowerShift} bottom={SECTION_BOUNDS.footer[1] + layout.lowerShift}>
                    <FooterManifesto onAction={onAction} variant={isFreelancer ? 'freelancer' : 'creator'} />
                </SectionClock>
            </View>
            </Later>
        </View>
        )}
        </>
    );
});

/** Agency home below the hero: creators, freelancers and brands, all in gold. */
function AgencyBody({ onAction }: { onAction: (name: string, route?: WelcomeRoute) => void }) {
    const S = AGENCY_SECTIONS;
    return (
        <View pointerEvents="box-none" style={[styles.content, { height: AGENCY_PAGE_HEIGHT - CONTENT_TOP }]}>
            <AgencyTopCreatorsSection onAction={onAction} top={S.topCreators[0] - CONTENT_TOP} />
            {/* Below the fold: mounts just after the part on screen */}
            <Later key="Agency/below">
            <SectionClock top={S.starCreators[0]} bottom={S.starCreators[1]}>
                <AgencyStarCreatorsSection onAction={onAction} top={S.starCreators[0] - CONTENT_TOP} />
            </SectionClock>
            <SectionClock top={S.categories[0]} bottom={S.categories[1]}>
                <FreelancerCategorySection onAction={onAction} top={S.categories[0] - CONTENT_TOP} />
            </SectionClock>
            <AgencyLocationSection onAction={onAction} top={S.location[0] - CONTENT_TOP} />
            <SectionClock top={S.freelancers[0]} bottom={S.freelancers[1]}>
                <View pointerEvents="box-none" style={[styles.lower, { top: S.freelancers[0] - 24 - CONTENT_TOP, height: 367 }]}>
                    <CategorySection onAction={onAction} />
                </View>
            </SectionClock>
            <AgencyBrandsSection onAction={onAction} top={S.brands[0] - CONTENT_TOP} />
            <SectionClock top={S.footer[0]} bottom={S.footer[1]}>
                <AgencyFooterSection onAction={onAction} top={S.footer[0] - CONTENT_TOP} />
            </SectionClock>
            </Later>
        </View>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: '#07090f' },
    content: { position: 'absolute', left: 0, top: 628, width: 440 },
    bodyShift: { position: 'absolute', left: 0, width: 440 },
    matchStrip: { position: 'absolute', left: 0, top: CONTENT_TOP, width: 440 },
    lower: { position: 'absolute', left: 0, width: 440, height: 2394 },
    nav: { position: 'absolute', left: 0, right: 0, bottom: 0 },
    previewWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: 16 },
    previewPill: {
        flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: '100%',
        paddingLeft: 12, paddingRight: 6, paddingVertical: 6, borderRadius: 99,
        backgroundColor: 'rgba(20,16,30,0.94)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)',
    },
    previewText: { flexShrink: 1, color: '#fff', fontSize: 12, fontFamily: 'Poppins_400Regular' },
    previewBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99, backgroundColor: '#ED2A91' },
    previewBtnText: { color: '#fff', fontSize: 11.5, fontFamily: 'Poppins_600SemiBold' },
    // bottom-edge colour of the nav bar image (imgBar)
    navInset: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(17,14,24,0.96)' },
});

import { Ionicons } from '@expo/vector-icons';
import MaskedView from '@react-native-masked-view/masked-view';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
    FlatList,
    Image,
    ImageBackground,
    ActivityIndicator,
    Linking,
    Platform,
    ScrollView,
    Text,
    TouchableOpacity,
    useWindowDimensions,
    View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg';
import { SvgXml } from 'react-native-svg';
import { CREATOR_CAT_SVGS } from '../assets/creator-cat';
import { useAuth } from '../context/AuthContext';
import {
    getCelebrities,
    getFollowSuggestions,
    getMyBrandProfile,
    getYoutubeChannels,
    listChannels,
} from '../services/userService';
import { palette } from '../theme/colors';

// Brand's own accent — indigo/purple, matching the mock (Complete Profile
// button, Send Request gradient, bottom nav). Not part of theme/colors.ts's
// rolePalettes since that type is CREATOR|FREELANCER only throughout the
// app; kept local here rather than widening a type used in ~30 other files
// for one new role.
const BRAND_PRIMARY = '#4F46E5';

const imgHeroBg = require('../assets/herobrand.png');
const imgSectionBg = require('../assets/background.png');
const imgPhotography = require('../assets/tabs-icons-freelancer/Photography.png');
const imgEditor = require('../assets/tabs-icons-freelancer/editors.png');
const imgVideography = require('../assets/tabs-icons-freelancer/Videography.png');
const imgGrowth = require('../assets/tabs-icons-freelancer/GrowthSpecialist.png');
const imgScriptWriters = require('../assets/tabs-icons-freelancer/ScriptWriters.png');
const imgStyling = require('../assets/tabs-icons-freelancer/Stylingmakeup.png');
const imgFashion = require('../assets/tabs-icons-freelancer/FashionDesigners.png');
const imgProperty = require('../assets/tabs-icons-freelancer/PropertyRental.png');
const imgVoiceOver = require('../assets/tabs-icons-freelancer/VoiceOver.png');
const imgModal = require('../assets/tabs-icons-freelancer/Modals.png');
const imgSocialMediaManager = require('../assets/tabs-icons-freelancer/SocialMediaManager.png');
const imgLocation = require('../assets/location.png');

// Per-city landmark photos for "Creators by location" — keyed by the exact
// city name used in CITIES below. Filename spellings ("Banglore", no "a")
// come from the asset folder as-is, not a typo introduced here.
const CITY_IMAGES: Record<string, any> = {
    Hyderabad: require('../assets/Brands/Locations/Hyderabad.png'),
    Bangalore: require('../assets/Brands/Locations/Banglore.png'),
    Delhi: require('../assets/Brands/Locations/Delhi.png'),
    Gurugaon: require('../assets/Brands/Locations/Gurugaon.png'),
    Chennai: require('../assets/Brands/Locations/Chennai.png'),
    Kolkata: require('../assets/Brands/Locations/Kolkata.png'),
    Mumbai: require('../assets/Brands/Locations/Mumbai.png'),
    Pune: require('../assets/Brands/Locations/Pune.png'),
};
const imgDefaultAvatar = require('../assets/defaultavatar.png');

// Same canonical tile→slug map as explore.tsx/index.tsx's Creator-browsing
// tabs — one tile is one real Category row (FREELANCER-role rows).
const FREELANCER_CATEGORIES = [
    { id: 'photography', label: 'Photography', image: imgPhotography, slug: 'photography' },
    { id: 'editor', label: 'Editor', image: imgEditor, slug: 'editors' },
    { id: 'videography', label: 'Videography', image: imgVideography, slug: 'videography' },
    { id: 'property', label: 'Property\nRental', image: imgProperty, slug: 'property-rental' },
    { id: 'script', label: 'Script Writers', image: imgScriptWriters, slug: 'script-writers' },
    { id: 'styling', label: 'Styling &\nmakeup', image: imgStyling, slug: 'styling-makeup' },
    { id: 'fashion', label: 'Fashion\nDesigners', image: imgFashion, slug: 'fashion-designers' },
    { id: 'growth', label: 'Growth\nSpecialist', image: imgGrowth, slug: 'growth-specialist' },
    { id: 'voice', label: 'Voice Over', image: imgVoiceOver, slug: 'voice-over' },
    { id: 'models', label: 'Models', image: imgModal, slug: 'models' },
    { id: 'social-media-manager', label: 'Social Media\nManager', image: imgSocialMediaManager, slug: 'social-media-management' },
];

// Creator Categories — same full 26-category list and creator-cat SVG icon
// set as the Creator/Freelancer home page's "Creators by Category" grid
// (app/(tabs)/index.tsx's FREELANCER_CATEGORIES, which despite the name is
// the creator content-category list keyed against assets/creator-cat).
// slug — real backend Category slug for each (same f1-f26 → slug mapping as
// app/category-results.tsx's FREELANCER_CATEGORY_SLUG_MAP), so tapping a
// chip can filter people-results.tsx's getFollowSuggestions(categorySlug).
const CREATOR_CATEGORIES = [
    { id: 'f1', label: 'Lifestyle &\nLiving', svgXml: CREATOR_CAT_SVGS['Lifestyle-Living'], slug: 'lifestyle-living' },
    { id: 'f2', label: 'Tech', svgXml: CREATOR_CAT_SVGS['Tech'], slug: 'tech' },
    { id: 'f3', label: 'Education', svgXml: CREATOR_CAT_SVGS['Education'], slug: 'education' },
    { id: 'f4', label: 'Photography', svgXml: CREATOR_CAT_SVGS['Photography'], slug: 'photography' },
    { id: 'f5', label: 'Food', svgXml: CREATOR_CAT_SVGS['Food'], slug: 'food' },
    { id: 'f6', label: 'Health', svgXml: CREATOR_CAT_SVGS['Health'], slug: 'health' },
    { id: 'f7', label: 'Automotive', svgXml: CREATOR_CAT_SVGS['Automotive'], slug: 'automotive' },
    { id: 'f8', label: 'Comedy &\nMemes', svgXml: CREATOR_CAT_SVGS['Comedy-Memes'], slug: 'comedy-and-memes' },
    { id: 'f9', label: 'Entertainment', svgXml: CREATOR_CAT_SVGS['Entertainment'], slug: 'entertainment' },
    { id: 'f10', label: 'Gaming &\nAnime', svgXml: CREATOR_CAT_SVGS['Gaming-Anime'], slug: 'gaming-and-anime' },
    { id: 'f11', label: 'Learning', svgXml: CREATOR_CAT_SVGS['Learning'], slug: 'learning' },
    { id: 'f12', label: 'News, Media\n& Magazins', svgXml: CREATOR_CAT_SVGS['News-Media-Magazins'], slug: 'news-media-and-magazines' },
    { id: 'f13', label: 'Sports', svgXml: CREATOR_CAT_SVGS['Sports'], slug: 'sports' },
    { id: 'f14', label: 'Travel', svgXml: CREATOR_CAT_SVGS['Travel'], slug: 'travel' },
    { id: 'f15', label: 'Beauty', svgXml: CREATOR_CAT_SVGS['Beauty'], slug: 'beauty' },
    { id: 'f16', label: 'Fitness', svgXml: CREATOR_CAT_SVGS['Fitness'], slug: 'fitness' },
    { id: 'f17', label: 'Fashion', svgXml: CREATOR_CAT_SVGS['Fashion'], slug: 'fashion' },
    { id: 'f18', label: 'Finance &\nInvestments', svgXml: CREATOR_CAT_SVGS['Finance-Investments'], slug: 'finance-and-investments' },
    { id: 'f19', label: 'Arts', svgXml: CREATOR_CAT_SVGS['Arts'], slug: 'arts' },
    { id: 'f20', label: 'Business &\nStartups', svgXml: CREATOR_CAT_SVGS['Business-Startups'], slug: 'business-and-startups' },
    { id: 'f21', label: 'Community\nPages', svgXml: CREATOR_CAT_SVGS['Community-Pages'], slug: 'community-pages' },
    { id: 'f22', label: 'Family, Kids\n& Pets', svgXml: CREATOR_CAT_SVGS['Family-Kids-Pets'], slug: 'family-kids-and-pets' },
    { id: 'f23', label: 'Home &\nDecor', svgXml: CREATOR_CAT_SVGS['Home-Decor'], slug: 'home-and-decor' },
    { id: 'f24', label: 'Law, Rights\n& Activism', svgXml: CREATOR_CAT_SVGS['Law-Rights-Activism'], slug: 'law-rights-and-activism' },
    { id: 'f25', label: 'Pets &\nAnimals', svgXml: CREATOR_CAT_SVGS['Pets-Animals'], slug: 'pets-and-animals' },
    { id: 'f26', label: 'Politics', svgXml: CREATOR_CAT_SVGS['Politics'], slug: 'politics' },
];

// No existing city list/data source anywhere in the app (checked this
// session) — fixed showcase set, same convention as the app's other fixed
// category arrays. Filtering matches CreatorProfile/FreelancerProfile's
// free-text `location` field via a contains match, not a strict city model.
const CITIES = ['Hyderabad', 'Bangalore', 'Delhi', 'Gurugaon', 'Chennai', 'Kolkata', 'Mumbai', 'Pune'];

const YT_FILTER_CHIPS = ['All', 'Podcast', 'Tech', 'Education', 'Others'];

// Same gradient-border palette as the Creator/Freelancer home category grid
// (app/(tabs)/index.tsx) — cycled by each category's index in its own list.
const CAT_BORDER_COLORS = [
    ['rgba(52, 52, 52, 1)', 'rgba(255, 51, 0, 0.5)'],
    ['rgba(52, 52, 52, 1)', 'rgba(0, 183, 255, 0.5)'],
    ['rgba(52, 52, 52, 1)', 'rgba(255, 238, 1, 0.5)'],
    ['rgba(52, 52, 52, 1)', 'rgba(1, 255, 35, 0.5)'],
    ['rgba(52, 52, 52, 1)', 'rgba(12, 62, 179, 0.5)'],
    ['rgba(52, 52, 52, 1)', 'rgba(143, 12, 229, 0.5)'],
    ['rgba(52, 52, 52, 1)', 'rgba(240, 0, 160, 0.5)'],
    ['rgba(52, 52, 52, 1)', 'rgba(250, 71, 0, 0.5)'],
    ['rgba(52, 52, 52, 1)', 'rgba(255, 51, 0, 0.5)'],
    ['rgba(52, 52, 52, 1)', 'rgba(0, 183, 255, 0.5)'],
];

// Same chip shape/border/sizing as the Creator/Freelancer home category grid
// — gradient-bordered dark card, icon or image, label underneath.
function CategoryChip({ cat, colorIndex, onPress }: { cat: any; colorIndex: number; onPress?: () => void }) {
    const borderColors = (CAT_BORDER_COLORS[colorIndex % CAT_BORDER_COLORS.length] || ['#333', '#333']) as [string, string];
    return (
        <TouchableOpacity style={{ width: 100, height: 96 }} onPress={onPress} activeOpacity={0.8}>
            <LinearGradient
                colors={borderColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{ width: 90, height: 86, borderRadius: 24, padding: 1 }}
            >
                <View
                    style={{
                        backgroundColor: '#050404',
                        borderRadius: 22.8,
                        alignItems: 'center',
                        justifyContent: 'center',
                        paddingVertical: 1,
                        paddingHorizontal: 1,
                        width: '100%',
                        height: '100%',
                    }}
                >
                    {cat.svgXml ? (
                        <SvgXml xml={cat.svgXml} width={25} height={25} style={{ width: 26, height: 24, marginBottom: 4 }} />
                    ) : cat.image ? (
                        <Image source={cat.image} style={{ width: 26, height: 20, marginBottom: 8 }} resizeMode="contain" />
                    ) : (
                        <Ionicons name={cat.icon} size={28} color="#aaa" />
                    )}
                    <Text
                        style={{
                            color: '#fff',
                            fontSize: 10,
                            fontFamily: 'Poppins_400Regular',
                            textAlign: 'center',
                            lineHeight: 14,
                            width: '100%',
                            alignSelf: 'stretch',
                        }}
                        numberOfLines={/[\n ]/.test(cat.label) ? 2 : 1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.6}
                    >
                        {cat.label}
                    </Text>
                </View>
            </LinearGradient>
        </TouchableOpacity>
    );
}

// Same card content as before, just extracted so the 2-row grid below can
// reuse it instead of duplicating the JSX per row.
function TopCreatorCard({ creator: c, onPress }: { creator: any; onPress: () => void }) {
    return (
        <TouchableOpacity
            className="rounded-3xl p-4 border"
            style={{
                width: 155,
                height: 158,
                borderRadius: 24,
                backgroundColor: '#1A1A1A',
                borderWidth: 1,
                // Figma's `0 0 0 1px #999 inset` ring — the one layer of that
                // box-shadow stack RN can represent directly as a real border.
                borderColor: 'rgba(153,153,153,0.6)',
                overflow: 'hidden',
            }}
            activeOpacity={0.85}
            onPress={onPress}
        >
            {/* Approximates the inset white/gray corner-glint shadows from the
                Figma spec as a soft diagonal sheen. RN's style API has no
                inset/multi-layer box-shadow and no background-blend-mode, so
                those two can't be reproduced exactly — this is the closest
                visual equivalent. backdrop-filter: blur() is skipped: it
                blurs whatever sits *behind* the card, but the card's own
                background here is fully opaque (#1A1A1A), so a backdrop blur
                would have no visible effect. */}
            <LinearGradient
                colors={['rgba(255,255,255,0.14)', 'rgba(255,255,255,0)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 0.6, y: 0.6 }}
                style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
                pointerEvents="none"
            />
            <Image
                source={c.profilePicture ? { uri: c.profilePicture } : imgDefaultAvatar}
                className="rounded-full"
                style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: palette.surfaceAlt }}
            />
            <Text
                className="text-white text-[15px] font-poppins-regular"
                style={{ marginTop: 6, letterSpacing: -0.5 }}
                numberOfLines={1}
            >
                {c.name || 'Creator'}
            </Text>
            {/* Category tags */}
            <View className="flex-row mt-1.5" style={{ gap: 6 }}>
                {(c.categoryNames || ['Creator']).slice(0, 2).map((cat: string, i: number) => (
                    <View
                        key={i}
                        className="rounded px-1 py-0.5"
                        style={{ backgroundColor: '#333435' }}
                    >
                        <Text
                            className="text-white font-poppins-regular"
                            style={{ fontSize: 10, letterSpacing: -0.5 }}
                        >
                            {cat}
                        </Text>
                    </View>
                ))}
            </View>
            {/* Social icons row */}
            <View className="flex-row mt-2" style={{ gap: 8 }}>
                <Ionicons name="logo-youtube" size={14} color="rgba(185, 180, 180, 1)" />
                <Ionicons name="logo-instagram" size={14} color="rgba(185, 180, 180, 1)" />
                <Ionicons name="logo-facebook" size={14} color="rgba(185, 180, 180, 1)" />
            </View>
        </TouchableOpacity>
    );
}

function formatCount(n?: number | null) {
    if (!n) return '0';
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
    return String(n);
}

function SectionHeader({ title, onViewAll }: { title: string; subtitle?: string; onViewAll?: () => void }) {
    return (
        <View className="flex-row items-center justify-between">
            <Text
                style={{
                    color: '#FFF',
                    fontFamily: 'Poppins_600SemiBold',
                    fontSize: 20,
                    fontStyle: 'normal',
                    fontWeight: '600',
                    letterSpacing: -0.5,
                    textTransform: 'capitalize',
                }}
            >
                {title}
            </Text>
            {onViewAll ? (
                <TouchableOpacity
                    onPress={onViewAll}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    activeOpacity={0.85}
                    style={{
                        borderRadius: 100,
                        borderWidth: 1,
                        borderColor: 'rgba(64, 64, 64, 0.50)',
                        backgroundColor: 'rgba(66, 62, 62, 0.10)',
                        overflow: 'hidden',
                        // Box-shadow approximation (RN doesn't support multi-layer CSS box-shadow)
                        shadowColor: 'rgba(145, 145, 145, 1)',
                        shadowOffset: { width: -2, height: 4 },
                        shadowOpacity: 0.05,
                        shadowRadius: 10,
                        elevation: 2,
                        paddingHorizontal: 16,
                        paddingVertical: 8,
                    }}
                >
                    <BlurView
                        intensity={15}
                        tint="dark"
                        style={{
                            position: 'absolute',
                            top: 0, left: 0, right: 0, bottom: 0,
                            borderRadius: 100,
                        }}
                    />
                    <Text className="text-white text-xs font-poppins-medium text-center">View all</Text>
                </TouchableOpacity>
            ) : null}
        </View>
    );
}

// Pagination dots for the Top Creators carousel
function PaginationDots({ total, active }: { total: number; active: number }) {
    if (total <= 1) return null;
    return (
        <View className="flex-row justify-center mt-3.5" style={{ gap: 6 }}>
            {Array.from({ length: total }).map((_, i) => (
                <View
                    key={i}
                    className="h-1.5 rounded"
                    style={[
                        { width: i === active ? 14 : 6 },
                        { backgroundColor: i === active ? '#fff' : 'rgba(255,255,255,0.2)' },
                    ]}
                />
            ))}
        </View>
    );
}

const DUMMY_YOUTUBE_CHANNELS = [
    { id: 'yt-1', name: 'Suman Tv', subscriberCount: 4200000, category: 'News', logoUrl: null },
    { id: 'yt-2', name: 'TV 9', subscriberCount: 2200000, category: 'News', logoUrl: null },
    { id: 'yt-3', name: 'Aha', subscriberCount: 6200000, category: 'Entertainment', logoUrl: null },
    { id: 'yt-4', name: 'IDream', subscriberCount: 4240000, category: 'Entertainment', logoUrl: null },
    { id: 'yt-5', name: 'NTV', subscriberCount: 6200000, category: 'News', logoUrl: null },
];

const DUMMY_TOP_CREATORS = [
    { id: 'c-1', name: 'Priya Sharma', categoryNames: ['Fashion', 'Beauty'], profilePicture: null },
    { id: 'c-2', name: 'FreshBrew Co.', categoryNames: ['Entertainment'], profilePicture: null },
    { id: 'c-3', name: 'Aadhya Sharma', categoryNames: ['Beauty'], profilePicture: null },
    { id: 'c-4', name: 'Keshav Reddy', categoryNames: ['News'], profilePicture: null },
    { id: 'c-5', name: 'Rohit Nair', categoryNames: ['Podcast'], profilePicture: null },
    { id: 'c-6', name: 'Rudrakshika', categoryNames: ['Beauty'], profilePicture: null },
];

const DUMMY_STAR_CREATORS = [
    {
        id: 'sc-1',
        name: 'Elina Best',
        category: 'Entertainment',
        ringColor: '#B4F000',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
    },
    {
        id: 'sc-2',
        name: 'Wilder Conley',
        category: 'Beauty',
        ringColor: '#00A3FF',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
    },
    {
        id: 'sc-3',
        name: 'Meghan Vance',
        category: 'News',
        ringColor: '#FF5500',
        avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=300&q=80',
    },
    {
        id: 'sc-4',
        name: 'Alex Rivera',
        category: 'Gaming',
        ringColor: '#A855F7',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80',
    },
];

// Same Digitag contact points the Creator/Freelancer home's "Bharat First"
// footer already links to (app/(tabs)/index.tsx), so both roles reach the
// same Instagram, WhatsApp and phone line.
const DIGITAG_INSTAGRAM_URL = 'https://www.instagram.com/digitagapp/';
const DIGITAG_WHATSAPP_URL = 'https://wa.me/917680805720';
const DIGITAG_PHONE_URL = 'tel:+917680805720';

const CTA_AVATARS: { letter: string; colors: [string, string] }[] = [
    { letter: 'A', colors: ['#FF8A5C', '#F0389B'] },
    { letter: 'R', colors: ['#4F8CFF', '#7A4DF0'] },
    { letter: 'S', colors: ['#22D3C5', '#3B82F6'] },
    { letter: 'P', colors: ['#FBBF24', '#F97316'] },
];

// The page's ScrollView adds this much plain padding after the last section.
// This section pulls itself down over it so its background (and the lines)
// continue right under the BrandBottomNav — otherwise that padding shows as a
// dark seam inside the nav's centre notch.
const PAGE_BOTTOM_PADDING = 40;

// BrandBottomNav's own bar height; it is drawn by the (tabs) layout, not here.
const NAV_BAR_HEIGHT = 64;

// The design is drawn on a 376pt wide screen; every size below is in those
// units and scaled to the real width, so the composition never distorts.
const CTA_DESIGN_WIDTH = 376;
// Where the bottom nav's top edge sits in the design. The neon lines are
// anchored to it, so they keep running behind the nav on any section height.
const CTA_DESIGN_NAV_TOP = 440;
// Clear space between the "Follow" line and the top of the bottom nav.
const CTA_NAV_CLEARANCE = 48;

// S-curves that rise from behind the nav and exit through the right edge.
const CTA_NEON_LINES = [
    { color: '#D42C8C', d: 'M-20,462 C70,440 150,412 212,362 C262,320 278,262 306,196 C322,160 348,136 396,100' },
    { color: '#C8702F', d: 'M40,473 C110,460 205,398 266,338 C299,305 316,235 330,200C342,170 361,152 396,124' },
    { color: '#5346E0', d: 'M110,470 C170,440 240,405 282,362 C312,330 328,290 342,246 C350,220 362,190 396,152' },
];

// Soft pools of light behind the content.
const CTA_LIGHTS = [
    { id: 'ctaLightLeft', cx: 90, cy: 60, r: 210, opacity: 0.075 },
    { id: 'ctaLightRight', cx: 350, cy: 345, r: 200, opacity: 0.075 },
];

// Painted instead of shadows, which can't be coloured on Android.
const CTA_GLOWS = [
    { id: 'ctaGlowStore', cx: 36, cy: 46, r: 38, color: '#ED2A91', opacity: 0.45 },
    { id: 'ctaGlowDot', cx: 133, cy: 42, r: 22, color: '#ED2A91', opacity: 0.2 },
    { id: 'ctaGlowTag', cx: 258, cy: 38, r: 34, color: '#7C6FF0', opacity: 0.22 },
    { id: 'ctaGlowBag', cx: 333, cy: 83, r: 50, color: '#ED2A91', opacity: 0.2 },
    { id: 'ctaGlowMegaphone', cx: 289, cy: 172, r: 38, color: '#FB923C', opacity: 0.18 },
    { id: 'ctaGlowOrange', cx: 345, cy: 14, r: 16, color: '#FF7A2C', opacity: 0.3 },
];

const CTA_TILES = [
    { icon: 'pricetag-outline', x: 241, y: 21, size: 33, radius: 10, tilt: '6deg', iconTilt: '-90deg', iconSize: 16, color: '#6E62C0', background: 'rgba(124,111,214,0.16)' },
    { icon: 'bag-handle-outline', x: 310, y: 60, size: 46, radius: 14, tilt: '6deg', iconTilt: '0deg', iconSize: 22, color: '#A81C6E', background: 'rgba(237,42,145,0.14)' },
    { icon: 'megaphone-outline', x: 271, y: 153, size: 37, radius: 11, tilt: '-6deg', iconTilt: '0deg', iconSize: 18, color: '#B85E26', background: 'rgba(251,146,60,0.12)' },
] as const;

// Bottom-of-page "Bharat First Creator Collabs" call-to-action. The bottom
// nav seen under it in the design is the existing BrandBottomNav, which the
// (tabs) layout already draws over this screen — so this section only
// reserves bottom clearance for it rather than rendering a second copy.
function BrandCtaFooter() {
    const router = useRouter();
    const { width } = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const [height, setHeight] = useState(0);
    const scale = width / CTA_DESIGN_WIDTH;
    const u = (n: number) => n * scale;

    // Same bottom-padding rule BrandBottomNav uses, so we know where its top
    // edge lands once the page is scrolled to the end (this section's bottom
    // edge is then the bottom of the screen).
    const navBottomPad = Platform.OS === 'ios'
        ? Math.max(insets.bottom, 12)
        : (insets.bottom > 0 ? insets.bottom : 8);
    const navHeight = NAV_BAR_HEIGHT + navBottomPad;
    const navTopY = height - navHeight;

    const headline = {
        color: '#FFFFFF',
        fontFamily: 'Poppins_700Bold',
        fontSize: u(29),
        lineHeight: u(38),
    } as const;

    const contactButton = {
        width: u(44), height: u(45), borderRadius: u(13), borderWidth: 1.2, borderColor: '#2F80F0',
        backgroundColor: 'rgba(47,128,240,0.13)', alignItems: 'center', justifyContent: 'center',
    } as const;

    const openUrl = (url: string) => {
        Linking.openURL(url).catch(() => {});
    };

    return (
        <View
            style={{ marginTop: 30, overflow: 'hidden', backgroundColor: '#0A0A0E', marginBottom: -PAGE_BOTTOM_PADDING }}
            onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
        >
            {height > 0 ? (
                <Svg width={width} height={height} style={{ position: 'absolute', top: 0, left: 0 }} pointerEvents="none">
                    <Defs>
                        {CTA_LIGHTS.map((light) => (
                            <RadialGradient key={light.id} id={light.id} cx="50%" cy="50%" r="50%">
                                <Stop offset="0" stopColor="#FFFFFF" stopOpacity={light.opacity} />
                                <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
                            </RadialGradient>
                        ))}
                        {CTA_GLOWS.map((glow) => (
                            <RadialGradient key={glow.id} id={glow.id} cx="50%" cy="50%" r="50%">
                                <Stop offset="0" stopColor={glow.color} stopOpacity={glow.opacity} />
                                <Stop offset="1" stopColor={glow.color} stopOpacity={0} />
                            </RadialGradient>
                        ))}
                    </Defs>

                    <G transform={`scale(${scale})`}>
                        {CTA_LIGHTS.map((light) => (
                            <Circle key={light.id} cx={light.cx} cy={light.cy} r={light.r} fill={`url(#${light.id})`} />
                        ))}
                        <Circle cx={325} cy={102} r={88} stroke="#FFFFFF" strokeOpacity={0.1} strokeWidth={0.8} fill="none" />
                        <Circle cx={325} cy={102} r={130} stroke="#FFFFFF" strokeOpacity={0.09} strokeWidth={0.8} strokeDasharray="4 7" fill="none" />
                        {CTA_GLOWS.map((glow) => (
                            <Circle key={glow.id} cx={glow.cx} cy={glow.cy} r={glow.r} fill={`url(#${glow.id})`} />
                        ))}
                        <Circle cx={133} cy={42} r={9.5} fill="#ED2A91" fillOpacity={0.16} />
                        <Circle cx={133} cy={42} r={4.5} fill="#ED2A91" />
                        <Circle cx={345} cy={14} r={7} fill="#FF7A2C" fillOpacity={0.22} />
                        <Circle cx={345} cy={14} r={3} fill="#FF7A2C" />
                    </G>

                    <G transform={`translate(0 ${navTopY - u(CTA_DESIGN_NAV_TOP)}) scale(${scale})`}>
                        {CTA_NEON_LINES.map((line) => (
                            <G key={line.color}>
                                <Path d={line.d} stroke={line.color} strokeOpacity={0.04} strokeWidth={7} fill="none" />
                                <Path d={line.d} stroke={line.color} strokeOpacity={0.08} strokeWidth={3} fill="none" />
                                <Path d={line.d} stroke={line.color} strokeOpacity={0.42} strokeWidth={1} fill="none" />
                            </G>
                        ))}
                    </G>
                </Svg>
            ) : null}

            {/* Floating glass tiles */}
            {CTA_TILES.map((tile) => (
                <View
                    key={tile.icon}
                    pointerEvents="none"
                    style={{
                        position: 'absolute', left: u(tile.x), top: u(tile.y), width: u(tile.size), height: u(tile.size),
                        borderRadius: u(tile.radius), borderWidth: 1, borderColor: 'rgba(255,255,255,0.13)',
                        backgroundColor: tile.background, alignItems: 'center', justifyContent: 'center',
                        transform: [{ rotate: tile.tilt }],
                    }}
                >
                    <Ionicons name={tile.icon} size={u(tile.iconSize)} color={tile.color} style={{ transform: [{ rotate: tile.iconTilt }] }} />
                </View>
            ))}

            <View style={{ paddingHorizontal: u(16), paddingTop: u(24), paddingBottom: navHeight + CTA_NAV_CLEARANCE }}>
                <LinearGradient
                    colors={['#EC2A93', '#6B4BFF']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{
                        width: u(40), height: u(40), borderRadius: u(11), borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)',
                        alignItems: 'center', justifyContent: 'center',
                    }}
                >
                    <Ionicons name="storefront-outline" size={u(22)} color="#FFFFFF" />
                </LinearGradient>

                <View style={{ marginTop: u(17) }}>
                    <Text style={headline}>Bharat First</Text>
                    <MaskedView style={{ alignSelf: 'flex-start' }} maskElement={<Text style={headline}>Creator Collabs</Text>}>
                        <LinearGradient colors={['#2196FF', '#6A2FDC']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
                            <Text style={[headline, { opacity: 0 }]}>Creator Collabs</Text>
                        </LinearGradient>
                    </MaskedView>
                    <Text style={headline}>For Your Brand</Text>
                </View>

                <Text style={{ color: '#A9A9AF', fontFamily: 'Poppins_400Regular', fontSize: u(12), lineHeight: u(19), marginTop: u(10), maxWidth: u(318) }}>
                    Discover verified creators, launch campaigns and track results — all in one place.
                </Text>

                <View className="flex-row items-center" style={{ marginTop: u(16) }}>
                    <View className="flex-row">
                        {CTA_AVATARS.map((a, i) => (
                            <LinearGradient
                                key={a.letter}
                                colors={a.colors}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={{
                                    width: u(32), height: u(32), borderRadius: u(16), borderWidth: 2, borderColor: '#0A0A0E',
                                    marginLeft: i === 0 ? 0 : u(-11), alignItems: 'center', justifyContent: 'center',
                                }}
                            >
                                <Text style={{ color: '#FFFFFF', fontFamily: 'Poppins_600SemiBold', fontSize: u(11) }}>{a.letter}</Text>
                            </LinearGradient>
                        ))}
                        <View
                            style={{
                                width: u(32), height: u(32), borderRadius: u(16), borderWidth: 2, borderColor: '#0A0A0E',
                                marginLeft: u(-11), backgroundColor: '#1E1E26', alignItems: 'center', justifyContent: 'center',
                            }}
                        >
                            <Text style={{ color: '#FFFFFF', fontFamily: 'Poppins_600SemiBold', fontSize: u(13), lineHeight: u(16) }}>+</Text>
                        </View>
                    </View>
                    <View style={{ marginLeft: u(10.5), flexShrink: 1 }}>
                        <Text style={{ color: '#FFFFFF', fontFamily: 'Poppins_600SemiBold', fontSize: u(11) }}>12K+ verified creators</Text>
                        <Text style={{ color: '#8A8A90', fontFamily: 'Poppins_400Regular', fontSize: u(9.5) }}>Ready to collaborate with brands</Text>
                    </View>
                </View>

                <View className="flex-row items-center" style={{ marginTop: u(22), gap: u(8.5) }}>
                    <View style={{ flex: 1 }}>
                        <Svg width={u(260)} height={u(64)} style={{ position: 'absolute', left: u(-12), top: u(14) }} pointerEvents="none">
                            <Defs>
                                <RadialGradient id="ctaButtonGlow" cx="50%" cy="50%" r="50%">
                                    <Stop offset="0" stopColor="#1A8CFF" stopOpacity={0.38} />
                                    <Stop offset="1" stopColor="#1A8CFF" stopOpacity={0} />
                                </RadialGradient>
                            </Defs>
                            <Ellipse cx={u(130)} cy={u(32)} rx={u(130)} ry={u(32)} fill="url(#ctaButtonGlow)" />
                        </Svg>
                        <TouchableOpacity activeOpacity={0.85} onPress={() => router.push('/Brand-Create-Campaign' as any)}>
                            <LinearGradient
                                colors={['#2196FF', '#6A2FDC']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={{ height: u(45), borderRadius: u(13), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: u(10) }}
                            >
                                <Text style={{ color: '#FFFFFF', fontFamily: 'Poppins_500Medium', fontSize: u(13) }}>Start a Campaign</Text>
                                <Ionicons name="arrow-forward" size={u(16)} color="#FFFFFF" />
                            </LinearGradient>
                        </TouchableOpacity>
                    </View>
                    <TouchableOpacity activeOpacity={0.85} onPress={() => openUrl(DIGITAG_WHATSAPP_URL)} style={contactButton}>
                        <Ionicons name="chatbubble-outline" size={u(19)} color="#2F8CF0" />
                    </TouchableOpacity>
                    <TouchableOpacity activeOpacity={0.85} onPress={() => openUrl(DIGITAG_PHONE_URL)} style={contactButton}>
                        <Ionicons name="call-outline" size={u(19)} color="#2F8CF0" />
                    </TouchableOpacity>
                </View>

                <Text style={{ color: '#77777F', fontFamily: 'Poppins_400Regular', fontSize: u(10.4), textAlign: 'center', marginTop: u(19.5) }}>
                    Follow{' '}
                    <Text style={{ color: '#2F8CF0' }} onPress={() => openUrl(DIGITAG_INSTAGRAM_URL)}>
                        @Digitag_official
                    </Text>
                    {' '}for creator drops
                </Text>
            </View>
        </View>
    );
}

export default function BrandHome() {
    const router = useRouter();
    const { token } = useAuth();
    // Recomputed on rotation/fold instead of a module-level snapshot, so the
    // location tiles stay correctly sized across phones, tablets, and
    // foldables. Design spec is 93x100 — 4 cols with 10px gaps and 16px
    // padding each side; capped at 93 so it only shrinks (never grows past
    // spec) on wider screens.
    const { width: screenWidth } = useWindowDimensions();
    // Places background.png's blue wave behind Top YouTube Channels / Celebrities.
    const sectionBgWidth = screenWidth * 5.04;
    const sectionBgHeight = sectionBgWidth / 1.5;
    const sectionBgTop = -screenWidth * 1.03;
    const CITY_TILE_WIDTH = Math.min(93, (screenWidth - 32 - 30) / 4);

    const [brandName, setBrandName] = useState('');
    const [brandAvatar, setBrandAvatar] = useState<string | null>(null);

    const [channels, setChannels] = useState<any[]>(DUMMY_YOUTUBE_CHANNELS);
    const [channelFilter, setChannelFilter] = useState('All');
    // TV channels (admin-managed MediaChannel rows of type TV) — real data only.
    const [tvChannels, setTvChannels] = useState<any[]>([]);
    const [topCreators, setTopCreators] = useState<any[]>(DUMMY_TOP_CREATORS);
    const [celebrities, setCelebrities] = useState<any[]>([]);
    const [starCreators, setStarCreators] = useState<any[]>(DUMMY_STAR_CREATORS);
    const [loading, setLoading] = useState(true);

    // Top Creators carousel page tracking — dots reflect actual horizontal
    // scroll position/content width rather than a fixed chunk count, since
    // the rendered layout is a continuous 2-row horizontal scroll, not
    // discrete pages.
    const [creatorsPage, setCreatorsPage] = useState(0);
    const [creatorsViewportWidth, setCreatorsViewportWidth] = useState(0);
    const [creatorsContentWidth, setCreatorsContentWidth] = useState(0);
    const creatorsTotalPages = creatorsViewportWidth > 0
        ? Math.max(1, Math.ceil(creatorsContentWidth / creatorsViewportWidth))
        : 0;

    // Creator Categories carousel page tracking (same scroll-tracked
    // pagination approach as Top Creators above).
    const [creatorCatsPage, setCreatorCatsPage] = useState(0);
    const [creatorCatsViewportWidth, setCreatorCatsViewportWidth] = useState(0);
    const [creatorCatsContentWidth, setCreatorCatsContentWidth] = useState(0);
    const creatorCatsTotalPages = creatorCatsViewportWidth > 0
        ? Math.max(1, Math.ceil(creatorCatsContentWidth / creatorCatsViewportWidth))
        : 0;

    // Freelancers by Category carousel page tracking
    const [freelancerCatsPage, setFreelancerCatsPage] = useState(0);
    const [freelancerCatsViewportWidth, setFreelancerCatsViewportWidth] = useState(0);
    const [freelancerCatsContentWidth, setFreelancerCatsContentWidth] = useState(0);
    const freelancerCatsTotalPages = freelancerCatsViewportWidth > 0
        ? Math.max(1, Math.ceil(freelancerCatsContentWidth / freelancerCatsViewportWidth))
        : 0;

    const load = useCallback(async () => {
        if (!token) { setLoading(false); return; }
        const [profileRes, channelsRes, creatorsRes, celebsRes, tvRes] = await Promise.all([
            getMyBrandProfile(token),
            getYoutubeChannels(token),
            getFollowSuggestions(token, { limit: 12, role: 'CREATOR' }),
            getCelebrities(token),
            listChannels(token, { type: 'TV', limit: 10 }),
        ]);
        if (tvRes.success) setTvChannels(tvRes.data || []);
        if (profileRes.success && profileRes.data) {
            setBrandName(profileRes.data.name || '');
            setBrandAvatar(profileRes.data.profilePicture || null);
        }
        if (channelsRes.success && channelsRes.data && channelsRes.data.length > 0) {
            setChannels(channelsRes.data);
        } else {
            setChannels(DUMMY_YOUTUBE_CHANNELS);
        }
        if (creatorsRes.success && creatorsRes.data && creatorsRes.data.length > 0) {
            setTopCreators(creatorsRes.data);
        } else {
            setTopCreators(DUMMY_TOP_CREATORS);
        }
        if (celebsRes.success) setCelebrities(celebsRes.data || []);
        setLoading(false);
    }, [token]);

    useFocusEffect(useCallback(() => { load(); }, [load]));

    const filteredChannels = channelFilter === 'All'
        ? channels
        : channels.filter((c) => (c.category || '').toLowerCase() === channelFilter.toLowerCase());

    // chunk cities into 2 rows of 4
    const cityRows: string[][] = [];
    for (let i = 0; i < CITIES.length; i += 4) {
        cityRows.push(CITIES.slice(i, i + 4));
    }

    if (loading) {
        return (
            <SafeAreaView className="flex-1" style={{ backgroundColor: palette.background }} edges={['top']}>
                <View className="flex-1 items-center justify-center">
                    <ActivityIndicator color={BRAND_PRIMARY} size="large" />
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView className="flex-1" style={{ backgroundColor: palette.background }} edges={['top']}>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
                {/* ── Top Hero Banner with Background Image ── */}
                <ImageBackground source={imgHeroBg} className="w-full overflow-hidden " style={{ minHeight: 330 }} resizeMode="cover">
                    <View className="flex-1 ">
                        {/* ── Header ── */}
                        <View className="flex-row items-center justify-between px-4 py-3">
                            <TouchableOpacity
                                className="flex-row items-center flex-1 gap-2.5"
                                activeOpacity={0.8}
                                onPress={() => router.push('/(tabs)/profile' as any)}
                            >
                                <Image
                                    source={brandAvatar ? { uri: brandAvatar } : imgDefaultAvatar}
                                    className="w-11 h-11 rounded-full"
                                    style={{ backgroundColor: palette.surface }}
                                />
                                <View>
                                    <Text className="text-white text-sm font-poppins-regular opacity-90">Hi</Text>
                                    <Text className="text-white text-base font-poppins-semibold max-w-[180px]" numberOfLines={1}>
                                        {brandName || 'Welcome To Digitag'}
                                    </Text>
                                </View>
                            </TouchableOpacity>
                            <View className="flex-row gap-2.5">
                                <TouchableOpacity
                                    className="items-center justify-center w-[38px] h-[38px] rounded-full bg-white/15"
                                    onPress={() => router.push('/analytics-brand' as any)}
                                >
                                    <Ionicons name="stats-chart-outline" size={18} color="#fff" />
                                </TouchableOpacity>
                                <TouchableOpacity
                                    className="items-center justify-center w-[38px] h-[38px] rounded-full bg-white/15"
                                    onPress={() => router.push('/notifications' as any)}
                                >
                                    <Ionicons name="notifications-outline" size={18} color="#fff" />
                                    <View className="absolute top-2 right-2 w-[7px] h-[7px] rounded-full bg-red-500" />
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* ── Hero Center Content ── */}
                        <View className="items-center justify-center px-5 pt-4 pb-3">
                            <Text className="text-white text-[32px] font-poppins-semibold text-center tracking-tight">
                                Connect with Top
                            </Text>
                            <Text className="text-[#FFDF20] text-[46px] text-center font-bold italic -mt-2.5 tracking-tight">
                                Influencers
                            </Text>
                            <Text className="text-white text-[14px] font-poppins-semibold text-center  ">
                                100K+ Creators
                            </Text>
                            <TouchableOpacity
                                className="self-center rounded-full items-center justify-center bg-[#253E93] py-2 px-4 mt-[18px]"
                                style={{
                                    shadowColor: '#000',
                                    shadowOffset: { width: 0, height: 4 },
                                    shadowOpacity: 0.3,
                                    shadowRadius: 6,
                                    elevation: 5,
                                }}
                                onPress={() => router.push('/Brands-completeprofile' as any)}
                                activeOpacity={0.85}
                            >
                                <Text className="text-white text-[13px] font-poppins-medium">Complete Profile</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </ImageBackground>

                {/* ── Top YouTube Channels → Ad Types share one background image ──
                    imageStyle (not style) holds the size and offsets — style is
                    the outer container that also lays out the content. The
                    image is sized from the screen width rather than "cover":
                    its top 40% is near-black, so covering this tall container
                    pushed the blue wave far below Top YouTube Channels.
                    overflow hidden stops the negative top bleeding over the hero. */}
                <ImageBackground
                    source={imgSectionBg}
                    resizeMode="cover"
                    style={{ overflow: 'hidden' }}
                    imageStyle={{
                        top: sectionBgTop,
                        left: -screenWidth * 1.26,
                        width: sectionBgWidth,
                        height: sectionBgHeight,
                    }}
                >
                {/* Fades the image's bottom edge into the screen background */}
                <LinearGradient
                    pointerEvents="none"
                    colors={['transparent', palette.background]}
                    style={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        top: sectionBgTop + sectionBgHeight - 240,
                        height: 240,
                    }}
                />
                {/* ── Top YouTube Channels ── */}
                <View className="px-4 mt-7">
                    <SectionHeader title="Top youtube channels" onViewAll={() => router.push('/youtube-channels' as any)} />
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 12, marginBottom: 4 }}>
                        {YT_FILTER_CHIPS.map((chip) => (
                            <TouchableOpacity
                                key={chip}
                                onPress={() => setChannelFilter(chip)}
                                className="rounded-2xl mr-1.5 border"
                                style={[
                                    { paddingHorizontal: 18, paddingVertical: 6, borderColor: '#6C47FF' },
                                    channelFilter === chip && { backgroundColor: BRAND_PRIMARY, borderColor: BRAND_PRIMARY },
                                ]}
                            >
                                <Text
                                    className="text-sm font-poppins-semibold"
                                    style={[
                                        { color: '#6C47FF' },
                                        channelFilter === chip && { color: '#fff' },
                                    ]}
                                >
                                    {chip}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                    <FlatList
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        data={filteredChannels}
                        keyExtractor={(item) => item.id}
                        contentContainerStyle={{ paddingTop: 12, gap: 9 }}
                        ListEmptyComponent={
                            <Text className="text-xs font-poppins-regular py-2" style={{ color: palette.textMuted }}>
                                No channels yet
                            </Text>
                        }
                        renderItem={({ item }) => (
                            <TouchableOpacity
                                activeOpacity={0.8}
                                onPress={() =>
                                    router.push({
                                        pathname: '/youtube-channel-detail',
                                        params: {
                                            channelId: item.id,
                                            name: item.name,
                                            subscriberCount: item.subscriberCount,
                                            category: item.category,
                                            logoUrl: item.logoUrl,
                                        },
                                    } as any)
                                }
                                className="items-center rounded-3xl p-4 border"
                                style={{
                                    width: 130,
                                    height: 158,
                                    backgroundColor: '#1a1a1a',
                                    borderColor: 'rgba(153,153,153,0.3)',
                                }}
                            >
                                <View
                                    className="overflow-hidden mb-2"
                                    style={{
                                        width: 48,
                                        height: 48,
                                        borderRadius: 24,
                                        borderWidth: 2,
                                        borderColor: 'rgba(255,255,255,0.15)',
                                    }}
                                >
                                    <Image
                                        source={item.logoUrl ? { uri: item.logoUrl } : imgDefaultAvatar}
                                        style={{ width: '100%', height: '100%', borderRadius: 24 }}
                                    />
                                </View>
                                <Text className="text-white text-[16px] font-poppins-semibold mt-1 text-center" numberOfLines={1}>
                                    {item.name}
                                </Text>
                                <Text className="text-[12px] font-poppins-regular mt-0.5" style={{ color: palette.textMuted }}>
                                    {formatCount(item.subscriberCount)} Subs
                                </Text>
                                {!!item.category && (
                                    <View className="flex-row items-center mt-1" style={{ gap: 4 }}>
                                        <View
                                            className="rounded-full"
                                            style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: palette.success }}
                                        />
                                        <Text className="text-[12px] font-poppins-regular" style={{ fontSize: 10, color: palette.textMuted }}>
                                            {item.category}
                                        </Text>
                                    </View>
                                )}
                            </TouchableOpacity>
                        )}
                    />
                </View>

                {/* ── Celebrities ── */}
                <View className="px-4 mt-7 ">
                    <SectionHeader title="Celebrities" onViewAll={() => router.push('/celebrities' as any)} />
                    <Text
                        className="font-poppins-regular mt-0.5"
                        style={{ color: '#94A3B8', fontSize: 11 }}
                    >
                        Handpicked icons trending this week
                    </Text>
                    <View className="flex-row flex-wrap mt-2" style={{ gap: 8, marginBottom: 30 }}>
                        {celebrities.map((c) => (
                            <View
                                key={c.id}
                                className="items-center"
                                style={{ width: Math.floor((screenWidth - 32 - 16) / 3), marginTop: 28 }}
                            >
                                {/* Glowing Avatar protruding above card */}
                                <View
                                    style={{
                                        position: 'absolute',
                                        top: -24,
                                        zIndex: 10,
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}
                                >
                                    <View
                                        style={{
                                            width: 58,
                                            height: 58,
                                            borderRadius: 29,
                                            borderWidth: 2,
                                            borderColor: '#1A8CFF',
                                            backgroundColor: '#0B0F19',
                                            padding: 1.5,
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            shadowColor: '#84CC16',
                                            shadowOffset: { width: 0, height: 0 },
                                            shadowOpacity: 0.8,
                                            shadowRadius: 6,
                                            elevation: 5,
                                        }}
                                    >
                                        <Image
                                            source={c.photoUrl ? { uri: c.photoUrl } : imgDefaultAvatar}
                                            style={{ width: '100%', height: '100%', borderRadius: 27, backgroundColor: palette.surfaceAlt }}
                                        />
                                    </View>
                                    {c.isVerified !== false && (
                                        <View
                                            style={{
                                                position: 'absolute',
                                                right: 0,
                                                bottom: 0,
                                                width: 16,
                                                height: 16,
                                                borderRadius: 8,
                                                backgroundColor: '#84CC16',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                borderWidth: 1.5,
                                                borderColor: '#0B0F19',
                                            }}
                                        >
                                            <Ionicons name="checkmark-sharp" size={9} color="#000" />
                                        </View>
                                    )}
                                </View>

                                {/* Dark Card Box */}
                                <View
                                    style={{
                                        width: '100%',
                                        backgroundColor: '#0F1626',
                                        borderRadius: 20,
                                        borderWidth: 1,
                                        borderColor: 'rgba(59, 130, 246, 0.3)',
                                        alignItems: 'center',
                                        paddingTop: 38,
                                        paddingBottom: 12,
                                        paddingHorizontal: 4,
                                    }}
                                >
                                    <Text
                                        className="text-white font-poppins-semibold text-center"
                                        style={{ fontSize: 12 }}
                                        numberOfLines={1}
                                    >
                                        {c.name}
                                    </Text>
                                    {!!c.role && (
                                        <View
                                            style={{
                                                backgroundColor: 'rgba(30, 58, 138, 0.45)',
                                                paddingHorizontal: 8,
                                                paddingVertical: 2,
                                                borderRadius: 10,
                                                marginTop: 4,
                                            }}
                                        >
                                            <Text
                                                style={{ color: '#38BDF8', fontSize: 10, fontFamily: 'Poppins_500Medium' }}
                                            >
                                                {c.role}
                                            </Text>
                                        </View>
                                    )}
                                    <Text
                                        style={{ color: '#94A3B8', fontSize: 10, fontFamily: 'Poppins_500Medium', marginTop: 6, marginBottom: 10 }}
                                    >
                                        {formatCount(c.followerCount)} Followers
                                    </Text>
                                    <LinearGradient
                                        colors={['rgba(26, 140, 255, 1)', 'rgba(108, 71, 255, 1)']}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 0 }}
                                        style={{
                                            width: '90%',
                                            borderRadius: 99,
                                            overflow: 'hidden',
                                        }}
                                    >
                                        <TouchableOpacity
                                            style={{ paddingVertical: 7, alignItems: 'center', justifyContent: 'center' }}
                                            activeOpacity={0.8}
                                            onPress={() => router.push({
                                                pathname: '/celebrity-profile',
                                                params: {
                                                    id: c.id,
                                                    name: c.name,
                                                    role: c.role,
                                                    followerCount: String(c.followerCount ?? 0),
                                                    photoUrl: c.photoUrl ?? '',
                                                    isVerified: c.isVerified !== false ? 'true' : 'false',
                                                    instagramHandle: c.instagramHandle ?? '',
                                                    instagramFollowers: String(c.instagramFollowers ?? 0),
                                                    youtubeUrl: c.youtubeUrl ?? '',
                                                    youtubeSubscribers: String(c.youtubeSubscribers ?? 0),
                                                    instagramAccounts: JSON.stringify(c.instagramAccounts ?? []),
                                                    youtubeChannels: JSON.stringify(c.youtubeChannels ?? []),
                                                    brandIntegrations: JSON.stringify(c.brandIntegrations ?? []),
                                                },
                                            } as any)}
                                        >
                                            <Text className="text-white font-poppins-semibold" style={{ fontSize: 10 }}>
                                                View Profile
                                            </Text>
                                        </TouchableOpacity>
                                    </LinearGradient>
                                </View>
                            </View>
                        ))}
                        {celebrities.length === 0 && (
                            <Text className="font-poppins-regular py-2" style={{ color: palette.textMuted, fontSize: 13 }}>
                                No celebrities yet
                            </Text>
                        )}
                    </View>
                </View>

                {/* ── Top TV Channels ── */}
                <View className="px-4 mt-7">
                    <SectionHeader title="Top TV channels" />
                    <FlatList
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        data={tvChannels}
                        keyExtractor={(item) => item.id}
                        contentContainerStyle={{ paddingTop: 12, gap: 9 }}
                        ListEmptyComponent={
                            <Text className="text-xs font-poppins-regular py-2" style={{ color: palette.textMuted }}>
                                No TV channels yet
                            </Text>
                        }
                        renderItem={({ item }) => (
                            <TouchableOpacity
                                activeOpacity={0.8}
                                onPress={() =>
                                    router.push({
                                        pathname: '/youtube-channel-detail',
                                        params: { channelId: item.id, name: item.name, category: item.category, logoUrl: item.logoUrl },
                                    } as any)
                                }
                                className="items-center rounded-3xl p-4 border"
                                style={{ width: 130, height: 158, backgroundColor: '#1a1a1a', borderColor: 'rgba(153,153,153,0.3)' }}
                            >
                                <View
                                    className="overflow-hidden mb-2"
                                    style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: 'rgba(255,255,255,0.15)' }}
                                >
                                    <Image
                                        source={item.logoUrl ? { uri: item.logoUrl } : imgDefaultAvatar}
                                        style={{ width: '100%', height: '100%', borderRadius: 24 }}
                                    />
                                </View>
                                <Text className="text-white text-[16px] font-poppins-semibold mt-1 text-center" numberOfLines={1}>
                                    {item.name}
                                </Text>
                                <Text className="text-[12px] font-poppins-regular mt-0.5" style={{ color: palette.textMuted }} numberOfLines={1}>
                                    {item.startingPrice ? `From ₹${Number(item.startingPrice).toLocaleString('en-IN')}` : `${formatCount(item.subscriberCount)} Reach`}
                                </Text>
                                {!!item.category && (
                                    <View className="flex-row items-center mt-1" style={{ gap: 4 }}>
                                        <View className="rounded-full" style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: palette.success }} />
                                        <Text className="text-[12px] font-poppins-regular" style={{ fontSize: 10, color: palette.textMuted }} numberOfLines={1}>
                                            {item.category}
                                        </Text>
                                    </View>
                                )}
                            </TouchableOpacity>
                        )}
                    />
                </View>

                </ImageBackground>

                {/* ── Top Creators ── */}
                <View className="px-4 mt-7">
                    <SectionHeader title="Top Creators" onViewAll={() => router.push({ pathname: '/people-results', params: { title: 'Top Creators', role: 'CREATOR' } } as any)} />
                    {topCreators.length === 0 ? (
                        <Text className="text-xs font-poppins-regular py-2" style={{ color: palette.textMuted }}>
                            No creators yet
                        </Text>
                    ) : (
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            style={{ marginTop: 16 }}
                            scrollEventThrottle={16}
                            onLayout={(e) => setCreatorsViewportWidth(e.nativeEvent.layout.width)}
                            onContentSizeChange={(w) => setCreatorsContentWidth(w)}
                            onScroll={(e) => {
                                if (creatorsViewportWidth <= 0) return;
                                const page = Math.round(e.nativeEvent.contentOffset.x / creatorsViewportWidth);
                                const maxPage = Math.max(creatorsTotalPages - 1, 0);
                                setCreatorsPage(Math.min(Math.max(page, 0), maxPage));
                            }}
                        >
                            <View>
                                <View className="flex-row" style={{ gap: 12 }}>
                                    {topCreators.filter((_, i) => i % 2 === 0).map((c) => (
                                        <TopCreatorCard key={c.id} creator={c} onPress={() => router.push({ pathname: '/brands-creator', params: { userId: c.id } } as any)} />
                                    ))}
                                </View>
                                <View className="flex-row" style={{ gap: 12, marginTop: 12 }}>
                                    {topCreators.filter((_, i) => i % 2 === 1).map((c) => (
                                        <TopCreatorCard key={c.id} creator={c} onPress={() => router.push({ pathname: '/brands-creator', params: { userId: c.id } } as any)} />
                                    ))}
                                </View>
                            </View>
                        </ScrollView>
                    )}
                    <PaginationDots total={creatorsTotalPages} active={creatorsPage} />
                </View>

                {/* ── Star Creators ── */}
                <View className="mt-10 mb-0 overflow-hidden" style={{ backgroundColor: '#000000', position: 'relative' }}>
                    {/* Top Solid Light Lime Background Block */}
                    <View
                        style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            height: 195,
                            backgroundColor: '#DDF6A8',
                        }}
                    />

                    <View style={{ paddingTop: 16, paddingBottom: 32 }}>
                        {/* Section Header */}
                        <View className="px-4 mb-2">
                            <Text style={{ color: '#000', fontFamily: 'Poppins_600SemiBold', fontSize: 26,  }}>
                                Star Creators
                            </Text>
                            <Text style={{ color: '#585859', fontFamily: 'Poppins_400Regular', fontSize: 11 }}>
                                Find your Star creators Here
                            </Text>
                        </View>

                        {/* Cards Horizontal Scroll */}
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={{ paddingHorizontal: 10, gap: 14 }}
                        >
                            {starCreators.map((c, index) => {
                                const ringColors = ['#B4F000', '#00A3FF', '#FF5500', '#A855F7'];
                                const ringColor = c.ringColor || ringColors[index % ringColors.length];
                                return (
                                    <TouchableOpacity
                                        key={c.id || index}
                                        activeOpacity={0.85}
                                        onPress={() => router.push({ pathname: '/people-results', params: { title: c.name, role: 'CREATOR' } } as any)}
                                        style={{
                                            borderRadius: 22,
                                            borderWidth: 0.6,
                                            borderColor: '#E5FBAA',
                                            shadowColor: '#000000',
                                            shadowOffset: { width: 0, height: 8 },
                                            shadowOpacity: 0.35,
                                            shadowRadius: 10,
                                            elevation: 8,
                                            overflow: 'hidden',
                                        }}
                                    >
                                        <LinearGradient
                                            colors={['#0B1020', '#111827']}
                                            start={{ x: 0, y: 0 }}
                                            end={{ x: 0, y: 1 }}
                                            style={{
                                                paddingTop: 22,
                                                paddingBottom: 22,
                                                paddingLeft: 17,
                                                paddingRight: 43,
                                                alignItems: 'flex-start',
                                            }}
                                        >
                                            {/* Avatar with Ring */}
                                            <View
                                                style={{
                                                    width: 60,
                                                    height: 60,
                                                    borderRadius: 30,
                                                    borderWidth: 2.5,
                                                    borderColor: ringColor,
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    backgroundColor: '#0B0F19',
                                                }}
                                            >
                                                <Image
                                                    source={c.avatar || c.photoUrl || c.profilePicture ? { uri: c.avatar || c.photoUrl || c.profilePicture } : imgDefaultAvatar}
                                                    style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: palette.surfaceAlt }}
                                                />
                                            </View>

                                            {/* Creator Name */}
                                            <Text
                                                style={{
                                                    color: '#FFFFFF',
                                                    fontFamily: 'Poppins_600SemiBold',
                                                    fontSize: 15,
                                                    marginTop: 10,
                                                    textAlign: 'left',
                                                }}
                                                numberOfLines={1}
                                            >
                                                {c.name}
                                            </Text>

                                            {/* Category Badge */}
                                            <View
                                                style={{
                                                    backgroundColor: '#1E293B',
                                                    paddingHorizontal: 12,
                                                    paddingVertical: 4,
                                                    borderRadius: 14,
                                                    marginTop: 8,
                                                }}
                                            >
                                                <Text style={{ color: '#94A3B8', fontFamily: 'Poppins_400Regular', fontSize: 11 }}>
                                                    {c.category || (c.categoryNames && c.categoryNames[0]) || 'Creator'}
                                                </Text>
                                            </View>

                                            {/* Social Icons Row */}
                                            <View className="flex-row items-center" style={{ gap: 10, marginTop: 12 }}>
                                                <Ionicons name="logo-youtube" size={15} color="#CBD5E1" />
                                                <Ionicons name="logo-instagram" size={15} color="#CBD5E1" />
                                                <Ionicons name="logo-facebook" size={15} color="#CBD5E1" />
                                            </View>
                                        </LinearGradient>
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>

                        {/* View All Creators Button */}
                        <TouchableOpacity
                            activeOpacity={0.85}
                            onPress={() => router.push({ pathname: '/people-results', params: { title: 'Star Creators', role: 'CREATOR' } } as any)}
                            style={{ marginHorizontal: 16, marginTop: 24 }}
                        >
                            <LinearGradient
                                colors={['rgba(26, 140, 255, 1)', 'rgba(102, 51, 229, 1)']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={{
                                    height: 52,
                                    borderRadius: 26,
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: 8,
                                    shadowColor: '#0070F3',
                                    shadowOffset: { width: 0, height: 6 },
                                    shadowOpacity: 0.4,
                                    shadowRadius: 12,
                                    elevation: 6,
                                }}
                            >
                                <Text style={{ color: '#FFFFFF', fontFamily: 'Poppins_600SemiBold', fontSize: 16 }}>
                                    View All creators
                                </Text>
                                <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                            </LinearGradient>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* ── Creator Categories ── */}
                <View className="px-4 mt-7">
                    <SectionHeader title="Creator Categories" onViewAll={() => router.push('/All-creators' as any)} />
                    {/* Render as a 2-row scrollable grid */}
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        style={{ marginTop: 12 }}
                        scrollEventThrottle={16}
                        onLayout={(e) => setCreatorCatsViewportWidth(e.nativeEvent.layout.width)}
                        onContentSizeChange={(w) => setCreatorCatsContentWidth(w)}
                        onScroll={(e) => {
                            if (creatorCatsViewportWidth <= 0) return;
                            const page = Math.round(e.nativeEvent.contentOffset.x / creatorCatsViewportWidth);
                            const maxPage = Math.max(creatorCatsTotalPages - 1, 0);
                            setCreatorCatsPage(Math.min(Math.max(page, 0), maxPage));
                        }}
                    >
                        <View>
                            <View className="flex-row" style={{ gap: 2 }}>
                                {CREATOR_CATEGORIES.filter((_, i) => i % 2 === 0).map((cat) => (
                                    <CategoryChip
                                        key={cat.id}
                                        cat={cat}
                                        colorIndex={CREATOR_CATEGORIES.findIndex(c => c.id === cat.id)}
                                        onPress={() => router.push({ pathname: '/people-results', params: { title: cat.label.replace('\n', ' '), role: 'CREATOR', categorySlug: cat.slug } } as any)}
                                    />
                                ))}
                            </View>
                            <View className="flex-row" style={{ gap: 2, marginTop: 6 }}>
                                {CREATOR_CATEGORIES.filter((_, i) => i % 2 === 1).map((cat) => (
                                    <CategoryChip
                                        key={cat.id}
                                        cat={cat}
                                        colorIndex={CREATOR_CATEGORIES.findIndex(c => c.id === cat.id)}
                                        onPress={() => router.push({ pathname: '/people-results', params: { title: cat.label.replace('\n', ' '), role: 'CREATOR', categorySlug: cat.slug } } as any)}
                                    />
                                ))}
                            </View>
                        </View>
                    </ScrollView>
                    <PaginationDots total={creatorCatsTotalPages} active={creatorCatsPage} />
                </View>

                {/* ── Creators by Location ── */}
                <View className="px-4 mt-7">
                    <SectionHeader title="Creators by location" onViewAll={() => router.push('/choose-location' as any)} />
                    <View className="flex-row flex-wrap mt-3" style={{ gap: 10 }}>
                        {CITIES.map((city) => (
                            <TouchableOpacity
                                key={city}
                                className="overflow-hidden rounded-2xl"
                                style={{ width: CITY_TILE_WIDTH, height: 100 }}
                                
                                onPress={() => router.push({ pathname: '/people-results', params: { title: `Creators in ${city}`, role: 'CREATOR', location: city } } as any)}
                            >
                                <Image
                                    source={CITY_IMAGES[city] || imgLocation}
                                    style={{ width: '100%', height: '100%', position: 'absolute', }}
                                    resizeMode="cover"
                                />
                                <View
                                    className="absolute inset-0"

                                    />
                                <Text
                                    className="absolute text-#000 font-poppins-semibold align-items-center x"
                                    style={{ top: 10, left: 10, right: 6, fontSize: 11 }}
                                    numberOfLines={1}
                                    adjustsFontSizeToFit
                                    minimumFontScale={0.7}
                                >
                                    {city}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                {/* ── Freelancers by Category ── */}
                <View className="px-4 mt-7">
                    <SectionHeader title="Freelancers by Category" />
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        style={{ marginTop: 12 }}
                        scrollEventThrottle={16}
                        onLayout={(e) => setFreelancerCatsViewportWidth(e.nativeEvent.layout.width)}
                        onContentSizeChange={(w) => setFreelancerCatsContentWidth(w)}
                        onScroll={(e) => {
                            if (freelancerCatsViewportWidth <= 0) return;
                            const page = Math.round(e.nativeEvent.contentOffset.x / freelancerCatsViewportWidth);
                            const maxPage = Math.max(freelancerCatsTotalPages - 1, 0);
                            setFreelancerCatsPage(Math.min(Math.max(page, 0), maxPage));
                        }}
                    >
                        <View>
                            <View className="flex-row" style={{ gap: 2 }}>
                                {FREELANCER_CATEGORIES.filter((_, i) => i < 6).map((cat) => (
                                    <CategoryChip
                                        key={cat.id}
                                        cat={cat}
                                        colorIndex={FREELANCER_CATEGORIES.findIndex(c => c.id === cat.id)}
                                        onPress={() => router.push({ pathname: '/people-results', params: { title: cat.label.replace('\n', ' '), role: 'FREELANCER', categorySlug: cat.slug } } as any)}
                                    />
                                ))}
                            </View>
                            <View className="flex-row" style={{ gap: 2, marginTop: 6 }}>
                                {FREELANCER_CATEGORIES.filter((_, i) => i >= 6).map((cat) => (
                                    <CategoryChip
                                        key={cat.id}
                                        cat={cat}
                                        colorIndex={FREELANCER_CATEGORIES.findIndex(c => c.id === cat.id)}
                                        onPress={() => router.push({ pathname: '/people-results', params: { title: cat.label.replace('\n', ' '), role: 'FREELANCER', categorySlug: cat.slug } } as any)}
                                    />
                                ))}
                            </View>
                        </View>
                    </ScrollView>
                    <PaginationDots total={freelancerCatsTotalPages} active={freelancerCatsPage} />
                </View>

                {/* ── Bharat First Creator Collabs CTA ── */}
                <BrandCtaFooter />
            </ScrollView>
        </SafeAreaView>
    );
}

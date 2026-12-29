// Generated from Figma "Home – Creator v3 (Illustrations)" (node 13125:16338).
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
import React from 'react';
import { Pressable, View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import Svg, { ClipPath, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { A } from './assets';
import { FILL, T, type SectionProps } from './primitives';
import { useMessageUnreadCount } from '../../services/messageUnread';

export type BottomNavKey = 'home' | 'explore' | 'messages' | 'profile' | 'shortlist';

// An icon is either a bitmap drawn in its Figma state, or a vector drawn in the colour it is given.
type VectorIcon = (color: string) => React.ReactElement;
type NavItem = { key: BottomNavKey; label: string; icon: number | VectorIcon; iconLeft: number; labelLeft: number; hitLeft: number; action: string };

// Brand icons (Figma vectors, 24pt boxes): drawn as vectors so they stay transparent over the bar.
const BRAND_ICON_IDLE = '#A7ADBA';
const vec = (path: string, w: number, h: number, left: number, top: number, evenOdd = false): VectorIcon => (color) => (
  <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: 'absolute', left, top }}>
    <Path d={path} fill={color} fillRule={evenOdd ? 'evenodd' : 'nonzero'} clipRule={evenOdd ? 'evenodd' : 'nonzero'} />
  </Svg>
);
const BRAND_HOME = vec('M18 8.15033V15.9668C18 18.1943 16.2091 20 14 20H4C1.79086 20 0 18.1943 0 15.9668V8.15033C0 6.93937 0.539645 5.7925 1.46986 5.02652L6.46986 0.909348C7.9423 -0.303114 10.0577 -0.303117 11.5301 0.909345L16.5301 5.02652C17.4604 5.7925 18 6.93937 18 8.15033ZM12.25 15.25V17.5C12.25 18.0523 11.8023 18.5 11.25 18.5H6.75C6.19772 18.5 5.75 18.0523 5.75 17.5V15.25C5.75 13.4551 7.20507 12 9 12C10.7949 12 12.25 13.4551 12.25 15.25Z', 18, 20, 3, 2, true);
const BRAND_CHAT = vec('M8 0H9.14286C12.3782 0 15.0902 2.28735 15.8118 5.36434C15.9348 5.88907 16 6.43677 16 7C16 10.866 12.93 14 9.14286 14H4.96161H2.28571C1.02335 14 0 12.9553 0 11.6667V8.16667C0 3.65634 3.58172 0 8 0ZM9.42857 16H6.05814C7.29491 17.2372 8.98876 18 10.8571 18H15.0384H17.7143C18.9766 18 20 16.9553 20 15.6667V12.1667C20 10.0939 19.2435 8.20142 17.997 6.76135C17.999 6.84065 18 6.9202 18 6.99999C18 11.9706 14.1624 16 9.42857 16Z', 20, 18, 2, 3, true);
const BRAND_USER = vec('M7 10C10.866 10 14 11.7909 14 14C14 16.2091 10.866 18 7 18C3.13401 18 0 16.2091 0 14C0 11.7909 3.13401 10 7 10ZM7 0C9.20914 0 11 1.79086 11 4C11 6.20914 9.20914 8 7 8C4.79086 8 3 6.20914 3 4C3 1.79086 4.79086 0 7 0Z', 14, 18, 5, 3);
// Explore: the same compass as the Creator / Freelancer nav, tinted in the Brand nav's idle / active colour.
const BRAND_COMPASS: VectorIcon = (color) => <Image source={A.imgIconCompass} resizeMode="stretch" style={[FILL, { tintColor: color }]} />;

// Creator / Freelancer: Home · Explore · (post) · Messages · Profile.
const fourTabs = (home: number, compass: number, chat: number, user: number): NavItem[] => [
  { key: 'home', label: 'Home', icon: home, iconLeft: 32, labelLeft: 27, hitLeft: 4, action: 'Hit/Home' },
  { key: 'explore', label: 'Explore', icon: compass, iconLeft: 120, labelLeft: 111.5, hitLeft: 92, action: 'Hit/Explore' },
  { key: 'messages', label: 'Messages', icon: chat, iconLeft: 296, labelLeft: 279.5, hitLeft: 268, action: 'Hit/Messages' },
  { key: 'profile', label: 'Profile', icon: user, iconLeft: 384, labelLeft: 378.5, hitLeft: 356, action: 'Hit/Profile' },
];

// Brand / Agency: Home · Explore · (post) · Messages · Profile — same order as the Creator nav.
const BRAND_ITEMS: NavItem[] = [
  { key: 'home', label: 'Home', icon: BRAND_HOME, iconLeft: 32, labelLeft: 27, hitLeft: 4, action: 'Hit/Home' },
  { key: 'explore', label: 'Explore', icon: BRAND_COMPASS, iconLeft: 120, labelLeft: 111.5, hitLeft: 92, action: 'Hit/Explore' },
  { key: 'messages', label: 'Messages', icon: BRAND_CHAT, iconLeft: 296, labelLeft: 279.5, hitLeft: 268, action: 'Hit/Messages' },
  { key: 'profile', label: 'Profile', icon: BRAND_USER, iconLeft: 384, labelLeft: 378.5, hitLeft: 356, action: 'Hit/Profile' },
];

// Freelancer: Figma "Bottom Nav (Freelancer)" (13471:151530): same bar, orange active Home.
// Brand: Figma "Home – Brand v3" → "Bottom Nav" (13506:19434): blue, Home · Explore · (post) · Messages · Profile
// (Explore took the design's Shortlist slot; it shows Creator posts for Brand accounts).
const NAV_VARIANTS = {
  creator: { bar: A.imgBar, dot: A.imgActiveDot, active: '#ff7ab6', items: fourTabs(A.imgIconHome, A.imgIconCompass, A.imgIconChat, A.imgIconUser) },
  freelancer: {
    bar: require('../../assets/welcome/freelancer/nav/fnBar.png'),
    dot: require('../../assets/welcome/freelancer/nav/fnActiveDot.png'),
    active: '#ff9255',
    items: fourTabs(
      require('../../assets/welcome/freelancer/nav/fnIconHome.png'),
      require('../../assets/welcome/freelancer/nav/fnIconCompass.png'),
      require('../../assets/welcome/freelancer/nav/fnIconChat.png'),
      require('../../assets/welcome/freelancer/nav/fnIconUser.png'),
    ),
  },
  brand: {
    bar: A.imgBar, // drop shadow only: the blue bar body is drawn over it (BrandBar)
    dot: '#1A8CFF', // active dot colour (vector)
    idle: BRAND_ICON_IDLE,
    active: '#5daeff',
    items: BRAND_ITEMS,
  },
  // Agency (no design yet): the Brand nav in gold. Its Messages tab opens the TeamC contact screen.
  agency: {
    bar: A.imgBar,
    dot: '#E8B04A',
    idle: BRAND_ICON_IDLE,
    active: '#F2C46B',
    items: BRAND_ITEMS,
  },
} as const;

const INACTIVE = '#8a90a0';

// Brand bar outline (Figma "Bar" 13506:19435), in the same 496×136 box as the bar images.
const BAR_PATH = 'M442 36C456.359 36 468 47.6406 468 62V116H28V62C28 47.6406 39.6406 36 54 36H211.054C211.018 36.6622 211 37.329 211 38C211 58.4345 227.565 75 248 75C268.435 75 285 58.4345 285 38C285 37.329 284.982 36.6622 284.946 36H442Z';

// Bar body colours: Brand navy (Figma), Agency the same in dark gold.
const BAR_COLORS = {
  brand: { top: '#12224A', bottom: '#0E1222', edge: '#5DAEFF' },
  agency: { top: '#3A2C10', bottom: '#16110A', edge: '#F2C46B' },
} as const;

/** Brand bar body: navy gradient (95% #0E1222 under #12224A → #0E1222) with a 1pt inner edge fading from blue. */
function BrandBar({ tone = 'brand' }: { tone?: keyof typeof BAR_COLORS }) {
  const c = BAR_COLORS[tone];
  return (
    <Svg width="100%" height="100%" viewBox="0 0 496 136" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, top: 0 }}>
      <Defs>
        <LinearGradient id={`bnFill-${tone}`} x1="248" y1="36" x2="248" y2="116" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={c.top} />
          <Stop offset="1" stopColor={c.bottom} />
        </LinearGradient>
        <LinearGradient id={`bnEdge-${tone}`} x1="248" y1="36" x2="248" y2="116" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={c.edge} stopOpacity={0.35} />
          <Stop offset="0.25" stopColor="#FFFFFF" stopOpacity={0.08} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </LinearGradient>
        <ClipPath id={`bnClip-${tone}`}>
          <Path d={BAR_PATH} />
        </ClipPath>
      </Defs>
      <Path d={BAR_PATH} fill={c.bottom} fillOpacity={0.95} />
      <Path d={BAR_PATH} fill={`url(#bnFill-${tone})`} />
      <Path d={BAR_PATH} stroke={`url(#bnEdge-${tone})`} strokeWidth={2} fill="none" clipPath={`url(#bnClip-${tone})`} />
    </Svg>
  );
}

/**
 * `activeKey` highlights a tab (default Home, as on the welcome page). The icon images are
 * drawn in their Figma state (Home in the accent colour, the rest grey), so they are only
 * tinted when a tab's state differs from that, leaving the default render untouched.
 */
export default function BottomNav({ onAction, variant = 'creator', activeKey = 'home' }: SectionProps & { variant?: keyof typeof NAV_VARIANTS; activeKey?: BottomNavKey }) {
  const v = NAV_VARIANTS[variant];
  const items: readonly NavItem[] = v.items;
  const label = (key: BottomNavKey) => (key === activeKey ? v.active : INACTIVE);
  const tint = (key: BottomNavKey) => {
    const active = key === activeKey;
    if (key === 'home') return active ? undefined : { tintColor: INACTIVE };
    return active ? { tintColor: v.active } : undefined;
  };
  // iOS keeps an image in template mode once it has had a tintColor, and dropping the tint
  // then paints it in the system blue. Remount an icon whenever its tint changes so it
  // always starts clean.
  const iconKey = (key: BottomNavKey) => `${key}-${key === activeKey ? 'on' : 'off'}`;
  // Active dot sits 10pt in from the active icon's left edge; hidden when that tab isn't in this nav.
  const activeItem = items.find((it) => it.key === activeKey);
  // Unread chats for the picked role tab (same filter as the Messages list).
  const unread = useMessageUnreadCount();
  const badgeColor = typeof v.dot === 'string' ? v.dot : v.active;
  return (
    <>
    <View style={{ position: "absolute", bottom: 0, height: 124, left: "50%", width: 440, marginLeft: -220 }}>
      {/* Bar */}
      <View style={{ position: "absolute", height: 80, left: 0, top: 44, width: 440 }}>
        <View style={{ position: "absolute", top: "-45%", right: "-6.36%", bottom: "-25%", left: "-6.36%" }}>
          <Image source={v.bar} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
          {(variant === 'brand' || variant === 'agency') && <BrandBar tone={variant} />}
        </View>
      </View>
      {items.map((it) => (
        <React.Fragment key={it.key}>
          <View style={{ position: "absolute", left: it.iconLeft, width: 24, height: 24, top: 60 }}>
            {typeof it.icon === 'function'
              ? it.icon(it.key === activeKey ? v.active : ('idle' in v ? v.idle : INACTIVE))
              : <Image key={iconKey(it.key)} source={it.icon} resizeMode="stretch" style={[FILL, tint(it.key)]} />}
          </View>
          <T style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: it.labelLeft, fontSize: 11, top: 88, color: label(it.key), width: 1000 }}>
            {it.label}
          </T>
        </React.Fragment>
      ))}
      {/* Messages unread badge */}
      {unread > 0 && items.filter((it) => it.key === 'messages').map((it) => (
        <View key="unread" pointerEvents="none" style={{ position: "absolute", left: it.iconLeft + 14, top: 53, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: badgeColor, borderWidth: 1.5, borderColor: '#0b0b10', alignItems: 'center', justifyContent: 'center' }}>
          <T style={{ fontFamily: "Poppins_600SemiBold", fontSize: 10, lineHeight: 13, color: '#ffffff' }}>{unread > 9 ? '9+' : unread}</T>
        </View>
      ))}
      {/* Active Dot */}
      {activeItem && (
        <View style={{ position: "absolute", width: 4, height: 4, top: 106, left: activeItem.iconLeft + 10 }}>
          {typeof v.dot === 'string'
            ? <View style={[FILL, { borderRadius: 2, backgroundColor: v.dot }]} />
            : <Image source={v.dot} resizeMode="stretch" style={FILL} />}
        </View>
      )}
      {/* Hit areas */}
      {items.map((it) => (
        <Pressable key={`hit-${it.key}`} onPress={() => onAction(it.action)} style={{ position: "absolute", height: 70, left: it.hitLeft, top: 48, width: 80 }} />
      ))}
    </View>
    </>
  );
}

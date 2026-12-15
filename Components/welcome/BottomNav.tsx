// Generated from Figma "Home – Creator v3 (Illustrations)" (node 13125:16338).
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
import React from 'react';
import { Image, Pressable, View } from 'react-native';
import Svg, { ClipPath, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { A } from './assets';
import { FILL, T, type SectionProps } from './primitives';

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
const BRAND_SHORTLIST = vec('M19.5 3H4.5C4.10218 3 3.72064 3.15804 3.43934 3.43934C3.15804 3.72064 3 4.10218 3 4.5V19.5C3 19.8978 3.15804 20.2794 3.43934 20.5607C3.72064 20.842 4.10218 21 4.5 21H19.5C19.8978 21 20.2794 20.842 20.5607 20.5607C20.842 20.2794 21 19.8978 21 19.5V4.5C21 4.10218 20.842 3.72064 20.5607 3.43934C20.2794 3.15804 19.8978 3 19.5 3ZM6 6.75H18C18.1989 6.75 18.3897 6.82902 18.5303 6.96967C18.671 7.11032 18.75 7.30109 18.75 7.5C18.75 7.69891 18.671 7.88968 18.5303 8.03033C18.3897 8.17098 18.1989 8.25 18 8.25H6C5.80109 8.25 5.61032 8.17098 5.46967 8.03033C5.32902 7.88968 5.25 7.69891 5.25 7.5C5.25 7.30109 5.32902 7.11032 5.46967 6.96967C5.61032 6.82902 5.80109 6.75 6 6.75ZM11.25 17.25H6C5.80109 17.25 5.61032 17.171 5.46967 17.0303C5.32902 16.8897 5.25 16.6989 5.25 16.5C5.25 16.3011 5.32902 16.1103 5.46967 15.9697C5.61032 15.829 5.80109 15.75 6 15.75H11.25C11.4489 15.75 11.6397 15.829 11.7803 15.9697C11.921 16.1103 12 16.3011 12 16.5C12 16.6989 11.921 16.8897 11.7803 17.0303C11.6397 17.171 11.4489 17.25 11.25 17.25ZM12.75 12.75H6C5.80109 12.75 5.61032 12.671 5.46967 12.5303C5.32902 12.3897 5.25 12.1989 5.25 12C5.25 11.8011 5.32902 11.6103 5.46967 11.4697C5.61032 11.329 5.80109 11.25 6 11.25H12.75C12.9489 11.25 13.1397 11.329 13.2803 11.4697C13.421 11.6103 13.5 11.8011 13.5 12C13.5 12.1989 13.421 12.3897 13.2803 12.5303C13.1397 12.671 12.9489 12.75 12.75 12.75ZM18.75 15.75H17.25V17.25C17.25 17.4489 17.171 17.6397 17.0303 17.7803C16.8897 17.921 16.6989 18 16.5 18C16.3011 18 16.1103 17.921 15.9697 17.7803C15.829 17.6397 15.75 17.4489 15.75 17.25V15.75H14.25C14.0511 15.75 13.8603 15.671 13.7197 15.5303C13.579 15.3897 13.5 15.1989 13.5 15C13.5 14.8011 13.579 14.6103 13.7197 14.4697C13.8603 14.329 14.0511 14.25 14.25 14.25H15.75V12.75C15.75 12.5511 15.829 12.3603 15.9697 12.2197C16.1103 12.079 16.3011 12 16.5 12C16.6989 12 16.8897 12.079 17.0303 12.2197C17.171 12.3603 17.25 12.5511 17.25 12.75V14.25H18.75C18.9489 14.25 19.1397 14.329 19.2803 14.4697C19.421 14.6103 19.5 14.8011 19.5 15C19.5 15.1989 19.421 15.3897 19.2803 15.5303C19.1397 15.671 18.9489 15.75 18.75 15.75Z', 24, 24, 0, 0);

// Creator / Freelancer: Home · Explore · (post) · Messages · Profile.
const fourTabs = (home: number, compass: number, chat: number, user: number): NavItem[] => [
  { key: 'home', label: 'Home', icon: home, iconLeft: 32, labelLeft: 27, hitLeft: 4, action: 'Hit/Home' },
  { key: 'explore', label: 'Explore', icon: compass, iconLeft: 120, labelLeft: 111.5, hitLeft: 92, action: 'Hit/Explore' },
  { key: 'messages', label: 'Messages', icon: chat, iconLeft: 296, labelLeft: 279.5, hitLeft: 268, action: 'Hit/Messages' },
  { key: 'profile', label: 'Profile', icon: user, iconLeft: 384, labelLeft: 378.5, hitLeft: 356, action: 'Hit/Profile' },
];

// Freelancer: Figma "Bottom Nav (Freelancer)" (13471:151530): same bar, orange active Home.
// Brand: Figma "Home – Brand v3" → "Bottom Nav" (13506:19434): blue, Home · Messages · (post) · Profile · Shortlist.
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
    items: [
      { key: 'home', label: 'Home', icon: BRAND_HOME, iconLeft: 32, labelLeft: 27, hitLeft: 4, action: 'Hit/Home' },
      { key: 'messages', label: 'Messages', icon: BRAND_CHAT, iconLeft: 120, labelLeft: 103.5, hitLeft: 92, action: 'Hit/Messages' },
      { key: 'profile', label: 'Profile', icon: BRAND_USER, iconLeft: 296, labelLeft: 290.5, hitLeft: 268, action: 'Hit/Profile' },
      { key: 'shortlist', label: 'Shortlist', icon: BRAND_SHORTLIST, iconLeft: 384, labelLeft: 372.5, hitLeft: 356, action: 'Hit/Shortlist' },
    ] as NavItem[],
  },
} as const;

const INACTIVE = '#8a90a0';

// Brand bar outline (Figma "Bar" 13506:19435), in the same 496×136 box as the bar images.
const BAR_PATH = 'M442 36C456.359 36 468 47.6406 468 62V116H28V62C28 47.6406 39.6406 36 54 36H211.054C211.018 36.6622 211 37.329 211 38C211 58.4345 227.565 75 248 75C268.435 75 285 58.4345 285 38C285 37.329 284.982 36.6622 284.946 36H442Z';

/** Brand bar body: navy gradient (95% #0E1222 under #12224A → #0E1222) with a 1pt inner edge fading from blue. */
function BrandBar() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 496 136" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, top: 0 }}>
      <Defs>
        <LinearGradient id="bnFill" x1="248" y1="36" x2="248" y2="116" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#12224A" />
          <Stop offset="1" stopColor="#0E1222" />
        </LinearGradient>
        <LinearGradient id="bnEdge" x1="248" y1="36" x2="248" y2="116" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#5DAEFF" stopOpacity={0.35} />
          <Stop offset="0.25" stopColor="#FFFFFF" stopOpacity={0.08} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </LinearGradient>
        <ClipPath id="bnClip">
          <Path d={BAR_PATH} />
        </ClipPath>
      </Defs>
      <Path d={BAR_PATH} fill="#0E1222" fillOpacity={0.95} />
      <Path d={BAR_PATH} fill="url(#bnFill)" />
      <Path d={BAR_PATH} stroke="url(#bnEdge)" strokeWidth={2} fill="none" clipPath="url(#bnClip)" />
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
  return (
    <>
    <View style={{ position: "absolute", bottom: 0, height: 124, left: "50%", width: 440, marginLeft: -220 }}>
      {/* Bar */}
      <View style={{ position: "absolute", height: 80, left: 0, top: 44, width: 440 }}>
        <View style={{ position: "absolute", top: "-45%", right: "-6.36%", bottom: "-25%", left: "-6.36%" }}>
          <Image source={v.bar} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
          {variant === 'brand' && <BrandBar />}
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

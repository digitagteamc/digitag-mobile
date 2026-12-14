// Generated from Figma "Home – Creator v3 (Illustrations)" (node 13125:16338).
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
import React from 'react';
import { Image, Pressable, View } from 'react-native';
import { A } from './assets';
import { FILL, T, type SectionProps } from './primitives';

// Freelancer: Figma "Bottom Nav (Freelancer)" (13471:151530): same bar, orange active Home.
const NAV_VARIANTS = {
  creator: { bar: A.imgBar, home: A.imgIconHome, dot: A.imgActiveDot, compass: A.imgIconCompass, chat: A.imgIconChat, user: A.imgIconUser, active: '#ff7ab6' },
  freelancer: {
    bar: require('../../assets/welcome/freelancer/nav/fnBar.png'),
    home: require('../../assets/welcome/freelancer/nav/fnIconHome.png'),
    dot: require('../../assets/welcome/freelancer/nav/fnActiveDot.png'),
    compass: require('../../assets/welcome/freelancer/nav/fnIconCompass.png'),
    chat: require('../../assets/welcome/freelancer/nav/fnIconChat.png'),
    user: require('../../assets/welcome/freelancer/nav/fnIconUser.png'),
    active: '#ff9255',
  },
} as const;

export type BottomNavKey = 'home' | 'explore' | 'messages' | 'profile';

const INACTIVE = '#8a90a0';
// Icon x of each tab, for the active dot (drawn 10pt in from the icon's left edge).
const ICON_LEFT: Record<BottomNavKey, number> = { home: 32, explore: 120, messages: 296, profile: 384 };

/**
 * `activeKey` highlights a tab (default Home, as on the welcome page). The icon images are
 * drawn in their Figma state (Home in the accent colour, the rest grey), so they are only
 * tinted when a tab's state differs from that, leaving the default render untouched.
 */
export default function BottomNav({ onAction, variant = 'creator', activeKey = 'home' }: SectionProps & { variant?: keyof typeof NAV_VARIANTS; activeKey?: BottomNavKey }) {
  const v = NAV_VARIANTS[variant];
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
  return (
    <>
    <View style={{ position: "absolute", bottom: 0, height: 124, left: "50%", width: 440, marginLeft: -220 }}>
      {/* Bar */}
      <View style={{ position: "absolute", height: 80, left: 0, top: 44, width: 440 }}>
        <View style={{ position: "absolute", top: "-45%", right: "-6.36%", bottom: "-25%", left: "-6.36%" }}>
          <Image source={v.bar} resizeMode="stretch" style={{ width: "100%", height: "100%" }} />
        </View>
      </View>
      {/* icon/home */}
      <View style={{ position: "absolute", left: 32, width: 24, height: 24, top: 60 }}>
        <Image key={iconKey('home')} source={v.home} resizeMode="stretch" style={[FILL, tint('home')]} />
      </View>
      <T style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 27, fontSize: 11, top: 88, color: label('home'), width: 1000 }}>
        {"Home"}
      </T>
      {/* Active Dot */}
      <View style={{ position: "absolute", width: 4, height: 4, top: 106, left: ICON_LEFT[activeKey] + 10 }}>
        <Image source={v.dot} resizeMode="stretch" style={FILL} />
      </View>
      {/* icon/compass */}
      <View style={{ position: "absolute", left: 120, width: 24, height: 24, top: 60 }}>
        <Image key={iconKey('explore')} source={v.compass} resizeMode="stretch" style={[FILL, tint('explore')]} />
      </View>
      <T style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 111.5, fontSize: 11, top: 88, color: label('explore'), width: 1000 }}>
        {"Explore"}
      </T>
      {/* icon/chat */}
      <View style={{ position: "absolute", left: 296, width: 24, height: 24, top: 60 }}>
        <Image key={iconKey('messages')} source={v.chat} resizeMode="stretch" style={[FILL, tint('messages')]} />
      </View>
      <T style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 279.5, fontSize: 11, top: 88, color: label('messages'), width: 1000 }}>
        {"Messages"}
      </T>
      {/* icon/user */}
      <View style={{ position: "absolute", left: 384, width: 24, height: 24, top: 60 }}>
        <Image key={iconKey('profile')} source={v.user} resizeMode="stretch" style={[FILL, tint('profile')]} />
      </View>
      <T style={{ position: "absolute", fontFamily: "Poppins_600SemiBold", left: 378.5, fontSize: 11, top: 88, color: label('profile'), width: 1000 }}>
        {"Profile"}
      </T>
      {/* Hit/Home */}
      <Pressable onPress={() => onAction("Hit/Home")} style={{ position: "absolute", height: 70, left: 4, top: 48, width: 80 }} />
      {/* Hit/Explore */}
      <Pressable onPress={() => onAction("Hit/Explore")} style={{ position: "absolute", height: 70, left: 92, top: 48, width: 80 }} />
      {/* Hit/Messages */}
      <Pressable onPress={() => onAction("Hit/Messages")} style={{ position: "absolute", height: 70, left: 268, top: 48, width: 80 }} />
      {/* Hit/Profile */}
      <Pressable onPress={() => onAction("Hit/Profile")} style={{ position: "absolute", height: 70, left: 356, top: 48, width: 80 }} />
    </View>
    </>
  );
}

// Built by hand from Figma "Home – Creator v3 (Illustrations)" (node 13125:16338), header layers.
// Coordinates are in the 440pt design canvas; WelcomeCanvas scales them to the screen.
// Motion: Figma keyframes for Tab/Creator (13125:16380), play arrow (13125:16393/16394), Shine (13125:16396).
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { useAuth } from '../../context/AuthContext';
import { useNotificationCount } from '../../context/NotificationCountContext';
import { useFestivalTheme } from '../../services/festivalTheme';
import { getFullProfile } from '../../services/userService';
import { A } from './assets';
import { EASE, useLoop } from './motion';
import { FILL, T, type SectionProps } from './primitives';
import { ALL_THEMES, ROLE_THEMES, type RoleTheme } from './roleTheme';

/** Stacks one copy of a role-tinted layer per theme and cross-fades to the active one (0.4s). */
function ThemeFade({ theme, render }: { theme: RoleTheme; render: (t: RoleTheme) => React.ReactNode }) {
  return (
    <>
      {ALL_THEMES.map((t) => (
        <ThemeLayer key={t.key} visible={t.key === theme.key}>
          {render(t)}
        </ThemeLayer>
      ))}
    </>
  );
}

function ThemeLayer({ visible, children }: { visible: boolean; children: React.ReactNode }) {
  const opacity = useSharedValue(visible ? 1 : 0);
  useEffect(() => {
    opacity.value = withTiming(visible ? 1 : 0, { duration: 400, easing: EASE.out });
  }, [visible, opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View pointerEvents="none" style={[FILL, style]}>{children}</Animated.View>;
}

export const ROLE_TABS = ['Creator', 'Freelancer', 'Brand', 'Agency'] as const;
export type RoleTab = (typeof ROLE_TABS)[number];

const TAB_LEFT: Record<RoleTab, number> = { Creator: 14, Freelancer: 116, Brand: 218, Agency: 320 };
// The highlight shape is 14pt wider than a tab on the left.
const HIGHLIGHT_OFFSET = 14;

function tabLabel(tab: RoleTab, active: RoleTab) {
  return tab === active
    ? { fontFamily: 'Poppins_600SemiBold', color: '#ffffff' }
    : { fontFamily: 'Poppins_500Medium', color: '#b8bdc9' };
}

/** Selected-tab pop from the Figma prototype: scale 1 → 1.2 (0.3s) → 1 (0.3s). */
const pop = () => withSequence(withTiming(1.2, { duration: 300, easing: EASE.popUp }), withTiming(1, { duration: 300, easing: EASE.settle }));

function RoleTabButton({ tab, activeTab, onAction, children }: { tab: RoleTab; activeTab: RoleTab; onAction: SectionProps['onAction']; children: React.ReactNode }) {
  const isActive = tab === activeTab;
  const mounted = useRef(false);
  // Entrance (first render only): the active tab slides in 200pt from the left in 0.5s.
  const x = useSharedValue(isActive ? -200 : 0);
  const scale = useSharedValue(1);

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      if (isActive) {
        x.value = withTiming(0, { duration: 500, easing: EASE.out });
        scale.value = pop();
      }
      return;
    }
    if (isActive) scale.value = pop();
  }, [isActive, x, scale]);

  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { scale: scale.value }] }));

  return (
    <Animated.View style={[{ position: 'absolute', height: 94, left: TAB_LEFT[tab], top: 186, width: 100 }, style]}>
      <Pressable onPress={() => onAction(`Tab/${tab}`)} style={FILL}>
        <T style={{ position: 'absolute', left: 0, fontSize: 13, textAlign: 'center', top: 61.5, width: 100, ...tabLabel(tab, activeTab) }}>
          {tab}
        </T>
        {children}
      </Pressable>
    </Animated.View>
  );
}

/** Creator 3D icon: play arrow nudges right every 3s, and a light streak sweeps across it. */
function CreatorIcon() {
  // Arrow: still for 1s, out 0.25s, back 0.4s, rest of the 3s cycle idle.
  const nudge = useLoop(0, () => withSequence(
    withDelay(1000, withTiming(1, { duration: 250, easing: EASE.sine })),
    withTiming(0, { duration: 400, easing: EASE.sine }),
    withTiming(0, { duration: 1350 }),
  ));
  // Shine: from 0.3s it travels 75.83pt over 1s, visible 0.6s–1.0s, then resets before the next 3s cycle.
  const shineX = useLoop(0, () => withSequence(
    withDelay(300, withTiming(75.83, { duration: 1000, easing: EASE.linear })),
    withDelay(1680, withTiming(0, { duration: 10 })),
    withTiming(0, { duration: 10 }),
  ));
  const shineOpacity = useLoop(0, () => withSequence(
    withDelay(300, withTiming(1, { duration: 300, easing: EASE.linear })),
    withDelay(400, withTiming(0, { duration: 300, easing: EASE.linear })),
    withTiming(0, { duration: 1700 }),
  ));

  const arrowA = useAnimatedStyle(() => ({ transform: [{ translateX: nudge.value * 3.25 }] }));
  const arrowB = useAnimatedStyle(() => ({ transform: [{ translateX: nudge.value * 2.6 }] }));
  const shine = useAnimatedStyle(() => ({ opacity: shineOpacity.value, transform: [{ translateX: shineX.value }] }));

  return (
    <View style={{ position: 'absolute', left: 24, width: 52, height: 52, top: 8.13 }}>
      {/* Shadow */}
      <View pointerEvents="none" style={{ position: 'absolute', height: 7.58, left: 9.75, top: 45.5, width: 32.5 }}>
        <Image source={A.imgShadow} resizeMode="stretch" style={FILL} />
      </View>
      {/* Art */}
      <View style={{ position: 'absolute', left: 0, overflow: 'hidden', width: 52, height: 52, top: 0 }}>
        <View style={{ position: 'absolute', top: '19.79%', right: '12.5%', bottom: '15.62%', left: '14.58%' }}>
          <Image source={A.imgVector} resizeMode="stretch" style={FILL} />
        </View>
        <View style={{ position: 'absolute', top: '12.5%', right: '14.58%', bottom: '22.92%', left: '12.5%' }}>
          <Image source={A.imgVector1} resizeMode="stretch" style={FILL} />
        </View>
        <View style={{ position: 'absolute', top: '15.63%', right: '16.67%', bottom: '63.54%', left: '14.58%' }}>
          <Image source={A.imgVector2} resizeMode="stretch" style={FILL} />
        </View>
        {/* Play arrow (13125:16393) */}
        <Animated.View style={[{ position: 'absolute', top: '38.54%', right: '32.29%', bottom: '34.37%', left: '46.88%' }, arrowA]}>
          <Image source={A.imgVector3} resizeMode="stretch" style={FILL} />
        </Animated.View>
        {/* Play arrow outline (13125:16394) */}
        <Animated.View style={[{ position: 'absolute', top: '32.29%', right: '36.46%', bottom: '40.62%', left: '42.71%' }, arrowB]}>
          <View style={{ position: 'absolute', top: '-9.23%', right: '-12%', bottom: '-9.23%', left: '-12%' }}>
            <Image source={A.imgVector4} resizeMode="stretch" style={{ width: '100%', height: '100%' }} />
          </View>
        </Animated.View>
      </View>
      {/* Shine Clip */}
      <View pointerEvents="none" style={{ position: 'absolute', height: 33.58, left: 6.5, overflow: 'hidden', borderRadius: 10.83, top: 6.5, width: 37.92 }}>
        <Animated.View style={[{ position: 'absolute', height: 74.03, alignItems: 'center', justifyContent: 'center', left: -62.81, top: -15.17, width: 50.08, flexDirection: 'row' }, shine]}>
          <View style={{ flexGrow: 0, flexShrink: 0, transform: [{ matrix: [0.93, 0.37, 0, 0, -0.37, 0.93, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }] }}>
            <View style={{ height: 69.33, width: 26 }}>
              <LinearGradient colors={['rgba(255, 255, 255, 0)', 'rgba(255, 255, 255, 0.18)', 'rgba(255, 255, 255, 0.5)', 'rgba(255, 255, 255, 0.18)', 'rgba(255, 255, 255, 0)']} locations={[0, 0.3, 0.5, 0.7, 1]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={FILL} />
            </View>
          </View>
        </Animated.View>
      </View>
    </View>
  );
}

/**
 * Notifications bell (Figma "Bell", 13125:16359). The dot (Notif Pulse, 13125:16363) shows only
 * when there are unread notifications; it takes the active role's accent colour, and its ring
 * swells and fades on a loop (prototype: after 0.3s, Smart Animate ease-out 1.2s).
 */
function NotificationBell({ theme, hasUnread, onPress }: { theme: RoleTheme; hasUnread: boolean; onPress: () => void }) {
  const pulse = useLoop(0, () => withSequence(
    withDelay(300, withTiming(1, { duration: 1200, easing: EASE.out })),
    withTiming(0, { duration: 0 }),
  ));
  // Ring: r 4 → fills the 26pt pulse box (r 13) while fading out from 0.6.
  const ringStyle = useAnimatedStyle(() => ({ opacity: 0.6 * (1 - pulse.value), transform: [{ scale: 1 + pulse.value * 2.25 }] }));

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={hasUnread ? 'Notifications, unread' : 'Notifications'}
      hitSlop={6}
      style={{ position: 'absolute', left: 378, top: 60, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' }}
    >
      <View style={{ position: 'absolute', left: 9, top: 9, width: 20, height: 20 }}>
        <Image source={A.imgIconBell} resizeMode="stretch" style={FILL} />
      </View>
      {hasUnread && (
        <View pointerEvents="none" style={{ position: 'absolute', left: 13, top: -1, width: 26, height: 26, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View style={[{ position: 'absolute', width: 8, height: 8, borderRadius: 4, backgroundColor: theme.accent }, ringStyle]} />
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: theme.accent, borderWidth: 1.5, borderColor: '#07090F' }} />
        </View>
      )}
    </Pressable>
  );
}

function TabIcon({ source, left, top }: { source: number; left: number; top: number }) {
  return (
    <View style={{ position: 'absolute', left, width: 52, height: 52, top }}>
      <View style={{ position: 'absolute', top: 0, right: 0, bottom: '-2.08%', left: 0 }}>
        <Image source={source} resizeMode="stretch" style={{ width: '100%', height: '100%' }} />
      </View>
    </View>
  );
}

// The signed-in user's own role colour, for the chip next to the greeting.
const OWN_ROLE_COLOR: Record<RoleTab, string> = { Creator: '#F02C8C', Freelancer: '#FF7A18', Brand: '#1A8CFF', Agency: '#E8B04A' };

function greeting(now = new Date()) {
  const h = now.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export default function WelcomeHeader({
  onAction,
  activeTab,
  ownTab = null,
  onBackHome,
}: SectionProps & { activeTab: RoleTab; ownTab?: RoleTab | null; onBackHome?: () => void }) {
  // Highlight glides to the selected tab (same 0.5s ease-out as the tab entrance).
  const highlightLeft = useSharedValue(TAB_LEFT[activeTab] - HIGHLIGHT_OFFSET);
  useEffect(() => {
    highlightLeft.value = withTiming(TAB_LEFT[activeTab] - HIGHLIGHT_OFFSET, { duration: 500, easing: EASE.out });
  }, [activeTab, highlightLeft]);
  const highlightStyle = useAnimatedStyle(() => ({ left: highlightLeft.value }));
  const theme = ROLE_THEMES[activeTab];

  // Logged-in user's photo + name (same source as the old home header). Refetched on focus
  // so a profile edit shows up when coming back here.
  const { token, userRole } = useAuth();
  const [userName, setUserName] = useState('');
  const [userAvatar, setUserAvatar] = useState<string | null>(null);
  const loadUser = useCallback(() => {
    if (!token) {
      setUserName('');
      setUserAvatar(null);
      return () => {};
    }
    let active = true;
    getFullProfile(token)
      .then((res: any) => {
        const p = res?.success ? res.data?.profile : null;
        if (!active || !p) return;
        setUserName(p.name || '');
        setUserAvatar(p.profilePicture || null);
      })
      .catch(() => {});
    return () => { active = false; };
    // userRole: a profile switch swaps the token, refetch for the new profile.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, userRole]);
  // After Switch Profile the Home screen comes back without a focus event, so the
  // header kept "Welcome to Digitag" and a blank photo. Load on change too.
  useEffect(() => loadUser(), [loadUser]);
  useFocusEffect(loadUser);
  const isLoggedIn = Boolean(token);
  const previewing = Boolean(isLoggedIn && ownTab && ownTab !== activeTab);
  const { unreadCount, refreshUnreadCount } = useNotificationCount();
  const festival = useFestivalTheme();
  // Re-check the badge whenever the home page comes back into view (e.g. after reading them).
  useFocusEffect(useCallback(() => { refreshUnreadCount(); }, [refreshUnreadCount]));

  return (
    <>
      {/* Ambient Glow Clip (pink for Creator, warm orange for Freelancer) */}
      <View pointerEvents="none" style={{ position: 'absolute', height: 320, left: 0, top: 0, width: 440 }}>
        <ThemeFade theme={theme} render={(t) => <Image source={t.img.ambientGlow} resizeMode="stretch" style={FILL} />} />
      </View>
      {/* Festival: header glow in the festival's colour, and its decoration across the top */}
      {festival && (
        <>
          <View pointerEvents="none" style={{ position: 'absolute', height: 320, left: 0, top: 0, width: 440 }}>
            <Svg width={440} height={320}>
              <Defs>
                <RadialGradient id="festivalTint" cx="30%" cy="0%" r="100%">
                  <Stop offset="0" stopColor={festival.tint} stopOpacity={0.95} />
                  <Stop offset="0.6" stopColor={festival.tint} stopOpacity={0.35} />
                  <Stop offset="1" stopColor={festival.tint} stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Rect x={0} y={0} width={440} height={320} fill="url(#festivalTint)" />
            </Svg>
          </View>
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: 440, height: 110 }}>
            <Image source={festival.deco} resizeMode="stretch" style={FILL} />
          </View>
        </>
      )}
      {/* Avatar Ring */}
      <View style={{ position: 'absolute', left: 20, width: 48, height: 48, top: 56 }}>
        <Image source={A.imgAvatarRing2} resizeMode="stretch" style={FILL} />
      </View>
      {/* Avatar — signed-in user's photo, or the generic avatar for guests / no photo */}
      <View style={{ position: 'absolute', left: 24, width: 40, height: 40, top: 60 }}>
        <Image source={userAvatar ? { uri: userAvatar } : require('../../assets/defaultavatar.png')} resizeMode="cover" style={[FILL, { borderRadius: 20 }]} />
      </View>
      {/* Line 1: own role chip + greeting; while previewing another role's home, says which */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 80, top: 57, flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: previewing ? 200 : 290 }}>
        {isLoggedIn && ownTab && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, height: 18, borderRadius: 9, backgroundColor: `${OWN_ROLE_COLOR[ownTab]}26` }}>
            <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: OWN_ROLE_COLOR[ownTab] }} />
            <T style={{ fontFamily: 'Poppins_600SemiBold', fontSize: 10.5, color: OWN_ROLE_COLOR[ownTab] }}>{ownTab}</T>
          </View>
        )}
        <T numberOfLines={1} style={{ flexShrink: 1, fontFamily: festival && !previewing ? 'Poppins_600SemiBold' : 'Poppins_400Regular', color: festival && !previewing ? festival.accent2 : '#9aa0ae', fontSize: 12 }}>
          {previewing ? `viewing ${activeTab}` : festival ? festival.greeting : greeting()}
        </T>
      </View>
      <T numberOfLines={1} style={{ position: 'absolute', fontFamily: 'Poppins_600SemiBold', left: 80, color: '#f5f3ee', fontSize: 16, top: 76, width: !isLoggedIn ? 1000 : previewing ? 200 : 290 }}>
        {isLoggedIn && userName ? userName : 'Welcome to DigiTag'}
      </T>
      {/* Logged in: tapping the avatar / name opens the user's profile */}
      {isLoggedIn && (
        <Pressable onPress={() => onAction('Hit/Profile')} style={{ position: 'absolute', left: 20, top: 56, width: 390, height: 48 }} />
      )}
      {/* Previewing another role's home: one tap back to your own */}
      {previewing && ownTab && (
        <Pressable
          onPress={onBackHome}
          hitSlop={6}
          style={{ position: 'absolute', left: 288, top: 66, width: 74, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 4, backgroundColor: OWN_ROLE_COLOR[ownTab] }}
        >
          <T style={{ fontFamily: 'Poppins_600SemiBold', color: '#ffffff', fontSize: 11 }}>My home</T>
        </Pressable>
      )}
      {/* Logged in: notifications bell (drawn over the profile hit area's right end) */}
      {isLoggedIn && (
        <NotificationBell theme={theme} hasUnread={unreadCount > 0} onPress={() => onAction('Notifications')} />
      )}
      {/* Guest: Log in pill replaces the design's coins pill + bell (no account yet) */}
      {!isLoggedIn && (
        <Pressable onPress={() => onAction('Log in')} style={{ position: 'absolute', height: 40, left: 318, borderRadius: 20, top: 60, width: 100, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', boxShadow: `0px 6px 16px ${theme.loginShadow}` }}>
          <ThemeFade theme={theme} render={(t) => <LinearGradient colors={t.loginGradient} locations={[0, 0.71]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={FILL} />} />
          <T style={{ fontFamily: 'Poppins_600SemiBold', color: '#ffffff', fontSize: 13 }}>Log in</T>
        </Pressable>
      )}
      {/* Search */}
      <Pressable onPress={() => onAction('Search')} style={{ position: 'absolute', backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', height: 52, left: 20, borderRadius: 18, top: 118, width: 400 }}>
        <View style={{ position: 'absolute', left: 15, width: 20, height: 20, top: 15 }}>
          <Image source={A.imgIconSearch} resizeMode="stretch" style={FILL} />
        </View>
        <T style={{ position: 'absolute', fontFamily: 'Poppins_400Regular', left: 45, color: '#7c8291', fontSize: 13, top: 14, width: 1000 }}>
          Search editors, brands, campaigns…
        </T>
      </Pressable>
      {/* Tab Highlight */}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', height: 94, top: 186, width: 128 }, highlightStyle]}>
        <View style={{ position: 'absolute', top: '-13.56%', right: '-8.4%', bottom: '-9.31%', left: '-8.4%' }}>
          <ThemeFade theme={theme} render={(t) => <Image source={t.img.tabHighlight} resizeMode="stretch" style={{ width: '100%', height: '100%' }} />} />
        </View>
      </Animated.View>
      <RoleTabButton tab="Creator" activeTab={activeTab} onAction={onAction}>
        <CreatorIcon />
      </RoleTabButton>
      <RoleTabButton tab="Freelancer" activeTab={activeTab} onAction={onAction}>
        <TabIcon source={A.img3DIcon} left={24} top={6.5} />
      </RoleTabButton>
      <RoleTabButton tab="Brand" activeTab={activeTab} onAction={onAction}>
        <TabIcon source={A.img3DIcon1} left={23.73} top={5.42} />
      </RoleTabButton>
      <RoleTabButton tab="Agency" activeTab={activeTab} onAction={onAction}>
        <TabIcon source={A.img3DIcon2} left={22.92} top={4.88} />
      </RoleTabButton>
    </>
  );
}

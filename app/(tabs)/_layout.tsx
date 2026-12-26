import { Tabs, useRouter } from 'expo-router';
import { openCreateChooser } from '../../Components/CreateChooser';
import { isCompanyRole } from '../../services/roles';
import React, { useCallback } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppBottomNav, { APP_TABS } from '../../Components/ui/AppBottomNav';
import BrandBottomNav from '../../Components/ui/BrandBottomNav';
import WelcomeBottomNav, { type BottomNavKey } from '../../Components/welcome/BottomNav';
import PostButton from '../../Components/welcome/PostButton';
import { navVariantFor, TAB_FOR_ROLE, useActiveRoleTab } from '../../Components/welcome/activeRoleTab';
import { DESIGN_WIDTH, WelcomeCanvas } from '../../Components/welcome/primitives';
import { useAuth } from '../../context/AuthContext';
import { useProfileGate } from '../../context/ProfileGateContext';

export const NAV_BAR_HEIGHT = Platform.OS === 'ios' ? 90 : 70;

/**
 * The welcome page is now the home screen and these tabs are opened from its
 * nav, so they show the same (new) bottom nav. Set to false to bring back the
 * old AppBottomNav / BrandBottomNav below, which are kept unchanged.
 */
const USE_WELCOME_NAV = true;
// Same numbers the welcome page uses for its nav (design units, 440pt canvas).
const WELCOME_NAV_HEIGHT = 124;
const WELCOME_NAV_BOTTOM_PAD = 14;

/**
 * Persistent bottom-nav layout. We mount expo-router's <Tabs /> with a custom
 * tab bar so the shared AppBottomNav stays visible across tab switches and
 * every screen gets consistent spacing + theme-aware active state.
 */
export default function TabsLayout() {
    const router = useRouter();
    const { userRole } = useAuth();
    const { requireProfile } = useProfileGate();
    const insets = useSafeAreaInsets();
    const sceneBottomPad = NAV_BAR_HEIGHT + (insets.bottom > 0 ? insets.bottom : 0);
    const isBrand = isCompanyRole(userRole); // Brand or Agency: + opens Create Campaign
    const isCreator = userRole?.toUpperCase() === 'CREATOR';
    // Nav look follows the role tab picked on the welcome page (Freelancer / Brand / …), not the
    // account's own role, so switching tabs here never drops back to the Creator nav.
    const pickedTab = useActiveRoleTab();
    const navVariant = navVariantFor(pickedTab ?? TAB_FOR_ROLE[userRole ?? ''] ?? 'Creator');
    // Same lift the welcome page gives its nav above the Android system buttons.
    const { width } = useWindowDimensions();
    const welcomeNavLift = Math.max(
        0,
        (Platform.OS === 'android' ? insets.bottom : 0) - WELCOME_NAV_BOTTOM_PAD * (width / DESIGN_WIDTH),
    );

    const isNavigating = React.useRef(false);

    const navigateTab = (props: any, routeName: string) => {
        if (isNavigating.current) return;
        isNavigating.current = true;
        props.navigation.navigate(routeName as never);
        setTimeout(() => {
            isNavigating.current = false;
        }, 300);
    };

    const renderTabBar = useCallback((props: any) => {
        const activeRouteName = props.state.routes[props.state.index]?.name ?? 'index';

        if (USE_WELCOME_NAV) {
            const variant = navVariant;
            const onAction = (name: string) => {
                switch (name) {
                    // Home is the welcome page: go back to it (or open it if it isn't in history).
                    case 'Hit/Home': router.dismissTo('/welcome' as any); return;
                    case 'Hit/Explore': navigateTab(props, 'explore'); return;
                    case 'Hit/Messages': navigateTab(props, 'messages'); return;
                    case 'Hit/Profile': navigateTab(props, 'profile'); return;
                    case 'Hit/Shortlist': router.push('/shortlist' as any); return;
                    case 'Post FAB':
                        if (isBrand) {
                            if (!requireProfile('create a campaign')) return;
                            router.push('/Brand-Create-Campaign' as any);
                            return;
                        }
                        if (!requireProfile('create a post')) return;
                        // Creators choose: share a post, or hire for a task (a gig).
                        if (isCreator) openCreateChooser();
                        else router.push('/create-post' as any);
                        return;
                }
            };
            return (
                <View pointerEvents="box-none" style={[styles.welcomeNav, { paddingBottom: welcomeNavLift }]}>
                    {/* Bar colour under the Android system nav buttons, as on the welcome page */}
                    <View pointerEvents="none" style={[styles.welcomeNavInset, { height: welcomeNavLift }]} />
                    <WelcomeCanvas height={WELCOME_NAV_HEIGHT}>
                        <WelcomeBottomNav onAction={onAction} variant={variant} activeKey={routeToTabKey(activeRouteName) as BottomNavKey} />
                        <PostButton onAction={onAction} variant={variant} />
                    </WelcomeCanvas>
                </View>
            );
        }

        if (isBrand) {
            const activeKey = routeToBrandTabKey(activeRouteName);
            return (
                <BrandBottomNav
                    activeKey={activeKey}
                    onTabPress={(key) => {
                        if (key === 'create') {
                            router.push('/Brand-Create-Campaign' as any);
                            return;
                        }
                        if (key === 'campaign') {
                            router.push('/brands/campaign' as any);
                            return;
                        }
                        navigateTab(props, brandTabKeyToRoute(key));
                    }}
                />
            );
        }

        const activeKey = routeToTabKey(activeRouteName);
        return (
            <AppBottomNav
                activeKey={activeKey}
                onTabPress={(tab) => navigateTab(props, tabKeyToRoute(tab.key))}
                onFabPress={() => {
                    if (!requireProfile('create a post')) return;
                    if (isCreator) openCreateChooser();
                    else router.push('/create-post' as any);
                }}
            />
        );
    }, [router, isBrand, isCreator, navVariant, welcomeNavLift, requireProfile]);

    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarStyle: { display: 'none' },
                sceneStyle: { backgroundColor: 'transparent' },
            }}
            backBehavior="initialRoute"
            tabBar={renderTabBar}
        >
            <Tabs.Screen name="index" />
            <Tabs.Screen name="explore" />
            <Tabs.Screen name="messages" />
            <Tabs.Screen name="profile" />
            {/* Routes below exist in the file tree but are not shown as tabs. */}
            <Tabs.Screen name="creators" options={{ href: null }} />
            <Tabs.Screen name="brands" options={{ href: null }} />
            <Tabs.Screen name="agencies" options={{ href: null }} />
            <Tabs.Screen name="freelancers" options={{ href: null }} />
        </Tabs>
    );
}

function routeToTabKey(routeName: string): string {
    switch (routeName) {
        case 'index': return 'home';
        case 'explore': return 'explore';
        case 'messages': return 'messages';
        case 'profile': return 'profile';
        default: return 'home';
    }
}

function tabKeyToRoute(key: string): string {
    switch (key) {
        case 'home': return 'index';
        case 'explore': return 'explore';
        case 'messages': return 'messages';
        case 'profile': return 'profile';
        default: return 'index';
    }
}

// Brand's nav bar only has Home/Messages/Profile as real tabs (Explore
// doesn't apply to Brand's home layout; "create" and "campaign" are
// router.push destinations, not tab switches — handled above).
function routeToBrandTabKey(routeName: string): string {
    switch (routeName) {
        case 'index': return 'home';
        case 'messages': return 'messages';
        case 'profile': return 'profile';
        default: return 'home';
    }
}

function brandTabKeyToRoute(key: string): string {
    switch (key) {
        case 'home': return 'index';
        case 'messages': return 'messages';
        case 'profile': return 'profile';
        default: return 'index';
    }
}

const styles = StyleSheet.create({
    welcomeNav: { position: 'absolute', left: 0, right: 0, bottom: 0 },
    // bottom-edge colour of the welcome nav bar image
    welcomeNavInset: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(17,14,24,0.96)' },
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const _APP_TABS = APP_TABS; // keep import referenced for future use

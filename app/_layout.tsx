import { AuthProvider, useAuth } from '@/context/AuthContext';
import { ConfirmDialogHost } from '@/Components/ui/ConfirmDialog';
import { CreateChooserHost } from '../Components/CreateChooser';
import { CallProvider } from '@/context/CallContext';
import { NotificationCountProvider, useNotificationCount } from '@/context/NotificationCountContext';
import { ProfileGateProvider } from '@/context/ProfileGateContext';
import OngoingCallBar from '@/Components/OngoingCallBar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Fraunces_600SemiBold, Fraunces_600SemiBold_Italic } from '@expo-google-fonts/fraunces';
import { Inter_400Regular, Inter_500Medium } from '@expo-google-fonts/inter';
import { PlayfairDisplay_400Regular } from '@expo-google-fonts/playfair-display';
import { Rubik_900Black } from '@expo-google-fonts/rubik';
import {
    Poppins_200ExtraLight,
    Poppins_300Light,
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
    Poppins_800ExtraBold,
    useFonts
} from '@expo-google-fonts/poppins';
import messaging, { onMessage, getToken } from '@react-native-firebase/messaging';
import notifee, { EventType } from '@notifee/react-native';
import * as Sentry from '@sentry/react-native';
import { Stack, usePathname, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useRef } from 'react';
import { startFestivalIcons } from '../services/festivalIcon';
import { AppState, DeviceEventEmitter, Platform, View } from 'react-native';
import { Image } from '@/Components/ui/AppImage';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import '../global.css';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearIncomingCallNotification } from '../services/callNotification';
import { displayGeneralNotification } from '../services/generalNotification';
import { installNavigationGuard } from '../services/navigationGuard';
import { routeNotificationData } from '../services/notificationRouting';
import { declineCall, registerFcmToken } from '../services/userService';

installNavigationGuard();

const PENDING_CALL_KEY = '@pending_incoming_call';

// Guards against double-navigation when AppState and onForegroundEvent both fire
// for the same tap (backgrounded body-tap case). JS is single-threaded so the
// synchronous set inside pushToCall wins the race.
let _callNavGuard = false;

SplashScreen.preventAutoHideAsync();

// No-op without a DSN, so this ships safely before the Sentry account exists.
// EXPO_PUBLIC_SENTRY_DSN is baked in at build time from .env.
const SENTRY_DSN = process.env.EXPO_PUBLIC_SENTRY_DSN || '';
Sentry.init({
    dsn: SENTRY_DSN,
    enabled: Boolean(SENTRY_DSN),
    tracesSampleRate: 0.1,
});

// Screens that only make sense with a session. Reached without one (deep link,
// notification tap after logout, expired refresh token) they used to spin
// forever because their loaders bail out on a missing token — send to Login.
const MEMBER_ONLY = new Set([
    'my-collabs', 'my-posts', 'saved-posts', 'notifications', 'privacysettings', 'shortlist',
    'my-requirements', 'my-ad-requests', 'requirement-responses', 'blocked-users', 'profile-viewers',
    'analytics', 'analytics-brand', 'create-post', 'Brand-Create-Campaign', 'select-ad-types',
    'switch-role', 'suggestions', 'chat', 'call', 'apply-collab', 'brands', 'matches',
    'campaign-results', 'gigs', 'gig-create', 'gig-detail',
]);
const MEMBER_ONLY_BRANDS_PUBLIC = new Set(['/brands']); // the /brands list itself is browsable

function AuthRouteGuard() {
    const router = useRouter();
    const pathname = usePathname();
    const { token, isLoading } = useAuth();
    useEffect(() => {
        if (isLoading || token) return;
        const first = pathname.split('/').filter(Boolean)[0] || '';
        if (!MEMBER_ONLY.has(first) || MEMBER_ONLY_BRANDS_PUBLIC.has(pathname)) return;
        router.replace('/login' as any);
    }, [isLoading, token, pathname, router]);
    return null;
}

function NotificationHandler() {
    const router = useRouter();
    const { token, userRole } = useAuth();
    const { refreshUnreadCount } = useNotificationCount();
    // Ref, not the value: the FCM listeners below live across renders, and a
    // captured pathname would go stale inside their closures.
    const pathname = usePathname();
    const pathnameRef = useRef(pathname);
    pathnameRef.current = pathname;
    // Same staleness concern as pathnameRef — these listeners live across renders.
    const userRoleRef = useRef(userRole);
    userRoleRef.current = userRole;

    // Single navigation entry point. Guard prevents double-navigation when
    // AppState and onForegroundEvent both fire for the same user tap.
    const pushToCall = useCallback((callId: string, callerName?: string) => {
        if (_callNavGuard) return;
        _callNavGuard = true;
        clearIncomingCallNotification(callId).catch(() => {});
        AsyncStorage.removeItem(PENDING_CALL_KEY).catch(() => {});
        router.push({
            pathname: '/call',
            params: { mode: 'incoming', callId, remoteName: callerName },
        } as any);
        // Reset after 5s so the next call works
        setTimeout(() => { _callNavGuard = false; }, 5000);
    }, [router]);

    // ── A. AppState listener — fires when app returns to foreground from background.
    //       Handles: Accept button tapped while backgrounded (onBackgroundEvent runs
    //       but nobody navigates until the app foregrounds and reads PENDING_CALL_KEY).
    useEffect(() => {
        const sub = AppState.addEventListener('change', async (nextState) => {
            if (nextState !== 'active') return;
            const stored = await AsyncStorage.getItem(PENDING_CALL_KEY);
            if (!stored) return;
            try {
                const parsed = JSON.parse(stored);
                if (parsed?.callId) pushToCall(parsed.callId, parsed.callerName);
            } catch {}
        });
        return () => sub.remove();
    }, [pushToCall]);

    // ── 1. FCM token registration + foreground message handler
    useEffect(() => {
        if (!token) return;
        notifee.requestPermission().catch(() => { });
        const msgInstance = messaging();
        getToken(msgInstance).then(fcmToken => {
            if (fcmToken) registerFcmToken(token, fcmToken, Platform.OS);
        }).catch(() => { });

        const unsubscribe = onMessage(msgInstance, remoteMessage => {
            const data = remoteMessage.data as Record<string, string> | undefined;
            if (!data) return;
            // Open screens (e.g. My Collabs) refresh themselves when a push about them lands.
            DeviceEventEmitter.emit('pushReceived', data);
            if (data.type === 'INCOMING_CALL' || data.type === 'CALL_ENDED' || data.type === 'CALL_DECLINED') {
                routeNotificationData(router, data, pathnameRef.current, userRoleRef.current);
                return;
            }
            // Everything else (new message, collab request/accept/decline, new post):
            // FCM only auto-displays a `notification`-type push when the app is
            // backgrounded/killed — in the foreground it's silently delivered as
            // data only, so without this nothing shows up while the app is open.
            if ((data.type === 'NEW_MESSAGE' || data.type === 'MESSAGE_REACTION') && pathnameRef.current === `/chat/${data.conversationId}`) {
                return; // already looking at this conversation — the chat screen's own polling picks this up
            }
            const notif = remoteMessage.notification;
            if (notif?.title || notif?.body) {
                displayGeneralNotification({ title: notif.title || 'DigiTag', body: notif.body || '', data });
                refreshUnreadCount();
            }
        });

        return unsubscribe;
    }, [token, refreshUnreadCount]);

    // ── 2. Background FCM tap (app was backgrounded, not killed — non-call types)
    useEffect(() => {
        const unsubFcm = messaging().onNotificationOpenedApp(remoteMessage => {
            routeNotificationData(router, remoteMessage.data as Record<string, string> | undefined, pathnameRef.current, userRoleRef.current);
        });
        return () => unsubFcm();
    }, []);

    // Killed-state (cold start) taps are handled by app/index.tsx, NOT here:
    // navigating from this component on mount raced the intro screen — the push
    // either fired before the navigator was ready (and was silently swallowed)
    // or got stomped 4s later when the intro's timer replaced the route with
    // /(tabs). The intro reads getInitialNotification/PENDING_CALL_KEY itself
    // and routes at the right moment instead.

    // ── 3. Notifee foreground events (body tap or action button while app is active/foregrounded)
    useEffect(() => {
        const handlePress = async (data: any, actionId?: string) => {
            const callId = data?.callId as string | undefined;
            if (!callId) {
                // Non-call notification tapped while app is foregrounded — same
                // routing table used for backgrounded/killed taps.
                routeNotificationData(router, data, pathnameRef.current, userRoleRef.current);
                return;
            }
            if (actionId === 'decline') {
                clearIncomingCallNotification(callId).catch(() => {});
                AsyncStorage.removeItem(PENDING_CALL_KEY).catch(() => {});
                if (token) await declineCall(token, callId);
                return;
            }
            // Body tap or Answer: pushToCall handles guard + cleanup
            pushToCall(callId, data?.callerName);
        };

        const unsubscribe = notifee.onForegroundEvent(({ type, detail }) => {
            if (type === EventType.PRESS) {
                handlePress(detail.notification?.data, 'default');
            } else if (type === EventType.ACTION_PRESS) {
                handlePress(detail.notification?.data, detail.pressAction?.id);
            }
        });

        return () => unsubscribe();
    }, [token, pushToCall]);

    return null;
}

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 60 * 1000,
            gcTime: 5 * 60 * 1000,
            retry: 2,
            refetchOnWindowFocus: false,
        },
    },
});

function RootLayout() {
    const [loaded, error] = useFonts({
        Poppins_200ExtraLight,
        Poppins_300Light,
        Poppins_400Regular,
        Poppins_500Medium,
        Poppins_600SemiBold,
        Poppins_700Bold,
        Poppins_800ExtraBold,
        Inter_400Regular,
        Inter_500Medium,
        // Welcome screen display faces
        Rubik_900Black,
        Fraunces_600SemiBold,
        Fraunces_600SemiBold_Italic,
        PlayfairDisplay_400Regular,
    });

    useEffect(() => { startFestivalIcons(); }, []);

    useEffect(() => {
        SplashScreen.hideAsync().catch(() => {});
    }, []);

    if (!loaded && !error) {
        return (
            <View style={{ flex: 1, backgroundColor: '#060606', alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: 130, height: 130, borderRadius: 32, backgroundColor: '#020202' }} />
            </View>
        );
    }

    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <SafeAreaProvider>
                <QueryClientProvider client={queryClient}>
                <AuthProvider>
                    <NotificationCountProvider>
                    <ProfileGateProvider>
                    <CallProvider>
                        <NotificationHandler />
                        <AuthRouteGuard />
                        <OngoingCallBar />
                        <Stack
                            screenOptions={{
                                headerShown: false,
                                animation: 'slide_from_right',
                                animationDuration: 250,
                                contentStyle: { backgroundColor: '#060606' }
                            }}
                            initialRouteName="index"
                        >
                            <Stack.Screen name="index" />
                            <Stack.Screen name="onboarding/splash1" options={{ animation: 'fade', animationDuration: 200 }} />
                            <Stack.Screen name="login" options={{ animation: 'fade', animationDuration: 280 }} />
                            <Stack.Screen name="(tabs)" options={{ animation: 'fade', animationDuration: 200, contentStyle: { backgroundColor: '#060606' } }} />
                            <Stack.Screen name="signup/brand" options={{ animationDuration: 280 }} />
                            <Stack.Screen name="signup/creator" options={{ animationDuration: 280 }} />
                            <Stack.Screen name="signup/freelancer" options={{ animationDuration: 280 }} />
                            <Stack.Screen name="signup/pending" options={{ animationDuration: 280 }} />
                            <Stack.Screen name="signup/role-selection" options={{ animationDuration: 280 }} />
                            <Stack.Screen name="welcome" options={{ animation: 'fade', animationDuration: 200, contentStyle: { backgroundColor: '#07090f' } }} />
                            <Stack.Screen name="role-selection" options={{ animation: 'fade', animationDuration: 200 }} />
                            <Stack.Screen name="creator-details" />
                            <Stack.Screen name="settings" options={{ animation: 'slide_from_right', contentStyle: { backgroundColor: '#060606' } }} />
                            <Stack.Screen name="notifications" />
                            <Stack.Screen name="chat/[id]" options={{ animation: 'slide_from_right', animationDuration: 220 }} />
                            <Stack.Screen name="switch-role" />
                            <Stack.Screen name="call" options={{ animation: 'fade', gestureEnabled: false }} />
                            <Stack.Screen name="post-detail" options={{ animation: 'slide_from_right' }} />
                            <Stack.Screen name="create-post" options={{ animation: 'slide_from_right' }} />
                            <Stack.Screen name="my-posts" options={{ animation: 'slide_from_right' }} />
                            <Stack.Screen name="my-collabs" options={{ animation: 'slide_from_right' }} />
                            <Stack.Screen name="saved-posts" options={{ animation: 'slide_from_right' }} />
                            <Stack.Screen name="help-support" options={{ animation: 'slide_from_right' }} />
                            <Stack.Screen name="about-digitag" options={{ animation: 'slide_from_right' }} />
                            <Stack.Screen name="report-issue" options={{ animation: 'slide_from_right' }} />
                            <Stack.Screen name="privacysettings" options={{ animation: 'slide_from_right' }} />
                            <Stack.Screen name="analytics" options={{ animation: 'slide_from_right' }} />
                            <Stack.Screen name="analytics-brand" options={{ animation: 'slide_from_right' }} />
                            <Stack.Screen name="followers" options={{ animation: 'slide_from_right' }} />
                            <Stack.Screen name="following" options={{ animation: 'slide_from_right' }} />
                            <Stack.Screen name="blocked-users" options={{ animation: 'slide_from_right' }} />
                            <Stack.Screen name="suggestions" options={{ animation: 'slide_from_right' }} />
                            <Stack.Screen name="searchbar" options={{ animation: 'slide_from_right' }} />
                            <Stack.Screen name="profile/[tagId]" options={{ animation: 'fade', animationDuration: 200 }} />
                            <Stack.Screen name="post/[postId]" options={{ animation: 'fade', animationDuration: 200 }} />
                            <Stack.Screen name="brands-creator" options={{ animation: 'slide_from_right' }} />
                            <Stack.Screen name="brands/campaign" options={{ animation: 'none' }} />
                            <Stack.Screen name="celebrity-profile" options={{ animation: 'slide_from_right' }} />
                            <Stack.Screen name="select-ad-types" options={{ animation: 'slide_from_bottom' }} />
                            <Stack.Screen name="brands/ad-design" options={{ animation: 'slide_from_right' }} />
                            <Stack.Screen name="brands/request-sent" options={{ animation: 'slide_from_right' }} />
                            <Stack.Screen name="All-creators" options={{ animation: 'slide_from_right' }} />
                            <Stack.Screen name="matches" options={{ animation: 'slide_from_right' }} />
                            <Stack.Screen name="campaign-results" options={{ animation: 'slide_from_right' }} />
                            <Stack.Screen name="gigs" options={{ animation: 'slide_from_right' }} />
                            <Stack.Screen name="gig-create" options={{ animation: 'slide_from_right' }} />
                            <Stack.Screen name="gig-detail" options={{ animation: 'slide_from_right' }} />
                        </Stack>
                        <CreateChooserHost />
                        <ConfirmDialogHost />
                    </CallProvider>
                    </ProfileGateProvider>
                    </NotificationCountProvider>
                </AuthProvider>
                </QueryClientProvider>
            </SafeAreaProvider>
        </GestureHandlerRootView>
    );
}

// Sentry.wrap adds the error boundary + navigation instrumentation around the
// whole app; harmless when Sentry is disabled (no DSN).
export default Sentry.wrap(RootLayout);

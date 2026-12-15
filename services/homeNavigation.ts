import { useFocusEffect, useRouter as useExpoRouter } from 'expo-router';
import { useCallback } from 'react';
import { BackHandler } from 'react-native';
import { showAccountRoleTab } from '../Components/welcome/activeRoleTab';

type AppRouter = ReturnType<typeof useExpoRouter>;

/** The app's home: the welcome page. It opens on the signed-in user's role tab (Creator / Freelancer / Brand). */
export const HOME_ROUTE = '/welcome';

/**
 * Goes to the home page on the user's own role tab.
 * 'replace' swaps the current screen for it; 'dismiss' pops back to it if it is in the history
 * (and otherwise replaces the current screen with it).
 */
export function goHome(router: AppRouter, how: 'replace' | 'dismiss' = 'replace') {
    showAccountRoleTab();
    if (how === 'dismiss') router.dismissTo(HOME_ROUTE as any);
    else router.replace(HOME_ROUTE as any);
}

/** Back if there is somewhere to go back to, else home. */
export function backOrHome(router: AppRouter) {
    if (router.canGoBack()) router.back();
    else goHome(router);
}

/**
 * Android back button / gesture on a bottom-nav tab (Explore, Messages, Profile): return to the home
 * page instead of the tab navigator's first tab (the old home screen). Keeps the role tab the user was
 * browsing, like the nav's Home button.
 */
export function useHardwareBackToHome() {
    const router = useExpoRouter();
    useFocusEffect(
        useCallback(() => {
            const sub = BackHandler.addEventListener('hardwareBackPress', () => {
                router.dismissTo(HOME_ROUTE as any);
                return true;
            });
            return () => sub.remove();
        }, [router])
    );
}

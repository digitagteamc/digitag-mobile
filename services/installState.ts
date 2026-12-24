import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Application from 'expo-application';
import { Platform } from 'react-native';

const INSTALL_TIME_KEY = '@install_time';

/**
 * True on the first launch after the app is downloaded again while Android's
 * auto-backup has put the previous install's storage back. Without this check the
 * restored "has onboarded" flag makes a new download skip Get Started.
 *
 * App updates are not new installs: they keep the original install time.
 * iOS deletes the app's storage on uninstall, so it has nothing to detect.
 */
export async function isNewInstallWithRestoredData(): Promise<boolean> {
    if (Platform.OS !== 'android') return false;
    try {
        const installedAt = (await Application.getInstallationTimeAsync()).getTime();
        const stored = await AsyncStorage.getItem(INSTALL_TIME_KEY);
        if (stored === String(installedAt)) return false;

        // Nothing stored: the data comes from an app version older than this check. Either that
        // version was updated in place (not new) or the app was just installed (never updated).
        return stored !== null
            || (await Application.getLastUpdateTimeAsync()).getTime() === installedAt;
    } catch {
        return false; // Can't tell: keep the stored flag as it is.
    }
}

/** Remember this install, so later launches are not treated as a new download. */
export async function rememberInstall(): Promise<void> {
    if (Platform.OS !== 'android') return;
    try {
        const installedAt = (await Application.getInstallationTimeAsync()).getTime();
        await AsyncStorage.setItem(INSTALL_TIME_KEY, String(installedAt));
    } catch { }
}

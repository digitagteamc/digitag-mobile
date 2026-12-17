import * as WebBrowser from 'expo-web-browser';
import { Linking } from 'react-native';

/** Website form where YouTube / TV channels list themselves (TeamC approves). */
export const CHANNEL_SIGNUP_URL = 'https://thedigitag.ai/channel-portal/signup';

/** Opens the "List your channel" form in an in-app browser. */
export async function openChannelSignup() {
    try {
        await WebBrowser.openBrowserAsync(CHANNEL_SIGNUP_URL);
    } catch {
        Linking.openURL(CHANNEL_SIGNUP_URL).catch(() => {});
    }
}

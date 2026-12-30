import { Linking } from 'react-native';
import * as WebBrowser from 'expo-web-browser';

/**
 * Builds a working YouTube URL from whatever is stored in youtubeHandle:
 * a full URL (manual entry), an @handle or bare handle, or a UC… channel ID
 * (OAuth verification stores the channel ID when the channel has no handle —
 * channel IDs only resolve under /channel/, not /@).
 */
export const youtubeUrl = (handle: string) => {
    const v = handle.trim();
    if (/^https?:\/\//i.test(v)) return v;
    if (/youtube\.com|youtu\.be/i.test(v)) return `https://${v}`;
    if (/^UC[\w-]{22}$/.test(v)) return `https://youtube.com/channel/${v}`;
    return `https://youtube.com/@${v.replace(/^@/, '')}`;
};

/**
 * Same idea for Facebook: OAuth verification stores the numeric account id
 * (facebook.com/<id> resolves it), manual/legacy data may be a username or URL.
 */
export const facebookUrl = (handle: string) => {
    const v = handle.trim();
    if (/^https?:\/\//i.test(v)) return v;
    if (/facebook\.com|fb\.com/i.test(v)) return `https://${v}`;
    return `https://facebook.com/${v.replace(/^@/, '')}`;
};

/**
 * Instagram: users paste full profile links into the handle field, and the
 * old raw `instagram.com/${handle}` produced doubled, broken URLs for them
 * (while the same link under Portfolio opened fine — a visible mismatch).
 */
export const instagramUrl = (handle: string) => {
    const v = handle.trim();
    if (/^https?:\/\//i.test(v)) return v;
    if (/instagram\.com/i.test(v)) return `https://${v}`;
    return `https://instagram.com/${v.replace(/^@/, '')}`;
};

/** X / Twitter — same normalization. */
export const twitterUrl = (handle: string) => {
    const v = handle.trim();
    if (/^https?:\/\//i.test(v)) return v;
    if (/twitter\.com|x\.com/i.test(v)) return `https://${v}`;
    return `https://x.com/${v.replace(/^@/, '')}`;
};

export interface SocialLink {
    key: string;
    icon: string;
    color: string;
    url: string;
}

/**
 * Builds a Creator's social-links list (Instagram/YouTube/Facebook/Twitter)
 * from a fetched profile (the shape returned by getUserById/getFullProfile).
 * Used wherever "Portfolio" is tapped on a Creator's profile — creators don't
 * have a real portfolio the way freelancers do (no portfolio-image upload,
 * no portfolio URL field in creator signup), so their social accounts are
 * shown instead.
 */
export function buildCreatorSocialLinks(profileData: any): SocialLink[] {
    const links: SocialLink[] = [];
    const p = profileData?.creatorProfile || profileData?.freelancerProfile || {};
    const igAccounts = Array.isArray(profileData?.instagramAccounts) ? profileData.instagramAccounts : [];
    if (igAccounts.length > 0) {
        igAccounts.forEach((acc: { id?: string; instagramUsername: string }, i: number) => {
            links.push({ key: `ig-${acc.id || i}`, icon: 'logo-instagram', color: '#E4405F', url: instagramUrl(acc.instagramUsername) });
        });
    } else if (p.instagramHandle) {
        links.push({ key: 'ig', icon: 'logo-instagram', color: '#E4405F', url: instagramUrl(p.instagramHandle) });
    }
    if (p.youtubeHandle) links.push({ key: 'yt', icon: 'logo-youtube', color: '#FF0000', url: youtubeUrl(p.youtubeHandle) });
    if (p.facebookHandle) links.push({ key: 'fb', icon: 'logo-facebook', color: '#1877F2', url: facebookUrl(p.facebookHandle) });
    if (p.twitterHandle) links.push({ key: 'tw', icon: 'logo-twitter', color: '#000000', url: twitterUrl(p.twitterHandle) });
    return links;
}

/**
 * What to store for a social field typed or pasted at signup / edit profile.
 * A plain profile link (instagram.com/name, x.com/name, facebook.com/name, youtube.com/@name)
 * becomes the bare handle; a YouTube /channel/UC… link becomes the channel id. Any other link
 * (facebook.com/share/…, profile.php?id=…, youtube.com/c/…, youtu.be/…) is kept whole: cutting
 * it to its first path part stored "share", "p" or "channel", which opened a "Not Found" page.
 */
export function toStoredHandle(input: string): string {
    const v = (input || '').trim();
    if (!v) return '';
    const looksLikeLink = /^https?:\/\//i.test(v) || /^(www\.|m\.)?[\w-]+\.(com|be|me)(\/|$)/i.test(v);
    if (!looksLikeLink) return v.replace(/^@/, '').trim();
    const withProtocol = /^https?:\/\//i.test(v) ? v : `https://${v}`;
    let url: URL;
    try { url = new URL(withProtocol); } catch { return v; }
    const host = url.hostname.replace(/^(www|m|mobile)\./i, '').toLowerCase();
    const parts = url.pathname.split('/').filter(Boolean);
    const known = ['instagram.com', 'youtube.com', 'facebook.com', 'fb.com', 'twitter.com', 'x.com', 'snapchat.com'];
    if (!known.includes(host)) return withProtocol;
    if (host === 'youtube.com') {
        if (parts[0] === 'channel' && parts[1]) return parts[1];
        if (parts.length === 1 && parts[0].startsWith('@')) return parts[0].slice(1);
    }
    const reserved = ['p', 'reel', 'reels', 'stories', 'tv', 'share', 'profile.php', 'people', 'groups', 'pages', 'watch', 'c', 'user', 'channel', 'add', 'i', 'intent', 'home'];
    if (parts.length === 1 && !reserved.includes(parts[0].toLowerCase()) && host !== 'youtube.com') return parts[0].replace(/^@/, '');
    // Keep the whole link, minus Instagram's share-tracking query.
    if (host === 'instagram.com') url.search = '';
    return `https://${url.hostname}${url.pathname}${url.search}`.replace(/\/$/, '');
}

const SOCIAL_HOST = /(^|\.)(instagram\.com|youtube\.com|youtu\.be|facebook\.com|fb\.com|twitter\.com|x\.com)$/i;

/**
 * Opens a link. Social profiles go to the Instagram / YouTube / Facebook / X app (or the
 * phone's browser when it isn't installed): inside the in-app browser Instagram shows
 * logged-out visitors "Sorry, this page isn't available". Other links use the in-app browser.
 * Returns false when nothing could open it.
 */
export async function openExternalLink(url: string | null | undefined): Promise<boolean> {
    let target = (url || '').trim();
    if (!target) return false;
    if (!/^https?:\/\//i.test(target)) target = `https://${target}`;
    let host = '';
    try { host = new URL(target).hostname; } catch { /* keep going */ }
    const social = SOCIAL_HOST.test(host);
    try {
        if (social) await Linking.openURL(target);
        else await WebBrowser.openBrowserAsync(target);
        return true;
    } catch {
        try {
            if (social) await WebBrowser.openBrowserAsync(target);
            else await Linking.openURL(target);
            return true;
        } catch {
            return false;
        }
    }
}

/** "@name" for showing a stored handle or profile link as text; null when there is no name to show. */
export function displayHandle(stored: string | null | undefined): string | null {
    const v = toStoredHandle(String(stored || ''));
    if (!v) return null;
    if (!/^https?:\/\//i.test(v)) return `@${v}`;
    try {
        const parts = new URL(v).pathname.split('/').filter(Boolean);
        const last = parts[parts.length - 1];
        return last && !/\.php$/i.test(last) ? `@${last.replace(/^@/, '')}` : null;
    } catch {
        return null;
    }
}

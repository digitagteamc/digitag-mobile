import { Alert, Linking } from 'react-native';

/** Every role an account can sign up as. */
export type AppRole = 'CREATOR' | 'FREELANCER' | 'BRAND' | 'AGENCY';

/**
 * Brands and Agencies are "company" accounts: both fill in the company registration
 * (Brands-completeprofile), wait for admin approval, and post campaigns that Creators /
 * Freelancers respond to. The backend keeps both in the same company-profile table.
 */
export const isCompanyRole = (role?: string | null): role is 'BRAND' | 'AGENCY' =>
    role === 'BRAND' || role === 'AGENCY';

export const isAgencyRole = (role?: string | null) => role === 'AGENCY';

/** "Brand" / "Agency" for screen copy shared by both company roles. */
export const companyLabel = (role?: string | null) => (role === 'AGENCY' ? 'Agency' : 'Brand');

// The TeamC team's contact details (same as Help & Support).
export const TEAMC_PHONE = '+917680805720';
export const TEAMC_WHATSAPP = '917680805720';
export const TEAMC_EMAIL = 'support@thedigitag.ai';

/** Backend error code when an Agency tries to chat / call / send a request. */
export const AGENCY_CONTACT_CODE = 'AGENCY_CONTACT_VIA_TEAMC';

/**
 * Agencies never contact anyone in the app: every Chat / Call / Request action opens this
 * instead, so the TeamC team makes the connection. `about` is added to the WhatsApp / email
 * message so TeamC knows who or what the agency is asking about.
 */
export function contactTeamC(about?: string) {
    const message = about
        ? `Hi TeamC, I'm reaching out from my agency account on Digitag about ${about}.`
        : "Hi TeamC, I'm reaching out from my agency account on Digitag.";
    const open = (url: string) => Linking.openURL(url).catch(() => Alert.alert('Could not open', 'Please try another option.'));
    Alert.alert(
        'Contact the TeamC team',
        'Agencies connect with creators, freelancers and brands through the TeamC team. We will set it up for you.',
        [
            { text: 'WhatsApp', onPress: () => open(`https://wa.me/${TEAMC_WHATSAPP}?text=${encodeURIComponent(message)}`) },
            { text: 'Call', onPress: () => open(`tel:${TEAMC_PHONE}`) },
            { text: 'Email', onPress: () => open(`mailto:${TEAMC_EMAIL}?subject=${encodeURIComponent('Agency enquiry')}&body=${encodeURIComponent(message)}`) },
            { text: 'Cancel', style: 'cancel' },
        ],
    );
}

// The signed-in role, mirrored here by AuthContext so plain handlers (outside React) can check it.
let currentRole: string | null = null;
export const setCurrentRole = (role: string | null) => { currentRole = role; };

/**
 * Call at the top of every Chat / Call / Collab-request handler. For an Agency it opens the
 * TeamC contact sheet and returns true (the caller should stop); for everyone else it's false.
 */
export function blockAgencyContact(about?: string): boolean {
    if (currentRole !== 'AGENCY') return false;
    contactTeamC(about);
    return true;
}

/** True when the backend refused an action because agencies go through TeamC. */
export const isAgencyContactError = (res: any) => res?.code === AGENCY_CONTACT_CODE || res?.error?.code === AGENCY_CONTACT_CODE;

/** Where each role fills in its profile. Brands and Agencies share the company registration form. */
export function completeProfilePath(role: string | null | undefined): string {
    const r = role?.toUpperCase();
    return r === 'BRAND' || r === 'AGENCY' ? '/Brands-completeprofile' : r === 'FREELANCER' ? '/signup/freelancer' : '/signup/creator';
}

/**
 * A Creator / Freelancer opening chat on an Agency's campaign: agencies don't chat in-app,
 * so explain that TeamC will be in touch (and offer to reach TeamC). Returns true if handled.
 */
export function agencyCampaignChat(owner?: { role?: string | null } | null): boolean {
    if (owner?.role !== 'AGENCY') return false;
    Alert.alert(
        'TeamC will connect you',
        'This campaign is run by an agency. Agencies work through the TeamC team, so TeamC will contact you about next steps.',
        [
            { text: 'OK', style: 'cancel' },
            { text: 'Contact TeamC', onPress: () => Linking.openURL(`https://wa.me/${TEAMC_WHATSAPP}?text=${encodeURIComponent("Hi TeamC, I'm following up on an agency campaign on Digitag.")}`).catch(() => {}) },
        ],
    );
    return true;
}

/** Accent colour for a company role's UI (Brand blue, Agency gold). */
export const companyAccent = (role?: string | null) => (role === 'AGENCY' ? '#E8B04A' : '#1A8CFF');

/**
 * Public media-kit page for a Creator / Freelancer (thedigitag.ai/creator/<tag>,
 * /freelancer/<tag>) — opens in any browser, so it works for people without
 * the app. Brands/Agencies don't have one; falls back to the app link.
 */
export function profileShareUrl(role: string | null | undefined, tagId: string | null | undefined): string {
    const tag = encodeURIComponent(tagId || '');
    if (role === 'CREATOR') return `https://thedigitag.ai/creator/${tag}`;
    if (role === 'FREELANCER') return `https://thedigitag.ai/freelancer/${tag}`;
    return `https://thedigitag.ai/profile/${tag}`;
}

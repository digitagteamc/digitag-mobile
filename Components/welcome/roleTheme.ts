// Per-role look of the welcome page. Every role shares the same sections and motion;
// only colours, role-tinted images and copy change.
// Creator = Figma "Home – Creator v3"; Freelancer = "Home – Freelancer v3" (node 13239:10214).
// Brand = "Home – Brand v3" (node 13506:16187). Agency has no design yet: it is the Brand look in gold.
import { A } from './assets';
import type { RoleTab } from './WelcomeHeader';

export type RoleTheme = {
  key: 'creator' | 'freelancer' | 'brand' | 'agency';
  /** Main accent colour (buttons, highlights). */
  accent: string;
  /** Log in pill: gradient stops + glow colour. */
  loginGradient: readonly [string, string];
  loginShadow: string;
  /** Header images tinted in the role colour. */
  img: {
    tabHighlight: number;
    ambientGlow: number;
    mic: number;
  };
};

export const CREATOR_THEME: RoleTheme = {
  key: 'creator',
  accent: '#ff2397',
  loginGradient: ['rgb(255, 92, 178)', 'rgb(255, 35, 151)'],
  loginShadow: 'rgba(255,35,151,0.35)',
  img: {
    tabHighlight: A.imgTabHighlight,
    ambientGlow: A.imgAmbientGlowClip,
    mic: A.imgIconMic,
  },
};

// Orange images are the Creator ones hue-rotated +50° (pink #ff2397 → orange #f26930),
// which matches the Freelancer frame's tab border, mic and buttons.
export const FREELANCER_THEME: RoleTheme = {
  key: 'freelancer',
  accent: '#fc6626',
  loginGradient: ['rgb(251, 130, 69)', 'rgb(252, 102, 38)'],
  loginShadow: 'rgba(252,102,38,0.35)',
  img: {
    tabHighlight: require('../../assets/welcome/freelancer/imgTabHighlight.png'),
    ambientGlow: require('../../assets/welcome/freelancer/imgAmbientGlowClip.png'),
    mic: require('../../assets/welcome/freelancer/imgIconMic.png'),
  },
};

// Blue images are the Creator ones hue-shifted onto the Brand tab border / headline blue.
export const BRAND_THEME: RoleTheme = {
  key: 'brand',
  accent: '#1a8cff',
  loginGradient: ['rgb(77, 163, 255)', 'rgb(26, 140, 255)'],
  loginShadow: 'rgba(26,140,255,0.35)',
  img: {
    tabHighlight: require('../../assets/welcome/brand/imgTabHighlight.png'),
    ambientGlow: require('../../assets/welcome/brand/imgAmbientGlowClip.png'),
    mic: require('../../assets/welcome/brand/imgIconMic.png'),
  },
};

// Gold images are the Brand ones with their blues hue-shifted to gold (same as the Agency hero banners).
export const AGENCY_THEME: RoleTheme = {
  key: 'agency',
  accent: '#e8b04a',
  loginGradient: ['rgb(242, 196, 107)', 'rgb(232, 176, 74)'],
  loginShadow: 'rgba(232,176,74,0.35)',
  img: {
    tabHighlight: require('../../assets/welcome/agency/imgTabHighlight.png'),
    ambientGlow: require('../../assets/welcome/agency/imgAmbientGlowClip.png'),
    mic: require('../../assets/welcome/agency/imgIconMic.png'),
  },
};

export const ROLE_THEMES: Record<RoleTab, RoleTheme> = {
  Creator: CREATOR_THEME,
  Freelancer: FREELANCER_THEME,
  Brand: BRAND_THEME,
  Agency: AGENCY_THEME,
};

/** Distinct themes, for cross-fading role-tinted layers. */
export const ALL_THEMES: readonly RoleTheme[] = [CREATOR_THEME, FREELANCER_THEME, BRAND_THEME, AGENCY_THEME];

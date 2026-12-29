import { useMemo } from 'react';
import { useCurrentFestival } from './festivalIcon';
import { FESTIVAL_THEMES, type FestivalTheme } from './festivalThemeData';

/**
 * The Home theme for the festival that's on now, or undefined on a normal day.
 * The design built into the app is the default; a server override (set per schedule
 * entry by the admin) replaces only the fields it sets, so designs can change without
 * an app release.
 */
export function useFestivalTheme(): FestivalTheme | undefined {
    const festival = useCurrentFestival();
    return useMemo(() => {
        const base = festival ? FESTIVAL_THEMES[festival.key] : undefined;
        if (!base) return undefined;
        const o = festival?.theme;
        if (!o) return base;
        return {
            ...base,
            greeting: o.greeting ?? base.greeting,
            kicker: o.kicker ?? base.kicker,
            title: [o.title1 ?? base.title[0], o.title2 ?? base.title[1]],
            sub: o.sub ?? base.sub,
            cta: o.cta ?? base.cta,
            action: o.action ?? base.action,
            accent: o.accent ?? base.accent,
            accent2: o.accent2 ?? base.accent2,
            tint: o.tint ?? base.tint,
            ctaBg: o.ctaBg ?? base.ctaBg,
            ctaFg: o.ctaFg ?? base.ctaFg,
            banner: o.bannerUrl ? { uri: o.bannerUrl } : base.banner,
            deco: o.decoUrl ? { uri: o.decoUrl } : base.deco,
        };
    }, [festival]);
}

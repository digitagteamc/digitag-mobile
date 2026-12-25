import { useIsFocused } from '@react-navigation/native';
import { createContext, useContext, useEffect, useState } from 'react';
import { cancelAnimation, Easing, SharedValue, useAnimatedReaction, useSharedValue, withRepeat } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

/**
 * Easing curves used by the Figma prototype (Figma motion export names in comments).
 * Timings in the welcome sections are taken from the Figma keyframes (18s page timeline).
 */
export const EASE = {
    linear: Easing.linear,
    /** CSS `ease-out` */
    out: Easing.bezier(0, 0, 0.58, 1),
    /** CSS `ease-in` */
    in: Easing.bezier(0.42, 0, 1, 1),
    /** CSS `ease-in-out` */
    inOut: Easing.bezier(0.42, 0, 0.58, 1),
    /** cubic-bezier(0.37, 0, 0.63, 1) — gentle sine nudge */
    sine: Easing.bezier(0.37, 0, 0.63, 1),
    /** cubic-bezier(0.15, 0.85, 0.3, 1) — fast pop up */
    popUp: Easing.bezier(0.15, 0.85, 0.3, 1),
    /** cubic-bezier(0.5, 0, 0.5, 1) — settle back */
    settle: Easing.bezier(0.5, 0, 0.5, 1),
    /** cubic-bezier(0.45, 1.45, 0.8, 1) — overshoot entrance */
    overshoot: Easing.bezier(0.45, 1.45, 0.8, 1),
};

/**
 * Whether the enclosing SectionClock's section is on (or near) screen. Set by SectionClock in
 * keyframes.tsx; outside one (e.g. the nav bar) there is no provider and the section counts as visible.
 */
export const SectionVisibleContext = createContext<SharedValue<boolean> | null>(null);

/**
 * True while this screen is focused and the enclosing section is on screen. Changes only when
 * the section crosses the screen edge, so it costs nothing per frame on the JS side.
 */
export function useSectionActive(): boolean {
    const focused = useIsFocused();
    const sectionVisible = useContext(SectionVisibleContext);
    const [visible, setVisible] = useState(true);
    useAnimatedReaction(
        () => (sectionVisible ? sectionVisible.value : true),
        (v, prev) => {
            if (v !== prev) scheduleOnRN(setVisible, v);
        },
        [sectionVisible],
    );
    return focused && visible;
}

/**
 * True while the page is being dragged or is gliding (momentum). The page clock holds still then:
 * every animated layer that changes in a frame costs a native commit, and dozens of them each frame
 * were competing with the scroll itself — the cause of the home page's scroll lag. Animations
 * resume from the same moment as soon as the page comes to rest.
 */
export const PageScrollingContext = createContext<SharedValue<boolean> | null>(null);

/**
 * True while the page is being dragged or is gliding (PageScrollingContext), as React state. Changes
 * only when a scroll starts or ends, so it costs nothing per frame on the JS side.
 */
export function usePageScrolling(): boolean {
    const pageScrolling = useContext(PageScrollingContext);
    const [scrolling, setScrolling] = useState(false);
    useAnimatedReaction(
        () => (pageScrolling ? pageScrolling.value : false),
        (v, prev) => {
            if (v !== prev) scheduleOnRN(setScrolling, v);
        },
        [pageScrolling],
    );
    return scrolling;
}

/**
 * Like useSectionActive, but also false while the page scrolls. For work that isn't on the page clock
 * (React-state timers, CPU-drawn layers): the clock already holds still during a scroll, and this work
 * would otherwise keep competing with the scroll for the same frames.
 */
export function useSectionIdle(): boolean {
    const active = useSectionActive();
    const scrolling = usePageScrolling();
    return active && !scrolling;
}

/**
 * Shared value that runs `cycle` (one pass of an animation) forever while the screen is
 * focused and its section is on screen; it stops (and resets) otherwise.
 */
export function useLoop(initial: number, cycle: () => number): SharedValue<number> {
    const v = useSharedValue(initial);
    const active = useSectionActive();
    useEffect(() => {
        if (!active) return;
        v.value = withRepeat(cycle(), -1, false);
        return () => {
            cancelAnimation(v);
            v.value = initial;
        };
        // cycle is a fixed recipe per call site
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [active]);
    return v;
}

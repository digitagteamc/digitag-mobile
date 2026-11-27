import { useEffect } from 'react';
import { Easing, SharedValue, useSharedValue, withRepeat } from 'react-native-reanimated';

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
 * Shared value that runs `cycle` (one pass of an animation) forever, starting on mount.
 */
export function useLoop(initial: number, cycle: () => number): SharedValue<number> {
    const v = useSharedValue(initial);
    useEffect(() => {
        v.value = withRepeat(cycle(), -1, false);
        // cycle is a fixed recipe per call site
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    return v;
}

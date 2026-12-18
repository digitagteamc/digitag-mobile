import { useIsFocused } from '@react-navigation/native';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { InteractionManager, Pressable, TextProps, ViewProps } from 'react-native';
import Animated, { Easing, makeMutable, SharedValue, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useFrameCallback, useSharedValue, withTiming } from 'react-native-reanimated';
import { EASES as CREATOR_EASES, MOTION as CREATOR_MOTION, MOTION_DURATION, Track } from './motionData';
import { B_EASES, buildBrandMotion } from './motionDataBrand';
import { buildFreelancerMotion, F_EASES } from './motionDataFreelancer';
import { SectionVisibleContext } from './motion';

// One ease table and one layer map for every role page; all run on the same 18s clock.
const F_BASE = CREATOR_EASES.length;
const B_BASE = F_BASE + F_EASES.length;
const EASES: number[][] = [
    ...CREATOR_EASES,
    ...F_EASES.map((b) => [1, ...b]),
    ...B_EASES.map((b) => (b === 'hold' ? [3] : [1, ...b])),
];
const MOTION = { ...CREATOR_MOTION, ...buildFreelancerMotion(F_BASE), ...buildBrandMotion(B_BASE) };

/**
 * Plays the Figma prototype timeline: one clock (ms, looping) shared by every
 * animated layer, so all sections stay in sync exactly like the prototype.
 */
export const ClockContext = createContext<SharedValue<number> | null>(null);

// Wait this long after the screen settles before t=0, so the first slide's
// entrance isn't spent while Android is still laying out / decoding images.
const START_DELAY_MS = 350;

// Longest step the clock takes in one frame, so a dropped frame / resume doesn't jump the timeline.
const MAX_FRAME_STEP_MS = 100;

/**
 * True while the page is being dragged or is gliding (momentum). The page clock holds still then:
 * every animated layer that changes in a frame costs a native commit, and dozens of them each frame
 * were competing with the scroll itself — the cause of the home page's scroll lag. Animations
 * resume from the same moment as soon as the page comes to rest.
 */
export const PageScrollingContext = createContext<SharedValue<boolean> | null>(null);

export function MotionClock({ children }: { children: React.ReactNode }) {
    const clock = useSharedValue(0);
    const scrolling = useContext(PageScrollingContext);
    // Screens pushed on top (Explore, Messages, Profile…) leave this page mounted underneath:
    // the clock only ticks while the page is focused, so hidden animations cost nothing.
    const focused = useIsFocused();
    const [started, setStarted] = useState(false);
    const frame = useFrameCallback((info) => {
        'worklet';
        if (scrolling && scrolling.value) return;
        const dt = Math.min(info.timeSincePreviousFrame ?? 0, MAX_FRAME_STEP_MS);
        clock.value = (clock.value + dt) % MOTION_DURATION;
    }, false);
    useEffect(() => {
        let timer: ReturnType<typeof setTimeout> | undefined;
        const task = InteractionManager.runAfterInteractions(() => {
            timer = setTimeout(() => setStarted(true), START_DELAY_MS);
        });
        return () => {
            task.cancel();
            if (timer) clearTimeout(timer);
        };
    }, []);
    useEffect(() => {
        frame.setActive(started && focused);
        return () => frame.setActive(false);
    }, [frame, started, focused]);
    return <ClockContext.Provider value={clock}>{children}</ClockContext.Provider>;
}

/** Scroll position of the page in design units, plus the visible height (also design units). */
export const ViewportContext = createContext<{ y: SharedValue<number>; height: number } | null>(null);

// Keep animating a little beyond the screen edge so layers are already moving when they scroll in.
const VISIBLE_MARGIN = 200;

/**
 * Hands its subtree a copy of the page clock that only advances while the section
 * (`top`..`bottom`, page design units) is on or near screen. Off-screen sections stop
 * recomputing their animated styles, which is what keeps scrolling smooth.
 */
export function SectionClock({ top, bottom, children }: { top: number; bottom: number; children: React.ReactNode }) {
    const clock = useContext(ClockContext);
    const viewport = useContext(ViewportContext);
    const local = useSharedValue(0);
    // For timers / loops that don't run on the page clock (see useSectionActive in motion.ts).
    const visible = useSharedValue(true);
    useAnimatedReaction(
        () => {
            if (!clock) return -1;
            if (!viewport) return clock.value;
            const y = viewport.y.value;
            const visible = bottom > y - VISIBLE_MARGIN && top < y + viewport.height + VISIBLE_MARGIN;
            return visible ? clock.value : -1;
        },
        (t) => {
            if (t >= 0) local.value = t;
            const onScreen = t >= 0;
            if (visible.value !== onScreen) visible.value = onScreen;
        },
        [clock, viewport, top, bottom],
    );
    return (
        <SectionVisibleContext.Provider value={visible}>
            <ClockContext.Provider value={local}>{children}</ClockContext.Provider>
        </SectionVisibleContext.Provider>
    );
}

const FROZEN_AT_START = makeMutable(0);

/** Renders its subtree as it looks at t=0 (used for the carousel's looping copy of slide 1). */
export function FrozenClock({ children }: { children: React.ReactNode }) {
    return <ClockContext.Provider value={FROZEN_AT_START}>{children}</ClockContext.Provider>;
}

/** cubic-bezier solved to full precision (tight Newton, bisection fallback). Only used to build EASE_TABLES. */
function preciseBezier(x1: number, y1: number, x2: number, y2: number, x: number) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    let s = x;
    let solved = false;
    for (let i = 0; i < 12; i++) {
        const fx = ((ax * s + bx) * s + cx) * s - x;
        if (Math.abs(fx) < 1e-10) { solved = s >= 0 && s <= 1; break; }
        const d = (3 * ax * s + 2 * bx) * s + cx;
        if (Math.abs(d) < 1e-9) break;
        s -= fx / d;
    }
    if (!solved) {
        let lo = 0, hi = 1;
        for (let i = 0; i < 40; i++) {
            s = (lo + hi) / 2;
            if (((ax * s + bx) * s + cx) * s > x) hi = s; else lo = s;
        }
    }
    return ((ay * s + by) * s + cy) * s;
}

// Each cubic-bezier ease is solved once at load (EASE_STEPS + 1 evenly spaced samples) instead
// of on every frame for every animated layer; frames read the table and interpolate between
// neighbouring samples. Checked against every track: within 0.001pt of the exact curve
// (the per-frame solver it replaces was within 0.03pt).
const EASE_STEPS = 2048;
const EASE_TABLES: number[][] = EASES.map((e) => {
    if (e[0] !== 1) return [];
    const table: number[] = [];
    for (let i = 0; i <= EASE_STEPS; i++) table.push(preciseBezier(e[1], e[2], e[3], e[4], i / EASE_STEPS));
    return table;
});

function ease(id: number, u: number) {
    'worklet';
    const e = EASES[id];
    switch (e[0]) {
        case 1: {
            if (u <= 0) return EASE_TABLES[id][0];
            if (u >= 1) return EASE_TABLES[id][EASE_STEPS];
            const tbl = EASE_TABLES[id];
            const f = u * EASE_STEPS;
            const i = Math.floor(f);
            return tbl[i] + (tbl[i + 1] - tbl[i]) * (f - i);
        }
        case 2: { // CSS linear(): evenly spaced samples
            const n = e.length - 1;
            const f = u * (n - 1);
            const i = Math.min(Math.floor(f), n - 2);
            return e[1 + i] + (e[2 + i] - e[1 + i]) * (f - i);
        }
        case 3: return u < 1 ? 0 : 1;
        default: return u;
    }
}

/** CSS keyframe semantics: the timing function on a keyframe shapes the segment that starts there. */
export function sampleTrack(track: Track, t: number) {
    'worklet';
    const times = track[0], values = track[1], eases = track[2];
    const last = times.length - 1;
    if (t <= times[0]) return values[0];
    if (t >= times[last]) return values[last];
    // Binary search for the last keyframe at or before t (same result as a scan from the start).
    let lo = 0, hi = last;
    while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (times[mid] <= t) lo = mid; else hi = mid;
    }
    const k = lo;
    const span = times[k + 1] - times[k];
    const u = span > 0 ? (t - times[k]) / span : 1;
    return values[k] + (values[k + 1] - values[k]) * ease(eases[k], u);
}

function useMotionStyle(id: string) {
    const clock = useContext(ClockContext);
    const m = MOTION[id];
    if (__DEV__ && !m) console.warn(`No Figma motion for ${id}`);
    const p = m ? m.p : {};
    return useAnimatedStyle(() => {
        const t = clock ? clock.value : 0;
        const out: Record<string, any> = {};
        const transform: any[] = [];
        if (p.tx) transform.push({ translateX: sampleTrack(p.tx, t) });
        if (p.ty) transform.push({ translateY: sampleTrack(p.ty, t) });
        if (p.r) transform.push({ rotate: `${sampleTrack(p.r, t)}rad` });
        if (p.sx) transform.push({ scaleX: sampleTrack(p.sx, t) });
        if (p.sy) transform.push({ scaleY: sampleTrack(p.sy, t) });
        if (transform.length) out.transform = transform;
        if (p.op) out.opacity = sampleTrack(p.op, t);
        if (p.w) out.width = sampleTrack(p.w, t);
        if (p.h) out.height = sampleTrack(p.h, t);
        return out;
    }, [clock]);
}

function originOf(id: string) {
    const m = MOTION[id];
    return m && m.o ? `${m.o[0]}% ${m.o[1]}%` : '0% 0%';
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type MotionViewProps = ViewProps & { id: string; onPress?: () => void };

/** A View driven by the Figma keyframes of layer `id`. */
export function MotionView({ id, style, onPress, ...rest }: MotionViewProps) {
    const anim = useMotionStyle(id);
    const base = [style, { transformOrigin: originOf(id) }, anim];
    if (onPress) return <AnimatedPressable onPress={onPress} {...(rest as any)} style={base} />;
    return <Animated.View {...rest} style={base} />;
}

/**
 * Vertical track of per-role layers (e.g. the four hero headlines, `step` apart):
 * glides to the selected role with the same 0.5s ease-out as the role tabs.
 */
export function RoleTrack({ index, step, style, children }: ViewProps & { index: number; step: number }) {
    const y = useSharedValue(-index * step);
    useEffect(() => {
        y.value = withTiming(-index * step, { duration: 500, easing: Easing.bezier(0, 0, 0.58, 1) });
    }, [index, step, y]);
    const anim = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
    return <Animated.View style={[style, anim]}>{children}</Animated.View>;
}

/**
 * Stroke "draw-on" (Figma path trim end, track `pe` 0..1) played as a left-to-right
 * reveal of a `width`-wide stroke image: the clip grows from 0 to the full width.
 */
export function MotionReveal({ id, width, style, children }: ViewProps & { id: string; width: number }) {
    const clock = useContext(ClockContext);
    const track = MOTION[id]?.p.pe;
    const anim = useAnimatedStyle(() => {
        const t = clock ? clock.value : 0;
        return { width: track ? Math.max(0, Math.min(1, sampleTrack(track, t))) * width : width };
    }, [clock, width]);
    return <Animated.View style={[style, { overflow: 'hidden' }, anim]}>{children}</Animated.View>;
}

/** One keyframed property of layer `id` as a shared value (for animated SVG props etc.). */
export function useTrackValue(id: string, key: 'tx' | 'ty' | 'r' | 'sx' | 'sy' | 'op' | 'w' | 'h' | 'pe', fallback = 1) {
    const clock = useContext(ClockContext);
    const track = MOTION[id]?.p[key];
    return useDerivedValue(() => (track ? sampleTrack(track, clock ? clock.value : 0) : fallback), [clock]);
}

/** Text driven by the Figma keyframes of layer `id`. */
export function MotionText({ id, style, ...rest }: TextProps & { id: string }) {
    const anim = useMotionStyle(id);
    return <Animated.Text allowFontScaling={false} {...rest} style={[style, { transformOrigin: originOf(id) }, anim]} />;
}

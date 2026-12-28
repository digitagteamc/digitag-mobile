import { useEffect, useRef } from 'react';
import type { LayoutChangeEvent, ScrollView } from 'react-native';

/**
 * Scrolls a form to one field, for links like the profile checklist's
 * "Add your hourly rate" that open the form at that field instead of its top.
 *
 * Put `anchor('rate')` (or several keys, `anchor('instagram', 'youtube')`) on a direct child of the ScrollView's content (a field
 * or its wrapper View); the form scrolls there once `ready` (prefilled) is true.
 */
export function useFocusField(focus: string | undefined, ready: boolean, step: number) {
    const scrollRef = useRef<ScrollView>(null);
    const y = useRef<number | null>(null);
    const done = useRef(false);

    useEffect(() => {
        if (!focus || !ready || done.current) return;
        // Let the prefilled values lay out first, so the position is final.
        const t = setTimeout(() => {
            if (y.current == null) return;
            done.current = true;
            scrollRef.current?.scrollTo({ y: Math.max(0, y.current - 24), animated: true });
        }, 450);
        return () => clearTimeout(t);
    }, [focus, ready, step]);

    const anchor = (...keys: string[]) =>
        focus && keys.includes(focus) ? { onLayout: (e: LayoutChangeEvent) => { y.current = e.nativeEvent.layout.y; } } : {};

    return { scrollRef, anchor };
}

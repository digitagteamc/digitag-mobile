// Page-by-page list loading shared by every list screen: first page on load,
// next page when the list nears its end, pull-to-refresh back to page 1.
// Stale responses (a refresh that lands after a newer one) are dropped, and
// rows already on screen are not duplicated when pages shift underneath.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

export type PageResult<T> = { items: T[]; hasMore: boolean } | null;

export const PAGE_SIZE = 20;

/** Turns a service result ({ success, data, meta }) into a PageResult. */
export function toPage<T>(res: any): PageResult<T> {
    if (!res || res.success === false) return null;
    const items: T[] = Array.isArray(res.data) ? res.data : [];
    const meta = res.meta;
    const hasMore = meta && typeof meta.hasNextPage === 'boolean' ? meta.hasNextPage : items.length >= PAGE_SIZE;
    return { items, hasMore };
}

export function usePagedList<T>(
    fetchPage: (page: number) => Promise<PageResult<T>>,
    opts: { enabled?: boolean; keyOf?: (item: T) => string | undefined } = {},
) {
    const { enabled = true } = opts;
    const keyOf = opts.keyOf ?? ((it: any) => it?.id);
    const [items, setItems] = useState<T[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(false);
    const [error, setError] = useState(false);
    const pageRef = useRef(1);
    const genRef = useRef(0);
    const busyMore = useRef(false);
    const fetchRef = useRef(fetchPage);
    fetchRef.current = fetchPage;
    const keyRef = useRef(keyOf);
    keyRef.current = keyOf;

    const load = useCallback(async (mode: 'initial' | 'refresh' | 'silent' = 'initial') => {
        const gen = ++genRef.current;
        if (mode === 'initial') setLoading(true);
        if (mode === 'refresh') setRefreshing(true);
        try {
            const res = await fetchRef.current(1);
            if (gen !== genRef.current) return;
            if (res) {
                setItems(res.items);
                setHasMore(res.hasMore);
                pageRef.current = 1;
                setError(false);
            } else {
                setError(true);
            }
        } catch {
            if (gen === genRef.current) setError(true);
        } finally {
            if (gen === genRef.current) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, []);

    const loadMore = useCallback(async () => {
        if (busyMore.current || !hasMore || loading) return;
        busyMore.current = true;
        setLoadingMore(true);
        const gen = genRef.current;
        const next = pageRef.current + 1;
        try {
            const res = await fetchRef.current(next);
            if (gen !== genRef.current || !res) return;
            pageRef.current = next;
            setItems((prev) => {
                const seen = new Set(prev.map((p) => keyRef.current(p)).filter(Boolean));
                const fresh = res.items.filter((it) => { const k = keyRef.current(it); return !k || !seen.has(k); });
                // A page with nothing new means the server ignored paging (an
                // older backend returns the whole list every time): stop here.
                setHasMore(res.hasMore && fresh.length > 0);
                return fresh.length ? [...prev, ...fresh] : prev;
            });
        } catch {
            // keep what we have; the next scroll retries
        } finally {
            busyMore.current = false;
            setLoadingMore(false);
        }
    }, [hasMore, loading]);

    useEffect(() => {
        if (!enabled) { setLoading(false); return; }
        load('initial');
    }, [enabled, load]);

    return {
        items,
        setItems,
        loading,
        refreshing,
        loadingMore,
        hasMore,
        error,
        /** Back to page 1 with the pull-to-refresh spinner. */
        refresh: () => load('refresh'),
        /** Back to page 1 without any spinner (focus refetch, after an edit). */
        reload: () => load('silent'),
        loadMore,
    };
}

/** For ScrollView-based screens: call from onScroll to load the next page near the bottom. */
export function nearBottom(e: NativeSyntheticEvent<NativeScrollEvent>, threshold = 400) {
    const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
    return layoutMeasurement.height + contentOffset.y >= contentSize.height - threshold;
}

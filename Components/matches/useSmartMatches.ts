import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { dismissMatch, getMatches, inviteToCampaign, type MatchItem } from '../../services/userService';
import type { MatchAction } from './MatchCard';

/**
 * Smart Match list + its actions, shared by the home strip and the full
 * screen. Refetches whenever the screen comes back into focus (applying,
 * inviting or dismissing elsewhere changes the list).
 */
export function useSmartMatches(token: string | null | undefined, limit: number, enabled = true) {
    const router = useRouter();
    const [items, setItems] = useState<MatchItem[]>([]);
    const [hasCampaigns, setHasCampaigns] = useState<boolean | null>(null);
    const [loaded, setLoaded] = useState(false);
    const [states, setStates] = useState<Record<string, 'busy' | 'invited'>>({});
    const reqId = useRef(0);

    const load = useCallback(async () => {
        if (!token || !enabled) return;
        const id = ++reqId.current;
        const res = await getMatches(token, limit);
        if (id !== reqId.current) return;
        if (res.success && res.data) {
            setItems(res.data.items || []);
            setHasCampaigns(res.data.hasCampaigns ?? null);
        }
        setLoaded(true);
    }, [token, limit, enabled]);

    useFocusEffect(
        useCallback(() => {
            load();
        }, [load]),
    );

    const onAction = useCallback(
        async (item: MatchItem, action: MatchAction) => {
            if (!token) return;
            if (action === 'dismiss') {
                setItems((prev) => prev.filter((i) => i.id !== item.id));
                dismissMatch(token, item.kind, item.id).catch(() => {});
                return;
            }
            if (action === 'invite' && item.forCampaign && item.person) {
                setStates((s) => ({ ...s, [item.id]: 'busy' }));
                const res = await inviteToCampaign(token, item.forCampaign.id, item.person.id);
                if (res.success) {
                    setStates((s) => ({ ...s, [item.id]: 'invited' }));
                } else {
                    setStates(({ [item.id]: _drop, ...rest }) => rest);
                    Alert.alert('Could not invite', res.error || 'Please try again.');
                }
                return;
            }
            // open
            if (item.kind === 'CAMPAIGN' && item.campaign) {
                router.push({ pathname: '/apply-collab', params: { id: item.campaign.id } } as any);
            } else if (item.person) {
                router.push({ pathname: '/creator-details', params: { userId: item.person.id } } as any);
            }
        },
        [token, router],
    );

    return { items, hasCampaigns, loaded, states, onAction, reload: load };
}

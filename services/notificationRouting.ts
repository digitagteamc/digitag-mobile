import type { useRouter } from 'expo-router';
import { clearIncomingCallNotification } from './callNotification';
import { backOrHome } from './homeNavigation';
import { completeProfilePath, isCompanyRole } from './roles';

/**
 * Single source of truth for "a notification with this data was tapped —
 * where does the app go?". Used by _layout.tsx for warm-state taps and by
 * the intro screen (app/index.tsx) for cold-start taps, so killed-app opens
 * land on the same screens as backgrounded ones.
 */
export function routeNotificationData(router: ReturnType<typeof useRouter>, data: Record<string, string> | undefined, currentPath?: string, userRole?: string | null) {
    if (!data?.type) return;
    switch (data.type) {
        case 'INCOMING_CALL':
            router.push({
                pathname: '/call',
                params: { mode: 'incoming', callId: data.callId, remoteName: data.callerName },
            } as any);
            break;
        case 'CALL_ENDED':
        case 'CALL_DECLINED':
            if (data.callId) clearIncomingCallNotification(data.callId);
            // Only dismiss a screen when the user is actually on the ringing call
            // screen — otherwise this push would yank them back from whatever
            // screen they're using (e.g. mid-chat) when a missed call ends.
            if (currentPath === '/call') {
                try {
                    backOrHome(router);
                } catch { }
            }
            break;
        case 'NEW_MESSAGE':
        case 'MESSAGE_REACTION':
            if (data.conversationId) {
                router.push({ pathname: '/chat/[id]', params: { id: data.conversationId } } as any);
            }
            break;
        case 'COLLAB_REQUEST':
            // Brand / Agency: a response to one of their campaigns → that campaign's responses.
            if (isCompanyRole(userRole?.toUpperCase())) {
                router.push((data.postId
                    ? { pathname: '/requirement-responses', params: { requirementId: data.postId } }
                    : '/brands/campaign') as any);
                break;
            }
            // A new request that landed in MY incoming list.
            router.push('/notifications' as any);
            break;
        case 'COLLAB_ACCEPTED':
        case 'COLLAB_COMPLETED':
        case 'COLLAB_CONTENT_SENT':
        case 'COLLAB_REMINDER':
            // This push goes to the person who SENT the request — /notifications only
            // shows requests sent TO me, which would be empty/irrelevant here. My Collabs
            // shows the status of requests I sent (and completed ones), so that's the
            // useful destination.
            router.push('/my-collabs' as any);
            break;
        case 'COLLAB_RESULTS':
            // "Your collab results are ready" (7-day Instagram numbers).
            router.push('/my-collabs' as any);
            break;
        case 'NEW_GIG':
        case 'GIG_APPLICATION':
            // A new gig for a freelancer, or a new applicant on a creator's gig.
            router.push((data.postId ? { pathname: '/gig-detail', params: { id: data.postId } } : '/gigs') as any);
            break;
        case 'SMART_MATCH':
            // Daily "new matches for you" push.
            router.push('/matches' as any);
            break;
        case 'NEW_CREATORS_DIGEST':
            // Weekly "new verified creators" alert for Brands / Agencies.
            router.push('/All-creators' as any);
            break;
        case 'COLLAB_DECLINED':
            // Declined collabs live under My Collabs' Rejected tab — land there directly.
            router.push({ pathname: '/my-collabs', params: { tab: 'rejected' } } as any);
            break;
        case 'NEW_POST':
            if (data.postId) {
                router.push({ pathname: '/post-detail', params: { postId: data.postId } } as any);
            } else {
                router.push('/(tabs)/explore' as any);
            }
            break;
        case 'NEW_BRAND_POST':
            // "New campaign for you" — open the campaign so they can apply.
            if (data.postId) router.push({ pathname: '/apply-collab', params: { id: data.postId } } as any);
            else router.push('/brand-posts' as any);
            break;
        case 'CAMPAIGN_INVITE':
            // A Brand/Agency invited me (or: the invite closes tomorrow) — open the campaign.
            if (data.postId) router.push({ pathname: '/apply-collab', params: { id: data.postId } } as any);
            else router.push('/brand-posts' as any);
            break;
        case 'CAMPAIGN_DIGEST':
            // Daily "N new responses": one campaign → its responses, several → Campaign tab.
            if (data.postId) router.push({ pathname: '/requirement-responses', params: { requirementId: data.postId } } as any);
            else router.push('/brands/campaign' as any);
            break;
        case 'AD_REQUEST_UPDATE':
            // A TV / YouTube channel moved or replied on my ad request — open that request.
            router.push({ pathname: '/my-ad-requests', params: data.adRequestId ? { requestId: data.adRequestId } : {} } as any);
            break;
        case 'CELEBRITY_REQUEST_UPDATE':
            // TeamC moved my celebrity request (contacted / accepted / declined). There's no
            // single-celebrity endpoint to load a profile from an id, so open the list.
            router.push('/celebrities' as any);
            break;
        case 'CAMPAIGN_CLOSED':
            // My campaign hit its deadline or filled every slot.
            router.push('/brands/campaign' as any);
            break;
        case 'NEW_REVIEW':
            // Someone rated our completed collab — My Collabs lets me rate them back.
            router.push('/my-collabs' as any);
            break;
        case 'NEW_FOLLOWER':
            if (data.followerId) {
                router.push({ pathname: '/creator-details', params: { userId: data.followerId } } as any);
            }
            break;
        case 'ANNOUNCEMENT':
            // Admin Broadcast messages can carry an optional destination so a tap
            // actually goes somewhere useful instead of just opening the app.
            switch (data.action) {
                case 'EXPLORE':
                    router.push('/(tabs)/explore' as any);
                    break;
                case 'SEARCH':
                    router.push('/searchbar' as any);
                    break;
                case 'COMPLETE_PROFILE':
                    router.push(completeProfilePath(userRole?.toUpperCase()) as any);
                    break;
                case 'PRIVACY_SETTINGS':
                    router.push('/privacysettings' as any);
                    break;
                case 'POST':
                    if (data.postId) {
                        router.push({ pathname: '/post-detail', params: { postId: data.postId } } as any);
                    }
                    break;
                case 'USER_PROFILE':
                    // Role-agnostic despite the file name — already the shared
                    // destination for NEW_FOLLOWER above.
                    if (data.profileUserId) {
                        router.push({ pathname: '/creator-details', params: { userId: data.profileUserId } } as any);
                    }
                    break;
                default:
                    break; // 'NONE' or unset — no destination, matches prior behavior
            }
            break;
        default:
            break;
    }
}

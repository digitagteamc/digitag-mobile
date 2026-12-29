import type { ChecklistItem } from '../Components/ProfileChecklist';

/**
 * The one list of profile-completion tasks for Creators and Freelancers. The Profile
 * tab's checklist and the Home "Get discovered by brands" card both score from here,
 * so they always show the same percent and the same next step. Only things brands
 * look at count; optional extras (YouTube, other socials) don't.
 */
export type ChecklistSource = {
    profilePicture?: string | null;
    bio?: string | null;
    instagramVerified: boolean;
    /** Creator: any rate on the rate card. Freelancer: hourly rate. */
    hasRate: boolean;
    skills?: string[] | null;
    portfolioUrl?: string | null;
};

export function profileChecklist(p: ChecklistSource, isFreelancer: boolean): ChecklistItem[] {
    return [
        { key: 'photo', label: 'Add a profile photo', hint: 'Profiles with a photo get far more messages.', done: !!p.profilePicture },
        { key: 'bio', label: 'Write a short bio', hint: 'Tell brands what you do in two lines.', done: (p.bio || '').trim().length >= 20 },
        { key: 'instagram', label: 'Verify your Instagram', hint: 'Shows your real followers and engagement on your card.', done: p.instagramVerified },
        isFreelancer
            ? { key: 'rate', label: 'Add your hourly rate', hint: 'Brands see your price and can filter by it.', done: p.hasRate }
            : { key: 'rate', label: 'Add your rate card', hint: 'Brands see "From ₹X" on your card and can filter by price.', done: p.hasRate },
        ...(isFreelancer ? [{ key: 'skills', label: 'Add your skills', hint: 'Helps brands find you in search.', done: (p.skills?.length ?? 0) > 0 }] : []),
        { key: 'portfolio', label: 'Add a portfolio link', hint: isFreelancer ? 'Show your past work.' : 'Show your best past work.', done: !!p.portfolioUrl },
    ];
}

/** A Creator's rate card has at least one price on it. */
export const hasRateCard = (p: any) => [p?.rateReel, p?.rateStory, p?.ratePost, p?.rateYoutubeVideo].some((r) => Number(r) > 0);

export function checklistPercent(items: ChecklistItem[]) {
    return items.length ? Math.round((items.filter((i) => i.done).length / items.length) * 100) : 0;
}

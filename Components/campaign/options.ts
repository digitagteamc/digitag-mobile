/** Shared by Create Campaign and Edit Campaign. */

export const DEADLINE_OPTIONS = [
    { days: 3, label: '3 days' },
    { days: 7, label: '1 week' },
    { days: 14, label: '2 weeks' },
    { days: 30, label: '30 days' },
    { days: 0, label: 'No deadline' },
];

export const BUDGET_RANGES = [
    '₹10,000 - ₹25,000',
    '₹25,000 - ₹50,000',
    '₹50,000 - ₹1,00,000',
    '₹1,00,000 - ₹2,50,000',
    '₹2,50,000 - ₹5,00,000',
    '₹5,00,000+',
];

export const CREATOR_COUNTS = [
    '1 - 5 creators',
    '5 - 10 creators',
    '10 - 20 creators',
    '20 - 50 creators',
    '50+ creators',
];

/**
 * What a campaign asks for, grouped for the picker. Stored on the campaign as
 * "A + B + C" (backend string, max 500 chars), so labels must not contain "+".
 */
export const DELIVERABLE_GROUPS: { title: string; items: string[] }[] = [
    { title: 'Instagram', items: ['Story', 'Collab Reel', 'Non-Collab Reel', 'Feed Post', 'Carousel', 'Instagram Live', 'Link in Bio'] },
    { title: 'YouTube', items: ['YouTube Video', 'YouTube Short', 'Dedicated Video', 'Integration (60s)'] },
    { title: 'Content', items: ['UGC Video', 'Product Photos', 'Unboxing', 'Product Review', 'Testimonial', 'Usage Rights'] },
    { title: 'Freelance work', items: ['Photoshoot', 'Video Shoot', 'Video Editing', 'Graphic Design', 'Script Writing', 'Event Appearance'] },
];

export const ALL_DELIVERABLES = DELIVERABLE_GROUPS.flatMap((g) => g.items);

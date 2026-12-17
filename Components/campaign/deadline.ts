/**
 * "Closes today" / "Closes in 3 days" for a campaign's applyBy time.
 * Returns null when there's no deadline or it has already passed.
 */
export function closesIn(applyBy?: string | null): { label: string; urgent: boolean } | null {
    if (!applyBy) return null;
    const ms = new Date(applyBy).getTime() - Date.now();
    if (!Number.isFinite(ms) || ms <= 0) return null;
    const hours = ms / 3600000;
    if (hours < 24) return { label: hours < 1 ? 'Closes within the hour' : `Closes in ${Math.ceil(hours)}h`, urgent: true };
    const days = Math.ceil(hours / 24);
    return { label: `Closes in ${days} ${days === 1 ? 'day' : 'days'}`, urgent: days <= 2 };
}

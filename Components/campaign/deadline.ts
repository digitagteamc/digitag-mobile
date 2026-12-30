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
    // Calendar days, as the brand picked them ("2 weeks" = closes 13 Jan = 14 days): the close
    // time is the end of that day, so rounding hours up said one day too many.
    const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const days = Math.max(1, Math.round((startOf(new Date(applyBy)) - startOf(new Date())) / 86400000));
    return { label: `Closes in ${days} ${days === 1 ? 'day' : 'days'}`, urgent: days <= 2 };
}

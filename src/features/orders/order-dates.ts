const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Dec" and "2" for the date chip beside an order. */
export function orderDayParts(
  iso: string | null | undefined,
): { month: string; day: string } | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return { month: MONTHS[date.getMonth()], day: String(date.getDate()) };
}

/** "9:45" and "PM", for the timeline where they sit on two lines. */
export function orderClockParts(
  iso: string | null | undefined,
): { time: string; meridiem: 'AM' | 'PM' } | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return { time: `${hours % 12 || 12}:${minutes}`, meridiem: hours < 12 ? 'AM' : 'PM' };
}

/** "9:45 PM". */
export function orderClock(iso: string | null | undefined): string | null {
  const parts = orderClockParts(iso);
  return parts ? `${parts.time} ${parts.meridiem}` : null;
}

/** "2 Dec, 9:45 PM". */
export function orderDateTime(iso: string | null | undefined): string | null {
  const day = orderDayParts(iso);
  const clock = orderClock(iso);
  return day && clock ? `${day.day} ${day.month}, ${clock}` : null;
}

/**
 * "Today", "Yesterday", "2 Dec", or "2 Dec 2025" outside this year: a day heading in the list.
 * `now` is passed in (from `useNow`) so rendering stays pure and "Today" rolls over at midnight.
 */
export function orderDayLabel(iso: string | null | undefined, now: number): string {
  if (!iso) return 'Earlier';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Earlier';
  const today = new Date(now);
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOf(today) - startOf(date)) / 86_400_000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  const base = `${date.getDate()} ${MONTHS[date.getMonth()]}`;
  return date.getFullYear() === today.getFullYear() ? base : `${base} ${date.getFullYear()}`;
}

export function formatDateTime(timestamp: number): string {
  return new Date(timestamp).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatOrderTime(timestamp: number): string {
  const date = new Date(timestamp);
  const time = date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const dayMs = 24 * 60 * 60 * 1000;
  if (timestamp >= startOfToday.getTime()) return `Today, ${time}`;
  if (timestamp >= startOfToday.getTime() - dayMs) return `Yesterday, ${time}`;
  return formatDateTime(timestamp);
}

export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export function formatFare(amount: number): string {
  return `₹${Number.isInteger(amount) ? amount : amount.toFixed(2)}`;
}

/** Matches driver-app road distance display: "2.4 km" / "850 m". */
export function formatDistance(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}

/** Formats actual road distance (with billable fallback) using a localized km formatter. */
export function formatRoadDistance(
  roadKm: number | null,
  fallbackBillableKm: number | null,
  formatKm: (km: string | number) => string,
): string | null {
  if (roadKm !== null) {
    return roadKm < 1 ? `${Math.round(roadKm * 1000)} m` : formatKm(roadKm.toFixed(1));
  }
  return fallbackBillableKm !== null ? formatKm(fallbackBillableKm) : null;
}

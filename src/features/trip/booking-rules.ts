export interface LoadingAllowance {
  freeMinutes: number;
  ratePerMinute: number;
}

/** Nov 21 client table: free loading/unloading minutes and post-free per-minute rate per vehicle. */
const VEHICLE_LOADING_ALLOWANCE: readonly { match: RegExp; allowance: LoadingAllowance }[] = [
  { match: /19\s*ft/i, allowance: { freeMinutes: 300, ratePerMinute: 8 } },
  { match: /17\s*ft/i, allowance: { freeMinutes: 270, ratePerMinute: 8 } },
  { match: /14\s*ft/i, allowance: { freeMinutes: 200, ratePerMinute: 7 } },
  { match: /407/i, allowance: { freeMinutes: 150, ratePerMinute: 7 } },
  { match: /9\s*ft/i, allowance: { freeMinutes: 130, ratePerMinute: 6 } },
  { match: /8\s*ft|pickup/i, allowance: { freeMinutes: 75, ratePerMinute: 4 } },
  { match: /ace/i, allowance: { freeMinutes: 70, ratePerMinute: 3.5 } },
  { match: /mini[\s_-]*3w/i, allowance: { freeMinutes: 20, ratePerMinute: 3 } },
  { match: /3[\s_-]*w|three/i, allowance: { freeMinutes: 40, ratePerMinute: 3 } },
  { match: /scoot|2[\s_-]*w|two|bike/i, allowance: { freeMinutes: 25, ratePerMinute: 2 } },
];

export function getVehicleLoadingAllowance(
  code?: string | null,
  name?: string | null,
): LoadingAllowance | null {
  const haystack = `${code ?? ''} ${name ?? ''}`.trim();
  if (!haystack) return null;
  return VEHICLE_LOADING_ALLOWANCE.find((entry) => entry.match.test(haystack))?.allowance ?? null;
}

export function formatLoadingAllowanceBanner(allowance: LoadingAllowance): string {
  const rate = Number.isInteger(allowance.ratePerMinute)
    ? String(allowance.ratePerMinute)
    : allowance.ratePerMinute.toFixed(1);
  return `Free ${allowance.freeMinutes} mins of loading-unloading time included · ₹${rate}/min after.`;
}

export const DEFAULT_BOOKING_RULES: readonly string[] = [
  'Fare includes free time for loading and unloading; extra time is charged per minute.',
  'Fare may change if the route or location changes.',
  'Parking charges are to be paid by the customer.',
  'Fare includes toll and permit charges, if any.',
  "We don't allow overloading.",
];

export const DEFAULT_RESTRICTED_ITEMS: readonly string[] = [
  'Explosives and fireworks',
  'Flammable liquids and compressed gas cylinders',
  'Firearms, ammunition and weapons',
  'Illegal drugs and banned substances',
  'Alcohol',
  'Live animals',
  'Cash, jewellery and other high-value valuables',
];

export function pickNotice(
  fromServer: readonly string[] | undefined,
  fallback: readonly string[],
): readonly string[] {
  return fromServer && fromServer.length > 0 ? fromServer : fallback;
}

export function buildVehicleBookingRules(
  serverRules: readonly string[] | undefined,
  fallbackRules: readonly string[],
  allowance: LoadingAllowance | null,
): readonly string[] {
  const base = pickNotice(serverRules, fallbackRules);
  if (!allowance || serverRules?.some((rule) => /min/i.test(rule))) return base;
  const rate = Number.isInteger(allowance.ratePerMinute)
    ? String(allowance.ratePerMinute)
    : allowance.ratePerMinute.toFixed(1);
  const specific = `Fare includes ${allowance.freeMinutes} mins free loading and unloading time; ₹${rate}/min charged thereafter.`;
  return [specific, ...base.slice(1)];
}

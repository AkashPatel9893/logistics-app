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

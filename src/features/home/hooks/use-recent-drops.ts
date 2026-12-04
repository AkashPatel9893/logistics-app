import { useRecentDrops as useTripRecentDrops } from '@/features/trip';

const RECENT_DROPS_SHOWN = 2;

export function useRecentDrops() {
  const recentDrops = useTripRecentDrops(RECENT_DROPS_SHOWN);
  return { recentDrops };
}

import { useEffect, useRef, useState } from 'react';

import type { GeoPoint } from '@/types/api-models';
import type { LiveSocketEta } from '@/services/realtime/events';
import { subscribeToTrip } from '@/services/realtime/tracking-socket';

export interface LiveTripState {
  tripId: string;
  position: GeoPoint | null;
  recordedAt: string | null;
  stale: boolean;
  eta: LiveSocketEta | null;
}

export function useLiveTracking(
  tripId: string | null,
  onStatusChange?: (status: string) => void,
): LiveTripState | null {
  const [live, setLive] = useState<LiveTripState | null>(null);
  const onStatusChangeRef = useRef(onStatusChange);

  useEffect(() => {
    onStatusChangeRef.current = onStatusChange;
  }, [onStatusChange]);

  useEffect(() => {
    if (!tripId) return;
    return subscribeToTrip(tripId, (update) => {
      if (update.kind === 'position') {
        setLive((prev) => ({
          tripId,
          position: update.position,
          recordedAt: update.recordedAt,
          stale: update.stale,
          eta: prev && prev.tripId === tripId ? prev.eta : null,
        }));
      } else if (update.kind === 'eta') {
        setLive((prev) => ({
          tripId,
          position: prev && prev.tripId === tripId ? prev.position : null,
          recordedAt: prev && prev.tripId === tripId ? prev.recordedAt : null,
          stale: prev && prev.tripId === tripId ? prev.stale : true,
          eta: update.eta,
        }));
      } else {
        onStatusChangeRef.current?.(update.status);
      }
    });
  }, [tripId]);

  return live && live.tripId === tripId ? live : null;
}

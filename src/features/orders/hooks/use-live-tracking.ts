import { useEffect, useRef, useState } from 'react';

import type { GeoPoint } from '@/types/api-models';
import type { LiveSocketEta } from '@/services/realtime/events';
import { subscribeToTrip } from '@/services/realtime/tracking-socket';

export interface LiveTripState {
  tripId: string;
  position: GeoPoint | null;
  heading: number | null;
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
        setLive((prev) => {
          const sameTrip = prev && prev.tripId === tripId ? prev : null;
          return {
            tripId,
            position: update.position,
            heading: update.heading !== null ? update.heading : (sameTrip?.heading ?? null),
            recordedAt: update.recordedAt,
            stale: update.stale,
            eta: sameTrip?.eta ?? null,
          };
        });
      } else if (update.kind === 'eta') {
        setLive((prev) => {
          const sameTrip = prev && prev.tripId === tripId ? prev : null;
          return {
            tripId,
            position: sameTrip?.position ?? null,
            heading: sameTrip?.heading ?? null,
            recordedAt: sameTrip?.recordedAt ?? null,
            stale: sameTrip?.stale ?? true,
            eta: update.eta,
          };
        });
      } else {
        onStatusChangeRef.current?.(update.status);
      }
    });
  }, [tripId]);

  return live && live.tripId === tripId ? live : null;
}

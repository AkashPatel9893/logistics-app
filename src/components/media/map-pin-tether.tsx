import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { Polyline, type Region } from 'react-native-maps';

import { distanceKm } from '@/utils/geo';

export interface MapCoordinate {
  latitude: number;
  longitude: number;
}

export interface MapTether {
  from: MapCoordinate;
  to: MapCoordinate;
  color: string;
}

const TETHER_MIN_METRES = 15;
const TETHER_MAX_METRES = 20_000;

type LiveEnd = MapCoordinate | 'hidden' | null;

interface TetherHandle {
  setLive: (end: LiveEnd) => void;
}

/**
 * The line can't be redrawn in step with a fast drag (each update crosses from JS to the native
 * map, so it always trails the pin). So it hides as soon as the map starts moving and comes back,
 * at the new spot, when the map settles.
 */
export function usePinTether(enabled: boolean, onMoveStart?: () => void) {
  const tetherRef = useRef<TetherHandle>(null);
  const movingRef = useRef(false);

  const trackPan = (_region: Region) => {
    if (movingRef.current) return;
    movingRef.current = true;
    onMoveStart?.();
    if (enabled) tetherRef.current?.setLive('hidden');
  };

  const finishPan = (region: Region) => {
    movingRef.current = false;
    if (enabled) {
      tetherRef.current?.setLive({ latitude: region.latitude, longitude: region.longitude });
    }
  };

  return { tetherRef, trackPan, finishPan };
}

export const PinTether = forwardRef<TetherHandle, { tether: MapTether }>(function PinTether(
  { tether },
  ref,
) {
  const [live, setLive] = useState<LiveEnd>(null);
  useImperativeHandle(ref, () => ({ setLive }), []);

  if (live === 'hidden') return null;
  const to = live ?? tether.to;
  const metres = distanceKm(tether.from, to) * 1000;
  if (metres < TETHER_MIN_METRES || metres > TETHER_MAX_METRES) return null;

  return (
    // A straight solid line, not a dashed one (Android turns round-capped dashes into dots).
    <Polyline
      coordinates={[tether.from, to]}
      strokeColor={tether.color}
      strokeWidth={2.5}
      lineCap="round"
      lineJoin="round"
      geodesic={false}
    />
  );
});

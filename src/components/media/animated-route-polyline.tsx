import { useEffect, useMemo, useRef, useState } from 'react';
import { Polyline } from 'react-native-maps';

import { AppState } from '@/services/native/native';

import { asMapLayer, type AppMapCoordinate } from './app-map-primitives';

const CYCLE_MS = 5000;
/** About 30 updates a second: smooth for a map line, and half the bridge traffic of 60. */
const FRAME_MS = 33;
/** Skip an update when neither end of the bright stroke moved more than this. */
const MIN_STEP = 0.002;

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

function buildCumulativeDistances(coords: AppMapCoordinate[]): {
  cum: number[];
  total: number;
} {
  const cum = [0];
  let total = 0;
  for (let i = 1; i < coords.length; i += 1) {
    const dLat = coords[i].latitude - coords[i - 1].latitude;
    const dLng = coords[i].longitude - coords[i - 1].longitude;
    total += Math.hypot(dLat, dLng);
    cum.push(total);
  }
  return { cum, total };
}

function pointAtFraction(
  coords: AppMapCoordinate[],
  cum: number[],
  total: number,
  frac: number,
): { point: AppMapCoordinate; index: number } {
  if (frac <= 0) return { point: coords[0], index: 0 };
  if (frac >= 1 || total <= 0)
    return { point: coords[coords.length - 1], index: coords.length - 1 };
  const target = frac * total;
  let lo = 0;
  let hi = cum.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= target) lo = mid;
    else hi = mid;
  }
  const segLen = cum[hi] - cum[lo];
  const localT = segLen > 0 ? (target - cum[lo]) / segLen : 0;
  return {
    index: lo,
    point: {
      latitude: coords[lo].latitude + (coords[hi].latitude - coords[lo].latitude) * localT,
      longitude: coords[lo].longitude + (coords[hi].longitude - coords[lo].longitude) * localT,
    },
  };
}

function sliceRoute(
  coords: AppMapCoordinate[],
  cum: number[],
  total: number,
  startFrac: number,
  endFrac: number,
): AppMapCoordinate[] {
  if (coords.length < 2 || endFrac - startFrac <= 0.002) return [];
  const start = pointAtFraction(coords, cum, total, startFrac);
  const end = pointAtFraction(coords, cum, total, endFrac);
  const result: AppMapCoordinate[] = [start.point];
  for (let i = start.index + 1; i <= end.index; i += 1) {
    result.push(coords[i]);
  }
  result.push(end.point);
  return result;
}

function phaseWindow(progress: number): [number, number] {
  if (progress < 0.5) {
    return [0, easeInOutSine(progress / 0.5)];
  }
  if (progress < 0.64) {
    return [0, 1];
  }
  if (progress < 0.94) {
    return [easeInOutSine((progress - 0.64) / 0.3), 1];
  }
  return [1, 1];
}

export interface AnimatedRoutePolylineProps {
  coordinates: AppMapCoordinate[];
  strokeColor: string;
  trackColor?: string;
  strokeWidth?: number;
  animated?: boolean;
  /** Stop the sweep (e.g. while the screen is covered by another one); it resumes where it was. */
  paused?: boolean;
}

export const AnimatedRoutePolyline = asMapLayer(function AnimatedRoutePolyline({
  coordinates,
  strokeColor,
  trackColor = 'rgba(255, 90, 31, 0.24)',
  strokeWidth = 4,
  animated = true,
  paused = false,
}: AnimatedRoutePolylineProps) {
  const { cum, total } = useMemo(() => buildCumulativeDistances(coordinates), [coordinates]);
  const [progress, setProgress] = useState(0);
  const progressRef = useRef(0);
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => setAppActive(state === 'active'));
    return () => sub.remove();
  }, []);

  const running = animated && !paused && appActive && coordinates.length >= 2 && total > 0;

  useEffect(() => {
    if (!running) return;

    let rafId = 0;
    // Resume from where the sweep stopped instead of jumping back to the start.
    let origin = 0;
    let lastFrame = 0;
    let [lastStart, lastEnd] = phaseWindow(progressRef.current);

    const tick = (now: number) => {
      if (!origin) origin = now - progressRef.current * CYCLE_MS;
      if (now - lastFrame >= FRAME_MS) {
        lastFrame = now;
        const next = ((now - origin) % CYCLE_MS) / CYCLE_MS;
        progressRef.current = next;
        const [start, end] = phaseWindow(next);
        const wrapped = start < lastStart || end < lastEnd;
        if (
          wrapped ||
          Math.abs(start - lastStart) >= MIN_STEP ||
          Math.abs(end - lastEnd) >= MIN_STEP
        ) {
          lastStart = start;
          lastEnd = end;
          setProgress(next);
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [running]);

  if (coordinates.length < 2) return null;

  if (!animated) {
    return (
      <Polyline
        coordinates={coordinates}
        strokeColor={trackColor}
        strokeWidth={2.5}
        lineCap="round"
        lineJoin="round"
        lineDashPattern={[8, 8]}
      />
    );
  }

  const [startFrac, endFrac] = phaseWindow(progress);
  const activeCoords = sliceRoute(coordinates, cum, total, startFrac, endFrac);
  const hasActive = activeCoords.length >= 2;
  const renderedActive = hasActive ? activeCoords : [coordinates[0], coordinates[0]];

  return (
    <>
      <Polyline
        coordinates={coordinates}
        strokeColor={trackColor}
        strokeWidth={strokeWidth}
        lineCap="round"
        lineJoin="round"
        zIndex={1}
      />
      <Polyline
        coordinates={renderedActive}
        strokeColor={hasActive ? strokeColor : 'transparent'}
        strokeWidth={strokeWidth + 0.5}
        lineCap="round"
        lineJoin="round"
        zIndex={2}
      />
    </>
  );
});

import type { GeoPoint } from '@/types/api-models';

export interface RawSocketEta {
  eta_seconds: number | string;
  distance_meters: number | string;
  target_stop_sequence?: number | null;
  computed_at?: string | null;
}

export type TripSocketEvent =
  | {
      type: 'snapshot';
      trip?: { status?: string | null } | null;
      driver_location: {
        latitude: number | string;
        longitude: number | string;
        heading?: number | string | null;
        recorded_at: string;
        stale: boolean;
      } | null;
      eta?: RawSocketEta | null;
    }
  | {
      type: 'location';
      latitude: number;
      longitude: number;
      heading?: number | string | null;
      recorded_at: string;
    }
  | ({ type: 'eta' } & RawSocketEta)
  | { type: 'trip_status'; status: string }
  | { type: 'reauthenticated' }
  | { type: 'pong' }
  | { type: 'error'; code: string };

export interface LiveSocketEta {
  seconds: number;
  meters: number;
  targetStopSequence: number | null;
  computedAt: number | null;
}

export type TripLiveUpdate =
  | {
      kind: 'position';
      position: GeoPoint;
      heading: number | null;
      recordedAt: string;
      stale: boolean;
    }
  | { kind: 'eta'; eta: LiveSocketEta }
  | { kind: 'status'; status: string };

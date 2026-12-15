import { useEffect, useState } from 'react';

import { AppView } from '@/components/ui/app-view';

import { AppMapMarker, asMapLayer, type AppMapCoordinate } from './app-map-primitives';

/** How long the marker keeps redrawing after it appears (Android draws custom markers blank otherwise). */
const SETTLE_MS = 1200;

/**
 * "You are here": a blue dot with a white ring and a soft blue halo. Drawn by the app
 * instead of the map's own dot, so it looks the same on iPhone and Android.
 */
export const UserLocationMarker = asMapLayer(function UserLocationMarker({
  point,
}: {
  point: AppMapCoordinate | null;
}) {
  const [isSettling, setIsSettling] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setIsSettling(false), SETTLE_MS);
    return () => clearTimeout(timer);
  }, []);

  if (!point) return null;
  return (
    <AppMapMarker coordinate={point} anchor="center" zIndex={1} tracksViewChanges={isSettling}>
      <AppView
        collapsable={false}
        accessible={false}
        className="size-[44px] items-center justify-center"
      >
        <AppView className="absolute size-[44px] rounded-full bg-[#1D4ED8]/15" />
        <AppView className="size-[20px] rounded-full border-[3px] border-white bg-[#1D4ED8] shadow-pin" />
      </AppView>
    </AppMapMarker>
  );
});

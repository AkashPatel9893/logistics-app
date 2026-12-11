import { useEffect, useState } from 'react';

import {
  ALL_UPI_APPS,
  OTHER_UPI_APPS,
  RECOMMENDED_UPI_APPS,
  UPI_APP_URI_PREFIXES,
  type UpiAppId,
  type UpiAppOption,
} from '@/constants/payment-logos';
import { Linking } from '@/services/native/native';

async function isAppInstalled(appId: UpiAppId): Promise<boolean> {
  for (const prefix of UPI_APP_URI_PREFIXES[appId]) {
    try {
      if (await Linking.canOpenURL(prefix)) return true;
    } catch {
      // Ignore query failures (e.g. simulator or un-whitelisted scheme on older binary).
    }
  }
  return false;
}

/**
 * Checks which UPI apps are installed on this device. When installed apps are found, floats them
 * into "Recommended" so the user's own UPI apps appear first; falls back to Google Pay + PhonePe
 * on emulators or when none are detected.
 */
export function useInstalledUpiApps(): {
  recommendedApps: readonly UpiAppOption[];
  otherApps: readonly UpiAppOption[];
  installedIds: ReadonlySet<UpiAppId>;
} {
  const [installed, setInstalled] = useState<UpiAppId[]>([]);

  useEffect(() => {
    let active = true;
    void Promise.all(
      ALL_UPI_APPS.map(async (app) => ((await isAppInstalled(app.id)) ? app.id : null)),
    ).then((results) => {
      if (!active) return;
      setInstalled(results.filter((id): id is UpiAppId => id !== null));
    });
    return () => {
      active = false;
    };
  }, []);

  const installedIds = new Set<UpiAppId>(installed);
  if (installedIds.size === 0) {
    return {
      recommendedApps: RECOMMENDED_UPI_APPS,
      otherApps: OTHER_UPI_APPS,
      installedIds,
    };
  }

  return {
    recommendedApps: ALL_UPI_APPS.filter((app) => installedIds.has(app.id)),
    otherApps: ALL_UPI_APPS.filter((app) => !installedIds.has(app.id)),
    installedIds,
  };
}

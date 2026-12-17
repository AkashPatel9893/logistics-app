import { useEffect, useState } from 'react';

import {
  ALL_UPI_APPS,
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
 * Checks which UPI apps are installed on this device. Returns every UPI app, with the installed
 * ones first; keeps the default order on emulators or when none are detected.
 */
export function useInstalledUpiApps(): {
  apps: readonly UpiAppOption[];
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
  const apps = [
    ...ALL_UPI_APPS.filter((app) => installedIds.has(app.id)),
    ...ALL_UPI_APPS.filter((app) => !installedIds.has(app.id)),
  ];

  return { apps, installedIds };
}

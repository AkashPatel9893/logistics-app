import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { AnimatedView } from '@/components/layout/animated-view';
import { useAppSafeAreaInsets } from '@/components/layout/app-safe-area-view';
import { AppText } from '@/components/ui/app-text';
import { AppView } from '@/components/ui/app-view';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { queryKeys } from '@/constants/query-keys';
import { STORAGE_KEYS } from '@/constants/storage-keys';
import { useTranslation } from '@/lib/i18n';
import { appVersionApi } from '@/services/api/app-version';
import { openExternalUrl } from '@/services/native/native';
import { kvStorage } from '@/services/storage';
import { DURATION, FadeIn, FadeOut } from '@/theme/motion';

const VERSION_CHECK_STALE_MS = 60_000;

/**
 * Startup version check (`GET /api/v1/app/version-check`):
 * - `FORCE`: blocking full-screen overlay until the user updates.
 * - `SOFT`: dismissible modal banner shown at most once per `latest_version`.
 * - Non-blocking when offline or when the check fails.
 */
export function AppUpdateHost() {
  const { t, language } = useTranslation();
  const insets = useAppSafeAreaInsets();
  const lang = language === 'hi' ? 'hi' : 'en';
  const [dismissedVersion, setDismissedVersion] = useState<string | null>(
    () => kvStorage.getString(STORAGE_KEYS.DISMISSED_SOFT_UPDATE_VERSION) ?? null,
  );

  const query = useQuery({
    queryKey: queryKeys.appVersionCheck(lang),
    queryFn: ({ signal }) => appVersionApi.check(lang, signal),
    staleTime: VERSION_CHECK_STALE_MS,
    retry: false,
  });

  const data = query.data;
  if (!data || data.update === 'NONE') return null;

  const openStore = () => {
    if (!data.updateUrl) return;
    openExternalUrl(data.updateUrl, t('update.openStoreError'));
  };

  if (data.update === 'FORCE') {
    return (
      <AppView
        accessibilityViewIsModal
        className="absolute inset-0 z-50 flex-1 justify-between bg-background px-6"
        style={{ paddingTop: insets.top + 32, paddingBottom: Math.max(insets.bottom, 24) }}
      >
        <AppView className="flex-1 items-center justify-center">
          <AppView center className="mb-6 size-20 rounded-full bg-brand-soft">
            <Icon name="arrow.down" size={34} tone="brand" />
          </AppView>
          <AppText
            accessibilityRole="header"
            className="text-center text-heading-md font-bold tracking-tight text-foreground"
          >
            {t('update.forceTitle')}
          </AppText>
          <AppText className="mt-3 text-center text-paragraph-md text-muted">
            {data.message ?? t('update.forceBody')}
          </AppText>
          {data.latestVersion ? (
            <AppText className="mt-2 text-center text-label-xs font-medium text-muted">
              {t('update.latestVersionLabel', { version: data.latestVersion })}
            </AppText>
          ) : null}
        </AppView>
        {data.updateUrl ? (
          <Button label={t('update.updateNow')} variant="primary" size="lg" onPress={openStore} />
        ) : null}
      </AppView>
    );
  }

  const versionKey = data.latestVersion ?? 'soft';
  if (dismissedVersion === versionKey) return null;

  const dismissSoft = () => {
    kvStorage.setString(STORAGE_KEYS.DISMISSED_SOFT_UPDATE_VERSION, versionKey);
    setDismissedVersion(versionKey);
  };

  return (
    <AnimatedView
      entering={FadeIn.duration(DURATION.enter)}
      exiting={FadeOut.duration(DURATION.small)}
      pointerEvents="box-none"
      className="absolute inset-x-0 bottom-0 z-40 px-4"
      style={{ paddingBottom: Math.max(insets.bottom, 16) + 8 }}
    >
      <AppView className="rounded-3xl border border-border bg-surface p-4 shadow-card-elevated">
        <AppView row className="items-start gap-3">
          <AppView center className="mt-0.5 size-10 shrink-0 rounded-2xl bg-brand-soft">
            <Icon name="arrow.down" size={20} tone="brand" />
          </AppView>
          <AppView className="flex-1">
            <AppText className="text-label-md font-bold text-foreground">
              {t('update.softTitle')}
            </AppText>
            <AppText className="mt-1 text-paragraph-sm text-muted">
              {data.message ?? t('update.softBody')}
            </AppText>
          </AppView>
        </AppView>
        <AppView row className="mt-4 gap-2.5">
          <Button
            label={t('update.later')}
            variant="secondary"
            size="md"
            className="flex-1"
            onPress={dismissSoft}
          />
          {data.updateUrl ? (
            <Button
              label={t('update.updateCta')}
              variant="primary"
              size="md"
              className="flex-1"
              onPress={openStore}
            />
          ) : null}
        </AppView>
      </AppView>
    </AnimatedView>
  );
}

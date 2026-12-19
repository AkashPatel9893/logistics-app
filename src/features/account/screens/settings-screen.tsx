import { useState } from 'react';

import { AppRefreshControl, LanguageSheet } from '@/components/feedback';
import {
  AnimatedView,
  FocusAwareStatusBar,
  LargeTitle,
  LargeTitleBar,
  LargeTitleScrollView,
  useLargeTitle,
} from '@/components/layout';
import {
  AppPressable,
  AppText,
  AppView,
  Divider,
  Icon,
  IconBadge,
  RadioIndicator,
  SectionLabel,
} from '@/components/ui';
import { STORAGE_KEYS } from '@/constants/storage-keys';
import { useChangeLanguage } from '@/hooks/use-change-language';
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh';
import { getSelectedLanguage, useTranslation, type LanguageCode } from '@/lib/i18n';
import { authApi } from '@/services/api/auth';
import { haptics } from '@/services/native/haptics';
import { Alert } from '@/services/native/native';
import { goBack, useRouter } from '@/services/navigation';
import { getDevicePushToken } from '@/services/notifications/push';
import { kvStorage } from '@/services/storage';
import { logOut, useAuthStore, useThemeStore, useTripStore } from '@/store';
import { enterFromBelow } from '@/theme/motion';
import { cn } from '@/utils/cn';

import type { CustomerPreferences } from '../api/preferences-api';
import { useCustomerPreferences, useUpdateCustomerPreferences } from '../api/use-preferences-query';
import {
  DEFAULT_PREFERENCES,
  NOTIFICATION_ROWS,
  NotificationToggleRow,
  REFUND_OPTIONS,
  THEME_OPTIONS,
} from '../components/settings-parts';

export function SettingsScreen() {
  const router = useRouter();
  const { scrollY, scrollRef, onScroll } = useLargeTitle();
  const { t, language, languageOption } = useTranslation();
  const changeLanguage = useChangeLanguage();
  const selectedTheme = useThemeStore((s) => s.selectedTheme);
  const setSelectedTheme = useThemeStore((s) => s.setSelectedTheme);
  const [langSheetOpen, setLangSheetOpen] = useState(false);

  const prefsQuery = useCustomerPreferences();
  const updatePrefs = useUpdateCustomerPreferences();
  const { refreshing, refresh } = usePullToRefresh();

  const prefs: CustomerPreferences = prefsQuery.data ?? { ...DEFAULT_PREFERENCES, language };
  const controlsDisabled = prefsQuery.isLoading;

  const patchPreferences = (patch: Partial<CustomerPreferences>) => {
    updatePrefs.mutate({
      ...prefs,
      ...patch,
      // Always send the live active language so toggling notifications never reverts it.
      language: patch.language ?? getSelectedLanguage(),
    });
    if (patch.pushEnabled === false) {
      kvStorage.delete(STORAGE_KEYS.PUSH_TOKEN_REGISTERED_USER);
      void authApi.registerDevice(null).catch(() => undefined);
    } else if (patch.pushEnabled === true) {
      const uid = useAuthStore.getState().user?.id;
      void getDevicePushToken({ requestPermission: true })
        .then((token) =>
          authApi.registerDevice(token).then(() => {
            if (token && uid) kvStorage.setString(STORAGE_KEYS.PUSH_TOKEN_REGISTERED_USER, uid);
            else kvStorage.delete(STORAGE_KEYS.PUSH_TOKEN_REGISTERED_USER);
          }),
        )
        .catch(() => undefined);
    }
  };

  const handleSelectLanguage = (code: LanguageCode) => {
    changeLanguage(code);
  };

  const handleSignOutAllDevices = () => {
    Alert.alert(t('settings.signOutAllTitle'), t('settings.signOutAllBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('settings.signOutEverywhere'),
        style: 'destructive',
        onPress: () => {
          useTripStore.getState().reset();
          logOut(true);
        },
      },
    ]);
  };

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <LargeTitleBar title={t('settings.title')} scrollY={scrollY} onBack={() => goBack(router)} />

      <LargeTitleScrollView
        scrollRef={scrollRef}
        onScroll={onScroll}
        refreshControl={
          <AppRefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh(() => prefsQuery.refetch())}
          />
        }
        contentContainerClassName="px-5 pb-safe-offset-8 pt-1"
      >
        <LargeTitle title={t('settings.title')} />

        <AnimatedView entering={enterFromBelow(0)} className="mt-6">
          <SectionLabel>{t('settings.languageSection')}</SectionLabel>
          <AppPressable
            onPress={() => setLangSheetOpen(true)}
            pressScale={0.99}
            accessibilityRole="button"
            accessibilityLabel={`${t('settings.changeLanguage')}: ${languageOption.nativeName}`}
            className="mt-2.5 flex-row items-center gap-3.5 rounded-3xl border border-border/60 bg-surface p-4 shadow-card-subtle active:bg-surface-muted/60"
          >
            <IconBadge
              name="globe"
              tone="brand"
              iconSize={22}
              className="size-11 shrink-0 rounded-2xl bg-brand-soft"
            />
            <AppView className="min-w-0 flex-1">
              <AppText className="text-label-md font-bold text-foreground">
                {languageOption.nativeName}
              </AppText>
              <AppText className="mt-0.5 text-label-xs text-muted">
                {t('settings.languageDescription')}
              </AppText>
            </AppView>
            <AppView className="shrink-0 rounded-full bg-brand px-3.5 py-1.5">
              <AppText className="text-label-xs font-bold text-brand-foreground">
                {t('common.change')}
              </AppText>
            </AppView>
          </AppPressable>
        </AnimatedView>

        <AnimatedView entering={enterFromBelow(1)} className="mt-7">
          <SectionLabel>{t('settings.appearanceSection')}</SectionLabel>
          <AppView
            row
            className="mt-2.5 gap-1.5 rounded-2xl border border-border/60 bg-surface p-1.5 shadow-card-subtle"
          >
            {THEME_OPTIONS.map((opt) => {
              const active = selectedTheme === opt.value;
              return (
                <AppPressable
                  key={opt.value}
                  onPress={() => {
                    haptics.selection();
                    setSelectedTheme(opt.value);
                  }}
                  pressScale={0.98}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  accessibilityLabel={t(opt.labelKey)}
                  className={cn(
                    'min-h-10 flex-1 items-center justify-center rounded-xl px-2 py-2',
                    active ? 'bg-brand' : 'bg-transparent active:bg-surface-muted',
                  )}
                >
                  <AppText
                    numberOfLines={1}
                    className={cn(
                      'text-label-sm font-semibold',
                      active ? 'text-brand-foreground' : 'text-foreground',
                    )}
                  >
                    {t(opt.labelKey)}
                  </AppText>
                </AppPressable>
              );
            })}
          </AppView>
        </AnimatedView>

        <AnimatedView entering={enterFromBelow(2)} className="mt-7">
          <SectionLabel>{t('settings.notificationsSection')}</SectionLabel>
          {prefsQuery.isError ? (
            <AppView className="mt-2.5 rounded-2xl border border-border/60 bg-surface p-4">
              <AppText className="text-label-sm text-muted">
                {t('settings.preferencesError')}
              </AppText>
            </AppView>
          ) : (
            <AppView className="mt-2.5 overflow-hidden rounded-3xl border border-border/60 bg-surface shadow-card-subtle">
              {NOTIFICATION_ROWS.map((row, index) => (
                <NotificationToggleRow
                  key={row.key}
                  title={t(row.titleKey)}
                  subtitle={t(row.subtitleKey)}
                  checked={prefs[row.key]}
                  disabled={controlsDisabled}
                  onChange={(next) => patchPreferences({ [row.key]: next })}
                  isLast={index === NOTIFICATION_ROWS.length - 1}
                />
              ))}
            </AppView>
          )}
        </AnimatedView>

        {!prefsQuery.isError ? (
          <AnimatedView entering={enterFromBelow(3)} className="mt-7">
            <SectionLabel>{t('settings.refundsSection')}</SectionLabel>
            <AppView className="mt-2.5 overflow-hidden rounded-3xl border border-border/60 bg-surface shadow-card-subtle">
              {REFUND_OPTIONS.map((option, index) => {
                const selected = prefs.refundDestination === option.value;
                return (
                  <AppView key={option.value}>
                    <AppPressable
                      onPress={() => {
                        haptics.selection();
                        patchPreferences({ refundDestination: option.value });
                      }}
                      disabled={controlsDisabled}
                      pressScale={0.99}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected, disabled: controlsDisabled }}
                      accessibilityLabel={t(option.titleKey)}
                      className={cn(
                        'flex-row items-center gap-3 px-4 py-3.5',
                        selected ? 'bg-brand-soft/45' : 'active:bg-surface-muted/60',
                      )}
                    >
                      <AppView className="min-w-0 flex-1">
                        <AppText className="text-label-md font-semibold text-foreground">
                          {t(option.titleKey)}
                        </AppText>
                        <AppText className="mt-0.5 text-label-xs text-muted">
                          {t(option.subtitleKey)}
                        </AppText>
                      </AppView>
                      <RadioIndicator selected={selected} />
                    </AppPressable>
                    {index === 0 ? <Divider className="ml-4" /> : null}
                  </AppView>
                );
              })}
            </AppView>
          </AnimatedView>
        ) : null}

        <AnimatedView entering={enterFromBelow(4)} className="mt-7">
          <SectionLabel>{t('settings.accountSection')}</SectionLabel>
          <AppView className="mt-2.5 overflow-hidden rounded-3xl border border-border/60 bg-surface shadow-card-subtle">
            <AppPressable
              onPress={handleSignOutAllDevices}
              pressScale={0.99}
              accessibilityRole="button"
              accessibilityLabel={t('settings.signOutAll')}
              className="flex-row items-center gap-3.5 p-4 active:bg-surface-muted/60"
            >
              <IconBadge
                name="smartphone"
                tone="foreground"
                iconSize={20}
                className="size-11 shrink-0 rounded-2xl bg-surface-muted"
              />
              <AppView className="min-w-0 flex-1">
                <AppText className="text-label-md font-bold text-foreground">
                  {t('settings.signOutAll')}
                </AppText>
                <AppText className="mt-0.5 text-label-xs text-muted">
                  {t('settings.signOutAllSubtitle')}
                </AppText>
              </AppView>
              <Icon name="chevron.right" size={16} tone="icon-subtle" />
            </AppPressable>
            <Divider className="ml-[70px]" />
            <AppPressable
              onPress={() => router.push('/delete-account')}
              pressScale={0.99}
              accessibilityRole="button"
              accessibilityLabel={t('settings.deleteAccount')}
              className="flex-row items-center gap-3.5 p-4 active:bg-danger-soft/50"
            >
              <IconBadge
                name="circle-alert"
                tone="danger"
                iconSize={20}
                className="size-11 shrink-0 rounded-2xl bg-danger-soft"
              />
              <AppView className="min-w-0 flex-1">
                <AppText className="text-label-md font-bold text-danger">
                  {t('settings.deleteAccount')}
                </AppText>
                <AppText className="mt-0.5 text-label-xs text-muted">
                  {t('settings.deleteAccountSubtitle')}
                </AppText>
              </AppView>
              <Icon name="chevron.right" size={16} tone="icon-subtle" />
            </AppPressable>
          </AppView>
        </AnimatedView>
      </LargeTitleScrollView>

      <LanguageSheet
        visible={langSheetOpen}
        onClose={() => setLangSheetOpen(false)}
        onSelectLanguage={handleSelectLanguage}
      />
    </AppView>
  );
}

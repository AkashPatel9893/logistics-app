import type { ReactNode } from 'react';

import { AppScrollView } from '@/components/layout';
import { AppPressable, AppText, AppView, Button, type ButtonVariant } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { useWindowDimensions } from '@/services/native/native';

export interface LocationDetailsPanelProps {
  title: string;
  subtitle?: string;
  submitLabel: string;
  submitVariant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  onSubmit: () => void;
  onChangeLocation?: () => void;
  stop?: 'pickup' | 'drop';
  /** The sheet header already names the place: show no title or address here. */
  hideHeading?: boolean;
  bottomInset: number;
  /** Caps the scroll height (default 60% of the screen). */
  scrollMaxHeight?: number;
  children: ReactNode;
}

export function LocationDetailsPanel({
  title,
  subtitle,
  submitLabel,
  submitVariant = 'primary',
  loading = false,
  disabled = false,
  onSubmit,
  onChangeLocation,
  stop = 'drop',
  hideHeading = false,
  bottomInset,
  scrollMaxHeight,
  children,
}: LocationDetailsPanelProps) {
  const { t } = useTranslation();
  const { height } = useWindowDimensions();

  return (
    <>
      <AppScrollView
        style={{ maxHeight: scrollMaxHeight ?? height * 0.6 }}
        flex={false}
        contentContainerClassName={hideHeading ? 'p-5 pt-4' : 'p-5 pt-2'}
      >
        {hideHeading ? null : onChangeLocation ? (
          // No marker here: the sheet header above already shows it.
          <AppView className="mb-5 flex-row items-center rounded-2xl bg-surface-muted py-3 pl-4 pr-2">
            <AppView className="flex-1 pr-2">
              <AppText numberOfLines={1} className="text-label-md font-bold text-foreground">
                {title}
              </AppText>
              {subtitle ? (
                <AppText numberOfLines={1} className="mt-0.5 text-label-sm text-muted">
                  {subtitle}
                </AppText>
              ) : null}
            </AppView>
            <AppPressable
              onPress={onChangeLocation}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={`${t('common.change')} ${stop === 'pickup' ? t('home.pickup') : t('place.drop')}`}
              className="rounded-full px-3 py-2 active:bg-surface"
            >
              <AppText className="text-label-sm font-semibold text-foreground">
                {t('common.change')}
              </AppText>
            </AppPressable>
          </AppView>
        ) : (
          <>
            <AppText
              className={`text-label-lg font-bold text-foreground ${subtitle ? 'mb-1' : 'mb-4'}`}
            >
              {title}
            </AppText>
            {subtitle ? (
              <AppText numberOfLines={2} className="mb-4 text-label-sm text-muted">
                {subtitle}
              </AppText>
            ) : null}
          </>
        )}
        {children}
      </AppScrollView>
      <AppView
        className="border-t border-divider px-5 pt-3"
        style={{ paddingBottom: bottomInset + 16 }}
      >
        <Button
          label={submitLabel}
          variant={submitVariant}
          loading={loading}
          disabled={disabled}
          onPress={onSubmit}
        />
      </AppView>
    </>
  );
}

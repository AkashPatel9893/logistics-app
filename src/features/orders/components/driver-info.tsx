import { Avatar } from '@/components/media';
import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
import type { Driver } from '@/types/api-models';

export interface DriverInfoProps {
  driver:
    | (Pick<Driver, 'name' | 'rating' | 'vehicleLabel' | 'vehiclePlate'> & {
        photoUrl?: string | null;
      })
    | null;
  searching?: boolean;
  onCall?: () => void;
  onChat?: () => void;
}

export function DriverInfo({ driver, onCall, onChat, searching = false }: DriverInfoProps) {
  if (!driver) {
    return (
      <AppView row className="mt-4 items-center gap-3 rounded-2xl bg-surface-muted p-4">
        <AppView className="size-11 items-center justify-center rounded-full bg-brand-tint">
          <Icon name="person.fill" size={21} tone="brand" />
        </AppView>
        <AppView className="flex-1">
          <AppText className="text-label-md font-bold text-foreground">
            {searching ? 'We’re finding your driver' : 'Driver details unavailable'}
          </AppText>
          <AppText className="mt-1 text-label-sm text-muted">
            {searching
              ? 'We’ll show their details as soon as they accept your order.'
              : 'We’ll show their details when they’re available.'}
          </AppText>
        </AppView>
      </AppView>
    );
  }

  return (
    <AppView row className="mt-4 rounded-2xl bg-surface-muted p-3">
      <Avatar name={driver.name || 'Driver'} source={driver.photoUrl ?? undefined} size="md" />
      <AppView className="ml-3 flex-1">
        <AppView row className="gap-1.5">
          <AppText numberOfLines={1} className="shrink text-label-md font-bold text-foreground">
            {driver.name || 'Driver assigned'}
          </AppText>
          {driver.rating !== null ? (
            <>
              <Icon name="star.fill" size={12} tone="brand" />
              <AppText className="text-label-sm font-semibold text-foreground-secondary">
                {driver.rating.toFixed(1)}
              </AppText>
            </>
          ) : null}
        </AppView>
        {driver.vehicleLabel ? (
          <AppText numberOfLines={1} className="mt-0.5 text-label-xs text-muted">
            {driver.vehicleLabel}
          </AppText>
        ) : null}
        {driver.vehiclePlate ? (
          <AppView className="mt-1.5 self-start rounded-md border border-foreground/70 bg-surface px-2 py-0.5">
            <AppText
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              accessibilityLabel={`Vehicle registration ${driver.vehiclePlate}`}
              className="pl-px text-label-sm font-bold tracking-[1px] text-foreground"
            >
              {driver.vehiclePlate}
            </AppText>
          </AppView>
        ) : null}
      </AppView>
      {onChat ? (
        <AppPressable
          onPress={onChat}
          pressScale={0.92}
          accessibilityRole="button"
          accessibilityLabel="Chat with driver"
          className="ml-2 size-11 shrink-0 items-center justify-center rounded-full bg-brand-tint"
        >
          <Icon name="message.fill" size={18} tone="brand" />
        </AppPressable>
      ) : null}
      {onCall ? (
        <AppPressable
          onPress={onCall}
          pressScale={0.92}
          accessibilityRole="button"
          accessibilityLabel="Call driver"
          className="ml-2 size-11 shrink-0 items-center justify-center rounded-full bg-brand"
        >
          <Icon name="phone.fill" size={18} tone="brand-foreground" />
        </AppPressable>
      ) : null}
    </AppView>
  );
}

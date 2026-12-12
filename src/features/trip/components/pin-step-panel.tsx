import { AppText, AppView, Button, Icon } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';

export interface PinStepPanelProps {
  isPermissionDenied: boolean;
  isConfirming: boolean;
  onConfirm: () => void;
  address: { label: string; address: string } | null;
  isFindingAddress: boolean;
  bottomInset: number;
}

export function PinStepPanel({
  isPermissionDenied,
  isConfirming,
  onConfirm,
  address,
  isFindingAddress,
  bottomInset,
}: PinStepPanelProps) {
  const { t } = useTranslation();
  const title = isFindingAddress
    ? t('place.findingAddress')
    : address
      ? address.label || address.address
      : isPermissionDenied
        ? t('place.dragMapToChoose')
        : t('place.moveMapToSet');
  const subtitle = !isFindingAddress && address?.label ? address.address : '';

  return (
    <AppView className="px-4 pt-2" style={{ paddingBottom: bottomInset + 16 }}>
      <AppView
        row
        className="mb-3 min-h-12 items-center"
        accessibilityLiveRegion="polite"
        accessibilityLabel={[title, subtitle].filter(Boolean).join(', ')}
      >
        <AppView className="mr-3 size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft">
          <Icon name="mappin.circle.fill" size={18} tone="brand" />
        </AppView>
        <AppView className="flex-1">
          <AppText
            numberOfLines={1}
            className={`text-label-md font-semibold ${isFindingAddress ? 'text-muted' : 'text-foreground'}`}
          >
            {title}
          </AppText>
          {subtitle ? (
            <AppText numberOfLines={1} className="mt-0.5 text-label-sm text-muted">
              {subtitle}
            </AppText>
          ) : null}
        </AppView>
      </AppView>
      <Button
        label={isConfirming ? t('place.locatingAddress') : t('place.confirmLocation')}
        variant="primary"
        loading={isConfirming}
        onPress={onConfirm}
      />
    </AppView>
  );
}

import { AppPressable, AppText, AppView } from '@/components/ui';
import { cn } from '@/utils/cn';

export type UpiAppId = 'gpay' | 'phonepe' | 'cred' | 'paytm' | 'bhim';

const UPI_APPS: readonly { id: UpiAppId; label: string; monogram: string }[] = [
  { id: 'gpay', label: 'GPay', monogram: 'G' },
  { id: 'phonepe', label: 'PhonePe', monogram: 'पे' },
  { id: 'cred', label: 'CRED', monogram: 'C' },
  { id: 'paytm', label: 'Paytm', monogram: 'P' },
  { id: 'bhim', label: 'BHIM', monogram: 'B' },
];

export interface UpiAppStripProps {
  selectedApp: UpiAppId | null;
  onSelectApp: (app: UpiAppId) => void;
}

/** Row of popular UPI apps (GPay, PhonePe, CRED, Paytm, BHIM) under "Pay by Any UPI app". */
export function UpiAppStrip({ selectedApp, onSelectApp }: UpiAppStripProps) {
  return (
    <AppView className="pb-3.5 pt-1">
      <AppView row className="gap-2">
        {UPI_APPS.map((app) => {
          const isSelected = selectedApp === app.id;
          return (
            <AppPressable
              key={app.id}
              onPress={() => onSelectApp(app.id)}
              pressScale={0.95}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`Pay using ${app.label}`}
              className={cn(
                'flex-1 items-center rounded-2xl border py-2.5 px-1',
                isSelected
                  ? 'border-brand bg-brand-soft'
                  : 'border-border bg-background active:bg-surface-muted',
              )}
            >
              <AppView
                center
                className={cn(
                  'size-9 rounded-xl',
                  isSelected ? 'bg-brand' : 'bg-surface border border-border/70',
                )}
              >
                <AppText
                  maxFontSizeMultiplier={1.1}
                  className={cn(
                    'text-label-md font-extrabold',
                    isSelected ? 'text-brand-foreground' : 'text-brand-strong',
                  )}
                >
                  {app.monogram}
                </AppText>
              </AppView>
              <AppText
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                className={cn(
                  'mt-1.5 text-label-xs font-semibold',
                  isSelected ? 'text-brand-strong' : 'text-foreground',
                )}
              >
                {app.label}
              </AppText>
            </AppPressable>
          );
        })}
      </AppView>
      <AppText className="mt-2.5 text-label-xs text-muted">
        Opens your UPI app directly to complete payment securely.
      </AppText>
    </AppView>
  );
}

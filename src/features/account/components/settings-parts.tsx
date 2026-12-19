import { AppText, AppView, Divider, ToggleSwitch } from '@/components/ui';
import type { TranslationKey } from '@/lib/i18n';
import type { SelectedTheme } from '@/store';

import type { CustomerPreferences, RefundDestination } from '../api/preferences-api';

export const THEME_OPTIONS: readonly { value: SelectedTheme; labelKey: TranslationKey }[] = [
  { value: 'system', labelKey: 'settings.themeSystem' },
  { value: 'light', labelKey: 'settings.themeLight' },
  { value: 'dark', labelKey: 'settings.themeDark' },
];

export type BooleanPrefKey =
  'pushEnabled' | 'smsEnabled' | 'emailEnabled' | 'whatsappEnabled' | 'marketingOptIn';

export const NOTIFICATION_ROWS: readonly {
  key: BooleanPrefKey;
  titleKey: TranslationKey;
  subtitleKey: TranslationKey;
}[] = [
  { key: 'pushEnabled', titleKey: 'settings.pushTitle', subtitleKey: 'settings.pushSubtitle' },
  { key: 'smsEnabled', titleKey: 'settings.smsTitle', subtitleKey: 'settings.smsSubtitle' },
  { key: 'emailEnabled', titleKey: 'settings.emailTitle', subtitleKey: 'settings.emailSubtitle' },
  {
    key: 'whatsappEnabled',
    titleKey: 'settings.whatsappTitle',
    subtitleKey: 'settings.whatsappSubtitle',
  },
  {
    key: 'marketingOptIn',
    titleKey: 'settings.marketingTitle',
    subtitleKey: 'settings.marketingSubtitle',
  },
];

export const REFUND_OPTIONS: readonly {
  value: RefundDestination;
  titleKey: TranslationKey;
  subtitleKey: TranslationKey;
}[] = [
  {
    value: 'SOURCE',
    titleKey: 'settings.refundSourceTitle',
    subtitleKey: 'settings.refundSourceSubtitle',
  },
  {
    value: 'WALLET',
    titleKey: 'settings.refundWalletTitle',
    subtitleKey: 'settings.refundWalletSubtitle',
  },
];

export const DEFAULT_PREFERENCES: CustomerPreferences = {
  language: 'en',
  pushEnabled: true,
  smsEnabled: true,
  emailEnabled: false,
  whatsappEnabled: false,
  marketingOptIn: false,
  refundDestination: 'SOURCE',
};

export function NotificationToggleRow({
  title,
  subtitle,
  checked,
  disabled,
  onChange,
  isLast,
}: {
  title: string;
  subtitle: string;
  checked: boolean;
  disabled: boolean;
  onChange: (next: boolean) => void;
  isLast: boolean;
}) {
  return (
    <AppView>
      <AppView row className="items-center gap-3 px-4 py-3.5">
        <AppView className="min-w-0 flex-1">
          <AppText className="text-label-md font-semibold text-foreground">{title}</AppText>
          <AppText className="mt-0.5 text-label-xs text-muted">{subtitle}</AppText>
        </AppView>
        <ToggleSwitch
          checked={checked}
          disabled={disabled}
          onChange={onChange}
          accessibilityLabel={title}
        />
      </AppView>
      {!isLast ? <Divider className="ml-4" /> : null}
    </AppView>
  );
}

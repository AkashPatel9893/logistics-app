import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { cn } from '@/utils/cn';

interface TermsAgreementCheckboxProps {
  checked: boolean;
  onToggle: () => void;
  /** Opens the Terms & Conditions, whose first point is "You must be 18 years or older". */
  onOpenTerms: () => void;
  onOpenPrivacy: () => void;
  className?: string;
}

/** "☐ I agree to Ryno's Terms & Conditions and Privacy Policy", each link opening its page. */
export function TermsAgreementCheckbox({
  checked,
  onToggle,
  onOpenTerms,
  onOpenPrivacy,
  className,
}: TermsAgreementCheckboxProps) {
  const { t } = useTranslation();
  return (
    <AppView className={className}>
      <AppView row className="items-start gap-2.5">
        <AppPressable
          onPress={onToggle}
          hitSlop={10}
          accessibilityRole="checkbox"
          accessibilityState={{ checked }}
          accessibilityLabel={`${t('login.agreePrefix')}${t('login.terms')}${t('login.and')}${t('login.privacy')}${t('login.agreeSuffix')}`}
        >
          <AppView
            center
            className={cn(
              'size-5 rounded-md border-2',
              checked ? 'border-brand bg-brand' : 'border-border-strong bg-surface',
            )}
          >
            {checked ? <Icon name="checkmark" size={12} tone="brand-foreground" /> : null}
          </AppView>
        </AppPressable>
        <AppView className="flex-1">
          <AppText onPress={onToggle} className="text-paragraph-sm font-medium text-foreground">
            {t('login.agreePrefix')}
            <AppText
              onPress={onOpenTerms}
              accessibilityRole="link"
              accessibilityHint={t('login.terms')}
              className="text-paragraph-sm font-semibold text-brand underline"
            >
              {t('login.terms')}
            </AppText>
            {t('login.and')}
            <AppText
              onPress={onOpenPrivacy}
              accessibilityRole="link"
              accessibilityHint={t('login.privacy')}
              className="text-paragraph-sm font-semibold text-brand underline"
            >
              {t('login.privacy')}
            </AppText>
            {t('login.agreeSuffix')}
          </AppText>
          <AppText className="mt-1 text-label-xs text-muted">• {t('login.ageRequirement')}</AppText>
        </AppView>
      </AppView>
    </AppView>
  );
}

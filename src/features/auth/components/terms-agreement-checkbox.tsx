import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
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
  return (
    <AppView row className={cn('items-start gap-2.5', className)}>
      <AppPressable
        onPress={onToggle}
        hitSlop={10}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel="I agree to Ryno's Terms & Conditions and Privacy Policy"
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
      <AppText onPress={onToggle} className="flex-1 text-paragraph-sm font-medium text-foreground">
        I agree to Ryno&apos;s{' '}
        <AppText
          onPress={onOpenTerms}
          accessibilityRole="link"
          accessibilityHint="Opens the Terms & Conditions"
          className="text-paragraph-sm font-semibold text-brand underline"
        >
          Terms &amp; Conditions
        </AppText>{' '}
        and{' '}
        <AppText
          onPress={onOpenPrivacy}
          accessibilityRole="link"
          accessibilityHint="Opens the Privacy Policy"
          className="text-paragraph-sm font-semibold text-brand underline"
        >
          Privacy Policy
        </AppText>
      </AppText>
    </AppView>
  );
}

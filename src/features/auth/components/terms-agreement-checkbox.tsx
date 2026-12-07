import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
import { cn } from '@/utils/cn';

interface TermsAgreementCheckboxProps {
  checked: boolean;
  onToggle: () => void;
  /** Opens the Terms & Conditions, whose first point is "You must be 18 years or older". */
  onOpenTerms: () => void;
  className?: string;
}

/** "☐ I agree to Ryno's Terms & Conditions", the link opening the terms. */
export function TermsAgreementCheckbox({
  checked,
  onToggle,
  onOpenTerms,
  className,
}: TermsAgreementCheckboxProps) {
  return (
    <AppView row className={cn('items-center gap-2.5', className)}>
      <AppPressable
        onPress={onToggle}
        hitSlop={10}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel="I agree to Ryno's Terms & Conditions"
      >
        <AppView
          center
          className={cn(
            'size-5 rounded-md border-2',
            checked ? 'border-inverse bg-inverse' : 'border-border-strong bg-surface',
          )}
        >
          {checked ? <Icon name="checkmark" size={12} tone="inverse-foreground" /> : null}
        </AppView>
      </AppPressable>
      <AppText onPress={onToggle} className="flex-1 text-[14px] font-medium text-foreground">
        I agree to Ryno&apos;s{' '}
        <AppText
          onPress={onOpenTerms}
          accessibilityRole="link"
          accessibilityHint="Opens the Terms & Conditions"
          className="text-[14px] font-semibold text-brand underline"
        >
          Terms &amp; Conditions
        </AppText>
      </AppText>
    </AppView>
  );
}

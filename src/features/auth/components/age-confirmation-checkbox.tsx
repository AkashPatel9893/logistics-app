import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
import { cn } from '@/utils/cn';

interface AgeConfirmationCheckboxProps {
  checked: boolean;
  onToggle: () => void;
  className?: string;
}

export function AgeConfirmationCheckbox({
  checked,
  onToggle,
  className,
}: AgeConfirmationCheckboxProps) {
  return (
    <AppPressable
      onPress={onToggle}
      hitSlop={6}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel="I confirm I am 18 years or older"
      className={cn('flex-row items-center gap-2.5', className)}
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
      <AppText className="flex-1 text-[14px] font-medium text-foreground">
        I confirm I am 18 years or older
      </AppText>
    </AppPressable>
  );
}

import { AppSpinner } from '@/components/feedback';
import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
import { haptics } from '@/services/native/haptics';
import { cn } from '@/utils/cn';

interface AuthStepFooterProps {
  onBack?: () => void;
  backAccessibilityLabel?: string;
  nextLabel?: string;
  onNext: () => void;
  nextDisabled?: boolean;
  loading?: boolean;
  className?: string;
}

export function AuthStepFooter({
  onBack,
  backAccessibilityLabel = 'Go back',
  nextLabel = 'Next',
  onNext,
  nextDisabled = false,
  loading = false,
  className,
}: AuthStepFooterProps) {
  const isDisabled = nextDisabled || loading;

  return (
    <AppView
      row
      className={cn(
        'items-center justify-between px-6 pb-safe-offset-4 pt-3',
        !onBack && 'justify-end',
        className,
      )}
    >
      {onBack ? (
        <AppPressable
          onPress={() => {
            haptics.tap();
            onBack();
          }}
          accessibilityRole="button"
          accessibilityLabel={backAccessibilityLabel}
          pressScale={0.93}
          className="h-12 w-12 items-center justify-center rounded-full bg-surface-muted"
        >
          <Icon name="chevron-left" size={20} tone="foreground" />
        </AppPressable>
      ) : null}

      <AppPressable
        onPress={() => {
          haptics.tap();
          onNext();
        }}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityLabel={nextLabel}
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        pressScale={0.97}
        className={cn(
          'h-12 flex-row items-center justify-center gap-2 rounded-full px-6',
          isDisabled ? 'bg-surface-muted' : 'bg-inverse',
        )}
      >
        {loading ? (
          <AppSpinner tone={isDisabled ? 'foreground' : 'inverse-foreground'} />
        ) : (
          <>
            <AppText
              className={cn(
                'text-label-md font-semibold',
                isDisabled ? 'text-muted' : 'text-inverse-foreground',
              )}
            >
              {nextLabel}
            </AppText>
            <Icon name="arrow-right" size={18} tone={isDisabled ? 'muted' : 'inverse-foreground'} />
          </>
        )}
      </AppPressable>
    </AppView>
  );
}

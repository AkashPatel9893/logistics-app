import { AppPressable, AppView, Button, Icon } from '@/components/ui';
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
  const showDisabledLook = nextDisabled && !loading;

  return (
    <AppView
      row
      className={cn(
        'items-center justify-between gap-3 px-6 pb-safe-offset-4 pt-3',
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
          className="size-12 shrink-0 items-center justify-center rounded-full bg-surface-muted active:bg-border"
        >
          <AppView className="-ml-0.5">
            <Icon name="chevron-left" size={20} tone="foreground" />
          </AppView>
        </AppPressable>
      ) : null}

      <Button
        label={nextLabel}
        variant="primary"
        size="md"
        shape="pill"
        disabled={nextDisabled}
        loading={loading}
        className="shrink px-6"
        rightIcon={
          <Icon
            name="arrow-right"
            size={18}
            tone={showDisabledLook ? 'disabled-fg' : 'inverse-foreground'}
          />
        }
        onPress={() => {
          haptics.tap();
          onNext();
        }}
      />
    </AppView>
  );
}

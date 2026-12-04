import { AppPressable, AppSpinner, AppText, Icon } from '@/components/ui';

export interface LocateMeButtonProps {
  onPress: () => void;
  isLocating: boolean;
  bottomOffset: number;
  /** Show the words next to the icon, so the action is easy to spot (the pickup map). */
  labelled?: boolean;
}

export function LocateMeButton({
  onPress,
  isLocating,
  bottomOffset,
  labelled = false,
}: LocateMeButtonProps) {
  const icon = isLocating ? (
    <AppSpinner tone={labelled ? 'brand-foreground' : 'brand'} />
  ) : (
    <Icon name="scope" size={labelled ? 18 : 24} tone={labelled ? 'brand-foreground' : 'brand'} />
  );
  return (
    <AppPressable
      onPress={onPress}
      disabled={isLocating}
      accessibilityRole="button"
      accessibilityLabel="Use my current location"
      accessibilityState={{ busy: isLocating }}
      style={{ bottom: bottomOffset + 16, opacity: isLocating ? 0.7 : 1 }}
      className={
        labelled
          ? 'absolute right-4 z-[999] h-[46px] flex-row items-center gap-2 rounded-full bg-brand px-4 shadow-locate'
          : 'absolute right-4 z-[999] size-[52px] items-center justify-center rounded-full border border-border bg-surface shadow-locate'
      }
    >
      {icon}
      {labelled ? (
        <AppText className="text-[14px] font-bold text-brand-foreground">
          {isLocating ? 'Finding you…' : 'Use current location'}
        </AppText>
      ) : null}
    </AppPressable>
  );
}

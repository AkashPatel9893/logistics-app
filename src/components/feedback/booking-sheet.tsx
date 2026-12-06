import type { ReactNode } from 'react';

import { AppModalBottomSheet } from './app-bottom-sheet';
import { AppKeyboardAvoidingView } from '@/components/layout/app-keyboard-avoiding-view';
import { AppScrollView } from '@/components/layout/app-scroll-view';
import { AppPressable } from '@/components/ui/app-pressable';
import { AppText } from '@/components/ui/app-text';
import { AppView } from '@/components/ui/app-view';
import { CloseButton } from '@/components/ui/close-button';
import type { IconName } from '@/components/ui/icon';
import { IconBadge } from '@/components/ui/icon-badge';
import { cn } from '@/utils/cn';
import { useWindowDimensions } from '@/services/native/native';

const MAX_CONTENT_SHARE = 0.68;

export interface BookingSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'auto' | 'full';
}

export function BookingSheet({
  visible,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = 'auto',
}: BookingSheetProps) {
  const { height } = useWindowDimensions();

  return (
    <AppModalBottomSheet
      index={visible ? 1 : 0}
      detents={size === 'full' ? [0, '92%'] : [0, 'content']}
      onClose={onClose}
    >
      <AppKeyboardAvoidingView flex={size === 'full'} behavior="padding">
        <AppView className={cn(size === 'full' && 'flex-1', 'pb-safe-offset-3')}>
          <AppView className="items-center pb-2 pt-2.5">
            <AppView className="h-1 w-9 rounded-full bg-border-strong" />
          </AppView>
          <AppView row className="items-start px-5 pb-3 pt-1">
            <AppView className="flex-1 pr-3">
              <AppText accessibilityRole="header" className="text-[20px] font-bold text-foreground">
                {title}
              </AppText>
              {subtitle ? (
                <AppText className="mt-0.5 text-[14px] text-muted">{subtitle}</AppText>
              ) : null}
            </AppView>
            <CloseButton variant="filled" onPress={onClose} />
          </AppView>
          <AppScrollView
            flex={size === 'full'}
            style={size === 'full' ? undefined : { maxHeight: height * MAX_CONTENT_SHARE }}
            contentContainerClassName="px-5 pb-3"
          >
            {children}
          </AppScrollView>
          {footer ? <AppView className="px-5 pt-2">{footer}</AppView> : null}
        </AppView>
      </AppKeyboardAvoidingView>
    </AppModalBottomSheet>
  );
}

export interface SheetOptionProps {
  label: string;
  subtitle?: string;
  icon: IconName;
  selected: boolean;
  onPress: () => void;
}

export function SheetOption({ label, subtitle, icon, selected, onPress }: SheetOptionProps) {
  return (
    <AppPressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={[label, subtitle].filter(Boolean).join(', ')}
      pressScale={0.98}
      className={cn(
        'flex-row items-center rounded-2xl border px-3 py-3',
        selected ? 'border-inverse bg-surface' : 'border-border bg-surface',
      )}
    >
      <IconBadge
        name={icon}
        tone={selected ? 'inverse-foreground' : 'foreground'}
        className={cn('mr-3 rounded-xl', selected ? 'bg-inverse' : 'bg-surface-muted')}
      />
      <AppView className="flex-1">
        <AppText className="text-[16px] font-semibold text-foreground">{label}</AppText>
        {subtitle ? <AppText className="mt-0.5 text-[12px] text-muted">{subtitle}</AppText> : null}
      </AppView>
      <AppView
        center
        className={cn(
          'size-5 rounded-full border-2',
          selected ? 'border-inverse bg-inverse' : 'border-border-strong',
        )}
      >
        {selected ? <AppView className="size-2 rounded-full bg-surface" /> : null}
      </AppView>
    </AppPressable>
  );
}

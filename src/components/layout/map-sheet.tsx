import { useState, type ReactNode } from 'react';

import { AppBottomSheet, type Detent } from '@/components/feedback/app-bottom-sheet';
import { useAppSafeAreaInsets } from './app-safe-area-view';
import { AppScrollView } from './app-scroll-view';
import { AppView } from '@/components/ui/app-view';
import { useWindowDimensions } from '@/services/native/native';

export function useMapSheetHeight(content: number, maxShare: number): number {
  const { height } = useWindowDimensions();
  const insets = useAppSafeAreaInsets();
  return Math.min(content, height * maxShare) + insets.bottom;
}

export interface MapSheetProps {
  collapsedHeight: number;
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}

export function MapSheet({ collapsedHeight, header, footer, children }: MapSheetProps) {
  const [index, setIndex] = useState(0);
  const insets = useAppSafeAreaInsets();
  const detents: Detent[] = [collapsedHeight, '85%'];

  return (
    <AppBottomSheet index={index} onIndexChange={setIndex} detents={detents}>
      <AppView className="flex-1 bg-surface">
        <AppView className="items-center py-2.5">
          <AppView className="h-1 w-9 rounded-full bg-border-strong" />
        </AppView>
        {header}
        <AppScrollView className="flex-1">{children}</AppScrollView>
        {footer ? (
          <AppView
            collapsable={false}
            className="border-t border-divider bg-surface px-4 pb-safe-offset-3 pt-3"
          >
            {footer}
          </AppView>
        ) : insets.bottom > 0 ? (
          <AppView style={{ height: insets.bottom }} className="bg-surface" />
        ) : null}
      </AppView>
    </AppBottomSheet>
  );
}

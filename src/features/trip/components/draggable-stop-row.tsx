import type { ReactNode } from 'react';

import { AnimatedView } from '@/components/layout';
import { AppView, Icon } from '@/components/ui';
import { cn } from '@/utils/cn';
import { GestureDetector, usePanGesture } from '@/services/native/gesture';
import {
  DURATION,
  scheduleOnRN,
  useAnimatedStyle,
  withTiming,
  type SharedValue,
} from '@/theme/motion';

export const STOP_ROW_HEIGHT = 60;

function clamp(value: number, min: number, max: number) {
  'worklet';
  return Math.min(Math.max(value, min), max);
}

function hoveredIndex(from: number, offsetY: number, count: number) {
  'worklet';
  return clamp(Math.round(from + offsetY / STOP_ROW_HEIGHT), 0, count - 1);
}

export interface DraggableStopRowProps {
  index: number;
  count: number;
  dragIndex: SharedValue<number>;
  dragOffset: SharedValue<number>;
  onMove: (from: number, to: number) => void;
  onDragChange?: (dragging: boolean) => void;
  accessibilityLabel: string;
  /** The row's part of the grouped card (rounded corners for the first / last row). */
  cardClassName?: string;
  /** Draw an inset bottom hairline spanning cleanly across the drag handle. */
  divider?: boolean;
  /** Shown outside the card, to its right (the remove cross). */
  trailing?: ReactNode;
  children: ReactNode;
}

export function DraggableStopRow({
  index,
  count,
  dragIndex,
  dragOffset,
  onMove,
  onDragChange,
  accessibilityLabel,
  cardClassName,
  divider = false,
  trailing,
  children,
}: DraggableStopRowProps) {
  const pan = usePanGesture({
    activeOffsetY: [-4, 4],
    onActivate: () => {
      dragIndex.set(index);
      dragOffset.set(0);
      if (onDragChange) scheduleOnRN(onDragChange, true);
    },
    onUpdate: (event) => {
      dragOffset.set(
        clamp(
          dragOffset.get() + event.changeY,
          -index * STOP_ROW_HEIGHT,
          (count - 1 - index) * STOP_ROW_HEIGHT,
        ),
      );
    },
    onFinalize: () => {
      if (dragIndex.get() !== index) return;
      const to = hoveredIndex(index, dragOffset.get(), count);
      dragIndex.set(-1);
      dragOffset.set(0);
      if (onDragChange) scheduleOnRN(onDragChange, false);
      if (to !== index) scheduleOnRN(onMove, index, to);
    },
  });

  const style = useAnimatedStyle(() => {
    const from = dragIndex.get();
    if (from === index) {
      return { zIndex: 10, transform: [{ translateY: dragOffset.get() }, { scale: 1.02 }] };
    }
    let shift = 0;
    if (from >= 0) {
      const to = hoveredIndex(from, dragOffset.get(), count);
      if (from < index && index <= to) shift = -STOP_ROW_HEIGHT;
      else if (to <= index && index < from) shift = STOP_ROW_HEIGHT;
    }
    return {
      zIndex: 0,
      transform: [{ translateY: withTiming(shift, { duration: DURATION.small }) }, { scale: 1 }],
    };
  });

  return (
    <AnimatedView style={[{ height: STOP_ROW_HEIGHT }, style]} className="flex-row">
      <AppView
        className={cn('relative flex-1 flex-row items-center bg-surface-muted', cardClassName)}
      >
        <AppView className="h-full flex-1 flex-row items-center">{children}</AppView>
        {count > 1 ? (
          <GestureDetector gesture={pan}>
            <AppView
              accessibilityRole="adjustable"
              accessibilityLabel={accessibilityLabel}
              accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
              onAccessibilityAction={(event) => {
                const to = event.nativeEvent.actionName === 'increment' ? index + 1 : index - 1;
                if (to >= 0 && to < count) onMove(index, to);
              }}
              className="h-full w-12 items-center justify-center"
            >
              <Icon name="line.3.horizontal" size={20} tone="foreground" />
            </AppView>
          </GestureDetector>
        ) : null}
        {divider ? (
          <AppView
            pointerEvents="none"
            className="absolute bottom-0 left-12 right-0 h-px bg-border/70"
          />
        ) : null}
      </AppView>
      {trailing}
    </AnimatedView>
  );
}

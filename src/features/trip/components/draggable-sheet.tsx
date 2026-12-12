import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';

import type { SharedValue } from '@/theme/motion';
import {
  AppBottomSheet,
  type Detent,
  type PositionChangeEventData,
  type SurfaceStyle,
} from '@/components/feedback';
import {
  AnimatedView,
  AppKeyboardAvoidingView,
  useAppSafeAreaInsets,
  useResponsiveLayout,
} from '@/components/layout';
import { PinGlyph } from '@/components/media/map-pin';
import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
import {
  Animated,
  DURATION,
  interpolate,
  scheduleOnRN,
  useAnimatedStyle,
  useEvent,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from '@/theme/motion';
import type { LayoutChangeEvent } from '@/services/native/native';

const HEADER_HEIGHT = 72;
const PILL_SIDE = 16;
const PILL_GAP_BELOW = 16;

export interface SheetHeaderText {
  title: string;
  subtitle: string;
}

export interface DraggableSheetProps {
  onDismiss: () => void;
  onHeightChange: (height: number) => void;
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  onCollapseEnd?: () => void;
  hidden?: boolean;
  header?: { collapsed: SheetHeaderText; expanded: SheetHeaderText };
  /** Shows the map marker (green dot / dark square) in the header instead of a generic pin. */
  markerKind?: 'pickup' | 'drop';
  /** Set every frame to the sheet's top, measured up from the screen bottom (not while hidden). */
  topValue?: SharedValue<number>;
  children: ReactNode;
}

export function DraggableSheet({
  onDismiss,
  onHeightChange,
  collapsed = false,
  onCollapsedChange,
  onCollapseEnd,
  hidden = false,
  header,
  markerKind,
  topValue,
  children,
}: DraggableSheetProps) {
  const insets = useAppSafeAreaInsets();
  const { width: windowWidth, sheetMaxWidth } = useResponsiveLayout();
  // The sheet lays its content out at its full width (capped on tablets / open foldables) and
  // scales it down to fit between the pill's side gaps, so the 64-high header shows smaller in the
  // pill. Size the pill to match, or a strip of the body peeks out under the header.
  const sheetWidth = sheetMaxWidth ? Math.min(windowWidth, sheetMaxWidth) : windowWidth;
  const pillScale = sheetWidth > 0 ? (sheetWidth - PILL_SIDE * 2) / sheetWidth : 1;
  const pillHeight = Math.round(HEADER_HEIGHT * pillScale * 2) / 2;
  const reducedMotion = useReducedMotion();
  const canCollapse = Boolean(onCollapsedChange && header);

  const [measuredBody, setMeasuredBody] = useState(0);
  const headerHeight = header ? HEADER_HEIGHT : 22;

  useEffect(() => {
    if (measuredBody > 0) onHeightChange(headerHeight + measuredBody);
  }, [measuredBody, headerHeight, onHeightChange]);

  const handleBodyLayout = (event: LayoutChangeEvent) => {
    setMeasuredBody(event.nativeEvent.layout.height);
  };

  const expanded = useSharedValue(collapsed ? 0 : 1);
  const wasExpandedRef = useRef(!collapsed);

  useEffect(() => {
    if (!collapsed) wasExpandedRef.current = true;
    const target = collapsed ? 0 : 1;
    expanded.set(reducedMotion ? target : withTiming(target, { duration: DURATION.sheet }));
  }, [collapsed, expanded, reducedMotion]);

  const expandedTextStyle = useAnimatedStyle(() => ({
    opacity: interpolate(expanded.get(), [0.4, 1], [0, 1], 'clamp'),
  }));
  const collapsedTextStyle = useAnimatedStyle(() => ({
    opacity: interpolate(expanded.get(), [0, 0.6], [1, 0], 'clamp'),
  }));
  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${interpolate(expanded.get(), [0, 1], [0, 180])}deg` }],
  }));
  const handleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(expanded.get(), [0.6, 1], [0, 1], 'clamp'),
  }));
  const bodyStyle = useAnimatedStyle(() => ({
    opacity: interpolate(expanded.get(), [0.15, 0.7], [0, 1], 'clamp'),
  }));

  const detents: Detent[] = canCollapse
    ? [
        { value: 0, programmatic: true },
        {
          value: pillHeight,
          insets: { bottom: insets.bottom + PILL_GAP_BELOW, start: PILL_SIDE, end: PILL_SIDE },
        },
        'content',
      ]
    : [0, 'content'];

  const index = canCollapse ? (hidden ? 0 : collapsed ? 1 : 2) : hidden ? 0 : 1;

  // Corner shape follows where the card actually is, not the `collapsed` flag: while it is
  // dragged or animating between the pill and the full sheet it floats with gaps around it, so
  // all four corners must be round. Only the docked full sheet has square bottom corners.
  // (The library can't animate surface styles, so this switches between three shapes.)
  const SHAPES = ['pill', 'floating', 'docked'] as const;
  const [shape, setShape] = useState<(typeof SHAPES)[number]>(
    canCollapse && collapsed ? 'pill' : 'docked',
  );
  const shapeIndex = useSharedValue(canCollapse && collapsed ? 0 : 2);
  const isHidden = useSharedValue(hidden);
  useEffect(() => {
    isHidden.set(hidden);
  }, [hidden, isHidden]);
  const applyShape = (next: number) => setShape(SHAPES[next] ?? 'docked');

  // Runs on the UI thread every frame the sheet moves: publishes its top for the map and the
  // locate button, and switches the corner shape only when it crosses a boundary.
  const handlePositionChange = useEvent(
    (event: PositionChangeEventData) => {
      'worklet';
      if (topValue && !isHidden.get()) topValue.set(event.position);
      if (!canCollapse) return;
      const next = event.index >= 1.98 ? 2 : event.index <= 1.02 ? 0 : 1;
      if (next !== shapeIndex.get()) {
        shapeIndex.set(next);
        scheduleOnRN(applyShape, next);
      }
    },
    ['onPositionChange'],
  );

  const SHADOW = { boxShadow: '0 -2px 14px rgba(0, 0, 0, 0.18)', elevation: 16 } as const;
  const surfaceStyle: SurfaceStyle =
    canCollapse && shape === 'pill'
      ? { borderRadius: pillHeight / 2, ...SHADOW }
      : canCollapse && shape === 'floating'
        ? { borderRadius: 24, ...SHADOW }
        : {
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            borderBottomLeftRadius: 0,
            borderBottomRightRadius: 0,
            ...SHADOW,
          };

  const handleIndexChange = (nextIndex: number) => {
    if (canCollapse) {
      if (nextIndex === 1) onCollapsedChange?.(true);
      else if (nextIndex === 2) onCollapsedChange?.(false);
    } else if (nextIndex === 0) {
      onDismiss();
    }
  };

  const handleSettle = (settledIndex: number) => {
    if (canCollapse && settledIndex === 1 && wasExpandedRef.current) {
      wasExpandedRef.current = false;
      onCollapseEnd?.();
    }
  };

  const toggle = () => onCollapsedChange?.(!collapsed);

  return (
    <AppKeyboardAvoidingView
      pointerEvents="box-none"
      enabled={!collapsed && !hidden}
      behavior="padding"
      className="absolute inset-0"
    >
      <AppBottomSheet
        index={index}
        detents={detents}
        onIndexChange={handleIndexChange}
        onSettle={handleSettle}
        wrapNativeView={Animated.createAnimatedComponent}

        onPositionChange={
          handlePositionChange as unknown as ComponentProps<
            typeof AppBottomSheet
          >['onPositionChange']
        }
        animateContentHeight={!canCollapse}
        surface={<AppView className="flex-1 bg-surface" />}
        surfaceStyle={surfaceStyle}
      >
        {header ? (
          <AppPressable
            onPress={canCollapse ? toggle : undefined}
            pressScale={1}
            accessibilityRole="button"
            accessibilityLabel={collapsed ? header.collapsed.title : header.expanded.title}
            accessibilityHint={
              !canCollapse ? undefined : collapsed ? 'Opens the details' : 'Shrinks to show the map'
            }
            style={{ height: HEADER_HEIGHT }}
            className={`flex-row items-center border-b bg-surface pl-3 pr-3 ${collapsed ? 'border-transparent' : 'border-border/60 pt-2'}`}
          >
            <AnimatedView
              style={handleStyle}
              className="pointer-events-none absolute left-1/2 top-1.5 -ml-4 h-1 w-8 rounded-full bg-border-strong"
            />
            <AppView className="flex-1 flex-row items-center">
              {markerKind ? (
                <AppView center className="mr-3 size-11 rounded-full bg-surface-muted">
                  <PinGlyph kind={markerKind} size={22} />
                </AppView>
              ) : (
                <AppView center className="mr-3 size-11 rounded-full bg-brand-tint">
                  <Icon name="mappin" size={20} tone="brand" />
                </AppView>
              )}
              <AppView className="min-h-12 flex-1 justify-center pr-2">
                <AnimatedView style={collapsedTextStyle} className="absolute inset-x-0">
                  <HeaderText {...header.collapsed} />
                </AnimatedView>
                <AnimatedView style={expandedTextStyle} className="absolute inset-x-0">
                  <HeaderText {...header.expanded} />
                </AnimatedView>
              </AppView>
            </AppView>
            {canCollapse ? (
              <AnimatedView
                style={chevronStyle}
                className="size-9 items-center justify-center rounded-full bg-surface-muted"
              >
                <Icon name="chevron.up" size={17} tone="foreground" />
              </AnimatedView>
            ) : null}
          </AppPressable>
        ) : (
          <AppView
            accessibilityRole="adjustable"
            accessibilityLabel="Drag down to close"
            className="items-center bg-surface py-2"
          >
            <AppView className="h-1 w-9 rounded-full bg-border-strong" />
          </AppView>
        )}
        <AnimatedView
          onLayout={handleBodyLayout}
          pointerEvents={collapsed ? 'none' : 'auto'}
          style={canCollapse ? bodyStyle : undefined}
          className="bg-surface"
        >
          {children}
        </AnimatedView>
      </AppBottomSheet>
    </AppKeyboardAvoidingView>
  );
}

function HeaderText({ title, subtitle }: SheetHeaderText) {
  return (
    <>
      <AppText numberOfLines={1} className="text-label-md font-bold text-foreground">
        {title}
      </AppText>
      <AppText numberOfLines={1} className="text-label-xs font-medium text-muted">
        {subtitle}
      </AppText>
    </>
  );
}

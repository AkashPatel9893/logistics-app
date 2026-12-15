import { useCallback, useEffect, useRef, useState, type ComponentRef, type RefObject } from 'react';

import type { Detent } from '@/components/feedback';
import type { AppScrollView } from '@/components/layout';
import {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from '@/theme/motion';

const SHEET_CHROME_ESTIMATE = 74;
const ROW_HEIGHT_ESTIMATE = 88;
const LIST_TOP_PADDING = 6;
const VISIBLE_MARGIN = 10;

export interface UseVehicleSheetOptions {
  scrollRef: RefObject<ComponentRef<typeof AppScrollView> | null>;
  windowHeight: number;
  optionsCount: number;
  selectedId: string | null;
  isQuoteReady: boolean;
}

export function useVehicleSheet({
  scrollRef,
  windowHeight,
  optionsCount,
  selectedId,
  isQuoteReady,
}: UseVehicleSheetOptions) {
  const [headerHeight, setHeaderHeight] = useState(SHEET_CHROME_ESTIMATE);
  const [rowsHeight, setRowsHeight] = useState<number | null>(null);
  const [footerHeight, setFooterHeight] = useState(88);
  const [rowHeights, setRowHeights] = useState<Record<string, number>>({});
  const [layoutVersion, setLayoutVersion] = useState(0);

  const selectedRowHeight =
    (selectedId ? rowHeights[selectedId] : undefined) ?? ROW_HEIGHT_ESTIMATE;

  const restCap = Math.round(windowHeight * 0.55);
  const expandCap = Math.round(windowHeight * 0.9);
  const fallbackRowsHeight = Math.max(1, optionsCount) * ROW_HEIGHT_ESTIMATE + 12;
  const totalNeededHeight = headerHeight + (rowsHeight ?? fallbackRowsHeight) + footerHeight + 20;

  const canPeek = isQuoteReady && optionsCount > 1;
  const peekHeight = Math.min(restCap - 40, headerHeight + selectedRowHeight + footerHeight + 20);
  const canExpand = isQuoteReady && totalNeededHeight > restCap + 16;
  const expandedHeight = Math.min(expandCap, totalNeededHeight);
  const restingSheetHeight = canExpand ? restCap : Math.min(restCap, totalNeededHeight);

  const detents: Detent[] = (() => {
    if (!canPeek) return [restingSheetHeight];
    if (canExpand) return [peekHeight, restCap, expandedHeight];
    return [peekHeight, restingSheetHeight];
  })();

  const maxDetentHeight =
    typeof detents[detents.length - 1] === 'number'
      ? (detents[detents.length - 1] as number)
      : restingSheetHeight;

  const defaultIndex = canPeek ? 1 : 0;
  const [sheetIndex, setSheetIndex] = useState(defaultIndex);
  // The quote is usually still loading on the first render (one snap only, index 0). When the
  // vehicles arrive the one-card peek snap is added in front, so move to the middle snap then,
  // or the sheet would open showing a single card. Adjusted while rendering, not in an effect,
  // so it never paints the peek first.
  const [hadPeek, setHadPeek] = useState(canPeek);
  if (canPeek !== hadPeek) {
    setHadPeek(canPeek);
    if (canPeek) setSheetIndex(1);
  }
  const activeIndex = Math.min(sheetIndex, detents.length - 1);
  const activeSheetHeight =
    typeof detents[activeIndex] === 'number' ? detents[activeIndex] : restingSheetHeight;

  const sheetPosition = useSharedValue(activeSheetHeight);
  const hasNativePositionRef = useRef(false);
  const lastSheetDrivenIndexRef = useRef<number | null>(null);

  useEffect(() => {
    // When the sheet itself drove the index change (user drag/fling), its native onPositionChange
    // stream already animates sheetPosition smoothly; avoid starting a competing timing animation.
    if (hasNativePositionRef.current && lastSheetDrivenIndexRef.current === activeIndex) {
      lastSheetDrivenIndexRef.current = null;
      return;
    }
    if (!hasNativePositionRef.current) {
      sheetPosition.set(activeSheetHeight);
      return;
    }
    sheetPosition.set(
      withTiming(activeSheetHeight, { duration: 300, easing: Easing.out(Easing.cubic) }),
    );
  }, [activeIndex, activeSheetHeight, sheetPosition]);

  const handleIndexChange = useCallback((next: number) => {
    lastSheetDrivenIndexRef.current = next;
    setSheetIndex(next);
  }, []);

  const handlePositionChange = useCallback(
    (position: number) => {
      hasNativePositionRef.current = true;
      sheetPosition.set(position);
    },
    [sheetPosition],
  );

  const expandFromPeek = useCallback(() => {
    lastSheetDrivenIndexRef.current = null;
    setSheetIndex(1);
  }, []);

  const isPeeking = canPeek && activeIndex === 0;
  const transitionSpan = Math.min(88, Math.max(40, (restingSheetHeight - peekHeight) * 0.5));
  const peekTransitionEnd = peekHeight + transitionSpan;
  const crossfadeMid = peekHeight + transitionSpan * 0.45;

  // Two-stage cross-fade eliminates mid-drag ghosting: full list melts out in the upper half of
  // the collapse window, then the selected vehicle glides crisply into place in the lower half.
  const listAnimatedStyle = useAnimatedStyle(() => {
    if (!canPeek) return { opacity: 1 };
    const pos = sheetPosition.get();
    const opacity = interpolate(
      pos,
      [crossfadeMid - 6, peekTransitionEnd],
      [0, 1],
      Extrapolation.CLAMP,
    );
    const scale = interpolate(
      pos,
      [crossfadeMid - 6, peekTransitionEnd],
      [0.985, 1],
      Extrapolation.CLAMP,
    );
    return { opacity, transform: [{ scale }] };
  });

  const peekCardAnimatedStyle = useAnimatedStyle(() => {
    if (!canPeek) return { opacity: 0 };
    const pos = sheetPosition.get();
    const opacity = interpolate(pos, [peekHeight, crossfadeMid + 8], [1, 0], Extrapolation.CLAMP);
    const translateY = interpolate(
      pos,
      [peekHeight, crossfadeMid + 8],
      [0, 8],
      Extrapolation.CLAMP,
    );
    const scale = interpolate(pos, [peekHeight, crossfadeMid + 8], [1, 0.975], Extrapolation.CLAMP);
    return { opacity, transform: [{ translateY }, { scale }] };
  });

  // AppBottomSheet sizes its inner flex container to maxDetentHeight and translates down at lower
  // detents, so adding (maxDetentHeight - activeSheetHeight) guarantees the last card can scroll
  // completely above the fixed footer without getting clipped at resting detents.
  const scrollPaddingBottom = Math.max(0, maxDetentHeight - activeSheetHeight) + footerHeight + 16;

  const rowLayoutsRef = useRef<Record<string, { y: number; height: number }>>({});
  const scrollOffsetRef = useRef(0);

  const handleScroll = useCallback((offsetY: number) => {
    scrollOffsetRef.current = offsetY;
  }, []);

  const registerRowLayout = useCallback((vehicleId: string, y: number, height: number) => {
    const roundedH = Math.round(height);
    const prev = rowLayoutsRef.current[vehicleId];
    const changed = !prev || Math.abs(prev.y - y) > 1 || Math.abs(prev.height - roundedH) > 1;
    rowLayoutsRef.current[vehicleId] = { y, height: roundedH };
    if (roundedH > 0) {
      setRowHeights((current) =>
        current[vehicleId] === roundedH ? current : { ...current, [vehicleId]: roundedH },
      );
    }
    if (changed) setLayoutVersion((v) => v + 1);
  }, []);

  // Whenever a selected card is trimmed by the bottom footer or top header edge, smoothly scroll
  // just enough to bring the entire card (including its border & breathing margin) into view.
  useEffect(() => {
    if (!selectedId || isPeeking) return;
    const layout = rowLayoutsRef.current[selectedId];
    if (!layout || layout.height <= 0) return;
    const visibleHeight = activeSheetHeight - headerHeight - footerHeight;
    if (visibleHeight <= layout.height) return;

    const cardTop = layout.y + LIST_TOP_PADDING;
    const cardBottom = cardTop + layout.height;
    const visibleTop = scrollOffsetRef.current;
    const visibleBottom = visibleTop + visibleHeight;

    let targetY: number | null = null;
    if (cardBottom + VISIBLE_MARGIN > visibleBottom) {
      targetY = Math.max(0, cardBottom + VISIBLE_MARGIN - visibleHeight);
    } else if (cardTop - VISIBLE_MARGIN < visibleTop) {
      targetY = Math.max(0, cardTop - VISIBLE_MARGIN);
    }
    if (targetY === null || Math.abs(targetY - visibleTop) < 2) return;

    const nextY = targetY;
    const timer = setTimeout(() => {
      scrollRef.current?.scrollTo({ y: nextY, animated: true });
    }, 60);
    return () => clearTimeout(timer);
  }, [
    scrollRef,
    selectedId,
    isPeeking,
    activeIndex,
    activeSheetHeight,
    headerHeight,
    footerHeight,
    layoutVersion,
  ]);

  return {
    detents,
    activeIndex,
    activeSheetHeight,
    sheetPosition,
    canPeek,
    isPeeking,
    footerHeight,
    scrollPaddingBottom,
    listAnimatedStyle,
    peekCardAnimatedStyle,
    setHeaderHeight,
    setRowsHeight,
    setFooterHeight,
    handleIndexChange,
    handlePositionChange,
    expandFromPeek,
    handleScroll,
    registerRowLayout,
  };
}

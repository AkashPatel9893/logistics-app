import { useEffect, useRef, useState } from 'react';

import type { AppTextInputInstance } from '@/components/ui';
import { useKeyboardHeight } from '@/hooks/use-keyboard-height';
import { BackHandler, Keyboard } from '@/services/native/native';

/**
 * `startExpanded`: open with the sheet up (a place already picked on the address list page).
 * `collapsesOnBack`: Android back lowers the open sheet to its bar before it leaves the page, so
 * the receiver details typed into it aren't thrown away by one press.
 */
export function useMapSheetSearchFocus(startExpanded = false, collapsesOnBack = false) {
  const keyboardHeight = useKeyboardHeight();
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const isTypingInSheet = keyboardHeight > 0 && !isSearchFocused;

  const [isSheetCollapsed, setIsSheetCollapsed] = useState(!startExpanded);
  const searchInputRef = useRef<AppTextInputInstance>(null);
  const focusSearchAfterCollapseRef = useRef(false);

  const handlesBack = collapsesOnBack && !isSheetCollapsed;
  useEffect(() => {
    if (!handlesBack) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      Keyboard.dismiss();
      setIsSheetCollapsed(true);
      return true;
    });
    return () => sub.remove();
  }, [handlesBack]);

  const requestSearchFocus = () => {
    focusSearchAfterCollapseRef.current = true;
    setIsSheetCollapsed(true);
  };

  const handleSheetCollapsed = () => {
    if (!focusSearchAfterCollapseRef.current) return;
    focusSearchAfterCollapseRef.current = false;
    searchInputRef.current?.focus();
  };

  const reopenSheet = () => {
    Keyboard.dismiss();
    setIsSheetCollapsed(false);
  };

  return {
    isSheetCollapsed,
    setIsSheetCollapsed,
    isSearchFocused,
    setIsSearchFocused,
    isTypingInSheet,
    keyboardHeight,
    searchInputRef,
    requestSearchFocus,
    handleSheetCollapsed,
    reopenSheet,
  };
}

import { useState, type RefObject } from 'react';

import { Keyboard } from '@/services/native/native';
import type { AppTextInputInstance } from '@/components/ui';

import type { PickerStep } from './use-select-location-map';

/**
 * The details sheet's pill while the map search is used: opening the search shrinks details to
 * the pill, and it stays a pill after the search closes until the pill is tapped or dragged up.
 * Leaving the details step clears it.
 */
export function useDetailsPill(
  step: PickerStep,
  isSearchFocused: boolean,
  searchInputRef: RefObject<AppTextInputInstance | null>,
) {
  const [isPill, setIsPill] = useState(false);
  const [seen, setSeen] = useState({ step, isSearchFocused });

  // Adjusted while rendering (not in an effect), so the sheet starts shrinking on the same frame
  // the search opens instead of one render later.
  if (seen.step !== step || seen.isSearchFocused !== isSearchFocused) {
    setSeen({ step, isSearchFocused });
    if (step !== 'details') setIsPill(false);
    else if (isSearchFocused && !seen.isSearchFocused) setIsPill(true);
  }

  const expand = () => {
    searchInputRef.current?.blur();
    Keyboard.dismiss();
    setIsPill(false);
  };

  return { isPill: isPill && step === 'details', expand };
}

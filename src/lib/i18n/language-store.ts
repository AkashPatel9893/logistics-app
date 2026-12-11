import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { mmkvStateStorage, STORAGE_KEYS } from '@/services/storage';

import { DEFAULT_LANGUAGE, isLanguageCode, type LanguageCode } from './languages';

interface LanguageState {
  language: LanguageCode;
  /** True once the user explicitly selected a language on this device. */
  hasExplicitChoice: boolean;
  setLanguage: (code: LanguageCode) => void;
  hydrateFromProfile: (code: string | null | undefined) => void;
}

export const useLanguageStore = create<LanguageState>()(
  persist(
    (set, get) => ({
      language: DEFAULT_LANGUAGE,
      hasExplicitChoice: false,
      setLanguage: (language) => set({ language, hasExplicitChoice: true }),
      hydrateFromProfile: (code) => {
        if (get().hasExplicitChoice || !isLanguageCode(code)) return;
        set({ language: code });
      },
    }),
    {
      name: STORAGE_KEYS.LANGUAGE_CODE,
      storage: createJSONStorage(() => mmkvStateStorage),
      partialize: (state) => ({
        language: state.language,
        hasExplicitChoice: state.hasExplicitChoice,
      }),
    },
  ),
);

export function getSelectedLanguage(): LanguageCode {
  return useLanguageStore.getState().language;
}

export function loadSelectedLanguage(): LanguageCode {
  return useLanguageStore.getState().language;
}

export function setSelectedLanguage(code: LanguageCode): void {
  useLanguageStore.getState().setLanguage(code);
}

export function hydrateLanguageFromProfile(code: string | null | undefined): void {
  useLanguageStore.getState().hydrateFromProfile(code);
}

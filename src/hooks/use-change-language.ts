import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/constants/query-keys';
import { getSelectedLanguage, setSelectedLanguage, type LanguageCode } from '@/lib/i18n';
import { authApi } from '@/services/api/auth';
import { useAuthStore } from '@/store';

/**
 * Switches the app language immediately (live re-render + MMKV persistence). When signed in,
 * awaits syncing both `/customers/me` (`preferred_language`) and `/customers/me/preferences`
 * (`language`) BEFORE invalidating localized server queries (`['rides', 'quote']`,
 * `['config', 'rules']`, and `['content']`) so quote/rules refetches read the saved language.
 */
export function useChangeLanguage() {
  const queryClient = useQueryClient();
  const isSignedIn = useAuthStore((s) => s.status === 'signIn' && s.user?.isOnboarded === true);

  return useCallback(
    (code: LanguageCode) => {
      setSelectedLanguage(code);

      const syncAndInvalidate = async () => {
        if (isSignedIn) {
          // Local switch still succeeds offline; ignore transient sync errors and proceed to
          // invalidate queries so the UI stays responsive.
          await Promise.allSettled([
            authApi.updateLanguage(code),
            authApi.syncPreferencesLanguage(code),
          ]);
          if (getSelectedLanguage() !== code) return;
          await queryClient.invalidateQueries({ queryKey: queryKeys.preferences });
        }

        if (getSelectedLanguage() !== code) return;
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['rides', 'quote'] }),
          queryClient.invalidateQueries({ queryKey: ['config', 'rules'] }),
          queryClient.invalidateQueries({ queryKey: ['content'] }),
        ]);
      };

      void syncAndInvalidate();
    },
    [isSignedIn, queryClient],
  );
}

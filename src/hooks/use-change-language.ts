import { useQueryClient } from '@tanstack/react-query';

import { setSelectedLanguage, type LanguageCode } from '@/lib/i18n';
import { authApi } from '@/services/api/auth';
import { useAuthStore } from '@/store';

/**
 * Switches the app language immediately (live re-render + MMKV persistence), refreshes
 * server-localized queries (CMS content & quote booking rules), and syncs `preferred_language`
 * to `/customers/me` when signed in.
 */
export function useChangeLanguage() {
  const queryClient = useQueryClient();
  const isSignedIn = useAuthStore((s) => s.status === 'signIn' && s.user?.isOnboarded === true);

  return (code: LanguageCode) => {
    setSelectedLanguage(code);
    void queryClient.invalidateQueries({ queryKey: ['content'] });
    void queryClient.invalidateQueries({ queryKey: ['rides', 'quote'] });
    if (isSignedIn) {
      void authApi.updateLanguage(code).catch(() => {
        // Local switch still succeeds offline; next profile sync carries the chosen language.
      });
    }
  };
}

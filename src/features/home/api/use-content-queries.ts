import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/constants/query-keys';
import { useLanguageStore } from '@/lib/i18n';
import { catalogApi } from '@/services/api/catalog';

const CONTENT_STALE_MS = 1000 * 60 * 60;

/** CMS text for the "How it works" sheet; null means "keep the built-in text". */
export function useHowItWorksContent() {
  const language = useLanguageStore((s) => s.language);
  return useQuery({
    queryKey: queryKeys.content('how_it_works', language),
    queryFn: ({ signal }) => catalogApi.getContent('how_it_works', language, signal),
    staleTime: CONTENT_STALE_MS,
    retry: 1,
  });
}

import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/constants/query-keys';
import { catalogApi } from '@/services/api/catalog';

const CONTENT_STALE_MS = 1000 * 60 * 60;
// The app has no language setting yet; the backend falls back to English anyway.
const CONTENT_LANGUAGE = 'en';

/** CMS text for the "How it works" sheet; null means "keep the built-in text". */
export function useHowItWorksContent() {
  return useQuery({
    queryKey: queryKeys.content('how_it_works', CONTENT_LANGUAGE),
    queryFn: ({ signal }) => catalogApi.getContent('how_it_works', CONTENT_LANGUAGE, signal),
    staleTime: CONTENT_STALE_MS,
    retry: 1,
  });
}

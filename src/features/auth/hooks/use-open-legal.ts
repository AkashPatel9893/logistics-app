import { useRouter } from '@/services/navigation';
import { websitePageHref } from '@/services/navigation/website';

export type LegalDoc = 'terms' | 'privacy';

/**
 * Opens Terms or Privacy: the website page inside the app when a website is set, else the
 * built-in legal screen.
 */
export function useOpenLegal() {
  const router = useRouter();
  return (doc: LegalDoc) => {
    router.push(websitePageHref(doc) ?? { pathname: '/legal', params: { doc } });
  };
}

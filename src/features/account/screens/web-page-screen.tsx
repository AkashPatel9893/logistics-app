import { useEffect, useState } from 'react';

import { AppSpinner } from '@/components/feedback';
import { FocusAwareStatusBar } from '@/components/layout';
import { AppWebView, isWebViewAvailable } from '@/components/media';
import { AppText, AppView, Button, CloseButton } from '@/components/ui';
import { goBack, useLocalSearchParams, useRouter } from '@/services/navigation';
import { openInAppBrowser } from '@/services/navigation/browser';
import { WEBSITE_PAGE_TITLES, isWebsitePage, websiteUrl } from '@/services/navigation/website';
import { openExternalUrl } from '@/services/native/native';

function hostOf(url: string): string | null {
  const match = /^https?:\/\/([^/?#]+)/i.exec(url);
  return match?.[1]?.toLowerCase() ?? null;
}

/**
 * One of our website pages (Terms, Privacy, Refunds, About) inside the app: Ryno's own header with ×
 * and the page title, a thin loading bar, then the page. Links to the same site stay here; anything
 * else (another site, phone, email) opens outside. An older build without the native web view opens
 * the page in the browser instead.
 */
export function WebPageScreen() {
  const router = useRouter();
  const { page } = useLocalSearchParams<{ page?: string }>();
  const validPage = isWebsitePage(page) ? page : null;
  const url = validPage ? websiteUrl(validPage) : null;
  const title = validPage ? WEBSITE_PAGE_TITLES[validPage] : 'Ryno';
  const siteHost = url ? hostOf(url) : null;

  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const canEmbed = isWebViewAvailable();

  useEffect(() => {
    if (!url) {
      goBack(router);
      return;
    }
    if (!canEmbed) {
      goBack(router);
      void openInAppBrowser(url);
    }
  }, [canEmbed, router, url]);

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <AppView row className="h-14 items-center px-2">
        <CloseButton onPress={() => goBack(router)} />
        <AppText
          accessibilityRole="header"
          numberOfLines={1}
          className="flex-1 text-center text-[18px] font-semibold text-foreground"
        >
          {title}
        </AppText>
        <AppView className="size-11" />
      </AppView>
      <AppView className="h-0.5 bg-transparent">
        {progress < 1 && !failed ? (
          <AppView
            className="h-full bg-brand"
            style={{ width: `${Math.max(progress, 0.05) * 100}%` }}
          />
        ) : null}
      </AppView>

      {url && canEmbed ? (
        failed ? (
          <AppView className="flex-1 items-center justify-center gap-4 px-8">
            <AppText className="text-center text-[18px] font-semibold text-foreground">
              This page couldn&apos;t load
            </AppText>
            <AppText className="text-center text-[14px] text-muted">
              Check your connection and try again.
            </AppText>
            <Button
              label="Try again"
              className="self-stretch"
              onPress={() => {
                setFailed(false);
                setProgress(0);
                setAttempt((n) => n + 1);
              }}
            />
            <Button
              label="Open in browser"
              variant="outline"
              className="self-stretch"
              onPress={() => void openInAppBrowser(url)}
            />
          </AppView>
        ) : (
          <AppWebView
            key={attempt}
            source={{ uri: url }}
            style={{ flex: 1 }}
            startInLoadingState
            renderLoading={() => (
              <AppView className="absolute inset-0 items-center justify-center bg-background">
                <AppSpinner tone="brand" />
              </AppView>
            )}
            onLoadProgress={({ nativeEvent }) => setProgress(nativeEvent.progress)}
            onError={() => setFailed(true)}
            onHttpError={({ nativeEvent }) => {
              if (nativeEvent.statusCode >= 500) setFailed(true);
            }}
            onShouldStartLoadWithRequest={(request) => {
              const host = hostOf(request.url);
              if (!host || host === siteHost) return true;
              openExternalUrl(request.url, 'Could not open this link right now.');
              return false;
            }}
            setSupportMultipleWindows={false}
            allowsBackForwardNavigationGestures
          />
        )
      ) : (
        <AppView className="flex-1 items-center justify-center">
          <AppSpinner tone="brand" />
        </AppView>
      )}
    </AppView>
  );
}

import { useEffect, useRef, useState } from 'react';

import { AppSpinner } from '@/components/feedback';
import { FocusAwareStatusBar } from '@/components/layout';
import { AppWebView, isWebViewAvailable, type AppWebViewInstance } from '@/components/media';
import { AppText, AppView, Button, CloseButton } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { goBack, useLocalSearchParams, useRouter } from '@/services/navigation';
import { openInAppBrowser } from '@/services/navigation/browser';
import { WEBSITE_PAGE_TITLES, isWebsitePage, websiteUrl } from '@/services/navigation/website';
import { BackHandler, openExternalUrl } from '@/services/native/native';

/**
 * Hides the website's cookie banner inside the app. Nothing is accepted: with no choice saved the
 * site keeps only its strictly necessary cookies, and the banner otherwise covers the page.
 */
const HIDE_COOKIE_BANNER = `(function () {
  var style = document.createElement('style');
  style.textContent = '.prefs-panel[role="dialog"] { display: none !important; }';
  (document.head || document.documentElement).appendChild(style);
})();
true;`;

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
  const { t } = useTranslation();
  const { page } = useLocalSearchParams<{ page?: string }>();
  const validPage = isWebsitePage(page) ? page : null;
  const url = validPage ? websiteUrl(validPage) : null;
  const title = validPage ? WEBSITE_PAGE_TITLES[validPage] : 'Ryno';
  const siteHost = url ? hostOf(url) : null;

  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const canEmbed = isWebViewAvailable();
  const webViewRef = useRef<AppWebViewInstance>(null);
  // After a link inside the page, Android back steps back through the page first, then closes.
  const [canGoBackInPage, setCanGoBackInPage] = useState(false);

  useEffect(() => {
    if (!canGoBackInPage || failed) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      webViewRef.current?.goBack();
      return true;
    });
    return () => sub.remove();
  }, [canGoBackInPage, failed]);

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
    <AppView className="flex-1 bg-background pb-safe pt-safe">
      <FocusAwareStatusBar />
      <AppView row className="min-h-14 items-center px-2 py-1.5">
        <CloseButton onPress={() => goBack(router)} />
        <AppText
          accessibilityRole="header"
          numberOfLines={1}
          className="flex-1 text-center text-label-lg font-semibold text-foreground"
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
            <AppText className="text-center text-label-lg font-semibold text-foreground">
              {t('web.loadErrorTitle')}
            </AppText>
            <AppText className="text-center text-label-sm text-muted">
              {t('common.checkConnectionRetry')}
            </AppText>
            <Button
              label={t('common.tryAgain')}
              className="self-stretch"
              onPress={() => {
                setFailed(false);
                setProgress(0);
                setCanGoBackInPage(false);
                setAttempt((n) => n + 1);
              }}
            />
            <Button
              label={t('web.openInBrowser')}
              variant="outline"
              className="self-stretch"
              onPress={() => void openInAppBrowser(url)}
            />
          </AppView>
        ) : (
          <AppWebView
            key={attempt}
            ref={webViewRef}
            source={{ uri: url }}
            injectedJavaScriptBeforeContentLoaded={HIDE_COOKIE_BANNER}
            injectedJavaScript={HIDE_COOKIE_BANNER}
            style={{ flex: 1 }}
            startInLoadingState
            renderLoading={() => (
              <AppView className="absolute inset-0 items-center justify-center bg-background">
                <AppSpinner tone="brand" />
              </AppView>
            )}
            onLoadProgress={({ nativeEvent }) => setProgress(nativeEvent.progress)}
            onNavigationStateChange={(state) => setCanGoBackInPage(state.canGoBack)}
            onError={() => setFailed(true)}
            onHttpError={({ nativeEvent }) => {
              if (nativeEvent.statusCode >= 500) setFailed(true);
            }}
            onShouldStartLoadWithRequest={(request) => {
              const host = hostOf(request.url);
              if (!host || host === siteHost) return true;
              openExternalUrl(request.url, t('web.linkError'));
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

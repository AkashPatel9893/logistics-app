import type { ComponentRef, Ref } from 'react';
import { TurboModuleRegistry } from 'react-native';
import { WebView, type WebViewProps } from 'react-native-webview';

export type AppWebViewInstance = ComponentRef<typeof WebView>;
export type AppWebViewProps = WebViewProps & { ref?: Ref<AppWebViewInstance> };

/**
 * True when this build has the native web view. A build made before `react-native-webview` was
 * added has the JS but not the view, so callers open the page in the browser instead.
 */
export function isWebViewAvailable(): boolean {
  return TurboModuleRegistry.get('RNCWebViewModule') != null;
}

/** The web view, for showing one of our own web pages inside the app. */
export function AppWebView(props: AppWebViewProps) {
  return <WebView {...props} />;
}

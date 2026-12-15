// First, before anything renders: releases the native splash the moment JS starts (see the file).
import '@/services/native/splash';
import '@/global.css';

export { ErrorBoundary, RootLayout as default } from '@/providers/root-layout';

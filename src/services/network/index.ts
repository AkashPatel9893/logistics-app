import { onlineManager } from '@tanstack/react-query';
import * as Network from 'expo-network';

export function useNetworkStatus() {
  const state = Network.useNetworkState();
  const isOffline = state.isConnected === false || state.isInternetReachable === false;
  return {
    isConnected: state.isConnected ?? true,
    isInternetReachable: state.isInternetReachable ?? true,
    isOffline,
  };
}

export function setupQueryOnlineManager(): void {
  onlineManager.setEventListener((setOnline) => {
    const subscription = Network.addNetworkStateListener((state) => {
      const online = Boolean(state.isConnected) && state.isInternetReachable !== false;
      setOnline(online);
    });
    return () => subscription.remove();
  });
}

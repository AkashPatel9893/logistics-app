import Constants from 'expo-constants';

import { env } from '@/constants/env';
import { Alert, openExternalUrl } from '@/services/native/native';
import { useIdentity, useProfileQuery } from '@/features/auth';
import { useSavedAddresses } from '@/features/trip';
import { useWallet } from '@/features/wallet';
import { getDisplayName, logOut, useAuthStore, useTripStore } from '@/store';

export function useAccountOverview() {
  const user = useAuthStore((s) => s.user);
  const profileQuery = useProfileQuery();
  const identityQuery = useIdentity();
  const walletQuery = useWallet();
  const addressesQuery = useSavedAddresses();
  const currentUser = profileQuery.data;
  const identity = identityQuery.data;
  const credits = walletQuery.data?.balance ?? 0;
  const savedCount = (addressesQuery.data ?? []).filter((a) => a.label !== 'recent').length;

  const refetchAll = () =>
    Promise.all([
      profileQuery.refetch({ throwOnError: true }),
      identityQuery.refetch({ throwOnError: true }),
      walletQuery.refetch({ throwOnError: true }),
      addressesQuery.refetch({ throwOnError: true }),
    ]);

  const name = getDisplayName(user);
  const phone = currentUser?.phone || user?.phone;
  const version = Constants.expoConfig?.version;

  const handleBusinessEnquiry = () => {
    if (!env.BUSINESS_ENQUIRY_URL) {
      Alert.alert(
        'Unavailable',
        'Business enquiry is currently unavailable. Please try again later.',
      );
      return;
    }
    openExternalUrl(
      env.BUSINESS_ENQUIRY_URL,
      'Could not open the business enquiry page in your browser.',
    );
  };

  const handleLogout = () => {
    Alert.alert('Log out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: () => {
          useTripStore.getState().reset();
          logOut();
        },
      },
    ]);
  };

  return {
    refetchAll,
    name,
    phone,
    identity,
    credits,
    savedCount,
    version,
    handleBusinessEnquiry,
    handleLogout,
  };
}

import Constants from 'expo-constants';

import { env } from '@/config';
import { Alert, openExternalUrl } from '@/lib/native';
import { useIdentity, useProfileQuery, useSavedAddresses, useWallet } from '@/queries';
import { getDisplayName, logOut, useAuthStore, useTripStore } from '@/stores';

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

  /** Everything this screen shows from the server, fetched again (pull to refresh). */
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

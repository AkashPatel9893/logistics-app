import { useEffect } from 'react';
import Constants from 'expo-constants';

import { env } from '@/constants/env';
import { useIdentity, useProfileQuery } from '@/features/auth';
import { useSavedAddresses } from '@/features/trip';
import { useWalletBalance } from '@/features/wallet';
import { Alert, openExternalUrl } from '@/services/native/native';
import { getDisplayName, logOut, useAuthStore, useTripStore } from '@/store';

export function useAccountOverview() {
  const user = useAuthStore((s) => s.user);
  const profileQuery = useProfileQuery();
  const identityQuery = useIdentity();
  const walletQuery = useWalletBalance();
  const addressesQuery = useSavedAddresses();
  const currentUser = profileQuery.data;
  const identity = identityQuery.data;
  const credits = walletQuery.data?.balance ?? 0;
  const savedCount = (addressesQuery.data ?? []).filter((a) => a.label !== 'recent').length;

  useEffect(() => {
    if (!currentUser?.isOnboarded || !user) return;
    const nextName = currentUser.name.trim() || user.name;
    const nextPhone = currentUser.phone ?? user.phone;
    const nextEmail = currentUser.email || user.email;
    const nextId = currentUser.id || user.id;
    if (
      nextName !== user.name ||
      nextPhone !== user.phone ||
      nextEmail !== user.email ||
      nextId !== user.id
    ) {
      useAuthStore.getState().setUser({
        ...user,
        ...currentUser,
        id: nextId,
        name: nextName,
        phone: nextPhone,
        email: nextEmail,
      });
    }
  }, [currentUser, user]);

  const refetchAll = () =>
    Promise.all([
      profileQuery.refetch({ throwOnError: true }),
      identityQuery.refetch({ throwOnError: true }),
      walletQuery.refetch({ throwOnError: true }),
      addressesQuery.refetch({ throwOnError: true }),
    ]);

  const name = getDisplayName(currentUser ?? null) || getDisplayName(user);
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
    Alert.alert('Log out', 'Choose whether to log out of this device or all devices.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'All devices',
        style: 'destructive',
        onPress: () => {
          useTripStore.getState().reset();
          logOut(true);
        },
      },
      {
        text: 'This device',
        style: 'destructive',
        onPress: () => {
          useTripStore.getState().reset();
          logOut(false);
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

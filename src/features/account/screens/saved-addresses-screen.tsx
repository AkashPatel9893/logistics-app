import { AppRefreshControl, EmptyState, SkeletonCardList } from '@/components/feedback';
import {
  AnimatedView,
  FocusAwareStatusBar,
  LargeTitle,
  LargeTitleBar,
  LargeTitleScrollView,
  useLargeTitle,
} from '@/components/layout';
import {
  AppPressable,
  AppText,
  AppView,
  Button,
  Icon,
  TrashIcon,
  type IconName,
} from '@/components/ui';
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh';
import { useTranslation } from '@/lib/i18n';
import type { AddressLabel, SavedAddress } from '@/types/api-models';
import { listItemEnter } from '@/theme/motion';
import { goBack, useRouter } from '@/services/navigation';
import { mapPickerHref } from '@/services/navigation/map-picker-route';

import { useSavedAddressesList } from '../hooks/use-saved-addresses-list';
import { TripStatusStrip } from '@/features/orders';

const LABEL_ICON: Record<AddressLabel, IconName> = {
  home: 'house',
  work: 'storefront.fill',
  other: 'mappin',
  recent: 'clock',
};

/** One saved place as its own card: label icon, name, address, contact, edit and delete. */
function AddressCard({
  address,
  onEdit,
  onDelete,
}: {
  address: SavedAddress;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const contact = address.contact
    ? [address.contact.name, address.contact.phone].filter(Boolean).join(' · ')
    : '';
  const flat = address.contact?.houseNumber;
  return (
    <AppView className="rounded-3xl border border-border/60 bg-surface py-3.5 pl-3.5 pr-3 shadow-card-subtle">
      <AppView row className="items-start">
        <AppPressable
          onPress={onEdit}
          pressScale={0.99}
          accessibilityRole="button"
          accessibilityLabel={`${t('common.edit')} ${address.name}`}
          className="flex-1 flex-row items-start pr-2"
        >
          <AppView center className="mr-3.5 mt-0.5 size-11 shrink-0 rounded-full bg-surface-muted">
            <Icon name={LABEL_ICON[address.label] ?? 'mappin'} size={19} tone="foreground" />
          </AppView>
          <AppView className="flex-1">
            <AppText numberOfLines={1} className="text-label-md font-bold text-foreground">
              {address.name}
            </AppText>
            <AppText numberOfLines={2} className="mt-0.5 text-paragraph-sm text-muted">
              {flat ? `${flat}, ${address.address}` : address.address}
            </AppText>
          </AppView>
        </AppPressable>
        <AppPressable
          onPress={onDelete}
          hitSlop={8}
          pressScale={0.9}
          accessibilityRole="button"
          accessibilityLabel={`${t('common.delete')} ${address.name}`}
          className="-mr-1 -mt-1 size-9 items-center justify-center rounded-full active:bg-danger-soft"
        >
          <TrashIcon size={18} tone="danger" />
        </AppPressable>
      </AppView>

      <AppView row className="mt-2.5 items-center justify-between gap-2 pl-[58px]">
        {contact ? (
          <AppView row className="min-w-0 flex-1 items-center gap-1.5">
            <Icon name="person" size={13} tone="muted" />
            <AppText numberOfLines={1} className="flex-1 text-label-xs font-medium text-muted">
              {contact}
            </AppText>
          </AppView>
        ) : (
          <AppView className="flex-1" />
        )}
        <AppPressable
          onPress={onEdit}
          hitSlop={6}
          pressScale={0.95}
          accessibilityRole="button"
          accessibilityLabel={`${t('common.edit')} ${address.name}`}
          className="shrink-0 flex-row items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-3 py-1.5 active:opacity-80"
        >
          <Icon name="pencil" size={12} tone="brand" />
          <AppText className="text-label-xs font-semibold text-brand">{t('common.edit')}</AppText>
        </AppPressable>
      </AppView>
    </AppView>
  );
}

export function SavedAddressesScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { addresses, isPending, isError, errorMessage, refetch, confirmDelete } =
    useSavedAddressesList();
  const { refreshing, refresh } = usePullToRefresh();
  const onRefresh = () => void refresh(() => refetch({ throwOnError: true }));
  const { scrollY, scrollRef, onScroll } = useLargeTitle();

  const title = (
    <AppView className="mb-2 px-1">
      <LargeTitle title={t('savedAddresses.title')} />
      <TripStatusStrip className="-mx-5" />
      <AppText className="mt-1 text-label-sm text-muted">{t('savedAddresses.subtitle')}</AppText>
    </AppView>
  );

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <LargeTitleBar
        title={t('savedAddresses.title')}
        scrollY={scrollY}
        onBack={() => goBack(router)}
      />
      {isPending ? (
        <AppView className="px-4">
          {title}
          <SkeletonCardList count={3} withBody />
        </AppView>
      ) : isError ? (
        <AppView className="px-4">
          {title}
          <AppView className="items-center py-16">
            <AppText className="text-center text-label-sm text-muted">{errorMessage}</AppText>
            <Button
              label={t('common.tryAgain')}
              variant="primary"
              size="md"
              className="mt-4"
              onPress={() => refetch()}
            />
          </AppView>
        </AppView>
      ) : addresses.length === 0 ? (
        <AppView className="flex-1 px-4">
          {title}
          <AppView className="flex-1 justify-center pb-16">
            <EmptyState
              illustration="addresses"
              title={t('savedAddresses.emptyTitle')}
              subtitle={t('savedAddresses.emptySubtitle')}
            />
          </AppView>
        </AppView>
      ) : (
        <LargeTitleScrollView
          scrollRef={scrollRef}
          onScroll={onScroll}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerClassName="px-4 pb-safe-offset-8"
        >
          {title}
          <AppText
            accessibilityRole="header"
            className="mb-2.5 mt-5 px-1 text-label-lg font-bold text-foreground"
          >
            {t('account.saved')}
          </AppText>
          {addresses.map((address, index) => (
            <AnimatedView key={address.id} entering={listItemEnter(index)} className="mb-2.5">
              <AddressCard
                address={address}
                onEdit={() =>
                  router.push(
                    mapPickerHref({
                      mode: 'edit',
                      addressId: address.id,
                      name: address.name,
                      address: address.address,
                      region: address.location,
                    }),
                  )
                }
                onDelete={() => confirmDelete(address)}
              />
            </AnimatedView>
          ))}
        </LargeTitleScrollView>
      )}
    </AppView>
  );
}

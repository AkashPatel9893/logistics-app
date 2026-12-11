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
  type IconName,
  CloseButton,
} from '@/components/ui';
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh';
import type { AddressLabel, SavedAddress } from '@/types/api-models';
import { listItemEnter } from '@/theme/motion';
import { goBack, useRouter } from '@/services/navigation';

import { useSavedAddressesList } from '../hooks/use-saved-addresses-list';
import { TripStatusStrip } from '@/features/orders';

const LABEL_ICON: Record<AddressLabel, IconName> = {
  home: 'house',
  work: 'storefront.fill',
  other: 'mappin',
  recent: 'clock',
};

type Row =
  | { kind: 'section'; id: string; title: string }
  | { kind: 'address'; id: string; address: SavedAddress; index: number };

/** Favourites first, then the rest, each under its own heading. */
function buildRows(addresses: SavedAddress[]): Row[] {
  const favourites = addresses.filter((a) => a.isFavorite);
  const others = addresses.filter((a) => !a.isFavorite);
  const rows: Row[] = [];
  let index = 0;
  for (const [title, list] of [
    ['Favourites', favourites],
    ['Saved', others],
  ] as const) {
    if (list.length === 0) continue;
    rows.push({ kind: 'section', id: `section-${title}`, title });
    for (const address of list)
      rows.push({ kind: 'address', id: address.id, address, index: index++ });
  }
  return rows;
}

function SmallIconButton({
  icon,
  tone,
  label,
  onPress,
}: {
  icon: IconName;
  tone: 'brand' | 'icon-subtle';
  label: string;
  onPress: () => void;
}) {
  return (
    <AppPressable
      onPress={onPress}
      hitSlop={6}
      pressScale={0.9}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="size-9 items-center justify-center rounded-full active:bg-surface-muted"
    >
      <Icon name={icon} size={19} tone={tone} />
    </AppPressable>
  );
}

/** One saved place as its own card: label icon, name, address, contact, heart and remove. */
function AddressCard({
  address,
  onToggleFavorite,
  onDelete,
}: {
  address: SavedAddress;
  onToggleFavorite: () => void;
  onDelete: () => void;
}) {
  const contact = address.contact
    ? [address.contact.name, address.contact.phone].filter(Boolean).join(' · ')
    : '';
  const flat = address.contact?.houseNumber;
  return (
    <AppView
      row
      className="items-start rounded-3xl border border-border/60 bg-surface py-3.5 pl-3.5 pr-2 shadow-card-subtle"
    >
      <AppView center className="mr-3.5 mt-0.5 size-11 rounded-full bg-surface-muted">
        <Icon name={LABEL_ICON[address.label] ?? 'mappin'} size={19} tone="foreground" />
      </AppView>
      <AppView className="flex-1 pr-1">
        <AppText numberOfLines={1} className="text-label-md font-bold text-foreground">
          {address.name}
        </AppText>
        <AppText numberOfLines={2} className="mt-0.5 text-paragraph-sm text-muted">
          {flat ? `${flat}, ${address.address}` : address.address}
        </AppText>
        {contact ? (
          <AppView row className="mt-2 items-center gap-1.5">
            <Icon name="person" size={13} tone="muted" />
            <AppText numberOfLines={1} className="flex-1 text-label-xs font-medium text-muted">
              {contact}
            </AppText>
          </AppView>
        ) : null}
      </AppView>
      <AppView row className="-mr-1 -mt-1 items-center">
        <SmallIconButton
          icon={address.isFavorite ? 'heart.fill' : 'heart'}
          tone="brand"
          label={address.isFavorite ? 'Remove from favourites' : 'Add to favourites'}
          onPress={onToggleFavorite}
        />
        <CloseButton
          onPress={onDelete}
          label={`Delete ${address.name}`}
          tone="icon-subtle"
          className="size-9"
        />
      </AppView>
    </AppView>
  );
}

export function SavedAddressesScreen() {
  const router = useRouter();
  const { addresses, isPending, isError, errorMessage, refetch, toggleFavorite, confirmDelete } =
    useSavedAddressesList();
  const { refreshing, refresh } = usePullToRefresh();
  const onRefresh = () => void refresh(() => refetch({ throwOnError: true }));
  const rows = buildRows(addresses);
  const { scrollY, scrollRef, onScroll } = useLargeTitle();

  const title = (
    <AppView className="mb-2 px-1">
      <LargeTitle title="Saved addresses" />
      <TripStatusStrip className="-mx-5" />
      <AppText className="mt-1 text-label-sm text-muted">
        Places you send from or to often, one tap away when booking
      </AppText>
    </AppView>
  );

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <LargeTitleBar title="Saved addresses" scrollY={scrollY} onBack={() => goBack(router)} />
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
              label="Try again"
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
              title="No saved addresses"
              subtitle="Tap the heart next to a place when you search for a pickup or drop to save it here."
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
          {rows.map((item) =>
            item.kind === 'section' ? (
              <AppText
                key={item.id}
                accessibilityRole="header"
                className="mb-2.5 mt-5 px-1 text-label-lg font-bold text-foreground"
              >
                {item.title}
              </AppText>
            ) : (
              <AnimatedView key={item.id} entering={listItemEnter(item.index)} className="mb-2.5">
                <AddressCard
                  address={item.address}
                  onToggleFavorite={() => toggleFavorite(item.address)}
                  onDelete={() => confirmDelete(item.address)}
                />
              </AnimatedView>
            ),
          )}
          <AppView row className="mt-3 self-center items-start gap-1.5 px-6">
            <AppView className="mt-0.5 shrink-0">
              <Icon name="heart" size={13} tone="subtle" />
            </AppView>
            <AppText className="shrink text-label-xs text-subtle">
              Tap the heart next to a place while searching to save it
            </AppText>
          </AppView>
        </LargeTitleScrollView>
      )}
    </AppView>
  );
}

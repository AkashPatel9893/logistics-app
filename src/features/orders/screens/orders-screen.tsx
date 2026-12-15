import { useState } from 'react';

import { useFloatingTabBarInset } from '@/components/layout/floating-tab-bar';
import { AppRefreshControl, EmptyState } from '@/components/feedback';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

import {
  AnimatedView,
  AppFlatList,
  AppScrollView,
  FocusAwareStatusBar,
  LargeTitle,
  LargeTitleBar,
} from '@/components/layout';
import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import type { Order } from '@/types/api-models';
import { fadeEnter, useSharedValue } from '@/theme/motion';
import { useRouter } from '@/services/navigation';
import { Alert } from '@/services/native/native';
import { haptics } from '@/services/native/haptics';
import { getErrorMessage } from '@/utils/error';
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh';
import { useCancelOrder } from '@/features/orders/api/use-order-queries';

import { useActiveRidesInset } from '../components/active-rides-dock';
import { CancelOrderButton } from '../components/cancel-order-button';
import { CancelTripSheet } from '../components/cancel-trip-sheet';
import { OrderHistoryRow, OrderHistoryRowSkeleton } from '../components/order-history-row';
import { RebookButton } from '../components/rebook-button';
import { useOrderHistoryRows } from '../hooks/use-order-history-rows';
import { canRebook, useRebook } from '../hooks/use-rebook';
import { isCancellableOrder } from '../order-stage-labels';

/** Still looking for a driver (or ran out of drivers): cancellable straight from the list. */
function canCancelFromList(order: Order): boolean {
  return order.status === 'searching' && !order.driver && isCancellableOrder(order.status);
}

function OrdersListFooter({
  isLoadError,
  hasNextPage,
  isFetchingNextPage,
  isFetchNextPageError,
  onLoadMore,
}: {
  isLoadError: boolean;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  isFetchNextPageError: boolean;
  onLoadMore: () => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      {isLoadError ? (
        <AppText className="py-3 text-center text-label-sm text-muted">
          {t('orders.loadError')}
        </AppText>
      ) : null}
      {hasNextPage ? (
        <AppPressable
          onPress={onLoadMore}
          disabled={isFetchingNextPage}
          className="min-h-11 items-center justify-center py-3"
        >
          <AppText className="text-label-md font-semibold text-foreground">
            {isFetchingNextPage ? t('common.loading') : t('orders.loadOlder')}
          </AppText>
        </AppPressable>
      ) : null}
      {isFetchNextPageError ? (
        <AppText className="text-center text-label-sm text-muted">
          {t('orders.loadOlderError')}
        </AppText>
      ) : null}
    </>
  );
}

/** "In progress" with nothing running: a card that sends you to book one. */
function NoActiveOrderCard({ onBook }: { onBook: () => void }) {
  const { t } = useTranslation();
  return (
    <AppPressable
      onPress={onBook}
      pressScale={0.98}
      accessibilityRole="button"
      accessibilityLabel={`${t('orders.noActiveTitle')}. ${t('orders.bookDelivery')}`}
      className="flex-row items-center rounded-3xl border border-border/60 bg-surface p-3 shadow-card-subtle"
    >
      <AppView center className="mr-3.5 size-[56px] rounded-2xl bg-brand-soft">
        <Icon name="box.truck" size={24} tone="brand" />
      </AppView>
      <AppView className="flex-1">
        <AppText className="text-label-md font-bold text-foreground">
          {t('orders.noActiveTitle')}
        </AppText>
        <AppView row className="mt-0.5 items-center gap-1">
          <AppText className="text-label-sm font-medium text-muted">
            {t('orders.bookDelivery')}
          </AppText>
          <Icon name="arrow.right" size={14} tone="muted" />
        </AppView>
      </AppView>
    </AppPressable>
  );
}

export function OrdersScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const tabBarInset = useFloatingTabBarInset();
  const activeRidesInset = useActiveRidesInset();
  const { rows, ordersQuery } = useOrderHistoryRows();
  const { rebook, rebookingId } = useRebook();
  const cancelOrder = useCancelOrder();
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);

  const submitCancel = ({ code, text }: { code: string; text: string }) => {
    if (!cancelTarget) return;
    cancelOrder.mutate(
      { id: cancelTarget.id, reasonCode: code, reasonText: text },
      {
        onSuccess: () => {
          haptics.success();
          setCancelTarget(null);
        },
        onError: (error) => Alert.alert('Something went wrong', getErrorMessage(error)),
      },
    );
  };

  const openOrder = (order: Order) => {
    router.push({ pathname: '/order-tracking', params: { orderId: order.id } });
  };

  // A long, paged list stays a list; its scroll position drives the title (no snapping).
  const scrollY = useSharedValue(0);
  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) =>
    scrollY.set(event.nativeEvent.contentOffset.y);

  // The spinner shows only for a pull: background refetches (focus, polling) must not set it,
  // or iOS leaves it stuck on screen with the list pushed down after coming back from a trip.
  const { refreshing, refresh } = usePullToRefresh();
  const onRefresh = () => void refresh(() => ordersQuery.refetch({ throwOnError: true }));

  const isAllEmpty = !ordersQuery.isPending && rows.length === 1 && rows[0].kind === 'empty-all';

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <LargeTitleBar title={t('orders.title')} scrollY={scrollY} />
      {isAllEmpty ? (
        <AppScrollView
          onScroll={onScroll}
          scrollEventThrottle={16}
          contentContainerClassName="px-5"
          contentContainerStyle={{ paddingBottom: tabBarInset + 24 + activeRidesInset }}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <LargeTitle title={t('orders.title')} className="mb-5" />
          <AppView className="flex-1 justify-center pb-12">
            <EmptyState
              illustration="orders"
              title={t('orders.emptyTitle')}
              subtitle={t('orders.emptySubtitle')}
              actionLabel={t('orders.bookDelivery')}
              onAction={() => router.push('/home')}
            />
          </AppView>
        </AppScrollView>
      ) : (
        // One fade for the whole list when the orders arrive (skeletons → rows), instead of each
        // row sliding in on its own, which split the day cards into strips while they animated.
        <AnimatedView
          key={ordersQuery.isPending ? 'loading' : 'ready'}
          entering={fadeEnter()}
          className="flex-1"
        >
          <AppFlatList
            onScroll={onScroll}
            scrollEventThrottle={16}
            data={rows}
            keyExtractor={(item) => item.id}
            getItemType={(item) => item.kind}
            contentContainerClassName="px-5"
            contentContainerStyle={{ paddingBottom: tabBarInset + 24 + activeRidesInset }}
            refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            ListHeaderComponent={<LargeTitle title={t('orders.title')} className="mb-5" />}
            renderItem={({ item }) => {
              switch (item.kind) {
                case 'section':
                  return (
                    <AppText
                      accessibilityRole="header"
                      className={
                        item.isPast
                          ? 'mt-7 text-heading-xs font-bold text-foreground'
                          : 'mb-2 text-heading-xs font-bold text-foreground'
                      }
                    >
                      {item.isPast ? t('orders.past') : t('orders.inProgress')}
                    </AppText>
                  );
                case 'day':
                  return (
                    <AppText
                      accessibilityRole="header"
                      className="mb-3 mt-5 text-label-sm font-semibold text-muted"
                    >
                      {item.title}
                    </AppText>
                  );
                case 'skeleton':
                  return <OrderHistoryRowSkeleton timeline />;
                case 'empty-all':
                  return null;
                case 'empty-upcoming':
                  return <NoActiveOrderCard onBook={() => router.push('/home')} />;
                case 'empty-past':
                  return (
                    <EmptyState
                      illustration="orders"
                      compact
                      title="No past orders yet"
                      subtitle="Completed and cancelled trips will show up here."
                    />
                  );
                case 'order':
                  return (
                    <OrderHistoryRow
                      order={item.order}
                      onPress={openOrder}
                      showDate={!item.isPast}
                      timeline={{ isFirst: item.isFirst, isLast: item.isLast }}
                      action={
                        item.isPast && canRebook(item.order) ? (
                          <RebookButton
                            isBusy={rebookingId === item.order.id}
                            onPress={() => void rebook(item.order)}
                          />
                        ) : !item.isPast && canCancelFromList(item.order) ? (
                          <CancelOrderButton
                            isBusy={cancelOrder.isPending && cancelTarget?.id === item.order.id}
                            onPress={() => setCancelTarget(item.order)}
                          />
                        ) : undefined
                      }
                    />
                  );
              }
            }}
            ListFooterComponent={
              <OrdersListFooter
                isLoadError={ordersQuery.isError && !ordersQuery.data}
                hasNextPage={ordersQuery.hasNextPage}
                isFetchingNextPage={ordersQuery.isFetchingNextPage}
                isFetchNextPageError={ordersQuery.isFetchNextPageError}
                onLoadMore={() => void ordersQuery.fetchNextPage()}
              />
            }
          />
        </AnimatedView>
      )}
      <CancelTripSheet
        visible={cancelTarget !== null}
        onClose={() => setCancelTarget(null)}
        hasDriver={false}
        isCancelling={cancelOrder.isPending}
        onSubmit={submitCancel}
      />
    </AppView>
  );
}

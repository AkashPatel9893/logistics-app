import { AppRefreshControl, EmptyState, SkeletonCardList } from '@/components/feedback';
import {
  AppKeyboardAvoidingView,
  FocusAwareStatusBar,
  LargeTitle,
  LargeTitleBar,
  LargeTitleScrollView,
  useLargeTitle,
} from '@/components/layout';
import {
  ActionPill,
  AppText,
  AppTextInput,
  AppView,
  Button,
  Icon,
  CloseButton,
} from '@/components/ui';
import { cn } from '@/utils/cn';
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh';
import { getErrorMessage } from '@/utils/error';
import { goBack, useLocalSearchParams, useRouter } from '@/services/navigation';
import { useCoupons } from '@/features/trip/api/use-catalog-queries';

import { CouponCard } from '../components/coupon-card';
import { useCouponInput } from '../hooks/use-coupon-input';
import { TripStatusStrip } from '@/features/orders';

export function OffersScreen() {
  const router = useRouter();
  const { quoteId } = useLocalSearchParams<{ quoteId?: string }>();
  const coupons = useCoupons();
  const {
    appliedCode,
    code,
    error,
    isValidating,
    onChangeCode,
    applyCode,
    removeCode,
    handleTypedApply,
  } = useCouponInput(quoteId);

  const list = coupons.data ?? [];
  const { refreshing, refresh } = usePullToRefresh();
  const onRefresh = () =>
    void refresh(() => Promise.all([coupons.refetch({ throwOnError: true })]));

  const { scrollY, scrollRef, onScroll } = useLargeTitle();
  const canApply = code.trim().length > 0 && !isValidating;

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <LargeTitleBar
        title="Offers"
        scrollY={scrollY}
        leading={<CloseButton onPress={() => goBack(router)} />}
      />
      <AppKeyboardAvoidingView>
        <LargeTitleScrollView
          scrollRef={scrollRef}
          onScroll={onScroll}
          refreshControl={
            <AppRefreshControl
              enabled={list.length > 0}
              refreshing={refreshing}
              onRefresh={onRefresh}
            />
          }
          contentContainerClassName="pb-safe-offset-8"
        >
          <AppView className="px-4 pb-2">
            <LargeTitle title="Offers" className="mb-4 px-1" />
            <TripStatusStrip className="-mx-4 mb-2" />
            <AppView
              row
              className={cn(
                'min-h-14 items-center rounded-2xl border bg-surface pl-4 pr-1.5',
                error ? 'border-error' : 'border-border',
              )}
            >
              <Icon name="tag.fill" size={16} tone="muted" />
              <AppTextInput
                value={code}
                onChangeText={onChangeCode}
                placeholder="Enter a promo code"
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={32}
                returnKeyType="done"
                onSubmitEditing={handleTypedApply}
                accessibilityLabel="Coupon code"
                className={cn(
                  'ml-3 flex-1 self-stretch py-2 text-label-md font-semibold text-foreground',
                  code.length > 0 && 'tracking-wide',
                )}
              />
              <ActionPill
                label="Apply"
                variant="inverse"
                size="sm"
                disabled={!canApply}
                loading={isValidating}
                onPress={handleTypedApply}
                accessibilityLabel="Apply code"
                className="min-h-10 px-4"
              />
            </AppView>
            {error ? (
              <AppText className="mt-1.5 px-1 text-label-xs text-error">{error}</AppText>
            ) : null}
          </AppView>

          {coupons.isPending ? (
            <AppView className="px-4 pt-4">
              <SkeletonCardList count={4} />
            </AppView>
          ) : coupons.isError ? (
            <AppView className="items-center px-4 py-16">
              <AppText className="text-center text-label-sm text-muted">
                {getErrorMessage(coupons.error)}
              </AppText>
              <Button
                label="Try again"
                variant="primary"
                size="md"
                className="mt-4"
                onPress={() => coupons.refetch()}
              />
            </AppView>
          ) : list.length === 0 ? (
            <AppView className="flex-1 justify-center pb-16">
              <EmptyState
                illustration="offers"
                title="No active offers"
                subtitle="New discounts and promo codes will show up here, or enter a code above."
              />
            </AppView>
          ) : (
            <AppView className="px-4 pt-4">
              <AppView row className="mb-3 items-center justify-between gap-2 px-1">
                <AppText
                  accessibilityRole="header"
                  className="flex-1 text-label-lg font-bold text-foreground"
                >
                  Available offers
                </AppText>
                <AppText className="text-label-sm tabular-nums text-muted">{list.length}</AppText>
              </AppView>
              {list.map((coupon) => (
                <AppView key={coupon.code} className="mb-2.5">
                  <CouponCard
                    coupon={coupon}
                    isApplied={appliedCode?.toUpperCase() === coupon.code.toUpperCase()}
                    onApply={() => applyCode(coupon.code)}
                    onRemove={removeCode}
                  />
                </AppView>
              ))}
            </AppView>
          )}
        </LargeTitleScrollView>
      </AppKeyboardAvoidingView>
    </AppView>
  );
}

import { AppRefreshControl, AppSpinner, EmptyState, SkeletonCardList } from '@/components/feedback';
import {
  AnimatedView,
  AppFlatList,
  AppKeyboardAvoidingView,
  FocusAwareStatusBar,
} from '@/components/layout';
import {
  AppPressable,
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
import { listItemEnter } from '@/theme/motion';
import { goBack, useRouter } from '@/services/navigation';
import { useCoupons } from '@/features/trip/api/use-catalog-queries';

import { CouponCard } from '../components/coupon-card';
import { useCouponInput } from '../hooks/use-coupon-input';
import { TripStatusStrip } from '@/features/orders';

export function OffersScreen() {
  const router = useRouter();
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
  } = useCouponInput();

  const list = coupons.data ?? [];
  const { refreshing, refresh } = usePullToRefresh();
  const onRefresh = () =>
    void refresh(() => Promise.all([coupons.refetch({ throwOnError: true })]));

  const canApply = code.trim().length > 0 && !isValidating;

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <AppView className="h-14 justify-center px-2">
        <CloseButton onPress={() => goBack(router)} />
      </AppView>
      <TripStatusStrip />
      <AppKeyboardAvoidingView>
        <AppView className="px-4 pb-2">
          <AppText
            accessibilityRole="header"
            className="mb-4 px-1 text-[36px] font-bold tracking-tight text-foreground"
          >
            Offers
          </AppText>
          <AppView
            row
            className={cn(
              'h-14 items-center rounded-2xl border bg-surface pl-4 pr-1.5',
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
              returnKeyType="done"
              onSubmitEditing={handleTypedApply}
              accessibilityLabel="Coupon code"
              className="ml-3 flex-1 py-0 text-[16px] font-semibold tracking-wide text-foreground"
            />
            <AppPressable
              onPress={handleTypedApply}
              disabled={!canApply}
              accessibilityRole="button"
              accessibilityLabel="Apply code"
              accessibilityState={{ disabled: !canApply, busy: isValidating }}
              className="h-11 min-w-[76px] items-center justify-center rounded-xl px-3 active:bg-surface-muted"
            >
              {isValidating ? (
                <AppSpinner />
              ) : (
                <AppText
                  className={cn(
                    'text-[16px] font-semibold',
                    code.trim() ? 'text-foreground' : 'text-subtle',
                  )}
                >
                  Apply
                </AppText>
              )}
            </AppPressable>
          </AppView>
          {error ? <AppText className="mt-1.5 px-1 text-[12px] text-error">{error}</AppText> : null}
        </AppView>

        {coupons.isPending ? (
          <AppView className="px-4 pt-4">
            <SkeletonCardList count={4} />
          </AppView>
        ) : coupons.isError ? (
          <AppView className="items-center px-4 py-16">
            <AppText className="text-center text-[14px] text-muted">
              {getErrorMessage(coupons.error)}
            </AppText>
            <Button label="Try again" variant="ghost" size="sm" onPress={() => coupons.refetch()} />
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
          <AppFlatList
            refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            data={list}
            keyExtractor={(item) => item.code}
            contentContainerClassName="px-4 pb-safe-offset-8 pt-4"
            ListHeaderComponent={
              <AppView row className="mb-3 items-baseline justify-between px-1">
                <AppText
                  accessibilityRole="header"
                  className="text-[18px] font-bold text-foreground"
                >
                  Available offers
                </AppText>
                <AppText className="text-[14px] text-muted">{list.length}</AppText>
              </AppView>
            }
            renderItem={({ item: coupon, index }) => (
              <AnimatedView entering={listItemEnter(index)} className="mb-2.5">
                <CouponCard
                  coupon={coupon}
                  isApplied={appliedCode?.toUpperCase() === coupon.code.toUpperCase()}
                  onApply={() => applyCode(coupon.code)}
                  onRemove={removeCode}
                />
              </AnimatedView>
            )}
          />
        )}
      </AppKeyboardAvoidingView>
    </AppView>
  );
}

import { AppRefreshControl, Skeleton } from '@/components/feedback';
import {
  AnimatedView,
  AppScrollView,
  FocusAwareStatusBar,
  ScreenHeader,
} from '@/components/layout';
import { AppPressable, AppText, AppView, Card, Icon, IconBadge } from '@/components/ui';
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh';
import { OrderCard, OrderCardSkeleton, TripStatusStrip } from '@/features/orders';
import { enterFromBelow } from '@/theme/motion';
import { goBack, useRouter } from '@/services/navigation';

import { useSupportTickets } from '../api/use-support-queries';
import { ContactButton } from '../components/contact-button';
import { MyTickets } from '../components/my-tickets';
import { ReportIssueSheet } from '../components/report-issue-sheet';
import { useSupportScreen } from '../hooks/use-support-screen';

function SectionTitle({ children }: { children: string }) {
  return (
    <AppText accessibilityRole="header" className="mb-3 text-[17px] font-bold text-foreground">
      {children}
    </AppText>
  );
}

export function SupportScreen() {
  const router = useRouter();
  const {
    orderId,
    order,
    orderPending,
    support,
    isSupportPending,
    refetchSupport,
    reportFor,
    setReportFor,
    handleCall,
    handleEmail,
    handleWhatsApp,
    handleOpenFaq,
    refetchAll,
  } = useSupportScreen();
  const tickets = useSupportTickets();
  const { refreshing, refresh } = usePullToRefresh();
  const onRefresh = () => void refresh(refetchAll);

  return (
    <AppView className="flex-1 bg-grouped">
      <FocusAwareStatusBar />
      <ScreenHeader title="Help & support" onBack={() => goBack(router)} className="pb-3" />
      <TripStatusStrip />

      <AppScrollView
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerClassName="px-4 pb-safe-offset-6"
      >
        <AppView className="mb-6 px-1">
          <AppText className="text-[24px] font-extrabold tracking-tight text-foreground">
            How can we help?
          </AppText>
          <AppText className="mt-1 text-[14px] leading-[20px] text-muted">
            Report a problem with a trip, reach our team, or find a quick answer.
          </AppText>
        </AppView>

        {orderPending ? (
          <AppView className="mb-6">
            <Skeleton className="mb-3 h-5 w-52 rounded-md" />
            <OrderCardSkeleton />
          </AppView>
        ) : order ? (
          <AnimatedView entering={enterFromBelow(0)} className="mb-6">
            <SectionTitle>
              {orderId ? 'Help with this trip' : 'Need help with a recent trip?'}
            </SectionTitle>
            <OrderCard
              order={order}
              onPress={(selected) =>
                router.push({ pathname: '/order-tracking', params: { orderId: selected.id } })
              }
              action={
                <AppPressable
                  onPress={() => setReportFor(order)}
                  accessibilityRole="button"
                  accessibilityLabel={`Report an issue with trip ${order.number}`}
                  className="flex-row items-center gap-1.5 rounded-xl border border-brand px-3.5 py-2"
                >
                  <Icon name="exclamationmark.bubble.fill" size={14} tone="brand" />
                  <AppText className="text-[13px] font-bold text-brand-strong">
                    Report issue
                  </AppText>
                </AppPressable>
              }
            />
            {orderId ? null : (
              <AppPressable
                onPress={() => router.push('/orders')}
                accessibilityRole="button"
                className="flex-row items-center justify-center gap-1 py-1"
              >
                <AppText className="text-[13px] font-bold text-brand-strong">
                  See all orders
                </AppText>
                <Icon name="chevron.right" size={13} tone="brand" />
              </AppPressable>
            )}
          </AnimatedView>
        ) : null}

        <AnimatedView entering={enterFromBelow(1)} className="mb-6">
          <SectionTitle>Your requests</SectionTitle>
          <MyTickets
            tickets={tickets.data ?? []}
            isPending={tickets.isPending}
            isError={tickets.isError}
            onRetry={() => void tickets.refetch()}
            onSelectTicket={(ticketId) =>
              router.push({ pathname: '/support-ticket', params: { ticketId } })
            }
          />
        </AnimatedView>

        <AnimatedView entering={enterFromBelow(1)} className="mb-6">
          <SectionTitle>Contact us</SectionTitle>
          {isSupportPending ? (
            <AppView row className="gap-3">
              {[0, 1, 2].map((key) => (
                <Skeleton key={key} className="h-[76px] flex-1 rounded-2xl" />
              ))}
            </AppView>
          ) : support ? (
            <AppView row className="gap-3">
              {support.phone?.trim() ? (
                <ContactButton icon="phone.fill" label="Call us" onPress={handleCall} />
              ) : null}
              {support.email?.trim() ? (
                <ContactButton icon="envelope.fill" label="Email us" onPress={handleEmail} />
              ) : null}
              {support.whatsapp ? (
                <ContactButton icon="message.fill" label="WhatsApp" onPress={handleWhatsApp} />
              ) : null}
            </AppView>
          ) : (
            <AppPressable onPress={() => refetchSupport()} className="rounded-2xl bg-surface p-4">
              <AppText className="text-[13px] text-muted">
                Contact details could not be loaded. Tap to retry.
              </AppText>
            </AppPressable>
          )}
        </AnimatedView>

        {support?.faqUrl ? (
          <AnimatedView entering={enterFromBelow(2)}>
            <SectionTitle>Quick answers</SectionTitle>
            <AppPressable
              onPress={handleOpenFaq}
              accessibilityRole="link"
              accessibilityLabel="Open the help centre"
            >
              <Card variant="elevated" className="flex-row items-center rounded-3xl p-4">
                <IconBadge
                  name="questionmark.circle"
                  tone="brand"
                  iconSize={18}
                  className="mr-3.5 size-10 rounded-xl bg-brand-soft"
                />
                <AppView className="flex-1 pr-2">
                  <AppText className="text-[15px] font-semibold text-foreground">
                    Help centre
                  </AppText>
                  <AppText className="mt-0.5 text-[12px] text-muted">
                    Answers to common questions
                  </AppText>
                </AppView>
                <Icon name="chevron.right" size={15} tone="icon-subtle" />
              </Card>
            </AppPressable>
          </AnimatedView>
        ) : null}
      </AppScrollView>

      <ReportIssueSheet order={reportFor} onClose={() => setReportFor(null)} />
    </AppView>
  );
}

import { useRef } from 'react';

import { AppRefreshControl, Skeleton } from '@/components/feedback';
import {
  AnimatedView,
  FocusAwareStatusBar,
  LargeTitle,
  LargeTitleBar,
  LargeTitleScrollView,
  useLargeTitle,
} from '@/components/layout';
import { AppPressable, AppText, AppView, Icon, CloseButton } from '@/components/ui';
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh';
import { HelpTripList, HelpTripListSkeleton } from '@/features/orders';
import { enterFromBelow } from '@/theme/motion';
import { goBack, useRouter } from '@/services/navigation';

import { useSupportTickets } from '../api/use-support-queries';
import { ContactButton } from '../components/contact-button';
import { MyTickets } from '../components/my-tickets';
import { ReportIssueSheet } from '../components/report-issue-sheet';
import { useSupportScreen } from '../hooks/use-support-screen';

function SectionHeader({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <AppView row className="mb-3 mt-8 items-center justify-between">
      <AppText
        accessibilityRole="header"
        className="text-heading-sm font-bold tracking-tight text-foreground"
      >
        {title}
      </AppText>
      {action && onAction ? (
        <AppPressable onPress={onAction} hitSlop={8} accessibilityRole="button" className="py-1">
          <AppText className="text-label-md font-medium text-foreground">{action}</AppText>
        </AppPressable>
      ) : null}
    </AppView>
  );
}

/**
 * Help: a close button with a "Messages" pill (jumps to your requests, shown once there are any), a large title, then
 * "Select a trip" (the latest three, or the trip it was opened from; tapping one reports an issue
 * with it), your requests, and two-up tiles to reach us or open the help centre.
 */
export function SupportScreen() {
  const router = useRouter();
  const {
    orderId,
    trips,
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
  const { scrollY, scrollRef, onScroll } = useLargeTitle();
  const requestsY = useRef(0);
  const openTickets = (tickets.data ?? []).length;

  return (
    <AppView className="flex-1 bg-background pt-safe">
      <FocusAwareStatusBar />
      <LargeTitleBar
        title="Help"
        scrollY={scrollY}
        leading={<CloseButton onPress={() => goBack(router)} />}
        right={
          // Jumps to your requests; with none there is nothing to jump to.
          openTickets > 0 ? (
            <AppPressable
              onPress={() => scrollRef.current?.scrollTo({ y: requestsY.current, animated: true })}
              accessibilityRole="button"
              accessibilityLabel={`Messages, ${openTickets} request${openTickets > 1 ? 's' : ''}`}
              className="mr-2 flex-row items-center gap-2 rounded-full bg-surface-muted px-4 py-2.5"
            >
              <Icon name="envelope.fill" size={16} tone="foreground" />
              <AppText className="text-label-md font-medium text-foreground">Messages</AppText>
            </AppPressable>
          ) : undefined
        }
      />

      <LargeTitleScrollView
        scrollRef={scrollRef}
        onScroll={onScroll}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerClassName="px-5 pb-safe-offset-8"
      >
        <LargeTitle title="Help" />

        {orderPending ? (
          <AppView>
            <SectionHeader title="Select a trip" />
            <HelpTripListSkeleton />
          </AppView>
        ) : trips.length ? (
          <AnimatedView entering={enterFromBelow(0)}>
            <SectionHeader
              title={orderId ? 'This trip' : 'Select a trip'}
              action={orderId ? undefined : 'View all'}
              onAction={() => router.push('/orders')}
            />
            <HelpTripList trips={trips} onPress={setReportFor} />
          </AnimatedView>
        ) : null}

        <AnimatedView
          entering={enterFromBelow(1)}
          onLayout={(event) => {
            requestsY.current = event.nativeEvent.layout.y;
          }}
        >
          <SectionHeader title="Your requests" />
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

        <AnimatedView entering={enterFromBelow(2)}>
          <SectionHeader title="Get in touch" />
          {isSupportPending ? (
            <AppView row className="flex-wrap justify-between gap-y-3">
              {[0, 1, 2, 3].map((key) => (
                <Skeleton key={key} className="h-[76px] w-[48%] rounded-3xl" />
              ))}
            </AppView>
          ) : support ? (
            <AppView row className="flex-wrap justify-between gap-y-3">
              {support.phone?.trim() ? (
                <ContactButton icon="phone.fill" label="Call us" onPress={handleCall} />
              ) : null}
              {support.email?.trim() ? (
                <ContactButton icon="envelope.fill" label="Email us" onPress={handleEmail} />
              ) : null}
              {support.whatsapp ? (
                <ContactButton icon="message.fill" label="WhatsApp" onPress={handleWhatsApp} />
              ) : null}
              {support.faqUrl ? (
                <ContactButton
                  icon="questionmark.circle"
                  label="Help centre"
                  onPress={handleOpenFaq}
                />
              ) : null}
            </AppView>
          ) : (
            <AppPressable
              onPress={() => refetchSupport()}
              className="rounded-3xl border border-border/60 bg-surface p-4"
            >
              <AppText className="text-label-sm text-muted">
                Contact details could not be loaded. Tap to retry.
              </AppText>
            </AppPressable>
          )}
        </AnimatedView>
      </LargeTitleScrollView>

      <ReportIssueSheet order={reportFor} onClose={() => setReportFor(null)} />
    </AppView>
  );
}

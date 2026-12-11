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
import {
  ActionPill,
  AppPressable,
  AppText,
  AppView,
  CloseButton,
  type IconName,
} from '@/components/ui';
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

  const contactItems: { key: string; icon: IconName; label: string; onPress: () => void }[] = [];
  if (support?.phone?.trim()) {
    contactItems.push({ key: 'phone', icon: 'phone.fill', label: 'Call us', onPress: handleCall });
  }
  if (support?.email?.trim()) {
    contactItems.push({
      key: 'email',
      icon: 'envelope.fill',
      label: 'Email us',
      onPress: handleEmail,
    });
  }
  if (support?.whatsapp) {
    contactItems.push({
      key: 'whatsapp',
      icon: 'message.fill',
      label: 'WhatsApp',
      onPress: handleWhatsApp,
    });
  }
  if (support?.faqUrl) {
    contactItems.push({
      key: 'faq',
      icon: 'questionmark.circle',
      label: 'Help centre',
      onPress: handleOpenFaq,
    });
  }
  const contactRows: (typeof contactItems)[] = [];
  for (let i = 0; i < contactItems.length; i += 2) {
    contactRows.push(contactItems.slice(i, i + 2));
  }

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
            <ActionPill
              label="Messages"
              icon="envelope.fill"
              variant="muted"
              size="md"
              accessibilityLabel={`Messages, ${openTickets} request${openTickets > 1 ? 's' : ''}`}
              onPress={() => scrollRef.current?.scrollTo({ y: requestsY.current, animated: true })}
              className="mr-2"
            />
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
            <AppView className="gap-3">
              {[0, 1].map((row) => (
                <AppView key={row} row className="gap-3">
                  <Skeleton className="h-[76px] flex-1 rounded-3xl" />
                  <Skeleton className="h-[76px] flex-1 rounded-3xl" />
                </AppView>
              ))}
            </AppView>
          ) : support ? (
            <AppView className="gap-3">
              {contactRows.map((pair, rowIndex) => (
                <AppView key={pair[0]?.key ?? rowIndex} row className="items-stretch gap-3">
                  {pair.map((item) => (
                    <ContactButton
                      key={item.key}
                      icon={item.icon}
                      label={item.label}
                      onPress={item.onPress}
                    />
                  ))}
                  {pair.length === 1 ? <AppView className="flex-1" /> : null}
                </AppView>
              ))}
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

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
  Icon,
  IconBadge,
  type IconName,
} from '@/components/ui';
import { HelpTripList, HelpTripListSkeleton } from '@/features/orders';
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh';
import { useTranslation } from '@/lib/i18n';
import { goBack, useRouter } from '@/services/navigation';
import { enterFromBelow } from '@/theme/motion';

import { useSupportTickets } from '../api/use-support-queries';
import { ContactButton } from '../components/contact-button';
import { LiveChatHeroCard } from '../components/live-chat-hero-card';
import { MyTickets } from '../components/my-tickets';
import { ReportIssueSheet } from '../components/report-issue-sheet';
import { useSupportScreen } from '../hooks/use-support-screen';
import { isTicketDone } from '../ticket-status';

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
          <AppText className="text-label-md font-medium text-brand-strong">{action}</AppText>
        </AppPressable>
      ) : null}
    </AppView>
  );
}

/**
 * Help: 24×7 live support chat hero, open-request pill (counts only open tickets),
 * trip + general/account issue reporting, recent tickets with "View all tickets",
 * and contact channels.
 */
export function SupportScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const {
    orderId,
    trips,
    orderPending,
    support,
    isSupportPending,
    refetchSupport,
    reportSheetOpen,
    reportFor,
    openReportForTrip,
    openGeneralReport,
    closeReportSheet,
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
  const allTickets = tickets.data ?? [];
  const openTickets = allTickets.filter((t) => !isTicketDone(t.status)).length;

  const openLiveChat = () => {
    router.push(orderId ? { pathname: '/support-chat', params: { orderId } } : '/support-chat');
  };

  const contactItems: { key: string; icon: IconName; label: string; onPress: () => void }[] = [];
  if (support?.phone?.trim()) {
    contactItems.push({
      key: 'phone',
      icon: 'phone.fill',
      label: t('support.callUs'),
      onPress: handleCall,
    });
  }
  if (support?.email?.trim()) {
    contactItems.push({
      key: 'email',
      icon: 'envelope.fill',
      label: t('support.emailUs'),
      onPress: handleEmail,
    });
  }
  if (support?.whatsapp?.trim()) {
    contactItems.push({
      key: 'whatsapp',
      icon: 'message.fill',
      label: t('support.whatsapp'),
      onPress: handleWhatsApp,
    });
  }
  if (support?.faqUrl?.trim()) {
    contactItems.push({
      key: 'faq',
      icon: 'questionmark.circle',
      label: t('support.helpCentre'),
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
        title={t('account.help')}
        scrollY={scrollY}
        leading={<CloseButton onPress={() => goBack(router)} />}
        right={
          openTickets > 0 ? (
            <ActionPill
              label={t('support.openCount', { count: openTickets })}
              icon="envelope.fill"
              variant="muted"
              size="sm"
              accessibilityLabel={t('support.openCount', { count: openTickets })}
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
        <LargeTitle title={t('account.help')} />

        <AnimatedView entering={enterFromBelow(0)}>
          <LiveChatHeroCard onPress={openLiveChat} />
        </AnimatedView>

        {orderPending ? (
          <AppView>
            <SectionHeader title={t('support.selectTrip')} />
            <HelpTripListSkeleton />
          </AppView>
        ) : (
          <AnimatedView entering={enterFromBelow(1)}>
            <SectionHeader
              title={
                trips.length
                  ? orderId
                    ? t('support.thisTrip')
                    : t('support.selectTrip')
                  : t('support.reportAnIssue')
              }
              action={!orderId && trips.length ? t('common.viewAll') : undefined}
              onAction={!orderId && trips.length ? () => router.push('/orders') : undefined}
            />
            {trips.length ? <HelpTripList trips={trips} onPress={openReportForTrip} /> : null}
            <AppPressable
              onPress={openGeneralReport}
              pressScale={0.98}
              accessibilityRole="button"
              accessibilityLabel={t('support.generalAccountIssue')}
              className={`flex-row items-center gap-3 rounded-3xl border border-border/60 bg-surface px-4 py-3.5 shadow-card-subtle ${
                trips.length ? 'mt-3' : ''
              }`}
            >
              <IconBadge
                name="person.fill"
                size="sm"
                shape="rounded"
                tone="brand-strong"
                className="bg-brand-soft"
              />
              <AppView className="flex-1">
                <AppText className="text-label-md font-semibold text-foreground">
                  {t('support.generalAccountIssue')}
                </AppText>
                <AppText className="mt-0.5 text-label-xs text-muted">
                  {t('support.generalAccountSubtitle')}
                </AppText>
              </AppView>
              <Icon name="chevron.right" size={14} tone="icon-subtle" />
            </AppPressable>
          </AnimatedView>
        )}

        <AnimatedView
          entering={enterFromBelow(2)}
          onLayout={(event) => {
            requestsY.current = event.nativeEvent.layout.y;
          }}
        >
          <SectionHeader
            title={t('support.yourRequests')}
            action={allTickets.length > 0 ? t('support.viewAllTickets') : undefined}
            onAction={allTickets.length > 0 ? () => router.push('/support-tickets') : undefined}
          />
          <MyTickets
            tickets={allTickets}
            isPending={tickets.isPending}
            isError={tickets.isError}
            onRetry={() => void tickets.refetch()}
            onSelectTicket={(ticketId) =>
              router.push({ pathname: '/support-ticket', params: { ticketId } })
            }
            onViewAll={() => router.push('/support-tickets')}
          />
        </AnimatedView>

        {isSupportPending || !support || contactItems.length > 0 ? (
          <AnimatedView entering={enterFromBelow(3)}>
            <SectionHeader title={t('support.getInTouch')} />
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
                  {t('support.contactLoadError')}
                </AppText>
              </AppPressable>
            )}
          </AnimatedView>
        ) : null}
      </LargeTitleScrollView>

      <ReportIssueSheet
        visible={reportSheetOpen}
        order={reportFor}
        trips={trips}
        onClose={closeReportSheet}
      />
    </AppView>
  );
}

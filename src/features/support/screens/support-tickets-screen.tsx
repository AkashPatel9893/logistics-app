import { useState } from 'react';

import { AppRefreshControl, Skeleton } from '@/components/feedback';
import { AppScrollView, FocusAwareStatusBar, ScreenHeader } from '@/components/layout';
import {
  ActionPill,
  AppPressable,
  AppText,
  AppView,
  Button,
  ChoiceChip,
  Icon,
  StatusTag,
} from '@/components/ui';
import { useOrderHistory } from '@/features/orders';
import { useSupportTickets } from '@/features/support/api/use-support-queries';
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh';
import { goBack, useRouter } from '@/services/navigation';
import type { SupportTicketSummary } from '@/types/api-models';
import { formatShortDate } from '@/utils/format';

import { ReportIssueSheet } from '../components/report-issue-sheet';
import {
  isTicketDone,
  ticketCategoryLabel,
  ticketPriorityLabel,
  ticketStatusLabel,
  ticketStatusTone,
} from '../ticket-status';

type TicketFilter = 'all' | 'open' | 'closed';

function TicketCard({ ticket, onPress }: { ticket: SupportTicketSummary; onPress: () => void }) {
  const priorityLabel = ticketPriorityLabel(ticket.priority);

  return (
    <AppPressable
      onPress={onPress}
      pressScale={0.98}
      accessibilityRole="button"
      accessibilityLabel={`Request ${ticket.number}, ${ticket.subject}, ${ticketStatusLabel(ticket.status)}`}
      className="rounded-3xl border border-border/60 bg-surface p-4 shadow-card-subtle"
    >
      <AppView row className="items-center justify-between gap-2">
        <AppView row className="flex-1 flex-wrap items-center gap-1.5">
          {ticket.category ? (
            <StatusTag label={ticketCategoryLabel(ticket.category)} tone="neutral" />
          ) : null}
          {priorityLabel ? (
            <StatusTag
              label={priorityLabel}
              tone={ticket.priority === 'URGENT' ? 'danger' : 'warning'}
            />
          ) : null}
        </AppView>
        <StatusTag
          label={ticketStatusLabel(ticket.status)}
          tone={ticketStatusTone(ticket.status)}
        />
      </AppView>

      <AppText numberOfLines={2} className="mt-2.5 text-label-md font-bold text-foreground">
        {ticket.subject}
      </AppText>

      {ticket.resolutionNote ? (
        <AppText numberOfLines={2} className="mt-1 text-paragraph-xs text-muted">
          {ticket.resolutionNote}
        </AppText>
      ) : null}

      <AppView row className="mt-3 items-center justify-between border-t border-divider pt-2.5">
        <AppText className="text-label-xs text-muted">
          {ticket.number}
          {ticket.createdAt ? ` · ${formatShortDate(ticket.createdAt)}` : ''}
        </AppText>
        <AppView row className="items-center gap-1">
          <AppText className="text-label-xs font-semibold text-brand-strong">Open</AppText>
          <Icon name="chevron.right" size={12} tone="brand-strong" />
        </AppView>
      </AppView>
    </AppPressable>
  );
}

/**
 * Full support ticket history without any cap: filterable by All / Open / Closed,
 * with status & category pills and tap-to-open `/support-ticket`.
 */
export function SupportTicketsScreen() {
  const router = useRouter();
  const ticketsQuery = useSupportTickets();
  const history = useOrderHistory();
  const { refreshing, refresh } = usePullToRefresh();
  const [filter, setFilter] = useState<TicketFilter>('all');
  const [reportOpen, setReportOpen] = useState(false);

  const allTickets = ticketsQuery.data ?? [];
  const openTickets = allTickets.filter((t) => !isTicketDone(t.status));
  const closedTickets = allTickets.filter((t) => isTicketDone(t.status));
  const filtered =
    filter === 'open' ? openTickets : filter === 'closed' ? closedTickets : allTickets;
  const recentTrips = (history.data?.pages[0]?.items ?? []).slice(0, 5);

  const onRefresh = () => void refresh(() => ticketsQuery.refetch({ throwOnError: true }));

  return (
    <AppView className="flex-1 bg-background">
      <FocusAwareStatusBar />
      <ScreenHeader
        title="Your requests"
        onBack={() => goBack(router)}
        right={
          <ActionPill
            label="New"
            icon="plus"
            size="sm"
            variant="inverse"
            onPress={() => setReportOpen(true)}
          />
        }
      />

      <AppView row className="gap-2 px-5 pb-3">
        <ChoiceChip
          size="sm"
          label={`All (${allTickets.length})`}
          selected={filter === 'all'}
          onPress={() => setFilter('all')}
        />
        <ChoiceChip
          size="sm"
          label={`Open (${openTickets.length})`}
          selected={filter === 'open'}
          onPress={() => setFilter('open')}
        />
        <ChoiceChip
          size="sm"
          label={`Closed (${closedTickets.length})`}
          selected={filter === 'closed'}
          onPress={() => setFilter('closed')}
        />
      </AppView>

      <AppScrollView
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerClassName="gap-3 px-5 pb-safe-offset-8 pt-1"
      >
        {ticketsQuery.isPending ? (
          <AppView className="gap-3">
            {[0, 1, 2, 3].map((idx) => (
              <Skeleton key={idx} className="h-[118px] rounded-3xl" />
            ))}
          </AppView>
        ) : ticketsQuery.isError && !ticketsQuery.data ? (
          <AppView className="items-center gap-3 rounded-3xl border border-border/60 bg-surface p-6 shadow-card-subtle">
            <AppText className="text-center text-label-md text-muted">
              Could not load your requests.
            </AppText>
            <Button label="Try again" size="md" onPress={() => void ticketsQuery.refetch()} />
          </AppView>
        ) : filtered.length === 0 ? (
          <AppView className="items-center gap-3 rounded-3xl border border-border/60 bg-surface p-6 shadow-card-subtle">
            <Icon name="envelope.fill" size={28} tone="muted" />
            <AppText className="text-center text-label-md font-semibold text-foreground">
              {filter === 'open'
                ? 'No open requests'
                : filter === 'closed'
                  ? 'No closed requests yet'
                  : 'No support requests yet'}
            </AppText>
            <AppText className="text-center text-paragraph-sm text-muted">
              Chat with our 24×7 assistant or report an issue and we will keep track of it here.
            </AppText>
            <AppView row className="mt-1 gap-2.5">
              <Button
                label="Live chat"
                variant="primary"
                size="sm"
                onPress={() => router.push('/support-chat')}
              />
              <Button
                label="Report issue"
                variant="secondary"
                size="sm"
                onPress={() => setReportOpen(true)}
              />
            </AppView>
          </AppView>
        ) : (
          filtered.map((ticket) => (
            <TicketCard
              key={ticket.id}
              ticket={ticket}
              onPress={() =>
                router.push({ pathname: '/support-ticket', params: { ticketId: ticket.id } })
              }
            />
          ))
        )}
      </AppScrollView>

      <ReportIssueSheet
        visible={reportOpen}
        order={null}
        trips={recentTrips}
        onClose={() => setReportOpen(false)}
      />
    </AppView>
  );
}

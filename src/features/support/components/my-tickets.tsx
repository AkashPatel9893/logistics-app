import { Skeleton } from '@/components/feedback';
import { AppPressable, AppText, AppView, Icon, StatusTag } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import type { SupportTicketSummary } from '@/types/api-models';
import { formatShortDate } from '@/utils/format';

import { ticketCategoryLabel, ticketStatusLabel, ticketStatusTone } from '../ticket-status';

const DEFAULT_SHOWN = 5;

export interface MyTicketsProps {
  tickets: SupportTicketSummary[];
  isPending: boolean;
  isError: boolean;
  limit?: number;
  onRetry: () => void;
  onSelectTicket: (ticketId: string) => void;
  onViewAll?: () => void;
}

export function MyTickets({
  tickets,
  isPending,
  isError,
  limit = DEFAULT_SHOWN,
  onRetry,
  onSelectTicket,
  onViewAll,
}: MyTicketsProps) {
  const { t } = useTranslation();
  if (isPending) return <Skeleton className="h-[68px] rounded-3xl" />;
  if (isError) {
    return (
      <AppPressable
        onPress={onRetry}
        className="rounded-3xl border border-border/60 bg-surface p-4 shadow-card-subtle"
      >
        <AppText className="text-label-sm text-muted">{t('support.requestsLoadError')}</AppText>
      </AppPressable>
    );
  }
  if (!tickets.length) {
    return (
      <AppView className="rounded-3xl border border-border/60 bg-surface p-4 shadow-card-subtle">
        <AppText className="text-label-sm text-muted">{t('support.noRequestsYet')}</AppText>
      </AppView>
    );
  }

  const shown = tickets.slice(0, limit);
  const hasMore = tickets.length > shown.length;

  return (
    <AppView className="overflow-hidden rounded-3xl border border-border/60 bg-surface shadow-card-subtle">
      {shown.map((ticket, i) => (
        <AppPressable
          key={ticket.id}
          onPress={() => onSelectTicket(ticket.id)}
          accessibilityRole="button"
          accessibilityLabel={`${t('support.requestNumber', { number: ticket.number })}, ${ticket.subject}, ${ticketStatusLabel(ticket.status)}`}
          className={`flex-row items-center px-4 py-3.5 ${i > 0 ? 'border-t border-divider' : ''}`}
        >
          <AppView className="flex-1 pr-2">
            <AppText numberOfLines={1} className="text-label-md font-semibold text-foreground">
              {ticket.subject}
            </AppText>
            <AppText numberOfLines={1} className="mt-0.5 text-label-xs text-muted">
              {ticket.number}
              {ticket.category ? ` · ${ticketCategoryLabel(ticket.category)}` : ''}
              {ticket.createdAt ? ` · ${formatShortDate(ticket.createdAt)}` : ''}
            </AppText>
          </AppView>
          <StatusTag
            label={ticketStatusLabel(ticket.status)}
            tone={ticketStatusTone(ticket.status)}
            className="mr-2 self-center"
          />
          <Icon name="chevron.right" size={13} tone="icon-subtle" />
        </AppPressable>
      ))}
      {hasMore && onViewAll ? (
        <AppPressable
          onPress={onViewAll}
          accessibilityRole="button"
          accessibilityLabel={t('support.viewAllTicketsCount', { count: tickets.length })}
          className="flex-row items-center justify-between border-t border-divider bg-surface-muted/40 px-4 py-3.5 active:bg-surface-muted"
        >
          <AppText className="text-label-sm font-semibold text-brand-strong">
            {t('support.viewAllTicketsCount', { count: tickets.length })}
          </AppText>
          <Icon name="chevron.right" size={14} tone="brand-strong" />
        </AppPressable>
      ) : null}
    </AppView>
  );
}

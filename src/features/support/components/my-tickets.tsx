import { Skeleton } from '@/components/feedback';
import { AppPressable, AppText, AppView, Icon } from '@/components/ui';
import type { SupportTicketSummary } from '@/types/api-models';
import { formatShortDate } from '@/utils/format';

import { isTicketDone, ticketStatusLabel } from '../ticket-status';

const SHOWN = 5;

export interface MyTicketsProps {
  tickets: SupportTicketSummary[];
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
  onSelectTicket: (ticketId: string) => void;
}

export function MyTickets({
  tickets,
  isPending,
  isError,
  onRetry,
  onSelectTicket,
}: MyTicketsProps) {
  if (isPending) return <Skeleton className="h-[68px] rounded-3xl" />;
  if (isError) {
    return (
      <AppPressable
        onPress={onRetry}
        className="rounded-3xl border border-border/60 bg-surface shadow-card-subtle p-4"
      >
        <AppText className="text-label-sm text-muted">
          Your requests could not be loaded. Tap to retry.
        </AppText>
      </AppPressable>
    );
  }
  if (!tickets.length) {
    return (
      <AppView className="rounded-3xl border border-border/60 bg-surface shadow-card-subtle p-4">
        <AppText className="text-label-sm text-muted">
          No requests yet. Issues you report show here with our replies.
        </AppText>
      </AppView>
    );
  }

  return (
    <AppView className="overflow-hidden rounded-3xl border border-border/60 bg-surface shadow-card-subtle">
      {tickets.slice(0, SHOWN).map((t, i) => (
        <AppPressable
          key={t.id}
          onPress={() => onSelectTicket(t.id)}
          accessibilityRole="button"
          accessibilityLabel={`Request ${t.number}, ${t.subject}, ${ticketStatusLabel(t.status)}`}
          className={`flex-row items-center px-4 py-3.5 ${i > 0 ? 'border-t border-divider' : ''}`}
        >
          <AppView className="flex-1 pr-2">
            <AppText numberOfLines={1} className="text-label-md font-semibold text-foreground">
              {t.subject}
            </AppText>
            <AppText className="mt-0.5 text-label-xs text-muted">
              {t.number}
              {t.createdAt ? ` · ${formatShortDate(t.createdAt)}` : ''}
            </AppText>
          </AppView>
          <AppText
            className={`mr-2 text-label-xs font-bold ${
              t.status === 'WAITING_CUSTOMER'
                ? 'text-brand-strong'
                : isTicketDone(t.status)
                  ? 'text-muted'
                  : 'text-foreground-secondary'
            }`}
          >
            {ticketStatusLabel(t.status)}
          </AppText>
          <Icon name="chevron.right" size={13} tone="icon-subtle" />
        </AppPressable>
      ))}
    </AppView>
  );
}

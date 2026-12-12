import { useState } from 'react';

import { ChatThread } from '@/components/layout/chat-thread';
import { FocusAwareStatusBar, ScreenHeader } from '@/components/layout';
import { AppText, AppView, StatusTag } from '@/components/ui';
import { TripStatusStrip } from '@/features/orders';
import {
  useReplyToTicket,
  useSupportTickets,
  useTicketMessages,
} from '@/features/support/api/use-support-queries';
import { useTranslation, type TranslationKey } from '@/lib/i18n';
import { goBack, useLocalSearchParams, useRouter } from '@/services/navigation';

import {
  isTicketDone,
  ticketCategoryLabel,
  ticketPriorityLabel,
  ticketStatusLabel,
  ticketStatusTone,
} from '../ticket-status';

const AUTHOR_KEYS: Record<string, TranslationKey> = {
  AGENT: 'support.rynoSupport',
  BOT: 'support.rynoSupport',
  SYSTEM: 'support.update',
};

export function SupportTicketScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { ticketId = '' } = useLocalSearchParams<{ ticketId?: string }>();
  const tickets = useSupportTickets();
  const ticket = tickets.data?.find((item) => item.id === ticketId);
  const ticketDone = Boolean(ticket && isTicketDone(ticket.status));
  const messages = useTicketMessages(ticketId, ticketDone);
  const reply = useReplyToTicket(ticketId);
  const [error, setError] = useState<string>();

  const handleSend = async (body: string) => {
    setError(undefined);
    try {
      await reply.mutateAsync(body);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : t('support.messageNotSent'));
      return false;
    }
  };

  const priorityLabel = ticketPriorityLabel(ticket?.priority);

  return (
    <AppView className="flex-1 bg-background">
      <FocusAwareStatusBar />
      <ScreenHeader
        title={
          ticket
            ? t('support.requestNumber', { number: ticket.number })
            : t('support.supportRequest')
        }
        onBack={() => goBack(router)}
      />
      <TripStatusStrip />
      <ChatThread
        header={
          ticket ? (
            <AppView className="mb-2 rounded-2xl border border-border/60 bg-surface p-3.5 shadow-card-subtle">
              <AppView row className="mb-2 flex-wrap items-center gap-1.5">
                <StatusTag
                  label={ticketStatusLabel(ticket.status)}
                  tone={ticketStatusTone(ticket.status)}
                />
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
              <AppText className="text-label-md font-bold text-foreground">
                {ticket.subject}
              </AppText>
              {ticket.resolutionNote ? (
                <AppText className="mt-2 text-label-sm text-foreground-secondary">
                  {ticket.resolutionNote}
                </AppText>
              ) : null}
            </AppView>
          ) : null
        }
        messages={(messages.data ?? []).map((m) => {
          const authorKey = AUTHOR_KEYS[m.sender];
          return {
            id: m.id,
            mine: m.sender === 'CUSTOMER',
            body: m.body,
            createdAt: m.createdAt,
            author: authorKey ? t(authorKey) : undefined,
          };
        })}
        loading={messages.isPending}
        loadFailed={messages.isError && !messages.data}
        onRetry={() => messages.refetch()}
        onRefresh={() => messages.refetch()}
        emptyText={t('support.noRepliesYet')}
        closedText={ticket?.status === 'CLOSED' ? t('support.ticketClosedNotice') : undefined}
        maxLength={5000}
        sending={reply.isPending}
        onSend={handleSend}
        error={error}
      />
    </AppView>
  );
}

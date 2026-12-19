import { ActionPill, AppText, AppView, ChoiceChip, Icon, StatusTag } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import type { SupportChatAction, SupportChatMessage } from '@/types/api-models';

import { actionChipKey, type LiveSupportChat } from '../support-chat-types';

export interface SupportChatBubblesProps {
  chat: LiveSupportChat;
  isClosed: boolean;
  busyActionKey: string | null;
  actionsDisabled: boolean;
  onActionPress: (messageId: string | null, action: SupportChatAction, index: number) => void;
  onViewTicket: (ticketId: string) => void;
}

function formatMessageTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const sameDay = date.toDateString() === new Date().toDateString();
  return date.toLocaleString('en-IN', {
    ...(sameDay ? {} : { day: 'numeric', month: 'short' }),
    hour: 'numeric',
    minute: '2-digit',
  });
}

function isActionVisible(action: SupportChatAction, chat: LiveSupportChat, isClosed: boolean) {
  if (isClosed) return false;
  const type = action.type.toUpperCase();
  if (chat.channel === 'TICKET') return false;
  if (type === 'TOPIC') return !chat.handedOff && !chat.agentJoined;
  if (type === 'HANDOFF') return Boolean(chat.id) && !chat.handedOff && !chat.agentJoined;
  if (type === 'RAISE_TICKET') return Boolean(chat.id) && !chat.agentJoined;
  return false;
}

function SessionBanner({
  chat,
  onViewTicket,
}: {
  chat: LiveSupportChat;
  onViewTicket: (ticketId: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <AppView className="mb-3 rounded-2xl border border-border/60 bg-surface p-3.5 shadow-card-subtle">
      <AppView row className="items-center justify-between gap-2">
        <AppView row className="items-center gap-2">
          <Icon name="clock" size={14} tone={chat.liveHours.isOpen ? 'success' : 'muted'} />
          <AppText className="text-label-xs font-semibold text-foreground">
            {chat.liveHoursLabel
              ? t('support.chat.liveTeamHours', { hours: chat.liveHoursLabel })
              : t('support.chat.support247')}
          </AppText>
        </AppView>
        <StatusTag
          label={chat.liveHours.isOpen ? t('support.chat.agentsOnline') : t('support.chat.bot247')}
          tone={chat.liveHours.isOpen ? 'success' : 'neutral'}
          dot
        />
      </AppView>

      {chat.ticketNumber ? (
        <AppText className="mt-1.5 text-label-xs text-muted">
          {t('support.chat.reference', { number: chat.ticketNumber })}
        </AppText>
      ) : null}

      {chat.channel === 'TICKET' && chat.id ? (
        <AppView
          row
          className="mt-2.5 items-center justify-between gap-2 rounded-xl bg-brand-soft/70 px-3 py-2"
        >
          <AppText className="flex-1 text-label-xs font-medium text-brand-strong">
            {t('support.chat.convertedNotice')}
          </AppText>
          <ActionPill
            label={t('support.chat.viewTicket')}
            size="xs"
            variant="inverse"
            onPress={() => {
              if (chat.id) onViewTicket(chat.id);
            }}
          />
        </AppView>
      ) : null}
    </AppView>
  );
}

function MessageRow({
  message,
  chat,
  isClosed,
  busyActionKey,
  actionsDisabled,
  onActionPress,
}: {
  message: SupportChatMessage;
  chat: LiveSupportChat;
  isClosed: boolean;
  busyActionKey: string | null;
  actionsDisabled: boolean;
  onActionPress: (messageId: string | null, action: SupportChatAction, index: number) => void;
}) {
  const { t } = useTranslation();
  if (message.sender === 'SYSTEM') {
    return (
      <AppView className="my-1.5 items-center">
        <AppView className="rounded-full bg-surface-muted px-3.5 py-1.5">
          <AppText className="text-center text-label-xs font-medium text-muted">
            {message.body}
          </AppText>
        </AppView>
      </AppView>
    );
  }

  const mine = message.sender === 'CUSTOMER';
  const isAgent = message.sender === 'AGENT';
  const visibleActions = mine
    ? []
    : message.actions.filter((action) => isActionVisible(action, chat, isClosed));

  return (
    <AppView className={`max-w-[86%] ${mine ? 'self-end' : 'self-start'}`}>
      {!mine ? (
        <AppView row className="mb-1 ml-1 items-center gap-1.5">
          {isAgent ? <AppView className="size-1.5 rounded-full bg-success" /> : null}
          <AppText className="text-label-xs font-semibold text-muted">
            {isAgent ? t('support.chat.agentName') : t('support.chat.assistantName')}
          </AppText>
        </AppView>
      ) : null}

      <AppView
        className={`rounded-2xl px-3.5 py-2.5 ${
          mine
            ? 'rounded-br-sm bg-brand'
            : isAgent
              ? 'rounded-bl-sm border border-brand-border/60 bg-surface shadow-card-subtle'
              : 'rounded-bl-sm border border-border/60 bg-surface shadow-card-subtle'
        }`}
      >
        <AppText
          className={`text-paragraph-md ${mine ? 'text-brand-foreground' : 'text-foreground'}`}
        >
          {message.body}
        </AppText>
        <AppText
          className={`mt-1 text-right text-label-xs ${
            mine ? 'text-brand-foreground/80' : 'text-muted'
          }`}
        >
          {formatMessageTime(message.createdAt)}
        </AppText>
      </AppView>

      {visibleActions.length > 0 ? (
        <AppView row className="mt-2 flex-wrap gap-2">
          {visibleActions.map((action, index) => {
            const key = actionChipKey(message.id, action, index);
            const upper = action.type.toUpperCase();
            const isPrimaryAction = upper === 'HANDOFF' || upper === 'RAISE_TICKET';
            return (
              <ChoiceChip
                key={key}
                size="sm"
                label={action.label}
                selected={isPrimaryAction}
                icon={
                  upper === 'HANDOFF'
                    ? 'person.2.fill'
                    : upper === 'RAISE_TICKET'
                      ? 'doc.text.fill'
                      : undefined
                }
                loading={busyActionKey === key}
                disabled={actionsDisabled && busyActionKey !== key}
                onPress={() => onActionPress(message.id, action, index)}
              />
            );
          })}
        </AppView>
      ) : null}
    </AppView>
  );
}

export function SupportChatBubbles({
  chat,
  isClosed,
  busyActionKey,
  actionsDisabled,
  onActionPress,
  onViewTicket,
}: SupportChatBubblesProps) {
  const { t } = useTranslation();
  return (
    <AppView className="gap-2.5">
      <SessionBanner chat={chat} onViewTicket={onViewTicket} />
      {chat.messages.length === 0 ? (
        <AppText className="mt-8 text-center text-label-sm text-muted">
          {t('support.chat.emptyPrompt')}
        </AppText>
      ) : (
        chat.messages.map((message, index) => (
          <MessageRow
            key={message.id ?? `draft-${index}`}
            message={message}
            chat={chat}
            isClosed={isClosed}
            busyActionKey={busyActionKey}
            actionsDisabled={actionsDisabled}
            onActionPress={onActionPress}
          />
        ))
      )}
    </AppView>
  );
}

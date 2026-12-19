import { useCallback, useEffect, useRef, useState } from 'react';

import type { StatusTagTone } from '@/components/ui';
import { createClientMessageId } from '@/features/support/api/support-chat-api';
import {
  useChooseSupportChatTopic,
  useHandoffSupportChat,
  useOpenSupportChat,
  useRaiseSupportChatTicket,
  useSendSupportChatMessage,
  useSupportChatSession,
} from '@/features/support/api/use-support-queries';
import { useLocalSearchParams } from '@/services/navigation';
import { useTranslation } from '@/lib/i18n';
import type { SupportCategory, SupportChatAction } from '@/types/api-models';
import { getErrorMessage } from '@/utils/error';

import { actionChipKey } from '../support-chat-types';

export interface SupportChatStatusMeta {
  label: string;
  tone: StatusTagTone;
}

export function useSupportChatScreen() {
  const { t } = useTranslation();
  const { orderId } = useLocalSearchParams<{ orderId?: string }>();
  const openChat = useOpenSupportChat();
  const sendMessage = useSendSupportChatMessage();
  const chooseTopic = useChooseSupportChatTopic();
  const handoff = useHandoffSupportChat();
  const raiseTicket = useRaiseSupportChatTicket();

  const [activeTicketId, setActiveTicketId] = useState<string | undefined>(undefined);
  const [draft, setDraft] = useState('');
  const [actionError, setActionError] = useState<string | undefined>(undefined);
  const [busyActionKey, setBusyActionKey] = useState<string | null>(null);
  const [ticketSheetOpen, setTicketSheetOpen] = useState(false);

  const startedRef = useRef(false);
  const clientIdRef = useRef<{ body: string; id: string } | null>(null);

  const startOrResume = useCallback(() => {
    setActionError(undefined);
    openChat.mutate(orderId ?? null, {
      onSuccess: (session) => {
        setActiveTicketId(session.id ?? undefined);
      },
    });
  }, [openChat, orderId]);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    startOrResume();
  }, [startOrResume]);

  const sessionQuery = useSupportChatSession(activeTicketId);
  const chat = sessionQuery.data ?? openChat.data;
  const isClosed = sessionQuery.isClosed;
  const statusMeta: SupportChatStatusMeta = !chat
    ? { label: t('support.connecting'), tone: 'neutral' }
    : isClosed
      ? chat.status === 'CLOSED'
        ? { label: t('support.status.closed'), tone: 'neutral' }
        : { label: t('support.status.resolved'), tone: 'success' }
      : chat.channel === 'TICKET'
        ? { label: t('support.status.ticketRaised'), tone: 'brand' }
        : chat.agentJoined
          ? { label: t('support.status.agentConnected'), tone: 'success' }
          : chat.handedOff
            ? { label: t('support.status.waitingAgent'), tone: 'warning' }
            : { label: t('support.status.botAssistant'), tone: 'brand' };

  const isMaterialized = Boolean(chat?.id);
  const canRequestHandoff = Boolean(
    chat &&
    isMaterialized &&
    !isClosed &&
    chat.channel === 'LIVE_CHAT' &&
    !chat.handedOff &&
    !chat.agentJoined,
  );
  const canRaiseTicket = Boolean(
    chat && isMaterialized && !isClosed && chat.channel === 'LIVE_CHAT' && !chat.agentJoined,
  );

  const isMutatingAction =
    chooseTopic.isPending || handoff.isPending || raiseTicket.isPending || openChat.isPending;

  const handleSend = async () => {
    const body = draft.trim();
    if (!body || !chat || isClosed || sendMessage.isPending) return;
    setActionError(undefined);

    const existing = clientIdRef.current;
    const clientMessageId =
      existing && existing.body === body ? existing.id : createClientMessageId();
    clientIdRef.current = { body, id: clientMessageId };

    try {
      const result = await sendMessage.mutateAsync({
        ticketId: chat.id,
        orderId: chat.orderId ?? orderId ?? null,
        body,
        clientMessageId,
      });
      if (result.kind === 'chat' && result.chat.id) {
        setActiveTicketId(result.chat.id);
      }
      clientIdRef.current = null;
      setDraft('');
    } catch (error) {
      setActionError(getErrorMessage(error));
    }
  };

  const handleHandoff = async (chipKey?: string) => {
    if (!chat?.id || isClosed || isMutatingAction) return;
    setActionError(undefined);
    if (chipKey) setBusyActionKey(chipKey);
    try {
      await handoff.mutateAsync(chat.id);
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setBusyActionKey(null);
    }
  };

  const handleActionPress = async (
    messageId: string | null,
    action: SupportChatAction,
    index: number,
  ) => {
    if (!chat || isClosed || isMutatingAction) return;
    const type = action.type.toUpperCase();
    const key = actionChipKey(messageId, action, index);

    if (type === 'RAISE_TICKET') {
      if (!chat.id) return;
      setActionError(undefined);
      setTicketSheetOpen(true);
      return;
    }

    if (type === 'HANDOFF') {
      if (!chat.id) return;
      await handleHandoff(key);
      return;
    }

    if (type === 'TOPIC') {
      const code = typeof action.payload?.code === 'string' ? action.payload.code : '';
      if (!code) return;
      setActionError(undefined);
      setBusyActionKey(key);
      try {
        const updated = await chooseTopic.mutateAsync({
          ticketId: chat.id,
          orderId: chat.orderId ?? orderId ?? null,
          code,
        });
        if (updated.id) setActiveTicketId(updated.id);
      } catch (error) {
        setActionError(getErrorMessage(error));
      } finally {
        setBusyActionKey(null);
      }
    }
  };

  const handleRaiseTicketSubmit = async (input: {
    category: SupportCategory;
    subject: string;
    description: string;
  }) => {
    if (!chat?.id || isClosed) return;
    setActionError(undefined);
    try {
      await raiseTicket.mutateAsync({
        ticketId: chat.id,
        category: input.category,
        subject: input.subject,
        description: input.description,
      });
      setTicketSheetOpen(false);
    } catch (error) {
      setActionError(getErrorMessage(error));
    }
  };

  const handleStartNewChat = () => {
    if (openChat.isPending) return;
    setActiveTicketId(undefined);
    clientIdRef.current = null;
    setDraft('');
    startOrResume();
  };

  const liveHoursSubtitle = chat?.liveHoursLabel
    ? chat.liveHours.isOpen
      ? t('support.chat.liveTeamOpen', { hours: chat.liveHoursLabel })
      : t('support.chat.assistantHours', { hours: chat.liveHoursLabel })
    : t('support.chat.subtitle247');

  return {
    chat,
    isClosed,
    isLive: sessionQuery.isLive,
    statusMeta,
    liveHoursSubtitle,
    isInitialLoading: !chat && (openChat.isPending || sessionQuery.isPending),
    initialError: !chat && openChat.isError ? getErrorMessage(openChat.error) : undefined,
    retryOpen: startOrResume,
    refetchChat: () => (activeTicketId ? sessionQuery.refetch() : Promise.resolve()),
    draft,
    setDraft,
    sending: sendMessage.isPending,
    handleSend,
    canRequestHandoff,
    canRaiseTicket,
    handoffPending: handoff.isPending,
    startingNewChat: openChat.isPending,
    busyActionKey,
    actionsDisabled: isClosed || isMutatingAction,
    handleActionPress,
    handleHandoff: () => void handleHandoff(),
    ticketSheetOpen,
    openTicketSheet: () => {
      setActionError(undefined);
      setTicketSheetOpen(true);
    },
    closeTicketSheet: () => setTicketSheetOpen(false),
    submittingTicket: raiseTicket.isPending,
    handleRaiseTicketSubmit,
    handleStartNewChat,
    actionError,
  };
}

import { useEffect, useRef, useState } from 'react';

import { FocusAwareStatusBar, ScreenHeader } from '@/components/layout';
import { ChatThread } from '@/components/layout/chat-thread';
import { AppPressable, AppText, AppView } from '@/components/ui';
import { newClientMessageId } from '@/features/orders/api/orders-api';
import {
  useLoadOlderChat,
  useMarkChatRead,
  useOrderChat,
  useSendChat,
} from '@/features/orders/api/use-order-chat';
import { useOrder } from '@/features/orders/api/use-order-queries';
import { goBack, useLocalSearchParams, useRouter } from '@/services/navigation';
import { ApiError } from '@/utils/error';

export function OrderChatScreen() {
  const router = useRouter();
  const { orderId = '' } = useLocalSearchParams<{ orderId?: string }>();
  const order = useOrder(orderId);
  const chat = useOrderChat(orderId);
  const loadOlder = useLoadOlderChat(orderId);
  const send = useSendChat(orderId);
  const markRead = useMarkChatRead(orderId);
  const [error, setError] = useState<string>();
  // Keeps client_message_id stable across retries of the same draft message.
  const pendingDraftRef = useRef<{ body: string; clientMessageId: string } | null>(null);
  const lastMarkedIdRef = useRef<string | null>(null);

  const messages = chat.data?.messages ?? [];
  const olderCursor = chat.data?.olderCursor ?? null;
  const closed = chat.data?.open === false;
  const latest = messages.at(-1);

  useEffect(() => {
    // Only mark read when the latest message is from the driver (backend already advances the
    // customer's read cursor whenever they send a message).
    if (!latest || latest.mine || closed || lastMarkedIdRef.current === latest.id) return;
    lastMarkedIdRef.current = latest.id;
    markRead(latest.id);
  }, [latest, closed, markRead]);

  const handleSend = async (body: string) => {
    setError(undefined);
    if (pendingDraftRef.current?.body !== body) {
      pendingDraftRef.current = { body, clientMessageId: newClientMessageId() };
    }
    try {
      await send.mutateAsync({
        body,
        clientMessageId: pendingDraftRef.current.clientMessageId,
      });
      pendingDraftRef.current = null;
      return true;
    } catch (e) {
      setError(
        e instanceof ApiError && e.code === 'CHAT_CLOSED'
          ? 'Chat has ended for this order.'
          : e instanceof Error
            ? e.message
            : 'Message not sent. Try again.',
      );
      return false;
    }
  };

  const loadEarlierHeader = olderCursor ? (
    <AppView className="items-center pb-2">
      <AppPressable
        onPress={() => loadOlder.mutate(olderCursor)}
        disabled={loadOlder.isPending}
        accessibilityRole="button"
        accessibilityLabel="Load earlier messages"
        className="rounded-full bg-surface-muted px-4 py-2 active:opacity-80"
      >
        <AppText className="text-label-xs font-semibold text-foreground">
          {loadOlder.isPending ? 'Loading earlier messages…' : 'Load earlier messages'}
        </AppText>
      </AppPressable>
    </AppView>
  ) : undefined;

  return (
    <AppView className="flex-1 bg-background">
      <FocusAwareStatusBar />
      <ScreenHeader
        title={`Chat with ${order.data?.driver?.name || 'driver'}`}
        onBack={() => goBack(router)}
      />
      <ChatThread
        messages={messages}
        header={loadEarlierHeader}
        loading={chat.isPending}
        loadFailed={chat.isError && !chat.data}
        onRetry={() => chat.refetch()}
        onRefresh={() => chat.refetch()}
        emptyText="No messages yet. Say hello to your driver."
        closedText={closed ? 'Chat has ended for this order.' : undefined}
        maxLength={1000}
        sending={send.isPending}
        onSend={handleSend}
        error={error}
      />
    </AppView>
  );
}

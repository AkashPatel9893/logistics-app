import { useEffect, useState } from 'react';

import { ChatThread } from '@/components/layout/chat-thread';
import { FocusAwareStatusBar, ScreenHeader } from '@/components/layout';
import { AppView } from '@/components/ui';
import { ApiError } from '@/utils/error';
import { ordersApi } from '@/features/orders/api/orders-api';
import { goBack, useLocalSearchParams, useRouter } from '@/services/navigation';
import { useOrderChat, useSendChat } from '@/features/orders/api/use-order-chat';
import { useOrder } from '@/features/orders/api/use-order-queries';

export function OrderChatScreen() {
  const router = useRouter();
  const { orderId = '' } = useLocalSearchParams<{ orderId?: string }>();
  const order = useOrder(orderId);
  const chat = useOrderChat(orderId);
  const send = useSendChat(orderId);
  const [error, setError] = useState<string>();

  const messages = chat.data?.messages ?? [];
  const closed = chat.data?.open === false;
  const lastId = messages.at(-1)?.id;

  useEffect(() => {
    if (lastId && !closed) ordersApi.markChatRead(orderId).catch(() => undefined);
  }, [lastId, closed, orderId]);

  const handleSend = async (body: string) => {
    setError(undefined);
    try {
      await send.mutateAsync(body);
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

  return (
    <AppView className="flex-1 bg-background">
      <FocusAwareStatusBar />
      <ScreenHeader
        title={`Chat with ${order.data?.driver?.name || 'driver'}`}
        onBack={() => goBack(router)}
      />
      <ChatThread
        messages={messages}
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

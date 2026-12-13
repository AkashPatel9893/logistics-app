import { useRef, useState, type ComponentRef } from 'react';

import { AppRefreshControl, AppSpinner } from '@/components/feedback';
import {
  AppKeyboardAvoidingView,
  AppScrollView,
  FocusAwareStatusBar,
  useAppSafeAreaInsets,
} from '@/components/layout';
import { AppText, AppView, Button, LiquidGlassBackButton, StatusTag } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { goBack, useRouter } from '@/services/navigation';

import { RaiseChatTicketSheet } from '../components/raise-chat-ticket-sheet';
import { SupportChatBubbles } from '../components/support-chat-bubbles';
import { SupportChatComposer } from '../components/support-chat-composer';
import { useSupportChatScreen } from '../hooks/use-support-chat-screen';

/**
 * 24×7 Live Support Chat Bot screen: bot greeting & interactive topic chips, live hours
 * indicator, human handoff queue, ticket conversion with transcript, real-time WebSocket updates,
 * and idempotent messaging.
 */
export function SupportChatScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const insets = useAppSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof AppScrollView>>(null);
  const [refreshing, setRefreshing] = useState(false);

  const {
    chat,
    isClosed,
    statusMeta,
    liveHoursSubtitle,
    isInitialLoading,
    initialError,
    retryOpen,
    refetchChat,
    draft,
    setDraft,
    sending,
    handleSend,
    canRequestHandoff,
    canRaiseTicket,
    handoffPending,
    startingNewChat,
    busyActionKey,
    actionsDisabled,
    handleActionPress,
    handleHandoff,
    ticketSheetOpen,
    openTicketSheet,
    closeTicketSheet,
    submittingTicket,
    handleRaiseTicketSubmit,
    handleStartNewChat,
    actionError,
  } = useSupportChatScreen();

  const handleRefresh = () => {
    setRefreshing(true);
    void refetchChat().finally(() => setRefreshing(false));
  };

  return (
    <AppView className="flex-1 bg-background">
      <FocusAwareStatusBar />

      <AppView
        row
        className="items-center gap-3 border-b border-divider bg-surface px-4 pb-3 pt-safe-offset-2"
      >
        <LiquidGlassBackButton onPress={() => goBack(router)} size={44} controlSize="large" />
        <AppView className="flex-1">
          <AppText
            accessibilityRole="header"
            numberOfLines={1}
            className="text-heading-xs font-bold tracking-tight text-foreground"
          >
            {t('support.rynoSupport')}
          </AppText>
          {/* Status under the title, so a long status never cuts "Ryno Support" short. */}
          <AppView row className="mt-1 items-center gap-2">
            <StatusTag label={statusMeta.label} tone={statusMeta.tone} dot />
            <AppText numberOfLines={1} className="shrink text-label-xs text-muted">
              {liveHoursSubtitle}
            </AppText>
          </AppView>
        </AppView>
      </AppView>

      <AppKeyboardAvoidingView className="flex-1" keyboardVerticalOffset={-insets.bottom}>
        {isInitialLoading ? (
          <AppView className="flex-1 items-center justify-center gap-3 px-8">
            <AppSpinner />
            <AppText className="text-center text-label-sm text-muted">
              {t('support.connectingToSupport')}
            </AppText>
          </AppView>
        ) : initialError || !chat ? (
          <AppView className="flex-1 items-center justify-center gap-3 px-8">
            <AppText className="text-center text-label-md text-muted">
              {initialError ?? t('support.connectError')}
            </AppText>
            <Button label={t('common.tryAgain')} variant="primary" size="md" onPress={retryOpen} />
          </AppView>
        ) : (
          <>
            <AppScrollView
              ref={scrollRef}
              contentContainerClassName="px-4 py-3.5"
              refreshControl={
                <AppRefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
              }
              onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
            >
              <SupportChatBubbles
                chat={chat}
                isClosed={isClosed}
                busyActionKey={busyActionKey}
                actionsDisabled={actionsDisabled}
                onActionPress={(messageId, action, index) =>
                  void handleActionPress(messageId, action, index)
                }
                onViewTicket={(ticketId) =>
                  router.push({ pathname: '/support-ticket', params: { ticketId } })
                }
              />
            </AppScrollView>

            <SupportChatComposer
              draft={draft}
              onChangeDraft={setDraft}
              sending={sending}
              onSend={() => void handleSend()}
              isClosed={isClosed}
              waitingForAgent={chat.handedOff && !chat.agentJoined}
              canRequestHandoff={canRequestHandoff}
              canRaiseTicket={canRaiseTicket}
              handoffPending={handoffPending}
              actionsDisabled={actionsDisabled}
              startingNewChat={startingNewChat}
              onHandoff={handleHandoff}
              onOpenRaiseTicket={openTicketSheet}
              onStartNewChat={handleStartNewChat}
              error={actionError}
            />
          </>
        )}
      </AppKeyboardAvoidingView>

      <RaiseChatTicketSheet
        visible={ticketSheetOpen}
        submitting={submittingTicket}
        onClose={closeTicketSheet}
        onSubmit={handleRaiseTicketSubmit}
      />
    </AppView>
  );
}

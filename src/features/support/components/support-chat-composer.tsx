import { AppSpinner } from '@/components/feedback';
import {
  ActionPill,
  AppPressable,
  AppText,
  AppTextInput,
  AppView,
  Button,
  Icon,
} from '@/components/ui';

const MAX_MESSAGE_LENGTH = 2000;

export interface SupportChatComposerProps {
  draft: string;
  onChangeDraft: (next: string) => void;
  sending: boolean;
  onSend: () => void;
  isClosed: boolean;
  waitingForAgent: boolean;
  canRequestHandoff: boolean;
  canRaiseTicket: boolean;
  handoffPending: boolean;
  actionsDisabled: boolean;
  startingNewChat: boolean;
  onHandoff: () => void;
  onOpenRaiseTicket: () => void;
  onStartNewChat: () => void;
  error?: string;
}

export function SupportChatComposer({
  draft,
  onChangeDraft,
  sending,
  onSend,
  isClosed,
  waitingForAgent,
  canRequestHandoff,
  canRaiseTicket,
  handoffPending,
  actionsDisabled,
  startingNewChat,
  onHandoff,
  onOpenRaiseTicket,
  onStartNewChat,
  error,
}: SupportChatComposerProps) {
  const canSend = draft.trim().length > 0 && !sending && !isClosed;

  return (
    <AppView className="border-t border-divider bg-surface px-4 pb-safe-offset-2 pt-2.5">
      {error ? <AppText className="mb-2 text-label-sm text-error">{error}</AppText> : null}

      {waitingForAgent && !isClosed ? (
        <AppView row className="mb-2.5 items-center gap-2 rounded-2xl bg-warning-soft px-3 py-2">
          <AppSpinner tone="warning" />
          <AppText className="flex-1 text-label-xs font-medium text-warning">
            You are in the queue — a support agent will join shortly.
          </AppText>
        </AppView>
      ) : null}

      {!isClosed && (canRequestHandoff || canRaiseTicket) ? (
        <AppView row className="mb-2.5 flex-wrap items-center gap-2">
          {canRequestHandoff ? (
            <ActionPill
              label="Talk to a human"
              icon="person.2.fill"
              size="sm"
              variant="muted"
              loading={handoffPending}
              disabled={actionsDisabled && !handoffPending}
              onPress={onHandoff}
            />
          ) : null}
          {canRaiseTicket ? (
            <ActionPill
              label="Create ticket"
              icon="doc.text.fill"
              size="sm"
              variant="muted"
              disabled={actionsDisabled}
              onPress={onOpenRaiseTicket}
            />
          ) : null}
        </AppView>
      ) : null}

      {isClosed ? (
        <AppView className="gap-2.5 py-1">
          <AppText className="text-center text-label-sm text-muted">
            This conversation has ended. Start a new chat if you still need help.
          </AppText>
          <Button
            label="Start new chat"
            size="md"
            loading={startingNewChat}
            onPress={onStartNewChat}
          />
        </AppView>
      ) : (
        <AppView row className="items-end gap-2">
          <AppTextInput
            value={draft}
            onChangeText={onChangeDraft}
            placeholder="Ask a question or describe your issue"
            multiline
            maxLength={MAX_MESSAGE_LENGTH}
            accessibilityLabel="Support message"
            className="max-h-28 min-h-[44px] flex-1 rounded-2xl bg-surface-muted px-4 py-2.5 text-label-md"
          />
          <AppPressable
            onPress={onSend}
            disabled={!canSend}
            dimOnDisabled={false}
            pressScale={0.92}
            accessibilityLabel="Send message"
            className={`size-11 items-center justify-center rounded-full ${
              canSend || sending ? 'bg-brand' : 'bg-disabled-bg'
            }`}
          >
            {sending ? (
              <AppSpinner tone="brand-foreground" />
            ) : (
              <Icon name="arrow.up" size={18} tone={canSend ? 'brand-foreground' : 'disabled-fg'} />
            )}
          </AppPressable>
        </AppView>
      )}
    </AppView>
  );
}

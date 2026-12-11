import { useRef, useState } from 'react';
import { ScrollView, type ScrollViewInstance } from 'react-native';

import { AppRefreshControl } from '@/components/feedback/app-refresh-control';
import { AppSpinner } from '@/components/feedback/app-spinner';
import { AppKeyboardAvoidingView } from './app-keyboard-avoiding-view';
import { useAppSafeAreaInsets } from './app-safe-area-view';
import { AppPressable } from '@/components/ui/app-pressable';
import { AppText } from '@/components/ui/app-text';
import { AppTextInput } from '@/components/ui/app-text-input';
import { AppView } from '@/components/ui/app-view';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';

export interface ChatThreadMessage {
  id: string;
  mine: boolean;
  body: string;
  createdAt: string;
  author?: string;
}

export interface ChatThreadProps {
  messages: ChatThreadMessage[];
  loading: boolean;
  loadFailed: boolean;
  onRetry: () => void;
  onRefresh?: () => Promise<unknown>;
  emptyText: string;
  header?: React.ReactNode;
  closedText?: string;
  maxLength: number;
  sending: boolean;
  onSend: (body: string) => Promise<boolean>;
  error?: string;
}

function timeOf(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const sameDay = date.toDateString() === new Date().toDateString();
  return date.toLocaleString('en-IN', {
    ...(sameDay ? {} : { day: 'numeric', month: 'short' }),
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function ChatThread({
  messages,
  loading,
  loadFailed,
  onRetry,
  onRefresh,
  emptyText,
  header,
  closedText,
  maxLength,
  sending,
  onSend,
  error,
}: ChatThreadProps) {
  const insets = useAppSafeAreaInsets();
  const [text, setText] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = onRefresh
    ? () => {
        setRefreshing(true);
        void onRefresh().finally(() => setRefreshing(false));
      }
    : undefined;
  const scroll = useRef<ScrollViewInstance>(null);
  const canSend = text.trim().length > 0 && !sending;

  const handleSend = async () => {
    if (!canSend) return;
    if (await onSend(text.trim())) setText('');
  };

  return (
    <AppKeyboardAvoidingView className="flex-1" keyboardVerticalOffset={-insets.bottom}>
      {loading ? (
        <AppView className="flex-1 items-center justify-center">
          <AppSpinner />
        </AppView>
      ) : loadFailed ? (
        <AppView className="flex-1 items-center justify-center gap-3 px-8">
          <AppText className="text-center text-label-md text-muted">
            Could not load messages.
          </AppText>
          <Button label="Try again" variant="primary" size="md" onPress={onRetry} />
        </AppView>
      ) : (
        <ScrollView
          ref={scroll}
          className="flex-1"
          contentContainerClassName="gap-2 px-4 py-3"
          keyboardShouldPersistTaps="handled"
          refreshControl={
            handleRefresh ? (
              <AppRefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
            ) : undefined
          }
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
        >
          {header}
          {messages.length === 0 ? (
            <AppText className="mt-10 text-center text-label-sm text-muted">{emptyText}</AppText>
          ) : (
            messages.map((m) => (
              <AppView key={m.id} className={`max-w-[80%] ${m.mine ? 'self-end' : 'self-start'}`}>
                {m.author ? (
                  <AppText
                    className={`mb-0.5 text-label-xs font-semibold text-muted ${
                      m.mine ? 'mr-1 self-end text-right' : 'ml-1'
                    }`}
                  >
                    {m.author}
                  </AppText>
                ) : null}
                <AppView
                  className={`rounded-2xl px-3.5 py-2 ${m.mine ? 'bg-inverse' : 'bg-surface-muted'}`}
                >
                  <AppText
                    className={`text-paragraph-md ${m.mine ? 'text-inverse-foreground' : 'text-foreground'}`}
                  >
                    {m.body}
                  </AppText>
                  <AppText
                    className={`mt-0.5 text-right text-label-xs ${
                      m.mine ? 'text-inverse-foreground/80' : 'text-muted'
                    }`}
                  >
                    {timeOf(m.createdAt)}
                  </AppText>
                </AppView>
              </AppView>
            ))
          )}
        </ScrollView>
      )}

      <AppView className="border-t border-divider px-4 pb-safe-offset-2 pt-2">
        {error ? <AppText className="mb-1.5 text-label-sm text-error">{error}</AppText> : null}
        {closedText ? (
          <AppText className="py-3 text-center text-label-sm text-muted">{closedText}</AppText>
        ) : (
          <AppView row className="items-end gap-2">
            <AppTextInput
              value={text}
              onChangeText={setText}
              placeholder="Type a message"
              multiline
              maxLength={maxLength}
              accessibilityLabel="Message"
              className="max-h-28 min-h-[44px] flex-1 rounded-2xl bg-surface-muted px-4 py-2.5 text-label-md"
            />
            <AppPressable
              onPress={handleSend}
              disabled={!canSend}
              dimOnDisabled={false}
              pressScale={0.92}
              accessibilityLabel="Send message"
              className={`size-11 items-center justify-center rounded-full ${
                canSend || sending ? 'bg-inverse' : 'bg-disabled-bg'
              }`}
            >
              {sending ? (
                <AppSpinner tone="inverse-foreground" />
              ) : (
                <Icon
                  name="arrow.up"
                  size={18}
                  tone={canSend ? 'inverse-foreground' : 'disabled-fg'}
                />
              )}
            </AppPressable>
          </AppView>
        )}
      </AppView>
    </AppKeyboardAvoidingView>
  );
}

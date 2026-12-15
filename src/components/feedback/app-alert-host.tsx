import { Modal, Pressable } from 'react-native';

import { AnimatedView } from '@/components/layout/animated-view';
import {
  closeAppAlert,
  useCurrentAppAlert,
  type AppAlertButton,
} from '@/services/native/app-alert';
import { DIALOG_ENTER } from '@/theme/motion';

import { AppText } from '@/components/ui/app-text';
import { AppView } from '@/components/ui/app-view';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';

/**
 * The app's alert, like Uber's dialogs: a white card with a left-aligned title and message, then
 * full-width buttons stacked with the main action on top (black, or red when it destroys
 * something) and Cancel underneath as a quiet text button. No icon; the words carry it.
 */
export function AppAlertHost() {
  const alert = useCurrentAppAlert();
  if (!alert) return null;

  const { buttons, options } = alert;
  const cancel = buttons.find((b) => b.style === 'cancel');
  const actions = buttons.filter((b) => b !== cancel);
  // Main action first (the last one given, as with the native alert), then the rest, Cancel last.
  const ordered = [...actions].reverse();
  if (cancel) ordered.push(cancel);
  const primary = actions[actions.length - 1];

  const press = (button: AppAlertButton) => {
    closeAppAlert(alert.id);
    button.onPress?.();
  };
  const dismiss = () => {
    if (cancel) return press(cancel);
    if (options?.cancelable === false) return;
    closeAppAlert(alert.id);
    options?.onDismiss?.();
  };

  return (
    <Modal transparent visible animationType="fade" statusBarTranslucent onRequestClose={dismiss}>
      <Pressable
        onPress={dismiss}
        accessibilityLabel="Close"
        className="flex-1 items-center justify-center bg-black/50 px-6"
      >
        <AnimatedView entering={DIALOG_ENTER} className="w-full max-w-[360px]">
          {/* Inner Pressable stops taps on the card from closing it. */}
          <Pressable
            onPress={() => {}}
            accessibilityRole="alert"
            className={cn('rounded-3xl bg-surface px-6 pt-6', cancel ? 'pb-4' : 'pb-6')}
          >
            <AppText className="text-heading-xs font-bold text-foreground">{alert.title}</AppText>
            {alert.message ? (
              <AppText className="mt-2 text-paragraph-md text-muted">{alert.message}</AppText>
            ) : null}
            <AppView className="mt-6 gap-2">
              {ordered.map((button, index) => {
                const key = `${button.text ?? 'OK'}-${index}`;
                return (
                  <Button
                    key={key}
                    label={button.text ?? (button === cancel ? 'Cancel' : 'OK')}
                    size="md"
                    variant={
                      button === cancel
                        ? 'ghost'
                        : button.style === 'destructive'
                          ? 'destructive'
                          : button === primary
                            ? 'primary'
                            : 'secondary'
                    }
                    onPress={() => press(button)}
                  />
                );
              })}
            </AppView>
          </Pressable>
        </AnimatedView>
      </Pressable>
    </Modal>
  );
}

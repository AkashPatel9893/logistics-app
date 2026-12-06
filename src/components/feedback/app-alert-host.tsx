import { Modal, Pressable } from 'react-native';

import { AnimatedView } from '@/components/layout/animated-view';
import {
  closeAppAlert,
  useCurrentAppAlert,
  type AppAlertButton,
} from '@/services/native/app-alert';
import { DIALOG_ENTER } from '@/theme/motion';

import { AppPressable } from '@/components/ui/app-pressable';
import { AppText } from '@/components/ui/app-text';
import { AppView } from '@/components/ui/app-view';
import { Button } from '@/components/ui/button';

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
            className="rounded-3xl bg-surface px-6 pb-4 pt-6"
          >
            <AppText className="text-[22px] font-bold leading-[28px] text-foreground">
              {alert.title}
            </AppText>
            {alert.message ? (
              <AppText className="mt-2 text-[16px] leading-[22px] text-muted">
                {alert.message}
              </AppText>
            ) : null}
            <AppView className="mt-6 gap-2">
              {ordered.map((button, index) => {
                const key = `${button.text ?? 'OK'}-${index}`;
                if (button === cancel) {
                  return (
                    <AppPressable
                      key={key}
                      onPress={() => press(button)}
                      accessibilityRole="button"
                      className="h-12 items-center justify-center rounded-2xl active:bg-surface-muted"
                    >
                      <AppText className="text-[16px] font-semibold text-foreground">
                        {button.text ?? 'Cancel'}
                      </AppText>
                    </AppPressable>
                  );
                }
                return (
                  <Button
                    key={key}
                    label={button.text ?? 'OK'}
                    size="md"
                    variant={
                      button.style === 'destructive'
                        ? 'destructive'
                        : button === primary
                          ? 'brand'
                          : 'secondary'
                    }
                    textClassName="text-[16px]"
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

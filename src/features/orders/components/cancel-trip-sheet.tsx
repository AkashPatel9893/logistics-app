import { useRef, useState } from 'react';

import { BookingSheet } from '@/components/feedback/booking-sheet';
import { AnimatedView } from '@/components/layout';
import {
  AppPressable,
  AppText,
  AppView,
  Icon,
  IconBadge,
  RadioIndicator,
  TextField,
  type AppTextInputInstance,
  type IconName,
} from '@/components/ui';
import { haptics } from '@/services/native/haptics';
import { useTranslation, type TranslationKey } from '@/lib/i18n';
import { cn } from '@/utils/cn';
import { DURATION, ENTER_EASE_OUT, FadeInDown, FadeOut } from '@/theme/motion';

import { SheetActionButton } from './trip-details-sheet';

interface CancelReason {
  code: string;
  labelKey: TranslationKey;
  icon: IconName;
}

const OTHER_REASON_CODE = 'OTHER';
const MIN_OTHER_MESSAGE_LENGTH = 3;

function cancelReasons(hasDriver: boolean): CancelReason[] {
  return hasDriver
    ? [
        { code: 'DRIVER_DELAYED', labelKey: 'order.cancel.reasonDriverDelayed', icon: 'clock' },
        {
          code: 'DRIVER_ASKED_TO_CANCEL',
          labelKey: 'order.cancel.reasonDriverAsked',
          icon: 'phone',
        },
        {
          code: 'CHANGED_MIND',
          labelKey: 'order.cancel.reasonChangedMind',
          icon: 'arrow.up.arrow.down',
        },
        {
          code: OTHER_REASON_CODE,
          labelKey: 'order.cancel.reasonOther',
          icon: 'questionmark.circle',
        },
      ]
    : [
        { code: 'NO_DRIVER_ALLOCATED', labelKey: 'order.cancel.reasonNoDriver', icon: 'person' },
        {
          code: 'CHANGED_MIND',
          labelKey: 'order.cancel.reasonChangedMind',
          icon: 'arrow.up.arrow.down',
        },
        {
          code: 'BOOKED_BY_MISTAKE',
          labelKey: 'order.cancel.reasonMistake',
          icon: 'xmark.circle.fill',
        },
        {
          code: OTHER_REASON_CODE,
          labelKey: 'order.cancel.reasonOther',
          icon: 'questionmark.circle',
        },
      ];
}

export interface CancelTripSheetProps {
  visible: boolean;
  onClose: () => void;
  hasDriver: boolean;
  isCancelling: boolean;
  onSubmit: (reason: { code: string; text: string }) => void;
}

/**
 * Cancelling in two steps: pick why (a plain list; "Other" asks for a short note), then confirm
 * with "Yes, cancel" or keep the trip.
 */
export function CancelTripSheet({
  visible,
  onClose,
  hasDriver,
  isCancelling,
  onSubmit,
}: CancelTripSheetProps) {
  const { t } = useTranslation();
  const [step, setStep] = useState<'reason' | 'confirm'>('reason');
  const [code, setCode] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [showMessageError, setShowMessageError] = useState(false);
  const messageRef = useRef<AppTextInputInstance>(null);
  const isOther = code === OTHER_REASON_CODE;
  const hasMessage = comment.trim().length >= MIN_OTHER_MESSAGE_LENGTH;

  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setStep('reason');
      setCode(null);
      setComment('');
      setShowMessageError(false);
    }
  }

  const choose = (reason: CancelReason) => {
    setCode(reason.code);
    setShowMessageError(false);
    if (reason.code !== OTHER_REASON_CODE) setStep('confirm');
  };

  const continueWithOther = () => {
    if (!hasMessage) {
      setShowMessageError(true);
      haptics.error();
      messageRef.current?.focus();
      return;
    }
    setStep('confirm');
  };

  if (step === 'confirm') {
    return (
      <BookingSheet
        visible={visible}
        onClose={onClose}
        title={t('order.cancel.title')}
        footer={
          <AppView className="gap-3">
            <SheetActionButton
              label={t('order.cancel.yesCancel')}
              tone="danger"
              loading={isCancelling}
              onPress={() => code && onSubmit({ code, text: isOther ? comment.trim() : '' })}
            />
            <SheetActionButton
              label={t('order.cancel.noKeepTrip')}
              tone="primary"
              onPress={onClose}
            />
          </AppView>
        }
      >
        <AppView
          row
          className="mb-2 items-start gap-3 rounded-2xl border border-brand-border/60 bg-brand-soft p-3.5"
        >
          <IconBadge
            name="exclamationmark.bubble.fill"
            size="md"
            shape="circle"
            tone="brand"
            className="bg-surface"
          />
          <AppText className="flex-1 text-paragraph-sm font-medium text-foreground">
            {hasDriver ? t('order.cancel.driverOnWay') : t('order.cancel.stopLooking')}
          </AppText>
        </AppView>
      </BookingSheet>
    );
  }

  return (
    <BookingSheet
      visible={visible}
      onClose={onClose}
      size="full"
      title={t('order.cancel.title')}
      subtitle={t('order.cancel.subtitle')}
      footer={
        <AppView className="gap-3">
          {isOther ? (
            <SheetActionButton
              label={t('common.continue')}
              tone="danger"
              onPress={continueWithOther}
            />
          ) : null}
          <SheetActionButton label={t('order.cancel.keepTrip')} tone="primary" onPress={onClose} />
        </AppView>
      }
    >
      <AppView className="gap-2">
        {cancelReasons(hasDriver).map((reason) => {
          const selected = code === reason.code;
          const label = t(reason.labelKey);
          return (
            <AppPressable
              key={reason.code}
              onPress={() => choose(reason)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={label}
              className={cn(
                'flex-row items-center rounded-2xl border px-3.5 py-3',
                selected
                  ? 'border-brand bg-brand-soft'
                  : 'border-border/70 bg-background active:bg-surface-muted',
              )}
            >
              <AppView
                center
                className={cn(
                  'mr-3 size-9 shrink-0 rounded-xl',
                  selected ? 'bg-brand' : 'bg-brand-soft',
                )}
              >
                <Icon name={reason.icon} size={18} tone={selected ? 'brand-foreground' : 'brand'} />
              </AppView>
              <AppText
                className={cn(
                  'flex-1 pr-3 text-label-md',
                  selected ? 'font-bold text-brand-strong' : 'font-medium text-foreground',
                )}
              >
                {label}
              </AppText>
              <RadioIndicator selected={selected} />
            </AppPressable>
          );
        })}
      </AppView>

      {isOther ? (
        <AnimatedView
          entering={FadeInDown.duration(DURATION.enter).easing(ENTER_EASE_OUT)}
          exiting={FadeOut.duration(DURATION.small)}
          className="mt-2"
        >
          <TextField
            ref={messageRef}
            label={t('order.cancel.otherLabel')}
            required
            highlighted={!hasMessage}
            error={showMessageError && !hasMessage ? t('order.cancel.otherError') : undefined}
            value={comment}
            onChangeText={(text) => {
              setComment(text);
              if (text.trim().length >= MIN_OTHER_MESSAGE_LENGTH) setShowMessageError(false);
            }}
            placeholder={t('order.cancel.otherPlaceholder')}
            multiline
            autoFocus
            maxLength={500}
            inputClassName="min-h-[88px]"
            textAlignVertical="top"
            accessibilityLabel={t('order.cancel.otherLabel')}
          />
        </AnimatedView>
      ) : null}
    </BookingSheet>
  );
}

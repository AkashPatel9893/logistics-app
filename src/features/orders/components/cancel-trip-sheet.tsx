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
import { cn } from '@/utils/cn';
import { DURATION, ENTER_EASE_OUT, FadeInDown, FadeOut } from '@/theme/motion';

import { SheetActionButton } from './trip-details-sheet';

interface CancelReason {
  code: string;
  label: string;
  icon: IconName;
}

const OTHER_REASON_CODE = 'OTHER';
const MIN_OTHER_MESSAGE_LENGTH = 3;

function cancelReasons(hasDriver: boolean): CancelReason[] {
  return hasDriver
    ? [
        { code: 'DRIVER_DELAYED', label: 'Driver is taking too long', icon: 'clock' },
        { code: 'DRIVER_ASKED_TO_CANCEL', label: 'Driver asked me to cancel', icon: 'phone' },
        { code: 'CHANGED_MIND', label: 'Changed my mind', icon: 'arrow.up.arrow.down' },
        { code: OTHER_REASON_CODE, label: 'Other', icon: 'questionmark.circle' },
      ]
    : [
        { code: 'NO_DRIVER_ALLOCATED', label: 'Driver was not allocated', icon: 'person' },
        { code: 'CHANGED_MIND', label: 'Changed my mind', icon: 'arrow.up.arrow.down' },
        { code: 'BOOKED_BY_MISTAKE', label: 'Booked by mistake', icon: 'xmark.circle.fill' },
        { code: OTHER_REASON_CODE, label: 'Other', icon: 'questionmark.circle' },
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
        title="Cancel trip?"
        footer={
          <AppView className="gap-3">
            <SheetActionButton
              label="Yes, cancel"
              tone="danger"
              loading={isCancelling}
              onPress={() => code && onSubmit({ code, text: isOther ? comment.trim() : '' })}
            />
            <SheetActionButton label="No, keep my trip" tone="primary" onPress={onClose} />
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
            {hasDriver
              ? 'Your driver is already on the way to your pickup point.'
              : 'We will stop looking for a driver for this trip right away.'}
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
      title="Cancel trip?"
      subtitle="Why do you want to cancel?"
      footer={
        <AppView className="gap-3">
          {isOther ? (
            <SheetActionButton label="Continue" tone="danger" onPress={continueWithOther} />
          ) : null}
          <SheetActionButton label="Keep my trip" tone="primary" onPress={onClose} />
        </AppView>
      }
    >
      <AppView className="gap-2">
        {cancelReasons(hasDriver).map((reason) => {
          const selected = code === reason.code;
          return (
            <AppPressable
              key={reason.code}
              onPress={() => choose(reason)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={reason.label}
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
                {reason.label}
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
            label="Tell us what happened"
            required
            highlighted={!hasMessage}
            error={
              showMessageError && !hasMessage
                ? 'Please write your reason to cancel the trip'
                : undefined
            }
            value={comment}
            onChangeText={(text) => {
              setComment(text);
              if (text.trim().length >= MIN_OTHER_MESSAGE_LENGTH) setShowMessageError(false);
            }}
            placeholder="Write your reason here"
            multiline
            autoFocus
            maxLength={500}
            inputClassName="min-h-[88px]"
            textAlignVertical="top"
            accessibilityLabel="Your reason for cancelling"
          />
        </AnimatedView>
      ) : null}
    </BookingSheet>
  );
}

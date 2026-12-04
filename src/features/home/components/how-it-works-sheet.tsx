import { useEffect, useState } from 'react';

import {
  AnimatedView,
  AppModalBottomSheet,
  AppText,
  AppView,
  Button,
  Icon,
  type IconName,
} from '@/components/ui';
import {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from '@/lib/motion';
import { useStorageBoolean } from '@/lib/storage';
import { usePromptStore } from '@/stores/prompt-store';

/** Set once the customer has closed the sheet; kept on the phone (MMKV), not per account. */
const SEEN_KEY = 'how_it_works_seen';

const STEPS: readonly { icon: IconName; title: string; body: string }[] = [
  {
    icon: 'mappin',
    title: 'Set pickup and drop',
    body: 'Search an address or pin it on the map, and add who to contact.',
  },
  {
    icon: 'box.truck.fill',
    title: 'Choose a vehicle',
    body: 'See the price for each vehicle before you book.',
  },
  {
    icon: 'checkmark.circle.fill',
    title: 'Track and share the code',
    body: 'Follow your driver live. Give the pickup and delivery codes only at handover.',
  },
];

const STEP_COUNT = STEPS.length;
const TRAVEL_MS = 2400;

interface StepRowProps {
  index: number;
  icon: IconName;
  title: string;
  body: string;
  progress: SharedValue<number>;
}

/** One step of the timeline: its dot fills and the line to the next one draws as progress runs. */
function StepRow({ index, icon, title, body, progress }: StepRowProps) {
  const isLast = index === STEP_COUNT - 1;
  const from = index / (STEP_COUNT - 1);
  const to = (index + 1) / (STEP_COUNT - 1);

  const dotStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [from - 0.08, from], [0, 1], 'clamp'),
  }));
  const textStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [from - 0.08, from], [0.45, 1], 'clamp'),
  }));
  const lineStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: interpolate(progress.get(), [from, to], [0, 1], 'clamp') }],
  }));

  return (
    <AppView className="flex-row">
      <AppView className="mr-4 items-center">
        <AppView center className="size-11 rounded-full bg-surface-muted">
          <Icon name={icon} size={20} tone="icon-subtle" />
          <AnimatedView center className="absolute inset-0 rounded-full bg-brand" style={dotStyle}>
            <Icon name={icon} size={20} tone="brand-foreground" />
          </AnimatedView>
        </AppView>
        {isLast ? null : (
          <AppView className="my-1.5 w-0.5 flex-1 overflow-hidden rounded-full bg-border">
            <AnimatedView
              className="h-full w-full bg-brand"
              style={[{ transformOrigin: 'top' }, lineStyle]}
            />
          </AppView>
        )}
      </AppView>
      <AnimatedView className={isLast ? 'flex-1' : 'flex-1 pb-6'} style={textStyle}>
        <AppText className="mt-0.5 text-[15.5px] font-bold text-foreground">{title}</AppText>
        <AppText className="mt-0.5 text-[13px] leading-[19px] text-muted">{body}</AppText>
      </AnimatedView>
    </AppView>
  );
}

/**
 * "How it works", once: opens over Home the first time it is shown on this phone and never again
 * after it is closed. Waits for the location prompt so two sheets never stack.
 */
export function HowItWorksSheet() {
  const [seen, setSeen] = useStorageBoolean(SEEN_KEY);
  const locationPromptOpen = usePromptStore((s) => s.kind !== null);
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(reducedMotion ? 1 : 0);
  // A short pause after Home appears, so the sheet doesn't land before the screen has drawn.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (seen) return;
    const timer = setTimeout(() => setReady(true), 600);
    return () => clearTimeout(timer);
  }, [seen]);

  const open = !seen && ready && !locationPromptOpen;
  useEffect(() => {
    if (!open || reducedMotion) return;
    progress.set(0);
    progress.set(
      withDelay(350, withTiming(1, { duration: TRAVEL_MS, easing: Easing.inOut(Easing.quad) })),
    );
  }, [open, reducedMotion, progress]);

  const close = () => setSeen(true);

  return (
    <AppModalBottomSheet index={open ? 1 : 0} detents={[0, 'content']} onClose={close}>
      {open ? (
        <AppView accessibilityViewIsModal className="px-6 pb-safe-offset-4 pt-3">
          <AppView className="mb-5 items-center">
            <AppView className="h-1 w-10 rounded-full bg-border-strong" />
          </AppView>

          <AppText accessibilityRole="header" className="text-[22px] font-bold text-foreground">
            How it works
          </AppText>
          <AppText className="mb-6 mt-1 text-[14px] leading-[21px] text-muted">
            Send anything across the city in three steps.
          </AppText>

          {STEPS.map((step, index) => (
            <StepRow
              key={step.title}
              index={index}
              icon={step.icon}
              title={step.title}
              body={step.body}
              progress={progress}
            />
          ))}

          <Button
            label="Got it"
            variant="brand"
            onPress={close}
            className="mt-7 h-auto py-3.5"
            textClassName="text-[15px]"
          />
        </AppView>
      ) : null}
    </AppModalBottomSheet>
  );
}

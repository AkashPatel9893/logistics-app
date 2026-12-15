import { useEffect, useState } from 'react';

import { AppModalBottomSheet } from '@/components/feedback';
import { AnimatedView, AppScrollView } from '@/components/layout';
import { AppText, AppView, Button, Icon, type IconName } from '@/components/ui';
import { useWindowDimensions } from '@/services/native/native';
import {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from '@/theme/motion';
import { useStorageBoolean } from '@/services/storage';
import { usePromptStore } from '@/store/prompt-store';

const SEEN_KEY = 'how_it_works_seen';

interface Step {
  key: string;
  /** Built-in steps have an icon; CMS steps show their number instead. */
  icon: IconName | null;
  title: string;
  body: string | null;
}

const BUILT_IN_TITLE = 'How it works';
const BUILT_IN_INTRO = 'Send anything across the city in three steps.';

const BUILT_IN_STEPS: readonly Omit<Step, 'key'>[] = [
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

const TRAVEL_MS = 2400;

interface StepRowProps {
  index: number;
  count: number;
  step: Step;
  progress: SharedValue<number>;
}

function StepBadge({ step, index, active }: { step: Step; index: number; active: boolean }) {
  if (step.icon) {
    return <Icon name={step.icon} size={20} tone={active ? 'brand-foreground' : 'icon-subtle'} />;
  }
  return (
    <AppText
      className={
        active
          ? 'text-label-md font-bold text-brand-foreground'
          : 'text-label-md font-bold text-icon-subtle'
      }
    >
      {index + 1}
    </AppText>
  );
}

function StepRow({ index, count, step, progress }: StepRowProps) {
  const isLast = index === count - 1;
  const span = Math.max(count - 1, 1);
  const from = index / span;
  const to = (index + 1) / span;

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
          <StepBadge step={step} index={index} active={false} />
          <AnimatedView center className="absolute inset-0 rounded-full bg-brand" style={dotStyle}>
            <StepBadge step={step} index={index} active />
          </AnimatedView>
        </AppView>
        {isLast ? null : (
          <AppView className="my-1.5 min-h-5 w-0.5 flex-1 overflow-hidden rounded-full bg-border">
            <AnimatedView
              className="h-full w-full bg-brand"
              style={[{ transformOrigin: 'top' }, lineStyle]}
            />
          </AppView>
        )}
      </AppView>
      <AnimatedView className={isLast ? 'flex-1' : 'flex-1 pb-6'} style={textStyle}>
        {step.body ? (
          <>
            <AppText className="mt-0.5 text-label-md font-bold text-foreground">
              {step.title}
            </AppText>
            <AppText className="mt-0.5 text-paragraph-sm text-muted">{step.body}</AppText>
          </>
        ) : (
          <AppView className="min-h-11 justify-center">
            <AppText className="text-paragraph-md font-medium text-foreground">
              {step.title}
            </AppText>
          </AppView>
        )}
      </AnimatedView>
    </AppView>
  );
}

export interface HowItWorksSheetProps {
  /** CMS text, or null to keep the built-in steps. */
  content: { title: string; steps: readonly string[] } | null;
  /** True while the CMS text is still loading: the sheet waits so it never swaps text. */
  contentPending: boolean;
}

export function HowItWorksSheet({ content, contentPending }: HowItWorksSheetProps) {
  const { height } = useWindowDimensions();
  const [seen, setSeen] = useStorageBoolean(SEEN_KEY);
  const locationPromptOpen = usePromptStore((s) => s.kind !== null);
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(reducedMotion ? 1 : 0);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (seen) return;
    const timer = setTimeout(() => setReady(true), 600);
    return () => clearTimeout(timer);
  }, [seen]);

  const fromCms = content;
  const title = fromCms?.title ?? BUILT_IN_TITLE;
  const intro = fromCms ? null : BUILT_IN_INTRO;
  const steps: Step[] = fromCms
    ? fromCms.steps.map((text, i) => ({ key: `cms-${i}`, icon: null, title: text, body: null }))
    : BUILT_IN_STEPS.map((step) => ({ ...step, key: step.title }));

  const open = !seen && ready && !locationPromptOpen && !contentPending;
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
            <AppView className="h-1 w-9 rounded-full bg-border-strong" />
          </AppView>

          <AppText accessibilityRole="header" className="text-heading-sm font-bold text-foreground">
            {title}
          </AppText>
          {intro ? (
            <AppText className="mb-5 mt-1 text-paragraph-sm text-muted">{intro}</AppText>
          ) : (
            <AppView className="mb-5" />
          )}

          {/* flex off: in a sheet sized to its content, flex-1 shrinks the steps to zero height. */}
          <AppScrollView flex={false} style={{ maxHeight: height * 0.52 }}>
            {steps.map((step, index) => (
              <StepRow
                key={step.key}
                index={index}
                count={steps.length}
                step={step}
                progress={progress}
              />
            ))}
          </AppScrollView>

          <Button label="Got it" variant="primary" onPress={close} className="mt-6" />
        </AppView>
      ) : null}
    </AppModalBottomSheet>
  );
}

import { useState } from 'react';

import { useWindowDimensions } from '@/services/native/native';

import { AppText } from './app-text';
import { AppView } from './app-view';

type SplitLineTextProps = {
  /** The pieces, shown as "A · B" on one line when that fits. */
  parts: readonly (string | null | undefined | false)[];
  /** Text style for every line. */
  className?: string;
  /** Spacing around the whole block (e.g. `mt-0.5`), so split lines don't each get it. */
  containerClassName?: string;
};

/**
 * "A · B" on one line when it fits. When it would wrap (small phone, large text), each part
 * gets its own line instead, so the text breaks at the dot and never ends in "…" mid-phrase.
 */
export function SplitLineText({ parts, className, containerClassName }: SplitLineTextProps) {
  const { width, fontScale } = useWindowDimensions();
  const shown = parts.filter((part): part is string => Boolean(part));
  const text = shown.join(' · ');
  const layoutKey = `${text}|${Math.round(width)}|${fontScale.toFixed(2)}`;
  const [splitFor, setSplitFor] = useState<string | null>(null);

  if (shown.length > 1 && splitFor === layoutKey) {
    return (
      <AppView className={containerClassName}>
        {shown.map((part, index) => (
          <AppText key={`${index}-${part}`} numberOfLines={2} className={className}>
            {part}
          </AppText>
        ))}
      </AppView>
    );
  }
  return (
    <AppView className={containerClassName}>
      <AppText
        className={className}
        onTextLayout={(event) => {
          if (shown.length > 1 && event.nativeEvent.lines.length > 1) setSplitFor(layoutKey);
        }}
      >
        {text}
      </AppText>
    </AppView>
  );
}

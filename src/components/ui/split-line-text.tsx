import { useState } from 'react';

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
  const shown = parts.filter((part): part is string => Boolean(part));
  const text = shown.join(' · ');
  const [splitFor, setSplitFor] = useState<string | null>(null);

  if (shown.length > 1 && splitFor === text) {
    return (
      <AppView className={containerClassName}>
        {shown.map((part) => (
          <AppText key={part} numberOfLines={1} className={className}>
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
          if (shown.length > 1 && event.nativeEvent.lines.length > 1) setSplitFor(text);
        }}
      >
        {text}
      </AppText>
    </AppView>
  );
}

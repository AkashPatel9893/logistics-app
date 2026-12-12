import { useState } from 'react';

import { AppPressable, AppText, AppView, Icon, TextField } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import { cn } from '@/utils/cn';

import type { CheckoutOption } from '../payment-types';
import { MethodRow } from './method-row';

const TILE_COUNT = 4;

function initial(label: string): string {
  return label.trim().charAt(0).toUpperCase() || '#';
}

/**
 * Netbanking or wallets: the popular ones as tiles, then "All banks" opens the full list with a
 * search. The list comes from the backend (Easebuzz's codes), nothing is hard-coded here.
 */
export function BankList({
  options,
  selectedCode,
  onSelect,
  allLabel,
  searchPlaceholder,
  rowSubtitle,
}: {
  options: CheckoutOption[];
  selectedCode: string | null;
  onSelect: (option: CheckoutOption) => void;
  allLabel: string;
  searchPlaceholder: string;
  rowSubtitle: string;
}) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState('');
  const popular = options.filter((o) => o.popular);
  const tiles = (popular.length > 0 ? popular : options).slice(0, TILE_COUNT);
  const needle = query.trim().toLowerCase();
  const matches = needle ? options.filter((o) => o.label.toLowerCase().includes(needle)) : options;
  const selectedOffTiles = selectedCode !== null && !tiles.some((t) => t.code === selectedCode);
  const rows: CheckoutOption[][] = [];
  for (let i = 0; i < tiles.length; i += 2) {
    rows.push(tiles.slice(i, i + 2));
  }

  return (
    <AppView>
      <AppView className="gap-3 pt-2">
        {rows.map((pair, rowIndex) => (
          <AppView key={pair[0]?.code ?? rowIndex} row className="items-stretch gap-3">
            {pair.map((option) => {
              const isSelected = option.code === selectedCode;
              return (
                <AppPressable
                  key={option.code}
                  onPress={() => onSelect(option)}
                  pressScale={0.97}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isSelected }}
                  accessibilityLabel={option.label}
                  className={cn(
                    'flex-1 flex-row items-center rounded-2xl border p-2.5',
                    isSelected ? 'border-brand bg-brand-soft' : 'border-border bg-surface',
                  )}
                >
                  <AppView center className="mr-2.5 size-8 shrink-0 rounded-lg bg-surface-muted">
                    <AppText
                      maxFontSizeMultiplier={1.1}
                      className="text-label-sm font-bold text-foreground"
                    >
                      {initial(option.label)}
                    </AppText>
                  </AppView>
                  <AppText
                    numberOfLines={2}
                    className={cn(
                      'flex-1 text-label-sm font-medium',
                      isSelected ? 'text-brand-strong' : 'text-foreground',
                    )}
                  >
                    {option.label}
                  </AppText>
                </AppPressable>
              );
            })}
            {pair.length === 1 ? <AppView className="flex-1" /> : null}
          </AppView>
        ))}
      </AppView>

      {options.length > tiles.length ? (
        <AppPressable
          onPress={() => setExpanded((v) => !v)}
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          className="mt-2 flex-row items-center py-3"
        >
          <AppText className="flex-1 text-label-md font-medium text-foreground">
            {selectedOffTiles && !expanded
              ? (options.find((o) => o.code === selectedCode)?.label ?? allLabel)
              : allLabel}
          </AppText>
          <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={20} tone="muted" />
        </AppPressable>
      ) : null}

      {expanded ? (
        <AppView>
          <TextField
            value={query}
            onChangeText={setQuery}
            placeholder={searchPlaceholder}
            accessibilityLabel={searchPlaceholder}
            autoCorrect={false}
            className="mb-1"
          />
          {matches.length === 0 ? (
            <AppText className="py-4 text-label-sm text-muted">
              {t('payment.noMatchFor', { query: query.trim() })}
            </AppText>
          ) : (
            matches.map((option, index) => (
              <MethodRow
                key={option.code}
                title={option.label}
                subtitle={rowSubtitle}
                letter={initial(option.label)}
                selected={option.code === selectedCode}
                isLast={index === matches.length - 1}
                onPress={() => onSelect(option)}
              />
            ))
          )}
        </AppView>
      ) : null}
    </AppView>
  );
}

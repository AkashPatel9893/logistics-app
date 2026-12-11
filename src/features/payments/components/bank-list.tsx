import { useState } from 'react';

import { AppPressable, AppText, AppView, Icon, TextField } from '@/components/ui';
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
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState('');
  const popular = options.filter((o) => o.popular);
  const tiles = (popular.length > 0 ? popular : options).slice(0, TILE_COUNT);
  const needle = query.trim().toLowerCase();
  const matches = needle ? options.filter((o) => o.label.toLowerCase().includes(needle)) : options;
  const selectedOffTiles = selectedCode !== null && !tiles.some((t) => t.code === selectedCode);

  return (
    <AppView>
      <AppView row className="flex-wrap gap-3 pt-2">
        {tiles.map((option) => {
          const isSelected = option.code === selectedCode;
          return (
            <AppPressable
              key={option.code}
              onPress={() => onSelect(option)}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
              accessibilityLabel={option.label}
              className={cn(
                'w-[47%] flex-row items-center rounded-2xl border p-3',
                isSelected ? 'border-brand bg-brand-soft' : 'border-border',
              )}
            >
              <AppView center className="mr-3 size-9 rounded-lg bg-surface-muted">
                <AppText className="text-label-md font-bold text-foreground">
                  {initial(option.label)}
                </AppText>
              </AppView>
              <AppText
                numberOfLines={2}
                className="flex-1 text-label-sm font-medium text-foreground"
              >
                {option.label}
              </AppText>
            </AppPressable>
          );
        })}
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
              No match for “{query.trim()}”.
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

import {
  AppPressable,
  AppText,
  AppView,
  Button,
  ChoiceChip,
  Divider,
  Icon,
  IconBadge,
  TextField,
  type IconName,
} from '@/components/ui';
import { useTranslation, type TranslationKey } from '@/lib/i18n';
import { haptics } from '@/services/native/haptics';
import { cn } from '@/utils/cn';
import { formatFare } from '@/utils/format';

import type { DeletionBlocker, DeletionStatus } from '../api/deletion-api';

export const DELETION_REASON_OPTIONS: readonly {
  id: string;
  code: string;
  labelKey: TranslationKey;
}[] = [
  { id: 'notUsing', code: 'NO_LONGER_NEEDED', labelKey: 'delete.reason.notUsing' },
  { id: 'expensive', code: 'PRICING_TOO_HIGH', labelKey: 'delete.reason.expensive' },
  { id: 'anotherService', code: 'SWITCHED_SERVICE', labelKey: 'delete.reason.anotherService' },
  { id: 'privacy', code: 'PRIVACY_CONCERNS', labelKey: 'delete.reason.privacy' },
  { id: 'other', code: 'OTHER', labelKey: 'delete.reason.other' },
];

function formatScheduledDate(iso: string | null): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function DisclosureItem({
  icon,
  title,
  body,
  isLast = false,
}: {
  icon: IconName;
  title: string;
  body: string;
  isLast?: boolean;
}) {
  return (
    <AppView>
      <AppView row className="items-start gap-3.5 px-4 py-3.5">
        <IconBadge
          name={icon}
          tone="foreground"
          iconSize={18}
          className="mt-0.5 size-9 shrink-0 rounded-xl bg-surface-muted"
        />
        <AppView className="min-w-0 flex-1">
          <AppText className="text-label-md font-semibold text-foreground">{title}</AppText>
          <AppText className="mt-0.5 text-paragraph-sm text-muted">{body}</AppText>
        </AppView>
      </AppView>
      {!isLast ? <Divider className="ml-[66px]" /> : null}
    </AppView>
  );
}

function BlockerActionButton({
  blocker,
  onOpenOrders,
  onOpenWallet,
}: {
  blocker: DeletionBlocker;
  onOpenOrders: () => void;
  onOpenWallet: () => void;
}) {
  const { t } = useTranslation();
  if (blocker.code === 'ACTIVE_ORDER_EXISTS' || blocker.code === 'PAYMENT_PENDING') {
    return (
      <Button
        label={t('delete.viewOrders')}
        variant="secondary"
        size="sm"
        onPress={onOpenOrders}
        className="mt-2 self-start"
      />
    );
  }
  if (blocker.code === 'REFUND_IN_PROGRESS') {
    return (
      <Button
        label={t('delete.viewWallet')}
        variant="secondary"
        size="sm"
        onPress={onOpenWallet}
        className="mt-2 self-start"
      />
    );
  }
  return null;
}

export interface DeletionReviewStepProps {
  status: DeletionStatus;
  walletAck: boolean;
  onToggleWalletAck: () => void;
  selectedReasonId: string | null;
  onSelectReasonId: (id: string | null) => void;
  customReason: string;
  onChangeCustomReason: (value: string) => void;
  onRecheck: () => void;
  isRechecking: boolean;
  onOpenOrders: () => void;
  onOpenWallet: () => void;
}

export function DeletionReviewStep({
  status,
  walletAck,
  onToggleWalletAck,
  selectedReasonId,
  onSelectReasonId,
  customReason,
  onChangeCustomReason,
  onRecheck,
  isRechecking,
  onOpenOrders,
  onOpenWallet,
}: DeletionReviewStepProps) {
  const { t } = useTranslation();
  const formattedBalance = formatFare(status.walletBalance);
  const isScheduled = status.state === 'SCHEDULED';
  const scheduledDate = formatScheduledDate(status.scheduledFor);
  const scheduledBody = scheduledDate
    ? t('delete.scheduledBody', { date: scheduledDate })
    : t('delete.scheduledBodyFallback', { days: status.graceDays });

  return (
    <AppView className="gap-5">
      {isScheduled ? (
        <AppView className="rounded-3xl border border-warning/40 bg-warning-soft p-4">
          <AppView row className="items-center gap-2.5">
            <Icon name="clock" size={20} tone="warning" />
            <AppText className="flex-1 text-label-lg font-bold text-foreground">
              {t('delete.scheduledTitle')}
            </AppText>
          </AppView>
          <AppText className="mt-1.5 text-paragraph-sm text-foreground">{scheduledBody}</AppText>
        </AppView>
      ) : null}

      {!isScheduled && !status.canDelete && status.blockers.length > 0 ? (
        <AppView className="rounded-3xl border border-danger/35 bg-danger-soft p-4">
          <AppView row className="items-center gap-2.5">
            <Icon name="circle-alert" size={20} tone="danger" />
            <AppText className="flex-1 text-label-lg font-bold text-danger">
              {t('delete.blockedTitle')}
            </AppText>
          </AppView>
          <AppText className="mt-1.5 text-paragraph-sm text-foreground">
            {t('delete.blockedSubtitle')}
          </AppText>
          <AppView className="mt-3 gap-3">
            {status.blockers.map((blocker) => (
              <AppView
                key={`${blocker.code}-${blocker.message}`}
                className="rounded-2xl border border-danger/20 bg-surface p-3.5"
              >
                <AppText className="text-label-md font-semibold text-foreground">
                  {blocker.message}
                </AppText>
                <BlockerActionButton
                  blocker={blocker}
                  onOpenOrders={onOpenOrders}
                  onOpenWallet={onOpenWallet}
                />
              </AppView>
            ))}
          </AppView>
          <Button
            label={t('delete.recheck')}
            variant="outline"
            size="sm"
            loading={isRechecking}
            onPress={onRecheck}
            className="mt-3.5"
          />
        </AppView>
      ) : null}

      <AppView className="overflow-hidden rounded-3xl border border-border/60 bg-surface shadow-card-subtle">
        <DisclosureItem
          icon="clock"
          title={t('delete.graceTitle', { days: status.graceDays })}
          body={t('delete.graceBody', { days: status.graceDays })}
        />
        <DisclosureItem
          icon="user"
          title={t('delete.removedTitle')}
          body={t('delete.removedBody')}
        />
        <DisclosureItem
          icon="file-text"
          title={t('delete.retainedTitle')}
          body={t('delete.retainedBody')}
          isLast
        />
      </AppView>

      {!isScheduled && status.walletAckRequired ? (
        <AppView className="rounded-3xl border border-warning/40 bg-warning-soft p-4">
          <AppView row className="items-start gap-3">
            <Icon name="wallet" size={20} tone="warning" />
            <AppView className="min-w-0 flex-1">
              <AppText className="text-label-md font-bold text-foreground">
                {t('delete.walletWarningTitle', { amount: formattedBalance })}
              </AppText>
              <AppText className="mt-1 text-paragraph-sm text-muted">
                {t('delete.walletWarningBody')}
              </AppText>
            </AppView>
          </AppView>

          <AppPressable
            onPress={() => {
              haptics.selection();
              onToggleWalletAck();
            }}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: walletAck }}
            accessibilityLabel={t('delete.walletAckLabel', { amount: formattedBalance })}
            className="mt-3.5 flex-row items-start gap-3 rounded-2xl border border-border/60 bg-surface p-3.5 active:opacity-90"
          >
            <AppView
              center
              className={cn(
                'mt-0.5 size-5 shrink-0 rounded-md border-2',
                walletAck ? 'border-danger bg-danger' : 'border-border-strong bg-surface',
              )}
            >
              {walletAck ? <Icon name="checkmark" size={12} tone="brand-foreground" /> : null}
            </AppView>
            <AppText className="flex-1 text-label-sm font-medium text-foreground">
              {t('delete.walletAckLabel', { amount: formattedBalance })}
            </AppText>
          </AppPressable>
        </AppView>
      ) : null}

      {!isScheduled && status.canDelete ? (
        <AppView className="rounded-3xl border border-border/60 bg-surface p-4 shadow-card-subtle">
          <AppText className="text-label-md font-semibold text-foreground">
            {t('delete.reasonTitle')}
          </AppText>
          <AppView row className="mt-3 flex-wrap gap-2">
            {DELETION_REASON_OPTIONS.map((opt) => {
              const selected = selectedReasonId === opt.id;
              return (
                <ChoiceChip
                  key={opt.id}
                  label={t(opt.labelKey)}
                  selected={selected}
                  onPress={() => onSelectReasonId(selected ? null : opt.id)}
                />
              );
            })}
          </AppView>
          {selectedReasonId === 'other' ? (
            <TextField
              variant="outlined"
              value={customReason}
              onChangeText={onChangeCustomReason}
              placeholder={t('delete.reasonOtherPlaceholder')}
              maxLength={500}
              multiline
              className="mt-3.5"
            />
          ) : null}
        </AppView>
      ) : null}
    </AppView>
  );
}

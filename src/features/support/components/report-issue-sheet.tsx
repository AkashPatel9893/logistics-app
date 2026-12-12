import { BookingSheet, SheetOption } from '@/components/feedback/booking-sheet';
import { AppScrollView } from '@/components/layout';
import { AppText, AppView, Button, ChoiceChip, TextField } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import type { Order } from '@/types/api-models';

import { useReportIssueForm } from '../hooks/use-report-issue-form';

export interface ReportIssueSheetProps {
  visible: boolean;
  order: Order | null;
  trips?: Order[];
  onClose: () => void;
}

export function ReportIssueSheet({ visible, order, trips = [], onClose }: ReportIssueSheetProps) {
  const { t } = useTranslation();
  const {
    activeOrder,
    options,
    issue,
    setIssue,
    selectOrder,
    details,
    setDetails,
    isSubmitting,
    submit,
  } = useReportIssueForm(visible, order, onClose);

  const showTripPicker = order === null && trips.length > 0;

  return (
    <BookingSheet
      visible={visible}
      onClose={onClose}
      size="full"
      title={t('support.report.title')}
      subtitle={
        activeOrder
          ? t('support.report.tripSubtitle', { number: activeOrder.number })
          : t('support.generalAccountIssue')
      }
      footer={
        <Button
          label={t('support.reportIssueCta')}
          disabled={!issue}
          loading={isSubmitting}
          onPress={submit}
        />
      }
    >
      {showTripPicker ? (
        <AppView className="mb-4">
          <AppText className="mb-2 text-label-xs font-semibold uppercase tracking-wide text-muted">
            {t('support.report.linkTripOptional')}
          </AppText>
          <AppScrollView horizontal contentContainerClassName="gap-2 pr-2">
            <ChoiceChip
              size="sm"
              label={t('support.report.generalChip')}
              selected={activeOrder === null}
              onPress={() => selectOrder(null)}
            />
            {trips.map((trip) => (
              <ChoiceChip
                key={trip.id}
                size="sm"
                label={t('support.report.tripSubtitle', { number: trip.number })}
                selected={activeOrder?.id === trip.id}
                onPress={() => selectOrder(trip)}
              />
            ))}
          </AppScrollView>
        </AppView>
      ) : null}

      <AppView className="gap-2">
        {options.map((option) => (
          <SheetOption
            key={option.category}
            label={t(option.labelKey)}
            icon={option.icon}
            selected={issue?.category === option.category}
            onPress={() => setIssue(option)}
          />
        ))}
      </AppView>
      <TextField
        className="mt-3"
        value={details}
        onChangeText={setDetails}
        placeholder={t('support.report.detailsPlaceholder')}
        multiline
        maxLength={1000}
        inputClassName="min-h-[96px]"
        textAlignVertical="top"
        accessibilityLabel={t('support.ticket.details')}
      />
    </BookingSheet>
  );
}

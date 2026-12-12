import { useState } from 'react';

import { BookingSheet, SheetOption } from '@/components/feedback/booking-sheet';
import { AppText, AppView, Button, TextField } from '@/components/ui';
import { useTranslation } from '@/lib/i18n';
import type { SupportCategory } from '@/types/api-models';

import { TRIP_REPORT_ISSUES, type IssueOption } from '../hooks/use-report-issue-form';

export interface RaiseChatTicketSheetProps {
  visible: boolean;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (input: {
    category: SupportCategory;
    subject: string;
    description: string;
  }) => Promise<void>;
}

export function RaiseChatTicketSheet({
  visible,
  submitting,
  onClose,
  onSubmit,
}: RaiseChatTicketSheetProps) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<IssueOption | null>(null);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [wasVisible, setWasVisible] = useState(visible);

  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setSelected(null);
      setSubject('');
      setDescription('');
    }
  }

  const handleSelect = (option: IssueOption) => {
    setSelected(option);
    if (!subject.trim() || TRIP_REPORT_ISSUES.some((item) => t(item.labelKey) === subject.trim())) {
      setSubject(t(option.labelKey));
    }
  };

  const trimmedSubject = subject.trim();
  const trimmedDescription = description.trim();
  const canSubmit =
    selected !== null && trimmedSubject.length >= 3 && trimmedDescription.length >= 3;

  const handlePressSubmit = () => {
    if (!selected || !canSubmit) return;
    void onSubmit({
      category: selected.category,
      subject: trimmedSubject,
      description: trimmedDescription,
    });
  };

  return (
    <BookingSheet
      visible={visible}
      onClose={onClose}
      size="full"
      title={t('support.ticket.createTitle')}
      subtitle={t('support.ticket.createSubtitle')}
      footer={
        <Button
          label={t('support.chat.createTicket')}
          disabled={!canSubmit}
          loading={submitting}
          onPress={handlePressSubmit}
        />
      }
    >
      <AppText className="mb-2 text-label-xs font-semibold uppercase tracking-wide text-muted">
        {t('support.ticket.chooseCategory')}
      </AppText>
      <AppView className="gap-2">
        {TRIP_REPORT_ISSUES.map((option) => (
          <SheetOption
            key={option.category}
            label={t(option.labelKey)}
            icon={option.icon}
            selected={selected?.category === option.category}
            onPress={() => handleSelect(option)}
          />
        ))}
      </AppView>

      <TextField
        className="mt-4"
        label={t('support.ticket.subject')}
        value={subject}
        onChangeText={setSubject}
        placeholder={t('support.ticket.subjectPlaceholder')}
        maxLength={200}
        accessibilityLabel={t('support.ticket.subject')}
      />

      <TextField
        className="mt-3"
        label={t('support.ticket.details')}
        value={description}
        onChangeText={setDescription}
        placeholder={t('support.ticket.detailsPlaceholder')}
        multiline
        maxLength={5000}
        inputClassName="min-h-[104px]"
        textAlignVertical="top"
        accessibilityLabel={t('support.ticket.details')}
      />
    </BookingSheet>
  );
}

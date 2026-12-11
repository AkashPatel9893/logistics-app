import { useState } from 'react';

import { BookingSheet, SheetOption } from '@/components/feedback/booking-sheet';
import { AppText, AppView, Button, TextField } from '@/components/ui';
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
    if (!subject.trim() || TRIP_REPORT_ISSUES.some((item) => item.label === subject.trim())) {
      setSubject(option.label);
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
      title="Create a support ticket"
      subtitle="Your chat transcript will be attached automatically"
      footer={
        <Button
          label="Create ticket"
          disabled={!canSubmit}
          loading={submitting}
          onPress={handlePressSubmit}
        />
      }
    >
      <AppText className="mb-2 text-label-xs font-semibold uppercase tracking-wide text-muted">
        Choose a category
      </AppText>
      <AppView className="gap-2">
        {TRIP_REPORT_ISSUES.map((option) => (
          <SheetOption
            key={option.category}
            label={option.label}
            icon={option.icon}
            selected={selected?.category === option.category}
            onPress={() => handleSelect(option)}
          />
        ))}
      </AppView>

      <TextField
        className="mt-4"
        label="Subject"
        value={subject}
        onChangeText={setSubject}
        placeholder="Brief summary of the issue"
        maxLength={200}
        accessibilityLabel="Ticket subject"
      />

      <TextField
        className="mt-3"
        label="Details"
        value={description}
        onChangeText={setDescription}
        placeholder="Describe your issue so our team can help quickly"
        multiline
        maxLength={5000}
        inputClassName="min-h-[104px]"
        textAlignVertical="top"
        accessibilityLabel="Ticket description"
      />
    </BookingSheet>
  );
}

import { useState } from 'react';

import type { IconName } from '@/components/ui';
import { useCreateSupportTicket } from '@/features/support/api/use-support-queries';
import { Alert } from '@/services/native/native';
import type { Order, SupportCategory } from '@/types/api-models';
import { getErrorMessage } from '@/utils/error';

export interface IssueOption {
  category: SupportCategory;
  label: string;
  icon: IconName;
}

export const TRIP_REPORT_ISSUES: IssueOption[] = [
  { category: 'DAMAGE', label: 'My goods were damaged or missing', icon: 'shippingbox.fill' },
  { category: 'DRIVER_BEHAVIOUR', label: 'Problem with the driver', icon: 'person.fill' },
  {
    category: 'PAYMENT',
    label: 'I was charged the wrong amount',
    icon: 'indianrupeesign.circle.fill',
  },
  { category: 'REFUND', label: 'I need a refund', icon: 'creditcard' },
  { category: 'ORDER', label: 'Problem with the trip', icon: 'box.truck.fill' },
  { category: 'ACCOUNT', label: 'Account or profile issue', icon: 'checkmark.shield.fill' },
  { category: 'OTHER', label: 'Something else', icon: 'questionmark.circle' },
];

export const GENERAL_REPORT_ISSUES: IssueOption[] = [
  { category: 'ACCOUNT', label: 'Account, profile or login issue', icon: 'person.fill' },
  {
    category: 'PAYMENT',
    label: 'Payment or wallet issue',
    icon: 'indianrupeesign.circle.fill',
  },
  { category: 'REFUND', label: 'Refund or billing query', icon: 'creditcard' },
  { category: 'ORDER', label: 'Booking or delivery question', icon: 'box.truck.fill' },
  { category: 'OTHER', label: 'Something else', icon: 'questionmark.circle' },
];

export function useReportIssueForm(
  visible: boolean,
  lockedOrder: Order | null,
  onClose: () => void,
) {
  const createTicket = useCreateSupportTicket();
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(lockedOrder);
  const [issue, setIssue] = useState<IssueOption | null>(null);
  const [details, setDetails] = useState('');
  const [sessionKey, setSessionKey] = useState<string>(
    `${visible ? '1' : '0'}:${lockedOrder?.id ?? 'general'}`,
  );

  const nextSessionKey = `${visible ? '1' : '0'}:${lockedOrder?.id ?? 'general'}`;
  if (nextSessionKey !== sessionKey) {
    setSessionKey(nextSessionKey);
    setSelectedOrder(lockedOrder);
    setIssue(null);
    setDetails('');
  }

  const activeOrder = lockedOrder ?? selectedOrder;
  const options = activeOrder ? TRIP_REPORT_ISSUES : GENERAL_REPORT_ISSUES;

  const selectOrder = (next: Order | null) => {
    setSelectedOrder(next);
    setIssue(null);
  };

  const submit = () => {
    if (!issue) return;
    const trimmed = details.trim();
    const description =
      trimmed.length >= 3 ? trimmed : trimmed ? `${issue.label}: ${trimmed}` : issue.label;
    const subject = activeOrder ? `${issue.label} (#${activeOrder.number})` : issue.label;
    createTicket.mutate(
      {
        category: issue.category,
        subject,
        description,
        orderId: activeOrder?.id,
      },
      {
        onSuccess: (ticket) => {
          onClose();
          Alert.alert(
            'Issue reported',
            `Ticket ${ticket.number}. Our team will look into it and get back to you.`,
          );
        },
        onError: (error) => Alert.alert('Could not report the issue', getErrorMessage(error)),
      },
    );
  };

  return {
    activeOrder,
    options,
    issue,
    setIssue,
    selectOrder,
    details,
    setDetails,
    isSubmitting: createTicket.isPending,
    submit,
  };
}

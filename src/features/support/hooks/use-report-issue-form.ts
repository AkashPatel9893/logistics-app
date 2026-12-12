import { useState } from 'react';

import type { IconName } from '@/components/ui';
import { useCreateSupportTicket } from '@/features/support/api/use-support-queries';
import { getSelectedLanguage, translate, type TranslationKey } from '@/lib/i18n';
import { Alert } from '@/services/native/native';
import type { Order, SupportCategory } from '@/types/api-models';
import { getErrorMessage } from '@/utils/error';

export interface IssueOption {
  category: SupportCategory;
  labelKey: TranslationKey;
  icon: IconName;
}

export const TRIP_REPORT_ISSUES: IssueOption[] = [
  { category: 'DAMAGE', labelKey: 'support.issue.damage', icon: 'shippingbox.fill' },
  { category: 'DRIVER_BEHAVIOUR', labelKey: 'support.issue.driver', icon: 'person.fill' },
  {
    category: 'PAYMENT',
    labelKey: 'support.issue.wrongCharge',
    icon: 'indianrupeesign.circle.fill',
  },
  { category: 'REFUND', labelKey: 'support.issue.refund', icon: 'creditcard' },
  { category: 'ORDER', labelKey: 'support.issue.trip', icon: 'box.truck.fill' },
  { category: 'ACCOUNT', labelKey: 'support.issue.account', icon: 'checkmark.shield.fill' },
  { category: 'OTHER', labelKey: 'support.issue.other', icon: 'questionmark.circle' },
];

export const GENERAL_REPORT_ISSUES: IssueOption[] = [
  { category: 'ACCOUNT', labelKey: 'support.issue.generalAccount', icon: 'person.fill' },
  {
    category: 'PAYMENT',
    labelKey: 'support.issue.generalPayment',
    icon: 'indianrupeesign.circle.fill',
  },
  { category: 'REFUND', labelKey: 'support.issue.generalRefund', icon: 'creditcard' },
  { category: 'ORDER', labelKey: 'support.issue.generalOrder', icon: 'box.truck.fill' },
  { category: 'OTHER', labelKey: 'support.issue.other', icon: 'questionmark.circle' },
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
    const lang = getSelectedLanguage();
    const issueLabel = translate(lang, issue.labelKey);
    const trimmed = details.trim();
    const description =
      trimmed.length >= 3 ? trimmed : trimmed ? `${issueLabel}: ${trimmed}` : issueLabel;
    const subject = activeOrder ? `${issueLabel} (#${activeOrder.number})` : issueLabel;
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
            translate(lang, 'support.report.successTitle'),
            translate(lang, 'support.report.successBody', { number: ticket.number }),
          );
        },
        onError: (error) =>
          Alert.alert(translate(lang, 'support.report.errorTitle'), getErrorMessage(error)),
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

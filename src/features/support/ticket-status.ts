import type { StatusTagTone } from '@/components/ui';
import { getSelectedLanguage, translate } from '@/lib/i18n';

export function ticketStatusLabel(status: string): string {
  const lang = getSelectedLanguage();
  switch (status) {
    case 'OPEN':
      return translate(lang, 'support.status.open');
    case 'ASSIGNED':
      return translate(lang, 'support.status.assigned');
    case 'WAITING_CUSTOMER':
      return translate(lang, 'support.status.waitingCustomer');
    case 'RESOLVED':
      return translate(lang, 'support.status.resolved');
    case 'CLOSED':
      return translate(lang, 'support.status.closed');
    default:
      return translate(lang, 'support.status.inProgress');
  }
}

export function isTicketDone(status: string): boolean {
  return status === 'RESOLVED' || status === 'CLOSED';
}

export function ticketStatusTone(status: string): StatusTagTone {
  if (status === 'WAITING_CUSTOMER') return 'brand';
  if (isTicketDone(status)) return 'success';
  if (status === 'OPEN') return 'warning';
  return 'neutral';
}

export function ticketCategoryLabel(category: string | undefined): string {
  const lang = getSelectedLanguage();
  switch (category) {
    case 'ORDER':
      return translate(lang, 'support.category.order');
    case 'PAYMENT':
      return translate(lang, 'support.category.payment');
    case 'REFUND':
      return translate(lang, 'support.category.refund');
    case 'DRIVER_BEHAVIOUR':
      return translate(lang, 'support.category.driver');
    case 'DAMAGE':
      return translate(lang, 'support.category.goods');
    case 'ACCOUNT':
      return translate(lang, 'support.category.account');
    case 'KYC':
      return translate(lang, 'support.category.kyc');
    case 'EARNINGS':
      return translate(lang, 'support.category.earnings');
    case 'OTHER':
      return translate(lang, 'support.category.other');
    default:
      return translate(lang, 'support.category.default');
  }
}

export function ticketPriorityLabel(priority: string | null | undefined): string | null {
  const lang = getSelectedLanguage();
  switch (priority) {
    case 'URGENT':
      return translate(lang, 'support.priority.urgent');
    case 'HIGH':
      return translate(lang, 'support.priority.high');
    default:
      return null;
  }
}

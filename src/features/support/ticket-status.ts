import type { StatusTagTone } from '@/components/ui';

export function ticketStatusLabel(status: string): string {
  switch (status) {
    case 'OPEN':
      return 'Open';
    case 'ASSIGNED':
      return 'Assigned';
    case 'WAITING_CUSTOMER':
      return 'Waiting for your reply';
    case 'RESOLVED':
      return 'Resolved';
    case 'CLOSED':
      return 'Closed';
    default:
      return 'In progress';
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
  switch (category) {
    case 'ORDER':
      return 'Trip';
    case 'PAYMENT':
      return 'Payment';
    case 'REFUND':
      return 'Refund';
    case 'DRIVER_BEHAVIOUR':
      return 'Driver';
    case 'DAMAGE':
      return 'Goods';
    case 'ACCOUNT':
      return 'Account';
    case 'KYC':
      return 'Verification';
    case 'EARNINGS':
      return 'Earnings';
    case 'OTHER':
      return 'General';
    default:
      return 'Support';
  }
}

export function ticketPriorityLabel(priority: string | null | undefined): string | null {
  switch (priority) {
    case 'URGENT':
      return 'Urgent';
    case 'HIGH':
      return 'High priority';
    default:
      return null;
  }
}

import type { OrderHistoryEvent } from '@/types/api-models';

import { mapFastApiStatus } from './api/order-mapper';
import { ORDER_STAGE_LABEL } from './order-stage-labels';

const STEP_LABEL: Record<string, string> = {
  CREATED: 'Order placed',
  PAYMENT_PENDING: 'Waiting for payment',
  SEARCHING_DRIVER: 'Finding a driver',
  DRIVER_ASSIGNED: 'Driver assigned',
  DRIVER_ARRIVED_AT_PICKUP: 'Driver reached pickup',
  PICKED_UP: 'Goods picked up',
  DRIVER_ARRIVED_AT_DROP: 'Driver reached drop',
  AWAITING_PAYMENT: 'Delivered, awaiting payment',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  NO_DRIVER_FOUND: 'No driver found',
  PAYMENT_FAILED: 'Payment failed',
  DELIVERY_FAILED: 'Delivery failed',
};

const HIDDEN = new Set(['DRAFT', 'QUOTED']);
const BAD = new Set(['CANCELLED', 'NO_DRIVER_FOUND', 'PAYMENT_FAILED', 'DELIVERY_FAILED']);
/** Only these carry a reason the customer should read; others may hold internal notes. */
const SHOW_REASON = new Set(['CANCELLED', 'DELIVERY_FAILED']);

/** Cancel reason codes as the customer picked or Ryno set them; unknown codes are humanised. */
const REASON_LABEL: Record<string, string> = {
  NO_DRIVER_ALLOCATED: 'Driver was not allocated',
  CHANGED_MIND: 'Changed my mind',
  BOOKED_BY_MISTAKE: 'Booked by mistake',
  DRIVER_DELAYED: 'Driver was taking too long',
  DRIVER_ASKED_TO_CANCEL: 'Driver asked me to cancel',
  NO_DRIVER_FOUND: 'No driver accepted in time. You were not charged.',
  OTHER: 'Other',
};

function reasonText(reason: string | null): string | null {
  const text = reason?.trim();
  if (!text) return null;
  if (REASON_LABEL[text]) return REASON_LABEL[text];
  // A bare code ("SOME_CODE"): make it readable; free text is shown as written.
  if (/^[A-Z0-9_]+$/.test(text)) {
    const words = text.toLowerCase().replace(/_/g, ' ');
    return words.charAt(0).toUpperCase() + words.slice(1);
  }
  return text;
}

const BY: Record<string, string> = {
  CUSTOMER: 'by you',
  DRIVER: 'by the driver',
  ADMIN: 'by Ryno',
  SYSTEM: 'by Ryno',
};

export interface TimelineStep {
  key: string;
  label: string;
  detail: string | null;
  at: string;
  tone: 'done' | 'bad';
}

/**
 * History rows as steps: hidden statuses dropped and a repeated status shown once. The search
 * retries (Finding a driver ↔ No driver found every 15 s) count as one "Finding a driver" step.
 */
export function timelineSteps(events: OrderHistoryEvent[]): TimelineStep[] {
  const steps: TimelineStep[] = [];
  let lastStatus: string | null = null;
  for (const [i, event] of events.entries()) {
    const raw = event.toStatus.toUpperCase();
    if (HIDDEN.has(raw)) continue;
    const status = raw === 'NO_DRIVER_FOUND' ? 'SEARCHING_DRIVER' : raw;
    if (status === lastStatus) continue;
    lastStatus = status;
    const base = STEP_LABEL[status] ?? ORDER_STAGE_LABEL[mapFastApiStatus(status)];
    const label = status === 'CANCELLED' ? `Cancelled ${BY[event.actorType] ?? ''}`.trim() : base;
    steps.push({
      key: `${status}-${event.createdAt}-${i}`,
      label,
      detail: SHOW_REASON.has(status) ? reasonText(event.reason) : null,
      at: event.createdAt,
      tone: BAD.has(status) ? 'bad' : 'done',
    });
  }
  return steps;
}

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

/** History rows as steps: hidden statuses dropped and a repeated status shown once. */
export function timelineSteps(events: OrderHistoryEvent[]): TimelineStep[] {
  const steps: TimelineStep[] = [];
  for (const [i, event] of events.entries()) {
    const status = event.toStatus.toUpperCase();
    if (HIDDEN.has(status)) continue;
    if (steps.length && events[i - 1]?.toStatus.toUpperCase() === status) continue;
    const base = STEP_LABEL[status] ?? ORDER_STAGE_LABEL[mapFastApiStatus(status)];
    const label = status === 'CANCELLED' ? `Cancelled ${BY[event.actorType] ?? ''}`.trim() : base;
    steps.push({
      key: `${status}-${event.createdAt}-${i}`,
      label,
      detail: SHOW_REASON.has(status) ? event.reason : null,
      at: event.createdAt,
      tone: BAD.has(status) ? 'bad' : 'done',
    });
  }
  return steps;
}

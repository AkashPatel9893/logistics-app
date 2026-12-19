import { ApiError } from '@/utils/error';
import type {
  CreateOrderInput,
  Order,
  OrderPaymentSplit,
  OrderStatus,
  OrderStopProgress,
  SharedTracking,
} from '@/types/api-models';

import { getStoredOrderRating } from '../rated-orders-storage';
import { DRIVER_LOCATION_FRESH_MS } from '../tracking-geometry';

export interface RawOrderStop {
  id?: string | number;
  stop_type?: string;
  sequence_number: number;
  latitude: number | string;
  longitude: number | string;
  address_line_1?: string | null;
  instruction?: string | null;
  contact_name?: string | null;
  contact_phone?: string | null;
  status?: string | null;
}

export interface RawTripStopExecution {
  order_stop_id?: string | number;
  sequence_number?: number;
  stop_type?: string;
  status?: string;
  delivery_otp?: string | null;
  waiting_started_at?: string | null;
  arrived_at?: string | null;
  waiting_ended_at?: string | null;
  free_waiting_until?: string | null;
  waiting_rate_per_minute?: number | string | null;
}

export interface RawTripTracking {
  trip?: {
    id?: string;
    status: string;
    pickup_otp?: string | null;
    total_fare?: number | string | null;
    wallet_part?: number | string | null;
    cash_to_collect?: number | string | null;
    payment_split_mode?: string | null;
    stops?: RawTripStopExecution[];
  };
  driver_location?: {
    latitude: number | string;
    longitude: number | string;
    recorded_at?: string | null;
    stale?: boolean;
  } | null;
  eta?: {
    eta_seconds: number | string;
    distance_meters: number | string;
    target_stop_sequence?: number;
    computed_at?: string;
  } | null;
}

export interface RawOrderResponse {
  id?: string;
  order_id?: string;
  order_number?: string;
  status: string;
  created_at?: string | null;
  active_trip_id?: string | null;
  stops?: RawOrderStop[];
  is_priority?: boolean;
  tip_total?: number | string | null;
  tip_options?: {
    amounts?: (number | string)[];
    max_total?: number | string;
    remaining?: number | string;
  } | null;
  vehicle_type_id?: string | null;
  vehicle_type_name?: string | null;
  vehicle_type_code?: string | null;
  /** Only on GET /orders list items; the order itself has `vehicle.image_url`. */
  vehicle_type_image_url?: string | null;
  vehicle?: {
    type_name?: string | null;
    type_code?: string | null;
    image_url?: string | null;
    model?: string | null;
    registration_number?: string | null;
  } | null;
  quoted_amount?: number | string | null;
  total_amount?: number | string | null;
  discount_amount?: number | string | null;
  final_amount?: number | string | null;
  estimated_distance_meters?: number | null;
  estimated_duration_seconds?: number | null;
  payment?: {
    method?: string | null;
    paid_via?: string | null;
    status?: string | null;
  } | null;
  payment_method?: string | null;
  chosen_payment_method?: string | null;
  payment_timing?: string | null;
  payment_split?: {
    total?: number | string | null;
    wallet_part?: number | string | null;
    cash_part?: number | string | null;
    hold_status?: string | null;
    payment_split_mode?: string | null;
  } | null;
  billing_gstin?: string | null;
  assigned_driver_id?: string | number | null;
  driver?: {
    name?: string | null;
    phone?: string | null;
    // Decimal on the backend: arrives as a string ("4.80").
    rating?: number | string | null;
    rating_count?: number | null;
    photo_url?: string | null;
  } | null;
  rating?: number | null;
  my_rating?:
    | {
        rating?: number | null;
        comment?: string | null;
        rated_at?: string | null;
      }
    | number
    | null;
  delivery_failure?: {
    reason_code?: string | null;
    reason?: string | null;
    failed_at?: string | null;
  } | null;
  cancelled_at?: string | null;
  picked_up_at?: string | null;
  delivered_at?: string | null;
  search_expires_at?: string | null;
  requested_at?: string | null;
  items?:
    | {
        description?: string | null;
        category?: string | null;
        quantity?: number | null;
        weight_kg?: number | string | null;
      }[]
    | null;
  cancellation?: {
    fee_amount?: number | string | null;
    reason_code?: string | null;
    cancelled_at?: string | null;
    refund_eligible?: boolean | null;
  } | null;
  refund?: {
    status: string;
    amount: number | string;
    initiated_at?: string | null;
    completed_at?: string | null;
  } | null;
}

export interface RawSharedTrackingResponse {
  status?: string;
  view?: string;
  order_number?: string;
  orderNumber?: string;
  sender_name?: string;
  senderName?: string;
  pickup_label?: string | null;
  pickupLabel?: string | null;
  drop_label?: string | null;
  dropLabel?: string | null;
  stop?: { address?: string | null; delivery_otp?: string | null } | null;
  vehicle?: {
    type_name?: string | null;
    image_url?: string | null;
    model?: string | null;
    registration_number?: string | null;
  } | null;
  vehicle_name?: string | null;
  vehicleName?: string | null;
  vehicle_image_url?: string | null;
  vehicleImageUrl?: string | null;
  eta?: { eta_seconds?: number | string | null } | null;
  eta_minutes?: number | null;
  driver_assign_at?: string | null;
  driverAssignAt?: string | null;
  delivered_at?: string | null;
  deliveredAt?: string | null;
  driver_location?: {
    latitude: number | string;
    longitude: number | string;
    heading?: number | string | null;
    stale?: boolean;
  } | null;
  driver?: {
    name?: string | null;
    rating?: number | string | null;
    phone?: string | null;
    vehicle_label?: string | null;
    vehicleLabel?: string | null;
    vehicle_plate?: string | null;
    vehiclePlate?: string | null;
  } | null;
  delivery_otp?: string | null;
  deliveryOtp?: string | null;
  route?: ({ latitude?: number | string; longitude?: number | string } | null)[];
}

/** Raw order statuses in which the customer can pay the fare online (Easebuzz checkout). */
const ONLINE_DUE_STATUSES = new Set(['PAYMENT_PENDING', 'PAYMENT_FAILED', 'AWAITING_PAYMENT']);
const PAID_PAYMENT_STATUSES = new Set(['PAID', 'SUCCESS', 'PARTIALLY_REFUNDED', 'REFUNDED']);

function isDropOrWaypoint(stopType?: string): boolean {
  return stopType === 'DROP' || stopType === 'WAYPOINT';
}

function mapStopStatus(rawStatus: string | null | undefined): OrderStopProgress['status'] {
  switch (rawStatus) {
    case 'COMPLETED':
      return 'completed';
    case 'CODE_VERIFIED':
      return 'code_verified';
    case 'FAILED':
      return 'failed';
    case 'ARRIVED':
    case 'IN_SERVICE':
      return 'arrived';
    default:
      return 'pending';
  }
}

function mapStopType(rawType?: string): OrderStopProgress['stopType'] {
  if (rawType === 'WAYPOINT') return 'WAYPOINT';
  if (rawType === 'PICKUP') return 'PICKUP';
  return 'DROP';
}

/** "Building materials", "Boxes × 3 · 40 kg": the first item that has a description. */
function goodsLabel(items: RawOrderResponse['items']): string | null {
  const item = items?.find((it) => it.description?.trim());
  if (!item?.description) return null;
  const quantity = item.quantity && item.quantity > 1 ? ` × ${item.quantity}` : '';
  const weight = Number(item.weight_kg);
  return `${item.description.trim()}${quantity}${weight > 0 ? ` · ${weight} kg` : ''}`;
}

export function mapFastApiStatus(status: string): OrderStatus {
  switch (status) {
    case 'PENDING':
    case 'CREATED':
    case 'PAYMENT_PENDING':
    case 'SEARCHING_DRIVER':
    case 'DISPATCHING':
    case 'SEARCHING':
      return 'searching';
    case 'ASSIGNED':
    case 'DRIVER_ASSIGNED':
    case 'DRIVER_EN_ROUTE_TO_PICKUP':
    case 'EN_ROUTE_PICKUP':
      return 'heading_to_pickup';
    case 'ARRIVED_PICKUP':
    case 'ARRIVED_AT_PICKUP':
    case 'PICKUP_IN_PROGRESS':
    case 'DRIVER_ARRIVED_AT_PICKUP':
      return 'arrived_at_pickup';
    case 'IN_TRANSIT':
    case 'PICKED_UP':
    case 'STOP_COMPLETED':
      return 'pickup_complete';
    case 'ARRIVED_DROP':
    case 'ARRIVED_AT_STOP':
    case 'STOP_SERVICE_IN_PROGRESS':
    case 'ARRIVED_AT_FINAL_DESTINATION':
    case 'DELIVERY_IN_PROGRESS':
    case 'DRIVER_ARRIVED_AT_DROP':
      return 'arrived_at_drop';
    case 'AWAITING_PAYMENT':
      return 'awaiting_payment';
    case 'PAYMENT_FAILED':
      return 'payment_failed';
    case 'DELIVERY_FAILED':
    case 'FAILED':
      return 'delivery_failed';
    case 'NO_DRIVER_FOUND':
      return 'searching';
    case 'COMPLETED':
    case 'DELIVERED':
      return 'delivered';
    case 'CANCELLED':
      return 'cancelled';
    default:
      return 'unknown';
  }
}

function optionalAmount(value: unknown): number | null {
  if (value == null || value === '' || !Number.isFinite(Number(value))) return null;
  return Number(value);
}

function mapPaymentSplit(
  raw: RawOrderResponse['payment_split'],
  trip: RawTripTracking['trip'] | undefined,
): OrderPaymentSplit | null {
  const tripMode =
    trip?.payment_split_mode === 'wallet' || trip?.payment_split_mode === 'split'
      ? trip.payment_split_mode
      : null;
  if (raw) {
    const rawMode =
      raw.payment_split_mode === 'wallet' || raw.payment_split_mode === 'split'
        ? raw.payment_split_mode
        : null;
    const holdStatus = String(raw.hold_status ?? 'HELD').toUpperCase();
    const tripTotal = holdStatus !== 'RELEASED' ? optionalAmount(trip?.total_fare) : null;
    const tripWallet = holdStatus !== 'RELEASED' ? optionalAmount(trip?.wallet_part) : null;
    const tripCash = holdStatus !== 'RELEASED' ? optionalAmount(trip?.cash_to_collect) : null;
    return {
      total: tripTotal ?? (Number(raw.total ?? 0) || 0),
      walletPart: tripWallet ?? (Number(raw.wallet_part ?? 0) || 0),
      cashPart: tripCash ?? (Number(raw.cash_part ?? 0) || 0),
      holdStatus,
      paymentSplitMode: holdStatus === 'RELEASED' ? null : (tripMode ?? rawMode),
    };
  }
  if (tripMode) {
    return {
      total: Number(trip?.total_fare ?? 0) || 0,
      walletPart: Number(trip?.wallet_part ?? 0) || 0,
      cashPart: Number(trip?.cash_to_collect ?? 0) || 0,
      holdStatus: 'HELD',
      paymentSplitMode: tripMode,
    };
  }
  return null;
}

export function mapFastApiOrder(
  res: RawOrderResponse,
  input?: CreateOrderInput,
  tripTracking?: RawTripTracking | null,
): Order {
  const orderId = res.id ?? res.order_id ?? 'unknown';
  const orderNumber = res.order_number ?? `ORD-${orderId.slice(0, 8)}`;
  const rawStops = res.stops ?? [];
  const pickupStop = rawStops.find((s) => s.stop_type === 'PICKUP') || rawStops[0];
  const dropStop =
    rawStops.findLast((s) => s.stop_type === 'DROP') ||
    rawStops.findLast((s) => isDropOrWaypoint(s.stop_type)) ||
    rawStops[1];

  const trip = tripTracking?.trip;
  const orderStatus = mapFastApiStatus(res.status);
  const isTerminalOrder =
    orderStatus === 'delivered' ||
    orderStatus === 'cancelled' ||
    orderStatus === 'payment_failed' ||
    orderStatus === 'delivery_failed';
  const status = isTerminalOrder ? orderStatus : trip ? mapFastApiStatus(trip.status) : orderStatus;

  const pickupLat = pickupStop ? Number(pickupStop.latitude) : input?.pickup?.location?.latitude;
  const pickupLng = pickupStop ? Number(pickupStop.longitude) : input?.pickup?.location?.longitude;
  const dropLat = dropStop ? Number(dropStop.latitude) : input?.drop?.location?.latitude;
  const dropLng = dropStop ? Number(dropStop.longitude) : input?.drop?.location?.longitude;
  if (
    pickupLat === undefined ||
    pickupLng === undefined ||
    dropLat === undefined ||
    dropLng === undefined ||
    ![pickupLat, pickupLng, dropLat, dropLng].every(Number.isFinite)
  ) {
    throw new ApiError('Order locations are unavailable. Please try again.', 'unknown');
  }

  const tripStops = trip?.stops ?? [];
  const dropExecutions = tripStops.filter((s) => isDropOrWaypoint(s.stop_type));
  const dropExecution =
    dropExecutions.find((s) => s.status !== 'COMPLETED' && s.status !== 'FAILED') ??
    dropExecutions.at(-1);
  const waitingExecution = tripStops.find(
    (s) =>
      (s.status === 'ARRIVED' || s.status === 'IN_SERVICE') &&
      (s.waiting_started_at || s.arrived_at) &&
      !s.waiting_ended_at,
  );

  const tipTotal = Number(res.tip_total ?? 0) || 0;
  const quotedAmount = optionalAmount(res.quoted_amount ?? res.total_amount);
  const finalAmount = optionalAmount(res.final_amount);
  const hasFinalAmount = finalAmount !== null;
  // Backend `final_amount` already includes `tip_total`; `quoted_amount` does not.
  const payable = hasFinalAmount
    ? finalAmount
    : quotedAmount !== null
      ? status === 'cancelled'
        ? quotedAmount
        : quotedAmount + tipTotal
      : null;

  return {
    id: orderId,
    number: orderNumber,
    createdAt: res.created_at ?? null,
    tripId: res.active_trip_id ?? trip?.id ?? null,
    status,
    pickup: {
      label: pickupStop?.address_line_1 ?? input?.pickup?.label ?? '',
      location: { latitude: pickupLat, longitude: pickupLng },
      houseNumber: '',
      instruction: pickupStop?.instruction ?? input?.pickup?.instruction ?? null,
      contact:
        pickupStop?.contact_name || pickupStop?.contact_phone
          ? { name: pickupStop.contact_name ?? '', phone: pickupStop.contact_phone ?? '' }
          : (input?.pickup?.contact ?? null),
    },
    drop: {
      label: dropStop?.address_line_1 ?? input?.drop?.label ?? '',
      location: { latitude: dropLat, longitude: dropLng },
      houseNumber: '',
      instruction: dropStop?.instruction ?? input?.drop?.instruction ?? null,
      contact:
        dropStop?.contact_name || dropStop?.contact_phone
          ? { name: dropStop.contact_name ?? '', phone: dropStop.contact_phone ?? '' }
          : (input?.drop?.contact ?? null),
    },
    isPriority: Boolean(res.is_priority),
    tipTotal,
    tipOptions:
      res.tip_options && Array.isArray(res.tip_options.amounts)
        ? {
            amounts: res.tip_options.amounts.map(Number).filter(Number.isFinite),
            maxTotal: Number(res.tip_options.max_total) || 0,
            remaining: Number(res.tip_options.remaining) || 0,
          }
        : null,
    vehicle: {
      id: res.vehicle_type_id ?? '',
      name: res.vehicle_type_name ?? res.vehicle?.type_name ?? '',
      code: res.vehicle?.type_code ?? res.vehicle_type_code ?? null,
      imageUrl: res.vehicle?.image_url ?? res.vehicle_type_image_url ?? null,
    },
    pricing: {
      fare: quotedAmount,
      discount: optionalAmount(res.discount_amount),
      payable,
      hasFinalAmount,
      couponCode: null,
      distanceKm: res.estimated_distance_meters
        ? Number((res.estimated_distance_meters / 1000).toFixed(1))
        : null,
    },
    payment: {
      methodLabel: res.payment?.method ?? res.payment?.paid_via ?? res.payment_method ?? '—',
      status: res.payment?.status ?? null,
      chosenMethod:
        res.chosen_payment_method === 'UPI' ||
        res.chosen_payment_method === 'WALLET' ||
        res.chosen_payment_method === 'ONLINE'
          ? res.chosen_payment_method
          : 'CASH',
      dueOnline:
        (status === 'awaiting_payment' || ONLINE_DUE_STATUSES.has(res.status ?? '')) &&
        !PAID_PAYMENT_STATUSES.has(res.payment?.status ?? ''),
      prepaymentDue:
        res.payment_timing === 'PRE_DISPATCH' &&
        ONLINE_DUE_STATUSES.has(res.status ?? '') &&
        res.status !== 'AWAITING_PAYMENT' &&
        !PAID_PAYMENT_STATUSES.has(res.payment?.status ?? ''),
      timing:
        res.payment_timing === 'PRE_DISPATCH'
          ? 'on-pickup'
          : res.payment_timing === 'POST_DELIVERY'
            ? 'on-delivery'
            : null,
    },
    paymentSplit: mapPaymentSplit(res.payment_split, trip),
    billingGstin: res.billing_gstin?.trim() || null,
    etaMinutes: res.estimated_duration_seconds
      ? Math.ceil(res.estimated_duration_seconds / 60)
      : null,
    driverAssignAt: res.created_at ?? null,
    driver: res.assigned_driver_id
      ? {
          id: String(res.assigned_driver_id),
          name: res.driver?.name ?? '',
          phone: res.driver?.phone ?? null,
          rating:
            res.driver?.rating != null && Number.isFinite(Number(res.driver.rating))
              ? Number(res.driver.rating)
              : null,
          ratingCount: res.driver?.rating_count ?? null,
          photoUrl: res.driver?.photo_url ?? null,
          vehicleLabel: dedupeWords(res.vehicle?.model ?? ''),
          vehiclePlate: res.vehicle?.registration_number ?? '',
        }
      : null,
    pickupOtp: trip?.pickup_otp ?? '',
    deliveryOtp: dropExecution?.delivery_otp ?? '',
    route: [
      { latitude: pickupLat, longitude: pickupLng },
      ...rawStops
        .filter((s) => s !== pickupStop && s !== dropStop)
        .sort((a, b) => a.sequence_number - b.sequence_number)
        .map((s) => ({ latitude: Number(s.latitude), longitude: Number(s.longitude) })),
      { latitude: dropLat, longitude: dropLng },
    ],
    stops: rawStops
      .filter((s) => isDropOrWaypoint(s.stop_type))
      .sort((a, b) => a.sequence_number - b.sequence_number)
      .map((s, index) => {
        const execution = dropExecutions.find(
          (e) => e.order_stop_id === s.id || e.sequence_number === s.sequence_number,
        );
        return {
          id: String(s.id ?? ''),
          number: index + 1,
          label: s.address_line_1 ?? '',
          stopType: mapStopType(s.stop_type),
          contactName: s.contact_name ?? '',
          instruction: s.instruction ?? null,
          contactPhone: s.contact_phone ?? '',
          location:
            Number.isFinite(Number(s.latitude)) && Number.isFinite(Number(s.longitude))
              ? { latitude: Number(s.latitude), longitude: Number(s.longitude) }
              : null,
          status: mapStopStatus(execution?.status ?? s.status),
          code: execution?.delivery_otp ?? '',
        };
      }),
    noDriverFound: !trip && res.status === 'NO_DRIVER_FOUND',
    driverLocation: tripTracking?.driver_location
      ? {
          latitude: Number(tripTracking.driver_location.latitude),
          longitude: Number(tripTracking.driver_location.longitude),
        }
      : null,
    driverLocationRecordedAt: tripTracking?.driver_location?.recorded_at ?? null,
    driverLocationStale: tripTracking?.driver_location?.stale ?? true,
    liveEta: tripTracking?.eta
      ? {
          seconds: Number(tripTracking.eta.eta_seconds),
          meters: Number(tripTracking.eta.distance_meters),
          toPickup: tripTracking.eta.target_stop_sequence === pickupStop?.sequence_number,
          computedAt:
            tripTracking.eta.computed_at &&
            Number.isFinite(Date.parse(tripTracking.eta.computed_at))
              ? Date.parse(tripTracking.eta.computed_at)
              : null,
        }
      : null,
    activeWaiting: waitingExecution
      ? {
          stopType: waitingExecution.stop_type === 'PICKUP' ? 'pickup' : 'drop',
          startedAt: String(waitingExecution.waiting_started_at ?? waitingExecution.arrived_at),
          freeWaitingUntil: waitingExecution.free_waiting_until ?? null,
          ratePerMinute: optionalAmount(waitingExecution.waiting_rate_per_minute),
        }
      : null,
    rating:
      (typeof res.my_rating === 'number'
        ? res.my_rating
        : res.my_rating &&
            typeof res.my_rating === 'object' &&
            typeof res.my_rating.rating === 'number'
          ? res.my_rating.rating
          : null) ??
      (typeof res.rating === 'number' ? res.rating : null) ??
      getStoredOrderRating(orderId),
    ratingComment:
      res.my_rating &&
      typeof res.my_rating === 'object' &&
      typeof res.my_rating.comment === 'string'
        ? res.my_rating.comment.trim() || null
        : null,
    ratedAt:
      res.my_rating &&
      typeof res.my_rating === 'object' &&
      typeof res.my_rating.rated_at === 'string'
        ? res.my_rating.rated_at
        : null,
    deliveryFailure: res.delivery_failure
      ? {
          reasonCode: res.delivery_failure.reason_code ?? null,
          reason: res.delivery_failure.reason?.trim() || null,
          failedAt: res.delivery_failure.failed_at ?? '',
        }
      : null,
    cancelledAt: res.cancellation?.cancelled_at ?? res.cancelled_at ?? null,
    pickedUpAt: res.picked_up_at ?? null,
    deliveredAt: res.delivered_at ?? null,
    refundEligible:
      res.cancellation?.refund_eligible != null
        ? Boolean(res.cancellation.refund_eligible)
        : undefined,
    cancelReasonCode: res.cancellation?.reason_code ?? null,
    searchExpiresAt: res.search_expires_at ?? null,
    requestedAt: res.requested_at ?? null,
    goodsLabel: goodsLabel(res.items),
    cancellationFee:
      res.cancellation?.fee_amount != null ? Number(res.cancellation.fee_amount) : null,
    refund: res.refund
      ? {
          status: String(res.refund.status),
          amount: Number(res.refund.amount) || 0,
          initiatedAt: String(res.refund.initiated_at ?? ''),
          completedAt: res.refund.completed_at ?? null,
        }
      : null,
  };
}

function toGeoPoint(
  point: { latitude?: number | string; longitude?: number | string } | null | undefined,
): { latitude: number; longitude: number } | null {
  if (!point) return null;
  const latitude = Number(point.latitude);
  const longitude = Number(point.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return { latitude, longitude };
}

/** "Tata Tata" -> "Tata": the backend joins make and model, which can be the same word. */
function dedupeWords(label: string): string {
  return label
    .trim()
    .split(/\s+/)
    .filter((word, i, words) => i === 0 || word.toLowerCase() !== words[i - 1].toLowerCase())
    .join(' ');
}

export function mapFastApiSharedTracking(res: RawSharedTrackingResponse): SharedTracking {
  const status = mapFastApiStatus(String(res?.status ?? ''));
  const view = res?.view === 'DELIVERED' || status === 'delivered' ? 'DELIVERED' : 'ACTIVE';
  const rawDriverLocation = toGeoPoint(res?.driver_location);
  const rawEtaSeconds = res?.eta?.eta_seconds != null ? Number(res.eta.eta_seconds) : null;
  const etaMinutes =
    rawEtaSeconds != null && Number.isFinite(rawEtaSeconds)
      ? Math.max(1, Math.ceil(rawEtaSeconds / 60))
      : typeof res?.eta_minutes === 'number'
        ? res.eta_minutes
        : null;

  const vehicleTypeName = res?.vehicle?.type_name ?? res?.vehicle_name ?? res?.vehicleName ?? '';
  const vehicleModel = res?.vehicle?.model ?? '';
  const vehiclePlate = res?.vehicle?.registration_number ?? '';
  const vehicleParts = [
    vehicleTypeName.trim(),
    vehicleModel.trim() &&
    vehicleModel.trim().toLowerCase() !== vehicleTypeName.trim().toLowerCase()
      ? vehicleModel.trim()
      : '',
    vehiclePlate.trim(),
  ].filter(Boolean);
  const vehicleName = vehicleParts.join(' · ');

  // Never fabricate a driver from vehicle details when backend omits `driver`.
  const driver = res?.driver?.name?.trim()
    ? {
        name: res.driver.name.trim(),
        rating: res.driver.rating != null ? Number(res.driver.rating) : null,
        phone: res.driver.phone ?? null,
        vehicleLabel: String(res.driver.vehicle_label ?? res.driver.vehicleLabel ?? ''),
        vehiclePlate: String(res.driver.vehicle_plate ?? res.driver.vehiclePlate ?? ''),
      }
    : null;

  const route = Array.isArray(res?.route)
    ? res.route
        .map(toGeoPoint)
        .filter((p): p is { latitude: number; longitude: number } => p !== null)
    : [];

  return {
    view,
    orderNumber: String(res?.order_number ?? res?.orderNumber ?? ''),
    status,
    senderName: (res?.sender_name ?? res?.senderName)?.trim() || null,
    pickupLabel: res?.pickup_label ?? res?.pickupLabel ?? null,
    dropLabel: res?.stop?.address ?? res?.drop_label ?? res?.dropLabel ?? null,
    vehicleName,
    vehicleImageUrl:
      res?.vehicle?.image_url ?? res?.vehicle_image_url ?? res?.vehicleImageUrl ?? null,
    etaMinutes,
    driverAssignAt: res?.driver_assign_at ?? res?.driverAssignAt ?? null,
    deliveredAt: res?.delivered_at ?? res?.deliveredAt ?? null,
    driverLocation: rawDriverLocation
      ? {
          ...rawDriverLocation,
          heading:
            res?.driver_location?.heading != null &&
            Number.isFinite(Number(res.driver_location.heading))
              ? Number(res.driver_location.heading)
              : null,
          stale: isSharedLocationStale(res?.driver_location),
        }
      : null,
    driver,
    deliveryOtp: String(res?.stop?.delivery_otp ?? res?.delivery_otp ?? res?.deliveryOtp ?? ''),
    route,
  };
}

/** Judged from the fix's own time (see `DRIVER_LOCATION_FRESH_MS`); the backend flag only without one. */
function isSharedLocationStale(
  raw: { recorded_at?: string; stale?: boolean } | null | undefined,
): boolean {
  const recordedAt = Date.parse(raw?.recorded_at ?? '');
  if (Number.isFinite(recordedAt)) return Date.now() - recordedAt > DRIVER_LOCATION_FRESH_MS;
  return Boolean(raw?.stale);
}

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export type UsageType = 'personal' | 'business';

export interface User {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  gstin?: string | null;
  usageType: UsageType;
  isOnboarded: boolean;
  bookingBlocked?: boolean;
  bookingBlockReason?: string | null;
}

export interface LanguageOption {
  code: string;
  label: string;
  nativeLabel: string;
}

export interface OtpChallenge {
  otpLength: number;
  resendInSeconds: number;
  expiresInSeconds: number;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface VehicleType {
  id: string;
  name: string;
  description: string | null;
  capacityKg: number;
  code: string | null;
  category: string | null;
  cargoSizeCm: { length: number; width: number; height: number } | null;
  imageUrl: string | null;
}

export interface VehicleCatalog {
  featured: VehicleType[];
  standard: VehicleType[];
}

export type CouponCheck = { valid: true; discount: number } | { valid: false; reason: string };

export interface RideQuoteOption {
  vehicleId: string;
  quoteId: string;
  priority: { available: boolean; active: boolean };
  breakdown: {
    total: number;
  };
  name: string;
  vehicleCode: string | null;
  description: string;
  imageUrl: string | null;
  etaMinutes: number | null;
  tripMinutes: number | null;
  nearbyCount?: number | null;
  expiresAt?: string | null;
  isRecommended: boolean;
  /** "Read before booking" notes priced from this quote's fare card; undefined = use the app's own. */
  bookingNotes?: string[];
  /** Items this vehicle can't carry; undefined = use the app's own list. */
  restrictedItems?: string[];
  billableDistanceKm?: number | null;
  fare: number;
  coupon: CouponCheck | null;
}

export interface RideQuote {
  distanceKm: number | null;
  billableDistanceKm?: number | null;
  couponCode: string | null;
  options: RideQuoteOption[];
}

export interface CouponSummary {
  code: string;
  title: string;
  description: string;
}

export type CouponValidationReasonCode =
  | 'COUPON_NOT_FOUND'
  | 'COUPON_NOT_STARTED'
  | 'COUPON_EXPIRED'
  | 'COUPON_NOT_APPLICABLE'
  | 'COUPON_MIN_ORDER_NOT_MET'
  | 'COUPON_USAGE_LIMIT_REACHED';

export interface CouponValidationResult {
  valid: boolean;
  reasonCode: CouponValidationReasonCode | string | null;
  coupon: CouponSummary | null;
  discountAmount: number | null;
  fareBeforeDiscount: number | null;
}

export interface Coupon extends CouponSummary {
  discountType: 'PERCENT' | 'FLAT' | string;
  discountValue: number;
  maxDiscount: number | null;
  minFare: number | null;
  vehicleTypeCodes: string[] | null;
  validUntil: string | null;
}

export interface Place {
  id: string;
  name: string;
  address: string;
  location: GeoPoint | null;
}

export type AddressLabel = 'recent' | 'home' | 'work' | 'other';

export interface SavedAddress {
  id: string;
  name: string;
  address: string;
  label: AddressLabel;
  isFavorite: boolean;
  location: GeoPoint | null;
  contact: { name: string; phone: string; houseNumber: string } | null;
  lastUsedAt: string;
}

export interface SavedContact {
  id: string;
  name: string;
  phone: string;
  label: string | null;
  lastUsedAt: string | null;
}

export interface NearbyVehicleSummary {
  vehicleTypeId: string;
  count: number;
  nearestEtaMinutes: number | null;
}

export type OrderStatus =
  | 'searching'
  | 'heading_to_pickup'
  | 'arrived_at_pickup'
  | 'pickup_complete'
  | 'arrived_at_drop'
  | 'awaiting_payment'
  | 'payment_failed'
  | 'delivery_failed'
  | 'unknown'
  | 'delivered'
  | 'cancelled';

export type PaymentTiming = 'on-pickup' | 'on-delivery';

export interface OrderContact {
  name: string;
  phone: string;
}

export interface OrderStop {
  label: string;
  street?: string;
  location: GeoPoint | null;
  houseNumber: string;
  contact: OrderContact | null;
  instruction?: string | null;
}

export interface Driver {
  id: string;
  name: string;
  rating: number | null;
  /** How many ratings the average is from. */
  ratingCount: number | null;
  photoUrl: string | null;
  phone: string | null;
  vehicleLabel: string;
  vehiclePlate: string;
}

export interface OrderStopProgress {
  id: string;
  number: number;
  label: string;
  stopType?: 'PICKUP' | 'DROP' | 'WAYPOINT';
  contactName: string;
  instruction: string | null;
  contactPhone: string;
  location?: GeoPoint | null;
  status: 'pending' | 'arrived' | 'code_verified' | 'completed' | 'failed';
  code: string;
}

export interface ActiveStopWaiting {
  stopType: 'pickup' | 'drop';
  startedAt: string;
  freeWaitingUntil: string | null;
  ratePerMinute: number | null;
}

export type PaymentHoldStatus = 'HELD' | 'CAPTURED' | 'RELEASED';

export type PaymentSplitMode = 'wallet' | 'split';

export interface OrderPaymentSplit {
  total: number;
  walletPart: number;
  cashPart: number;
  holdStatus: PaymentHoldStatus | string;
  paymentSplitMode: PaymentSplitMode | null;
}

export interface OrderPaymentPreview {
  priceQuoteId: string;
  currency: string;
  total: number;
  walletBalance: number;
  walletPart: number;
  cashPart: number;
  paymentSplitMode: PaymentSplitMode | null;
}

export interface OrderDeliveryFailure {
  reasonCode: string | null;
  reason: string | null;
  failedAt: string;
}

export interface Order {
  id: string;
  number: string;
  createdAt: string | null;
  tripId: string | null;
  status: OrderStatus;
  pickup: OrderStop;
  drop: OrderStop;
  vehicle: { id: string; name: string; code: string | null; imageUrl: string | null };
  isPriority: boolean;
  tipTotal: number;
  tipOptions: { amounts: number[]; maxTotal: number; remaining: number } | null;
  pricing: {
    fare: number | null;
    discount: number | null;
    payable: number | null;
    couponCode: string | null;
    distanceKm: number | null;
    hasFinalAmount?: boolean;
  };
  payment: {
    methodLabel: string;
    timing: PaymentTiming | null;
    status: string | null;
    chosenMethod: 'CASH' | 'UPI' | 'WALLET' | 'ONLINE';
    /** The fare can be paid online now: before dispatch (prepaid) or once delivered. */
    dueOnline: boolean;
    /** Prepaid and not paid yet: no driver is searched for until it is. */
    prepaymentDue: boolean;
  };
  paymentSplit: OrderPaymentSplit | null;
  billingGstin: string | null;
  etaMinutes: number | null;
  driverAssignAt: string | null;
  driver: Driver | null;
  pickupOtp: string;
  deliveryOtp: string;
  route: GeoPoint[];
  noDriverFound: boolean;
  stops: OrderStopProgress[];
  driverLocation: GeoPoint | null;
  driverLocationRecordedAt: string | null;
  driverLocationStale: boolean;
  liveEta: { seconds: number; meters: number; toPickup: boolean; computedAt: number | null } | null;
  activeWaiting: ActiveStopWaiting | null;
  rating: number | null;
  ratingComment: string | null;
  ratedAt: string | null;
  deliveryFailure: OrderDeliveryFailure | null;
  cancelledAt: string | null;
  pickedUpAt?: string | null;
  deliveredAt?: string | null;
  refundEligible?: boolean;
  /** Why it was cancelled ("NO_DRIVER_FOUND" when the search ran out and Ryno cancelled it). */
  cancelReasonCode: string | null;
  /** While searching: when Ryno stops looking for a driver and cancels the order. */
  searchExpiresAt: string | null;
  /** When the search started: the search window runs from here to `searchExpiresAt`. */
  requestedAt: string | null;
  /** What is being sent ("Building materials"), from the first item. */
  goodsLabel: string | null;
  cancellationFee: number | null;
  refund: OrderRefund | null;
}

export interface OrderRefund {
  status: string;
  amount: number;
  initiatedAt: string;
  completedAt: string | null;
}

export interface GoodsClaim {
  id?: string;
  number: string;
  type: 'DAMAGED' | 'LOST';
  status: string;
  description?: string | null;
  claimedAmount: number | null;
  decidedAmount: number | null;
  decidedAt?: string | null;
  photoUploadIds?: string[];
  createdAt: string;
}

export type OrderDocumentType = 'INVOICE' | 'EWAY_BILL' | 'CHALLAN' | 'LR' | 'OTHER';

export interface OrderDocument {
  id: string;
  documentType: OrderDocumentType | string;
  uploadId: string;
  referenceNumber: string | null;
  fileUrl: string | null;
  createdAt: string;
}

export interface GoodsClaimInput {
  orderId: string;
  type: 'DAMAGED' | 'LOST';
  description: string;
  claimedAmount?: number;
  /** From `POST /uploads` (kind CLAIM_PHOTO), at most 5. */
  photoUploadIds?: string[];
}

/** One step in an order's status history (`GET /orders/{id}/history`), oldest first. */
export interface OrderHistoryEvent {
  /** Raw backend status, e.g. DRIVER_ASSIGNED. */
  toStatus: string;
  /** CUSTOMER, DRIVER, ADMIN or SYSTEM. */
  actorType: string;
  reason: string | null;
  createdAt: string;
}

export interface CreateOrderInput {
  pickup: OrderStop;
  drop: OrderStop;
  stops?: OrderStop[];
  vehicleId: string;
  quoteId?: string;
  /** The total the customer saw; a fresh quote above it stops the booking (PRICE_CHANGED). */
  expectedTotal?: number;
  priority?: boolean;
  couponCode: string | null;
  goods?: { category: string; description: string } | null;
  paymentMethod?: 'CASH' | 'UPI' | 'WALLET' | 'ONLINE';
  /** WALLET bookings: the wallet_part shown by GET /orders/payment-preview. */
  expectedWalletPart?: number | null;
  /** Undefined omits the field (uses profile GSTIN); null explicitly clears it for this order. */
  billingGstin?: string | null;
}

export interface DriverLocation {
  location: GeoPoint;
  leg: 'to_pickup' | 'to_drop';
  path: GeoPoint[];
  updatedAt: string;
}

export interface TrackingShare {
  token: string;
  url: string;
  expiresAt: string;
}

export interface SharedTracking {
  view: 'ACTIVE' | 'DELIVERED';
  orderNumber: string;
  status: OrderStatus;
  senderName: string | null;
  pickupLabel: string | null;
  dropLabel: string | null;
  vehicleName: string;
  vehicleImageUrl: string | null;
  etaMinutes: number | null;
  driverAssignAt: string | null;
  deliveredAt: string | null;
  driverLocation: {
    latitude: number;
    longitude: number;
    heading: number | null;
    stale: boolean;
  } | null;
  driver: Pick<Driver, 'name' | 'rating' | 'phone' | 'vehicleLabel' | 'vehiclePlate'> | null;
  deliveryOtp: string;
  route: GeoPoint[];
}

export interface WalletTransaction {
  id: string;
  title: string;
  createdAt: string;
  amount: number;
  kind: 'debit' | 'credit';
  balanceAfter?: number | null;
  orderId?: string | null;
  rawKind?: string;
}

export interface Wallet {
  balance: number;
  onHold: number;
  availableBalance: number;
  transactions: WalletTransaction[];
}

export interface OfferBanner {
  id: string;
  imageUrl: string;
  altText: string;
  couponCode: string | null;
  /** Where the banner leads, set in the CMS: an app path (`ryno://wallet`, `/offers`) or a web page. */
  deepLink: string | null;
}

export interface SupportInfo {
  phone: string;
  email: string;
  whatsapp: string;
  faqUrl: string;
}

export type SupportCategory =
  'ORDER' | 'PAYMENT' | 'REFUND' | 'DRIVER_BEHAVIOUR' | 'DAMAGE' | 'ACCOUNT' | 'OTHER';

export interface SupportTicketInput {
  category: SupportCategory;
  subject: string;
  description: string;
  orderId?: string;
}

export interface SupportTicket {
  id: string;
  number: string;
  status: string;
}

export interface SupportTicketSummary extends SupportTicket {
  subject: string;
  category?: SupportCategory | string;
  priority?: string | null;
  orderId: string | null;
  resolutionNote: string | null;
  createdAt: string;
}

export interface SupportMessage {
  id: string;
  sender: string;
  body: string;
  createdAt: string;
}

export interface SupportChatAction {
  type: string;
  label: string;
  payload?: Record<string, unknown>;
}

export interface SupportChatMessage {
  id: string | null;
  sender: string;
  body: string;
  actions: SupportChatAction[];
  createdAt: string;
}

export interface SupportChatSession {
  id: string | null;
  status: string;
  orderId: string | null;
  handoffAvailable: boolean;
  queuePosition: number | null;
  messages: SupportChatMessage[];
  createdAt: string;
  closedAt: string | null;
}

export interface SupportLiveHours {
  isOpen: boolean;
  timezone: string;
  opensAt: string | null;
  closesAt: string | null;
  message: string | null;
}

export interface AccountIdentity {
  email: string | null;
  emailVerified: boolean;
}

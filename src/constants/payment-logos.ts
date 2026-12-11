import type { ImageSourcePropType } from 'react-native';

export type UpiAppId = 'gpay' | 'phonepe' | 'paytm' | 'cred' | 'bhim' | 'amazonpay';

export type PaymentLogoKey = UpiAppId | 'upi';

export const PAYMENT_LOGOS: Record<PaymentLogoKey, ImageSourcePropType> = {
  gpay: require('@/assets/images/payments/gpay.png'),
  phonepe: require('@/assets/images/payments/phonepe.png'),
  paytm: require('@/assets/images/payments/paytm.png'),
  cred: require('@/assets/images/payments/cred.png'),
  bhim: require('@/assets/images/payments/bhim.png'),
  amazonpay: require('@/assets/images/payments/amazonpay.png'),
  upi: require('@/assets/images/payments/upi.png'),
};

export interface UpiAppOption {
  id: UpiAppId;
  label: string;
}

export const RECOMMENDED_UPI_APPS: readonly UpiAppOption[] = [
  { id: 'gpay', label: 'Google Pay UPI' },
  { id: 'phonepe', label: 'PhonePe UPI' },
];

export const OTHER_UPI_APPS: readonly UpiAppOption[] = [
  { id: 'paytm', label: 'Paytm UPI' },
  { id: 'cred', label: 'CRED UPI' },
  { id: 'bhim', label: 'BHIM UPI' },
  { id: 'amazonpay', label: 'Amazon Pay UPI' },
];

export const ALL_UPI_APPS: readonly UpiAppOption[] = [...RECOMMENDED_UPI_APPS, ...OTHER_UPI_APPS];

/** Deep-link URI prefixes tried in order for a chosen UPI app before falling back to `upi://pay`. */
export const UPI_APP_URI_PREFIXES: Record<UpiAppId, readonly string[]> = {
  gpay: ['tez://upi/pay', 'gpay://upi/pay'],
  phonepe: ['phonepe://pay'],
  paytm: ['paytmmp://pay'],
  cred: ['credpay://upi/pay'],
  bhim: ['bhim://upi/pay'],
  amazonpay: ['amazonpay://upi/pay'],
};

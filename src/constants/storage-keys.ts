export const STORAGE_KEYS = {
  CACHED_EMAIL: 'cached_email_address',
  CACHED_PHONE: 'cached_phone_number',
  /** Ticked "I agree to Ryno's Terms & Conditions" (which include 18+) on the phone screen. */
  TERMS_AGREED: 'terms_agreed_v1',
  LANGUAGE_CODE: 'selected_language_code',
  SELECTED_THEME: 'selected_theme',
  IS_FIRST_TIME: 'IS_FIRST_TIME',
  TOKEN: 'auth_token',
  USER: 'auth_user',
  LAST_GOODS_CATEGORY: 'last_goods_category',
  LAST_PAYMENT_MODE: 'last_payment_mode',
  CUSTOMER_GSTIN: 'customer_gstin_v1',
  RECENT_ADDRESSES: 'ryno_recent_addresses_v3',
} as const;

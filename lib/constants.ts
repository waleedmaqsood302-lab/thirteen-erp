// Centralized constants shared by the UI and the API.
// IMPORTANT: ORDER_STATUSES must stay in sync with `enum OrderStatus` in prisma/schema.prisma.

export const PAYMENT_METHODS = {
  CASH: 'Cash',
  DIGITAL_WALLET: 'Digital Wallet',
  BANK_TRANSFER: 'Bank Transfer',
} as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[keyof typeof PAYMENT_METHODS];

export const PAYMENT_METHOD_OPTIONS: { label: string; value: PaymentMethod }[] = [
  { label: 'Cash', value: PAYMENT_METHODS.CASH },
  { label: 'Digital Wallet', value: PAYMENT_METHODS.DIGITAL_WALLET },
  { label: 'Bank Transfer', value: PAYMENT_METHODS.BANK_TRANSFER },
];

export const ORDER_STATUSES = {
  PENDING: 'PENDING',
  DISPATCHED: 'DISPATCHED',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELLED',
} as const;

export type OrderStatus = (typeof ORDER_STATUSES)[keyof typeof ORDER_STATUSES];

export const ROLES = {
  ADMIN: 'ADMIN',
  SALESMAN: 'SALESMAN',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

/** Normalises any legacy / free-text payment label into one of PAYMENT_METHODS. */
export function normalizePaymentMethod(raw: unknown): PaymentMethod {
  const v = String(raw ?? '').trim().toLowerCase();
  if (v.includes('bank')) return PAYMENT_METHODS.BANK_TRANSFER;
  if (v.includes('wallet') || v.includes('digital') || v.includes('online')) return PAYMENT_METHODS.DIGITAL_WALLET;
  return PAYMENT_METHODS.CASH;
}

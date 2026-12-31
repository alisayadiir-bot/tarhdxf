import { PaymentMethodType, StoreOrder } from "@/types";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethodType, string> = {
  bitpay: "بیت‌پی آنلاین",
  zarinpal: "زرین‌پال آنلاین",
  card_to_card: "کارت‌به‌کارت",
  snapp_pay: "اسنپ‌پی",
  digipay: "دیجی‌پی",
};

export function formatPaymentMethod(method: string): string {
  return PAYMENT_METHOD_LABELS[method as PaymentMethodType] ?? method;
}

export function isTestOrderFlag(
  order: StoreOrder,
  overrides: Record<string, boolean>
): boolean {
  return overrides[order.id] ?? order.isTest === true;
}

export function isArchivedOrderFlag(
  order: StoreOrder,
  overrides: Record<string, boolean>
): boolean {
  return overrides[order.id] ?? order.isArchived === true;
}

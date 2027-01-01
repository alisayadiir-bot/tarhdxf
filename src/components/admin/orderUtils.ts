import { StoreOrder } from "@/types";

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  bitpay: "بیت‌پی آنلاین",
  card_to_card: "کارت‌به‌کارت",
  // برچسب تاریخی؛ درگاه‌های قدیمی از سایت حذف شده‌اند و فقط در سفارش‌های آرشیوی دیده می‌شوند.
  zarinpal: "درگاه آنلاین قدیمی (آرشیو)",
  snapp_pay: "درگاه قدیمی (آرشیو)",
  digipay: "درگاه قدیمی (آرشیو)",
};

export function formatPaymentMethod(method: string): string {
  return PAYMENT_METHOD_LABELS[method] ?? method;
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

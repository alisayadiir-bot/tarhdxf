export type CorelCourse = { id: string; level?: string; duration?: string; teacher?: string; cover?: string; title: string; description: string; price: string; productSlug?: string; checkoutUrl?: string };
export const COREL_SETTINGS_ID = "corel_course_catalog";
export function safeCheckoutUrl(value?: string) {
  try { const url = new URL(value || ""); return url.protocol === "https:" ? url.href : ""; } catch { return ""; }
}

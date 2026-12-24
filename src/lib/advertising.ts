import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig, type SupabaseConfig } from "@/lib/db";

export type Placement = "hero" | "mid-catalog" | "footer" | "unsure";
export const placementLabels: Record<Placement, string> = {
  hero: "بالای صفحه اصلی",
  "mid-catalog": "بالای کاتالوگ",
  footer: "پایین صفحه اصلی",
  unsure: "با مشاوره انتخاب می‌کنم",
};
export type AdRequestStatus = "new" | "contacted" | "closed";
export type AdRequest = {
  id: string; created_at: string; name: string; phone: string;
  placement: Placement; message: string; status: AdRequestStatus; admin_note: string;
};
let publicClient: SupabaseClient | undefined;
export async function submitAdRequest(
  request: { name: string; phone: string; placement: Placement; message: string },
  config?: SupabaseConfig | null
) {
  const cfg = config || getSupabaseConfig();
  if (!cfg) throw new Error("ارتباط با سامانه برقرار نیست. از طریق تماس با ما پیام دهید.");
  if (!publicClient) publicClient = createClient(cfg.url, cfg.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { error } = await publicClient.rpc("submit_advertising_request", {
    p_name: request.name, p_phone: request.phone, p_placement: request.placement, p_message: request.message,
  });
  if (error) throw new Error(error.message.includes("Too many")
    ? "تعداد درخواست‌ها زیاد است. کمی بعد دوباره تلاش کنید."
    : "ثبت درخواست انجام نشد. دوباره تلاش کنید یا با ما تماس بگیرید.");
}

export function trackAdClick(id: string, cfg: SupabaseConfig | null) {
  if (!cfg || typeof window === "undefined") return;
  try {
    const key = `tarhdxf-ad-click-${id}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    const headers: Record<string, string> = { apikey: cfg.anonKey, "Content-Type": "application/json" };
    if (cfg.anonKey.startsWith("eyJ")) headers.Authorization = `Bearer ${cfg.anonKey}`;
    void fetch(`${cfg.url}/rest/v1/rpc/track_ad_campaign_click`, {
      method: "POST", headers, body: JSON.stringify({ p_id: id }), keepalive: true,
    }).catch(() => undefined);
  } catch { /* Storage can be disabled. */ }
}

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig, type SupabaseConfig } from "@/lib/db";
import type { AdBanner } from "@/types";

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

let campaignRead: { key: string; at: number; promise: Promise<AdBanner[]> } | undefined;
export function readPublicAdCampaigns(cfg: SupabaseConfig): Promise<AdBanner[]> {
  const key = cfg.url + "|" + cfg.anonKey;
  if (campaignRead?.key === key && Date.now() - campaignRead.at < 15000) return campaignRead.promise;
  const headers: Record<string, string> = { apikey: cfg.anonKey };
  if (cfg.anonKey.startsWith("eyJ")) headers.Authorization = `Bearer ${cfg.anonKey}`;
  const promise = fetch(`${cfg.url}/rest/v1/ads?select=id,enabled,clicks,data&enabled=eq.true`, { headers, cache: "no-store" })
    .then(async (res) => {
      if (!res.ok) throw new Error("Campaigns unavailable");
      const rows = await res.json() as { id: string; enabled: boolean; clicks: number; data: AdBanner }[];
      return rows.map((row) => ({ ...row.data, id: row.id, enabled: row.enabled, clicks: row.clicks }));
    }).catch((error) => { if (campaignRead?.key === key) campaignRead = undefined; throw error; });
  campaignRead = { key, at: Date.now(), promise };
  return promise;
}

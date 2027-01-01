import { getSupabaseConfig } from "@/lib/db";
import type { PaymentSettings } from "@/types";

type StorefrontStep = "view" | "add" | "start" | "order";
const SESSION_KEY = "tarhdxf-storefront-session";
const SESSION_IDLE_MS = 30 * 60 * 1000;
const sent = new Set<string>();

export async function recordStorefrontStep(
  settings: PaymentSettings,
  step: StorefrontStep,
  order?: { id: string; token: string },
) {
  const config = getSupabaseConfig(settings);
  if (!config || typeof window === "undefined") return;
  let eventKey: string | undefined;
  try {
    const now = Date.now();
    const prior = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null") as
      { id: string; lastSeen: number } | null;
    const session = prior && now - prior.lastSeen < SESSION_IDLE_MS ? prior.id : crypto.randomUUID();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ id: session, lastSeen: now }));
    eventKey = `${session}:${step}:${order?.id ?? ""}`;
    if (sent.has(eventKey)) return;
    sent.add(eventKey);
    const response = await fetch(`${config.url}/rest/v1/rpc/record_storefront_step`, {
      method: "POST",
      headers: { apikey: config.anonKey, "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        p_session: session,
        p_step: step,
        ...(order && { p_order: order.id, p_order_token: order.token }),
      }),
    });
    if (!response.ok) sent.delete(eventKey);
  } catch {
    if (eventKey) sent.delete(eventKey);
  }
}

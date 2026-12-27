import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { SupabaseConfig } from "./db";

const clients = new Map<string, SupabaseClient>();
export function getCustomerClient(cfg: SupabaseConfig) {
  let client = clients.get(cfg.url);
  if (!client) {
    const detectOnPanel =
      typeof window !== "undefined" &&
      (window.location.pathname === "/panel" || window.location.pathname.startsWith("/panel/"));
    client = createClient(cfg.url, cfg.anonKey, {
      auth: {
        storageKey: "tarhdxf-customer-auth",
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: detectOnPanel,
      },
    });
    clients.set(cfg.url, client);
  }
  return client;
}

export const membershipEnabled =
  process.env.NEXT_PUBLIC_MEMBERSHIP_CHECKOUT === "true" &&
  process.env.NEXT_PUBLIC_SERVER_CHECKOUT === "true";

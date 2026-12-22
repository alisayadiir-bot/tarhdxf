import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { SupabaseConfig } from "./db";

const clients = new Map<string, SupabaseClient>();

export function getAdminClient(cfg: SupabaseConfig): SupabaseClient {
  const key = `${cfg.url}|${cfg.anonKey}`;
  let client = clients.get(key);
  if (!client) {
    client = createClient(cfg.url, cfg.anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false,
        storageKey: `tarhdxf-admin-${new URL(cfg.url).hostname}` },
    });
    clients.set(key, client);
  }
  return client;
}

// Membership is checked by the database; local flags never grant admin access.
export async function checkAdminAccess(cfg: SupabaseConfig): Promise<boolean> {
  try {
    const client = getAdminClient(cfg);
    const { data: { session } } = await client.auth.getSession();
    if (!session) return false;
    const { data, error } = await client.rpc("is_site_admin");
    return !error && data === true;
  } catch { return false; }
}

export async function getAdminAccessToken(cfg: SupabaseConfig): Promise<string | null> {
  if (typeof window === "undefined") return null;
  const { data, error } = await getAdminClient(cfg).auth.getSession();
  if (error) throw new Error("نشست مدیریت منقضی شده؛ دوباره وارد شوید.");
  return data.session?.access_token ?? null;
}

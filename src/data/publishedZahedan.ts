import { cache } from "react";
import { DEFAULT_PAYMENT_SETTINGS } from "./mockData";
import { DEFAULT_ZAHEDAN, type ZahedanConfig } from "./zahedancnc";

export const getPublishedZahedan = cache(async (): Promise<ZahedanConfig> => {
  const { supabaseUrl, supabaseAnonKey } = DEFAULT_PAYMENT_SETTINGS;
  try {
    if (!supabaseUrl || !supabaseAnonKey) return DEFAULT_ZAHEDAN;
    const url = new URL("/rest/v1/settings", supabaseUrl);
    url.search = new URLSearchParams({ select: "data", id: "eq.zahedancnc_page" }).toString();
    const res = await fetch(url, { headers: { apikey: supabaseAnonKey }, cache: "force-cache", signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error("Unable to read page settings");
    const rows = await res.json() as { data?: Partial<ZahedanConfig> }[];
    const data = rows[0]?.data;
    return data ? { ...DEFAULT_ZAHEDAN, ...data, sections: Array.isArray(data.sections) ? data.sections : DEFAULT_ZAHEDAN.sections } : DEFAULT_ZAHEDAN;
  } catch (error) {
    if (process.env.GITHUB_ACTIONS === "true") throw error;
    return DEFAULT_ZAHEDAN;
  }
});

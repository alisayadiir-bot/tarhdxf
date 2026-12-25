import { cache } from "react";
import { DEFAULT_PAYMENT_SETTINGS, DEFAULT_SITE_CONFIG } from "./mockData";
import type { SiteConfig } from "@/types";
import { getVisualBuilder } from "@/lib/visualBuilder";

// Only these public presentation settings may enter the static page.
const stringKeys = [
  "brandName", "brandSubtitle", "promoText", "primaryColor", "heroBadge",
  "heroTitle", "heroDescription", "heroCtaText", "amazingTitle", "footerAbout",
  "supportPhone", "supportEmail", "copyrightText", "footerTagline", "telegramUrl",
  "eitaaUrl", "instagramUrl", "seoTitle", "seoDescription", "ogImage", "imageAltTemplate",
  "googleSearchConsoleClientId",
] as const;

export const getPublishedSiteConfig = cache(async (): Promise<SiteConfig> => {
  const { supabaseUrl, supabaseAnonKey } = DEFAULT_PAYMENT_SETTINGS;
  try {
    if (!supabaseUrl || !supabaseAnonKey) throw new Error("Missing public configuration");
    const url = new URL("/rest/v1/settings", supabaseUrl);
    url.search = new URLSearchParams({ select: "data", id: "eq.site_config" }).toString();
    const response = await fetch(url, {
      headers: { apikey: supabaseAnonKey },
      cache: "force-cache",
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`Site settings returned HTTP ${response.status}`);
    const rows = await response.json() as { data?: Record<string, unknown> }[];
    if (!Array.isArray(rows) || !rows[0]?.data) throw new Error("Site settings unavailable");
    const data = rows[0].data;
    const config: SiteConfig = { ...DEFAULT_SITE_CONFIG };
    if (Array.isArray(data.adPlacements)) {
      config.adPlacements = data.adPlacements.filter((value): value is "hero" | "mid-catalog" | "footer" =>
        value === "hero" || value === "mid-catalog" || value === "footer");
    }
    for (const key of stringKeys) {
      if (typeof data[key] === "string") config[key] = data[key];
    }
    for (const key of ["seoKeywords", "keywordClusters"] as const) {
      const value = data[key];
      if (Array.isArray(value) && value.every((item) => typeof item === "string")) config[key] = value;
    }
    if (Array.isArray(data.categoryNavigation)) {
      config.categoryNavigation = data.categoryNavigation.filter((item) =>
        item && typeof item.id === "string" && typeof item.label === "string"
      ).map(({ id, label, parentId, hidden }) => ({
        id, label, parentId: typeof parentId === "string" ? parentId : undefined, hidden: hidden === true,
      }));
    }
    if (data.pageParents && typeof data.pageParents === "object" && !Array.isArray(data.pageParents)) {
      config.pageParents = Object.fromEntries(Object.entries(data.pageParents).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string"
      ));
    }
    if (data.visualBuilder) Object.assign(config, { visualBuilder: getVisualBuilder(data) });
    return config;
  } catch (error) {
    if (process.env.GITHUB_ACTIONS === "true") throw error;
    console.warn("Public site settings unavailable; using defaults for local build.");
    return { ...DEFAULT_SITE_CONFIG };
  }
});

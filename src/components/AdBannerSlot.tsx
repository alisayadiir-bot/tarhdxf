"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AdSlotPosition, type AdBanner, type AdPageTarget } from "@/types";
import { useStore } from "@/lib/store";
import { getSupabaseConfig } from "@/lib/db";
import { readPublicAdCampaigns, trackAdClick } from "@/lib/advertising";
import { ExternalLink, Megaphone } from "lucide-react";

interface Props {
  position: AdSlotPosition;
  pageTarget?: AdPageTarget;
}

export default function AdBannerSlot({ position, pageTarget }: Props) {
  const { paymentSettings, siteConfig } = useStore();
  const [ads, setAds] = useState<AdBanner[]>([]);
  const cfg = getSupabaseConfig(paymentSettings);
  const url = cfg?.url, anonKey = cfg?.anonKey;
  const enabled = Boolean(pageTarget) || !siteConfig.adPlacements || siteConfig.adPlacements.includes(position);
  useEffect(() => {
    let active = true;
    if (!enabled || !url || !anonKey) { setAds([]); return; }
    void readPublicAdCampaigns({ url, anonKey }).then((rows) => { if (active) setAds(rows); })
      .catch(() => { if (active) setAds([]); });
    return () => { active = false; };
  }, [url, anonKey, enabled]);
  const recordAdClick = (id: string) => trackAdClick(id, getSupabaseConfig(paymentSettings));
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tehran" });
  const activeAds = ads.filter((a) => {
    const { startsOn, endsOn } = a as typeof a & { startsOn?: string; endsOn?: string };
    return a.position === position && (a.pageTarget || undefined) === pageTarget && a.enabled && (!startsOn || startsOn <= today) && (!endsOn || endsOn >= today);
  });

  if (!enabled) return null;
  if (activeAds.length === 0) return null;

  return (
    <div className="space-y-3">
      {activeAds.map((ad) => {
        const candidate = (ad.linkUrl || "").trim();
        const rawUrl = /^(https?:\/\/|tel:|mailto:|\/[^/])/i.test(candidate) ? candidate : "#";
        const isExternal = /^(https?:\/\/|tel:|mailto:)/i.test(rawUrl);
        const isInternal = rawUrl.startsWith("/") && !isExternal;
        const internalHref = isInternal
          ? rawUrl.replace(/^\/tarhdxf(?=\/|$)/, "") || "/"
          : rawUrl;

        const cardClass = `group relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 overflow-hidden rounded-2xl bg-gradient-to-l ${ad.gradient || "from-[#1e293b] to-[#334155]"} p-5 sm:px-7 sm:py-5 text-white shadow-sm hover:shadow-lg transition`;

        const innerContent = (
          <>
            <div className="flex items-start sm:items-center gap-4 z-10">
              {ad.imageUrl ? (
                <img
                  src={ad.imageUrl}
                  alt={ad.title}
                  className="h-16 w-24 rounded-xl object-cover bg-white/10 shrink-0 border border-white/20"
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm border border-white/20">
                  <Megaphone className="h-6 w-6 text-amber-300" />
                </div>
              )}

              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-white/20 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                    {ad.badge || "آگهی"}
                  </span>
                  <span className="text-[11px] text-white/75">
                    {ad.sponsorName}
                  </span>
                </div>
                <h3 className="text-sm sm:text-base font-black leading-snug">
                  {ad.title}
                </h3>
                {ad.subtitle && (
                  <p className="text-xs text-white/85 leading-6 max-w-2xl">
                    {ad.subtitle}
                  </p>
                )}
              </div>
            </div>

            <span className="z-10 inline-flex items-center gap-1.5 shrink-0 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#0c0c0c] group-hover:bg-amber-300 transition">
              {ad.ctaText || "مشاهده"}
              <ExternalLink className="h-3.5 w-3.5" />
            </span>
          </>
        );

        if (isInternal) {
          return (
            <Link
              key={ad.id}
              href={internalHref}
              onClick={() => recordAdClick(ad.id)}
              className={cardClass}
            >
              {innerContent}
            </Link>
          );
        }

        return (
          <a
            key={ad.id}
            href={rawUrl}
            target={/^https?:\/\//i.test(rawUrl) ? "_blank" : undefined}
            rel={/^https?:\/\//i.test(rawUrl) ? "noopener noreferrer sponsored" : undefined}
            onClick={() => recordAdClick(ad.id)}
            className={cardClass}
          >
            {innerContent}
          </a>
        );
      })}
    </div>
  );
}

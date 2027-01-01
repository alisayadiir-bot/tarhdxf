"use client";

import { useEffect, useState } from "react";
import { getAdminClient } from "@/lib/adminAuth";
import { getSupabaseConfig } from "@/lib/db";
import type { PaymentSettings } from "@/types";

const stages = [
  ["viewed", "بازدید محصول پولی"],
  ["added", "افزودن به سبد"],
  ["started", "شروع ثبت سفارش"],
  ["paid", "پرداخت تأییدشده"],
] as const;
type Metrics = Record<(typeof stages)[number][0], number>;

export default function StorefrontFunnel({ paymentSettings }: { paymentSettings: PaymentSettings }) {
  const [metrics, setMetrics] = useState<Metrics>();
  const [failed, setFailed] = useState(false);
  const { url, anonKey } = getSupabaseConfig(paymentSettings) ?? {};

  useEffect(() => {
    if (!url || !anonKey) return;
    let active = true;
    getAdminClient({ url, anonKey }).rpc("admin_storefront_funnel").then(({ data, error }) => {
      if (!active) return;
      setFailed(Boolean(error) || !data);
      if (data && !error) setMetrics(data as Metrics);
    });
    return () => { active = false; };
  }, [url, anonKey]);

  return (
    <section aria-labelledby="storefront-funnel-title" className="space-y-3 rounded-2xl border border-white/10 bg-[#0b0e15] p-5">
      <h2 id="storefront-funnel-title" className="font-black text-white">مسیر خرید در ۳۰ روز گذشته</h2>
      {metrics ? (
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stages.map(([key, label]) => (
            <div key={key} className="rounded-xl border border-white/10 p-3">
              <dt className="text-xs text-gray-300">{label}</dt>
              <dd className="mt-1 text-lg font-bold tabular-nums text-white">{metrics[key].toLocaleString("fa-IR")}</dd>
            </div>
          ))}
        </dl>
      ) : <p role="status" className="text-xs text-gray-300">{failed || !url || !anonKey
        ? "آمار خرید دریافت نشد." : "در حال دریافت آمار خرید…"}</p>}
      <p className="text-xs leading-6 text-gray-400">
        هر مرحله به تعداد نشست‌های مرورگر شمرده می‌شود. افزودن مستقیم از کاتالوگ هم شمرده می‌شود. آمار از زمان فعال‌سازی آغاز می‌شود.
      </p>
    </section>
  );
}

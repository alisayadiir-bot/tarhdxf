"use client";

import { useState } from "react";
import { getSupabaseConfig, uploadFileToSupabaseStorage } from "@/lib/db";
import { useStore } from "@/lib/store";

export default function StlPreviewField({ value, onChange }: { value?: string; onChange: (url: string) => void }) {
  const { paymentSettings } = useStore();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  return <fieldset className="space-y-2 rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-3">
    <legend className="px-2 text-xs font-bold text-cyan-200">پیش‌نمایش سه‌بعدی اختیاری</legend>
    <p className="text-xs leading-6 text-gray-300">یک نسخه سبک و عمومی از STL نمایشی انتخاب کنید. فایل اصلی فروش را فقط در بخش خصوصی بارگذاری کنید. پیش‌نمایش عمومی قابل دریافت است.</p>
    <input value={value || ""} onChange={(e) => onChange(e.target.value)} dir="ltr" placeholder="https://…/preview.stl" className="w-full rounded-lg bg-black/30 p-2 text-xs" />
    <label className="inline-flex cursor-pointer rounded-lg bg-cyan-500/20 px-3 py-2 text-xs text-cyan-200">{busy ? "در حال بارگذاری..." : "بارگذاری STL نمایشی عمومی"}
      <input type="file" accept=".stl" className="hidden" disabled={busy} onChange={async (e) => {
        const file = e.target.files?.[0]; e.target.value = ""; if (!file) return;
        const cfg = getSupabaseConfig(paymentSettings);
        if (!cfg || !/\.stl$/i.test(file.name) || file.size > 12000000) { setMessage("اتصال را بررسی کنید و STL نمایشی زیر ۱۲ مگابایت انتخاب کنید."); return; }
        setBusy(true); setMessage("");
        try {
          const result = await uploadFileToSupabaseStorage(cfg, file, "stl-preview");
          if (result.ok && result.url) { onChange(result.url); setMessage("پیش‌نمایش عمومی بارگذاری شد. محصول را ذخیره کنید."); }
          else setMessage(result.error || "بارگذاری ناموفق بود.");
        } catch { setMessage("بارگذاری ناموفق بود."); } finally { setBusy(false); }
      }} />
    </label>
    {message && <p role="status" className="text-xs text-cyan-200">{message}</p>}
  </fieldset>;
}

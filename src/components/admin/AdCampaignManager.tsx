"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Megaphone, Pencil, Plus, Power, Trash2, Upload } from "lucide-react";
import type { AdBanner, AdSlotPosition, AdPageTarget } from "@/types";
import { getAdminClient } from "@/lib/adminAuth";
import { getSupabaseConfig, uploadFileToSupabaseStorage } from "@/lib/db";
import { useStore } from "@/lib/store";
import { compressImageForUpload } from "@/lib/imageCompression";
import { placementLabels } from "@/lib/advertising";

type Campaign = AdBanner & { contractValue?: number; startsOn?: string; endsOn?: string };
const gradients = [
  "from-[#0f172a] via-[#1e293b] to-[#334155]",
  "from-[#7c2d12] via-[#c2410c] to-[#ea580c]",
  "from-[#064e3b] via-[#047857] to-[#059669]",
  "from-[#881337] via-[#be123c] to-[#e11d48]",
];
const pageLabels: Record<AdPageTarget, string> = { stl: "صفحه فایل‌های سه‌بعدی", zahedancnc: "صفحه زاهدان CNC" };
function fresh(): Campaign {
  return { id: `ad-${crypto.randomUUID()}`, position: "hero", enabled: true, sponsorName: "", badge: "آگهی",
    title: "", subtitle: "", ctaText: "مشاهده", linkUrl: "", gradient: gradients[0], clicks: 0,
    createdAt: new Date().toISOString() };
}
export default function AdCampaignManager() {
  const { paymentSettings } = useStore();
  const cfg = getSupabaseConfig(paymentSettings);
  const url = cfg?.url, key = cfg?.anonKey;
  const [rows, setRows] = useState<Campaign[]>([]);
  const [draft, setDraft] = useState<Campaign | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const load = useCallback(async () => {
    if (!url || !key) { setMessage("اتصال مدیریت تنظیم نشده است."); return; }
    const { data, error } = await getAdminClient({ url, anonKey: key }).rpc("list_ad_campaigns");
    if (error) { setMessage("دریافت تبلیغات انجام نشد."); return; }
    setRows((data || []).map((r: { data: Campaign; enabled: boolean; clicks: number }) => ({ ...r.data, enabled: r.enabled, clicks: r.clicks })));
  }, [url, key]);
  useEffect(() => { void load().catch(() => setMessage("ارتباط با سرور برقرار نشد.")); }, [load]);
  const patch = (changes: Partial<Campaign>) => setDraft((prev) => prev ? { ...prev, ...changes } : prev);
  const save = async (campaign: Campaign) => {
    if (!url || !key || busy) return;
    if (!campaign.title.trim() || !campaign.sponsorName.trim() ||
      !/^(https?:\/\/|tel:|mailto:|\/[^/])/i.test(campaign.linkUrl.trim()) ||
      (campaign.imageUrl && !/^(https:\/\/|\/[^/])/i.test(campaign.imageUrl))) {
      setMessage("نام، عنوان و نشانی معتبر مقصد را وارد کنید."); return;
    }
    if (campaign.startsOn && campaign.endsOn && campaign.startsOn > campaign.endsOn) {
      setMessage("پایان کمپین باید پس از شروع باشد."); return;
    }
    setBusy(true); setMessage("");
    try {
      const { data, error } = await getAdminClient({ url, anonKey: key }).rpc("save_ad_campaign", { p_campaign: campaign });
      if (error || data !== true) throw error || new Error();
      setDraft(null); await load(); setMessage("کمپین روی سرور ذخیره شد.");
    } catch { setMessage("ذخیره انجام نشد. اتصال و نشانی‌ها را بررسی کنید."); }
    finally { setBusy(false); }
  };
  const remove = async (id: string) => {
    if (!url || !key || busy || !window.confirm("این کمپین برای همیشه حذف شود؟")) return;
    setBusy(true);
    try {
      const { data, error } = await getAdminClient({ url, anonKey: key }).rpc("delete_ad_campaign", { p_id: id });
      if (error || data !== true) throw error || new Error();
      await load(); setMessage("کمپین حذف شد.");
    } catch { setMessage("حذف انجام نشد."); }
    finally { setBusy(false); }
  };
  const upload = async (file?: File) => {
    if (!file || !cfg || busy) return;
    setBusy(true); setMessage("");
    try {
      const prepared = await compressImageForUpload(file);
      const result = await uploadFileToSupabaseStorage(cfg, prepared.file, "img");
      if (!result.ok || !result.url) throw new Error();
      patch({ imageUrl: result.url }); setMessage("تصویر آماده است. برای انتشار، کمپین را ذخیره کنید.");
    } catch { setMessage("بارگذاری تصویر انجام نشد."); }
    finally { setBusy(false); }
  };
  return <section dir="rtl" className="space-y-4 rounded-3xl border border-white/10 bg-[#0b0e15] p-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-white"><Megaphone className="h-5 w-5 text-amber-300" /><h2 className="font-black">مرکز کمپین‌های تبلیغاتی</h2></div>
      <div className="flex gap-2">
        <Link href="/advertise/" className="rounded-xl border border-white/15 px-3 py-2 text-xs text-cyan-200">صفحه همکاری</Link>
        <button type="button" disabled={busy} onClick={() => { setDraft(fresh()); setMessage(""); }} className="inline-flex items-center gap-1 rounded-xl bg-amber-400 px-3 py-2 text-xs font-bold text-black"><Plus className="h-4 w-4" /> کمپین جدید</button>
      </div>
    </div>
    <div className="grid grid-cols-3 gap-2">
      {[["کل کمپین‌ها", rows.length], ["فعال", rows.filter((r) => r.enabled).length], ["ارزش قراردادها", rows.reduce((s,r) => s + (r.contractValue || 0),0)]].map(([label,value]) =>
        <div key={label} className="rounded-xl bg-white/5 p-3"><p className="text-[11px] text-gray-400">{label}</p><p className="mt-1 text-sm font-bold text-white">{Number(value).toLocaleString("fa-IR")}{label === "ارزش قراردادها" ? " تومان" : ""}</p></div>)}
    </div>
    {message && <p role="status" className="text-xs text-amber-200">{message}</p>}
    {draft && <form onSubmit={(e) => { e.preventDefault(); void save(draft); }} className="grid gap-3 rounded-2xl border border-cyan-400/25 bg-white/[0.03] p-4 sm:grid-cols-2">
      <h3 className="font-bold text-white sm:col-span-2">ویرایش کمپین</h3>
      {([["sponsorName","نام تبلیغ‌دهنده"],["title","عنوان بنر"],["subtitle","توضیح کوتاه"],["badge","برچسب آگهی"],["ctaText","متن دکمه"],["linkUrl","لینک مقصد"],["imageUrl","لینک تصویر اختیاری"]] as const).map(([field,label]) =>
        <label key={field} className="space-y-1 text-xs text-gray-300">{label}
          <input required={field === "sponsorName" || field === "title" || field === "linkUrl"} value={draft[field] || ""}
            onChange={(e) => patch({ [field]: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#182331] p-2.5 text-white" />
        </label>)}
      <label className="space-y-1 text-xs text-gray-300">جایگاه
        <select value={draft.pageTarget || draft.position} onChange={(e) => {
          const value = e.target.value;
          if (value === "stl" || value === "zahedancnc") patch({ position: "footer", pageTarget: value });
          else patch({ position: value as AdSlotPosition, pageTarget: undefined });
        }} className="w-full rounded-xl bg-[#182331] p-2.5 text-white">
          {(["hero","mid-catalog","footer"] as const).map((v) => <option key={v} value={v}>{placementLabels[v]}</option>)}
          {Object.entries(pageLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select></label>
      <label className="space-y-1 text-xs text-gray-300">رنگ بنر
        <select value={draft.gradient} onChange={(e) => patch({ gradient: e.target.value })} className="w-full rounded-xl bg-[#182331] p-2.5 text-white">
          {gradients.map((v,i) => <option key={v} value={v}>{["سرمه‌ای","نارنجی","سبز","زرشکی"][i]}</option>)}
        </select></label>
      <label className="space-y-1 text-xs text-gray-300">مبلغ قرارداد (تومان)
        <input type="number" min="0" value={draft.contractValue ?? ""} onChange={(e) => patch({ contractValue: Number(e.target.value) || 0 })} className="w-full rounded-xl bg-[#182331] p-2.5 text-white" /></label>
      <div className="grid grid-cols-2 gap-2">
        {(["startsOn","endsOn"] as const).map((field,i) => <label key={field} className="space-y-1 text-xs text-gray-300">{i ? "پایان" : "شروع"}
          <input type="date" value={draft[field] || ""} onChange={(e) => patch({ [field]: e.target.value })} className="w-full rounded-xl bg-[#182331] p-2 text-white" /></label>)}
      </div>
      <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-cyan-200"><Upload className="h-4 w-4" /> بارگذاری تصویر
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => void upload(e.target.files?.[0])} /></label>
      <div className="flex gap-2 sm:col-span-2">
        <button disabled={busy} className="rounded-xl bg-amber-400 px-5 py-2 text-xs font-bold text-black disabled:opacity-50">ذخیره کمپین</button>
        <button type="button" disabled={busy} onClick={() => setDraft(null)} className="rounded-xl bg-white/10 px-4 py-2 text-xs text-white">انصراف</button>
      </div>
    </form>}
    {rows.map((row) => <article key={row.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 p-4">
      <div><p className="text-sm font-bold text-white">{row.title}</p><p className="mt-1 text-xs text-gray-400">{row.sponsorName} · {row.pageTarget ? pageLabels[row.pageTarget] : placementLabels[row.position]} · {row.enabled ? "فعال" : "متوقف"} · {row.clicks.toLocaleString("fa-IR")} کلیک تقریبی</p></div>
      <div className="flex gap-2">
        <button type="button" disabled={busy} onClick={() => { setDraft(row); setMessage(""); }} className="rounded-lg bg-white/10 p-2 text-white" aria-label="ویرایش"><Pencil className="h-4 w-4" /></button>
        <button type="button" disabled={busy} onClick={() => void save({ ...row, enabled: !row.enabled })} className="rounded-lg bg-white/10 p-2 text-emerald-300" aria-label="تغییر وضعیت"><Power className="h-4 w-4" /></button>
        <button type="button" disabled={busy} onClick={() => void remove(row.id)} className="rounded-lg bg-white/10 p-2 text-rose-300" aria-label="حذف"><Trash2 className="h-4 w-4" /></button>
      </div>
    </article>)}
  </section>;
}

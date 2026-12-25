"use client";

import { useEffect, useState } from "react";
import { woodSample, DEFAULT_ZAHEDAN, type ZahedanConfig, type WoodSection } from "@/data/zahedancnc";
import { getAdminClient } from "@/lib/adminAuth";
import { getSupabaseConfig, uploadFileToSupabaseStorage } from "@/lib/db";
import { useStore } from "@/lib/store";
import { compressImageForUpload } from "@/lib/imageCompression";

const fields: [keyof Omit<ZahedanConfig, "enabled" | "orderEnabled" | "sections">, string][] = [
  ["title", "عنوان صفحه"], ["subtitle", "معرفی کارگاه"], ["seoTitle", "عنوان سئو"], ["seoDescription", "توضیح متا"],
  ["address", "نشانی"], ["hours", "ساعت کاری"], ["instagram", "لینک اینستاگرام"], ["telegram", "شناسه تلگرام بدون @ (برای پنهان کردن خالی بگذارید)"], ["phone", "شماره تماس اختیاری"], ["heroImage", "نشانی تصویر اصلی"],
  ["catalogHeading", "عنوان کاتالوگ"], ["addressHeading", "عنوان نشانی"], ["hoursHeading", "عنوان ساعت کاری"],
  ["orderHeading", "عنوان فرم سفارش"], ["orderDescription", "توضیح فرم سفارش"],
  ["bannerTitle","عنوان بنر تبلیغات (خالی برای پنهان کردن)"], ["bannerText","متن بنر تبلیغات"],
  ["heroCaption", "توضیح تصویر اصلی"],
];

export default function ZahedanManager() {
  const { paymentSettings } = useStore();
  const cfg = getSupabaseConfig(paymentSettings);
  const url = cfg?.url, key = cfg?.anonKey;
  const [ready,setReady] = useState(false);
  const [draft, setDraft] = useState<ZahedanConfig>(DEFAULT_ZAHEDAN);
  const [busy, setBusy] = useState(true), [message, setMessage] = useState("");
  useEffect(() => {
    let active = true; setReady(false);
    if (!url || !key) { setBusy(false); setMessage("اتصال مدیریت تنظیم نشده است."); return; }
    void (async () => {
      const { data, error } = await getAdminClient({ url, anonKey: key }).from("settings").select("data").eq("id", "zahedancnc_page").maybeSingle();
      if (!active) return;
      if (error) setMessage("خواندن تنظیمات ناموفق بود.");
      else { setDraft({ ...DEFAULT_ZAHEDAN, ...data?.data }); setReady(true); }
      setBusy(false);
    })().catch(() => { if (active) { setBusy(false); setMessage("ارتباط با پایگاه داده برقرار نشد."); } });
    return () => { active = false; };
  }, [url, key]);
  const section = (id: string, patch: Partial<WoodSection>) => setDraft((d) => ({ ...d, sections: d.sections.map((s) => s.id === id ? { ...s, ...patch } : s) }));
  const upload = async (file: File, done: (url: string) => void) => {
    if (!cfg || !file.type.startsWith("image/")) { setMessage("تصویر معتبر و اتصال مدیریت لازم است."); return; }
    setBusy(true); setMessage("");
    try {
      const prepared = await compressImageForUpload(file, 1600, 0.82);
      const result = await uploadFileToSupabaseStorage(cfg, prepared.file, "zahedancnc");
      if (!result.ok || !result.url) throw new Error();
      done(result.url); setMessage("تصویر بارگذاری شد. تنظیمات را ذخیره کنید.");
    } catch { setMessage("بارگذاری تصویر ناموفق بود."); } finally { setBusy(false); }
  };
  const save = async () => {
    if (!ready || !cfg || busy) return;
    if (!draft.title.trim() || !draft.seoTitle.trim() || !draft.seoDescription.trim()) { setMessage("عنوان و توضیحات سئو را تکمیل کنید."); return; }
    setBusy(true); setMessage("");
    try {
      const client = getAdminClient(cfg);
      const { data: allowed, error: authError } = await client.rpc("is_site_admin");
      if (authError || allowed !== true) throw new Error("دسترسی مدیریت تأیید نشد.");
      const { error } = await client.from("settings").upsert({ id: "zahedancnc_page", data: draft });
      if (error) throw new Error(error.message);
      setMessage("تنظیمات ذخیره شد. محتوای صفحه با بازکردن مجدد به‌روز می‌شود. برای عنوان سئو، داده ساختاریافته و نقشه سایت انتشار مجدد را اجرا کنید.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "ذخیره ناموفق بود."); } finally { setBusy(false); }
  };
  return <section dir="rtl" className="space-y-5 rounded-2xl border border-white/10 bg-[#0b0e15] p-4 text-white sm:p-6">
    <div><h2 className="text-xl font-black text-amber-300">مدیریت صفحه زاهدان CNC</h2><p className="mt-1 text-xs text-gray-400">محتوا، تصاویر، محصولات، اطلاعات کارگاه و سئو را ویرایش کنید.</p></div>
    <div className="flex flex-wrap gap-4 text-sm">
      <label className="flex gap-2"><input type="checkbox" checked={draft.enabled} onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}/> نمایش صفحه</label>
      <label className="flex gap-2"><input type="checkbox" checked={draft.orderEnabled} onChange={(e) => setDraft({ ...draft, orderEnabled: e.target.checked })}/> فرم سفارش فعال</label>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">{fields.map(([field, label]) => <label key={field} className="space-y-1 text-xs text-gray-300">{label}
      <textarea rows={field === "subtitle" || field === "seoDescription" ? 3 : 1} value={draft[field]} onChange={(e) => setDraft({ ...draft, [field]: e.target.value })} className="block w-full rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-white" />
    </label>)}</div>
    <label className="inline-flex cursor-pointer rounded-lg bg-cyan-500/15 px-3 py-2 text-xs text-cyan-200">بارگذاری تصویر اصلی
      <input type="file" accept="image/*" className="hidden" disabled={busy || !ready} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void upload(f, (heroImage) => setDraft((d) => ({ ...d, heroImage }))); }} />
    </label>
    <h3 className="font-black">محصولات و دسته‌های نمایشی</h3>
    {draft.sections.map((s, index) => <div key={s.id} className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4">
      <div className="flex items-center justify-between"><span className="text-xs text-amber-300">بخش {index + 1}</span><div className="flex gap-3 text-xs">
        <button type="button" disabled={index === 0} onClick={() => setDraft((d) => { const a = [...d.sections]; [a[index - 1], a[index]] = [a[index], a[index - 1]]; return { ...d, sections: a }; })}>بالا</button>
        <button type="button" className="text-rose-300" onClick={() => { if (window.confirm("این بخش از صفحه برداشته شود؟")) setDraft((d) => ({ ...d, sections: d.sections.filter((x) => x.id !== s.id) })); }}>حذف بخش</button>
      </div></div>
      {([["title", "عنوان"], ["description", "توضیحات"], ["priceLabel", "قیمت نمایشی اختیاری"], ["imageUrl", "نشانی عکس"]] as const).map(([field, label]) => <label key={field} className="block text-xs text-gray-300">{label}
        <input value={s[field] || ""} onChange={(e) => section(s.id, { [field]: e.target.value })} className="mt-1 block w-full rounded-lg bg-black/25 p-2 text-sm text-white" />
      </label>)}
      <label className="block text-xs text-gray-300">مدل سه‌بعدی رایگان و فایل دانلود
        <select className="mt-1 block w-full rounded-lg bg-[#202633] p-2" value={woodSample(s) || "none"} onChange={e => section(s.id, {sample:e.target.value as WoodSection["sample"]})}>
          <option value="none">بدون دانلود</option><option value="table">میز گرد</option><option value="wall">دیوارکوب خورشیدی</option><option value="shelf">شلف قوسی</option>
        </select>
      </label>
      <select value={s.illustration} onChange={(e) => section(s.id, { illustration: e.target.value as WoodSection["illustration"] })} className="rounded-lg bg-[#202633] p-2 text-xs">
        <option value="table">میز</option><option value="wall">تابلو</option><option value="shelf">شلف</option>
      </select>
      <label className="inline-flex cursor-pointer rounded-lg bg-cyan-500/15 px-3 py-2 text-xs text-cyan-200">بارگذاری عکس محصول
        <input type="file" accept="image/*" className="hidden" disabled={busy || !ready} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void upload(f, (imageUrl) => section(s.id, { imageUrl })); }} />
      </label>
    </div>)}
    <button type="button" onClick={() => setDraft((d) => ({ ...d, sections: [...d.sections, { id: crypto.randomUUID(), title: "", description: "", imageUrl: "", illustration: "table" }] }))} className="rounded-xl border border-white/20 px-4 py-2 text-sm">افزودن بخش</button>
    <div className="sticky bottom-2 z-10 flex flex-wrap gap-3 rounded-xl bg-[#101926] p-3 shadow-xl"><button type="button" disabled={busy || !ready} onClick={() => void save()} className="rounded-xl bg-amber-500 px-5 py-3 text-sm font-black text-black disabled:opacity-50">{busy ? "در حال پردازش..." : "ذخیره تنظیمات صفحه"}</button>
      <a href="/zahedancnc/" target="_blank" rel="noopener noreferrer" className="rounded-xl border border-white/20 px-4 py-3 text-sm">مشاهده صفحه</a></div>
    {message && <p role="status" className="text-xs leading-6 text-cyan-200">{message}</p>}
  </section>;
}

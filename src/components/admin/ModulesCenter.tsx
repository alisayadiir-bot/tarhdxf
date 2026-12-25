"use client";

import { useState } from "react";
import { BarChart3, BookOpen, FolderTree, Megaphone, Search, Users, type LucideIcon } from "lucide-react";
import { useStore } from "@/lib/store";
import type { AdSlotPosition } from "@/types";

const modules: { title: string; description: string; tab: string; icon: LucideIcon }[] = [
  { title: "سئو و انتشار", description: "مدیریت عنوان‌ها، توضیحات و ابزارهای انتشار", tab: "seo", icon: Search },
  { title: "مدیریت مشتریان", description: "پیگیری مشتریان و سابقه خرید", tab: "customers", icon: Users },
  { title: "کمپین تبلیغاتی", description: "مدیریت بنرها و جایگاه‌های نمایش", tab: "ads", icon: Megaphone },
  { title: "درخواست تبلیغات", description: "بررسی درخواست‌های همکاری", tab: "ad-requests", icon: BarChart3 },
  { title: "مقالات", description: "ویرایش و انتشار محتوای آموزشی", tab: "blog", icon: BookOpen },
  { title: "دسته‌ها و صفحات", description: "مدیریت ساختار دسته‌بندی و صفحات مادر", tab: "navigation", icon: FolderTree },
];
const placements: { id: AdSlotPosition; label: string }[] = [
  { id: "hero", label: "بالای صفحه اصلی" },
  { id: "mid-catalog", label: "پیش از کاتالوگ" },
  { id: "footer", label: "پایین صفحه اصلی" },
];

export default function ModulesCenter({ onSelect }: { onSelect: (tab: string) => void }) {
  const { siteConfig, saveAdPlacements } = useStore();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const enabled = siteConfig.adPlacements ?? placements.map((p) => p.id);
  const toggle = async (id: AdSlotPosition) => {
    if (busy) return;
    setBusy(true); setMessage("");
    try {
      const result = await saveAdPlacements(enabled.includes(id) ? enabled.filter((p) => p !== id) : [...enabled, id]);
      setMessage(result.ok ? "تنظیم جایگاه ذخیره شد." : "ذخیره انجام نشد. اتصال مدیریت را بررسی کنید.");
    } catch { setMessage("ذخیره انجام نشد."); }
    finally { setBusy(false); }
  };
  return <section className="space-y-5">
    <div><h2 className="text-xl font-black text-white">مرکز امکانات مدیریت</h2>
      <p className="mt-2 text-xs leading-6 text-gray-400">ابزارهای فروشگاه را از یک جا باز کنید و جایگاه‌های تبلیغ را مدیریت کنید.</p></div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {modules.map(({ title, description, tab, icon: Icon }) => <button key={tab} type="button" onClick={() => onSelect(tab)}
        className="rounded-2xl border border-white/10 bg-[#121925] p-4 text-right transition hover:border-cyan-400/50">
        <span className="inline-flex rounded-xl bg-cyan-400/10 p-2 text-cyan-300"><Icon className="h-5 w-5" /></span>
        <span className="mt-3 block text-sm font-bold text-white">{title}</span>
        <span className="mt-1 block text-xs leading-6 text-gray-400">{description}</span>
      </button>)}
    </div>
    <div className="rounded-2xl border border-white/10 bg-[#121925] p-4">
      <h3 className="font-bold text-white">نمایش جایگاه‌های تبلیغاتی</h3>
      <p className="mt-1 text-xs leading-6 text-gray-400">خاموش کردن جایگاه، بنرهای آن را از صفحه اصلی پنهان می‌کند. اطلاعات کمپین‌ها حفظ می‌شود.</p>
      <div className="mt-3 space-y-2">{placements.map(({ id, label }) => <label key={id}
        className="flex items-center justify-between rounded-xl bg-white/5 p-3 text-xs text-gray-200">
        {label}<input type="checkbox" checked={enabled.includes(id)} disabled={busy} onChange={() => void toggle(id)} className="accent-cyan-400" />
      </label>)}</div>
      {message && <p role="status" className="mt-3 text-xs text-cyan-300">{message}</p>}
    </div>
  </section>;
}

"use client";

import { useState } from "react";
import { ChevronDown, Search, type LucideIcon } from "lucide-react";

type Item = { id: string; label: string; icon: LucideIcon };
const groups = [
  { label: "نمای کلی", ids: ["dashboard"] },
  { label: "فروش و مشتریان", ids: ["orders", "accounting", "customers", "sms", "coupons", "custom-orders"] },
  { label: "کاتالوگ و محتوا", ids: ["products", "navigation", "pages", "blog"] },
  { label: "بازاریابی", ids: ["ads", "ad-requests", "seo"] },
  { label: "مدیریت سایت", ids: ["appearance", "settings"] },
];

export default function AdminNavigation({ active, onSelect, items }: {
  active: string; onSelect: (id: string) => void; items: Item[];
}) {
  const [query, setQuery] = useState("");
  const selected = items.find((item) => item.id === active);
  const results = query.trim() ? items.filter((item) => item.label.includes(query.trim())) : [];
  return (
    <nav aria-label="بخش‌های مدیریت" className="rounded-3xl border border-white/10 bg-gradient-to-bl from-[#182331] to-[#0b0e15] p-4 shadow-lg">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold text-cyan-300">مرکز مدیریت فروشگاه</p>
          <p className="mt-1 text-sm font-black text-white">{selected?.label || "داشبورد"}</p>
        </div>
        <label className="flex w-full items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2 sm:w-64">
          <Search className="h-4 w-4 shrink-0 text-gray-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جستجوی بخش‌های پنل"
            className="w-full bg-transparent text-xs text-white outline-none" />
        </label>
      </div>
      {query.trim() ? (
        <div className="flex flex-wrap gap-2">
          {results.length === 0 && <p className="text-xs text-gray-400">بخشی پیدا نشد.</p>}
          {results.map(({ id, label }) => <button key={id} type="button"
            onClick={() => { onSelect(id); setQuery(""); }}
            className="rounded-xl bg-cyan-400/15 px-3 py-2 text-xs font-bold text-cyan-200">{label}</button>)}
          <button type="button" onClick={() => setQuery("")} className="text-xs text-gray-300">پاک کردن</button>
        </div>
      ) : (
        <div className="relative grid grid-cols-2 gap-2 lg:grid-cols-5">
          {groups.map((group) => {
            const entries = group.ids.flatMap((id) => items.filter((item) => item.id === id));
            const current = entries.some((item) => item.id === active);
            if (group.ids.length === 1) {
              return <button key={group.label} type="button" onClick={() => onSelect(group.ids[0])}
                aria-current={current ? "page" : undefined}
                className={`rounded-xl border px-3 py-3 text-right text-xs font-bold ${current ? "border-amber-400/50 bg-amber-400/15 text-amber-200" : "border-white/10 text-gray-300"}`}>
                {group.label}
              </button>;
            }
            return <details key={group.label} className="open:z-30">
              <summary onClick={(e) => {
                const own = e.currentTarget.parentElement;
                own?.parentElement?.querySelectorAll("details[open]").forEach((el) => { if (el !== own) el.removeAttribute("open"); });
              }} className={`flex cursor-pointer list-none items-center justify-between gap-2 rounded-xl border px-3 py-3 text-xs font-bold ${current ? "border-amber-400/50 bg-amber-400/15 text-amber-200" : "border-white/10 text-gray-300"}`}>
                {group.label}<ChevronDown className="h-4 w-4 shrink-0" />
              </summary>
              <div className="absolute inset-x-0 top-full z-30 mt-1 grid grid-cols-1 gap-1 rounded-xl border border-white/15 bg-[#17202c] p-2 shadow-xl sm:grid-cols-2 lg:grid-cols-3">
                {entries.map(({ id, label, icon: Icon }) => <button key={id} type="button"
                  aria-current={active === id ? "page" : undefined}
                  onClick={(e) => { e.currentTarget.closest("details")?.removeAttribute("open"); onSelect(id); }}
                  className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-right text-xs font-bold hover:bg-white/10 ${active === id ? "bg-amber-400/15 text-amber-200" : "text-gray-200"}`}>
                  <Icon className="h-4 w-4 shrink-0" />{label}
                </button>)}
              </div>
            </details>;
          })}
        </div>
      )}
    </nav>
  );
}

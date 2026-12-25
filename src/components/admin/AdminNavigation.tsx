"use client";

import { useState } from "react";
import { ChevronDown, FolderOpen, LayoutDashboard, Menu, Megaphone, PanelsTopLeft, Search, Settings, Users, X, type LucideIcon } from "lucide-react";

type Item = { id: string; label: string; icon: LucideIcon };
const groups = [
  { label: "نمای کلی", icon: LayoutDashboard, ids: ["dashboard"] },
  { label: "فروش و مشتریان", icon: Users, ids: ["orders", "accounting", "customers", "sms", "coupons", "custom-orders"] },
  { label: "کاتالوگ و محتوا", icon: FolderOpen, ids: ["products", "zahedancnc", "corel-courses", "navigation", "pages", "blog"] },
  { label: "بازاریابی", icon: Megaphone, ids: ["ads", "ad-requests", "seo"] },
  { label: "مدیریت سایت", icon: Settings, ids: ["modules", "visual-builder", "appearance", "settings"] },
];

export default function AdminNavigation({ active, onSelect, items }: {
  active: string; onSelect: (id: string) => void; items: Item[];
}) {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const selected = items.find((item) => item.id === active);
  const activeGroup = groups.find((group) => group.ids.includes(active))?.label;
  const openGroup = expanded === null ? activeGroup : expanded;
  const results = query.trim() ? items.filter((item) => item.label.includes(query.trim())) : [];
  const select = (id: string) => {
    onSelect(id);
    setExpanded(null);
    setQuery("");
    setMobileOpen(false);
  };
  return (
    <nav aria-label="بخش‌های مدیریت" className="admin-nav rounded-2xl border border-white/10 p-3 shadow-lg lg:sticky lg:top-24">
      <div className="admin-nav-heading flex items-center justify-between gap-2 px-2 py-2">
        <div className="flex min-w-0 items-center gap-3">
          <span className="admin-nav-mark"><PanelsTopLeft className="h-5 w-5" aria-hidden="true" /></span>
          <div className="min-w-0"><p className="text-xs font-bold text-cyan-300">مرکز مدیریت</p><p className="mt-1 truncate text-sm font-black text-white">{selected?.label || "داشبورد"}</p></div>
        </div>
        <button type="button" className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-3 py-2 text-xs font-bold text-white lg:hidden"
          aria-expanded={mobileOpen} aria-controls="admin-navigation-items" onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />} منو
        </button>
      </div>
      <div id="admin-navigation-items" className={mobileOpen ? "block" : "hidden lg:block"}>
        <label className="my-3 flex items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5">
          <Search className="h-4 w-4 shrink-0 text-gray-400" />
          <input aria-label="جستجوی بخش‌های مدیریت" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جستجوی بخش‌ها"
            className="min-w-0 w-full bg-transparent text-xs text-white outline-none" />
        </label>
        {query.trim() ? <div className="space-y-1">
          {results.map(({ id, label, icon: Icon }) => <button key={id} type="button" onClick={() => select(id)}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-right text-xs text-cyan-200 hover:bg-white/10"><Icon className="h-4 w-4" />{label}</button>)}
          {!results.length && <p className="p-2 text-xs text-gray-400">بخشی پیدا نشد.</p>}
        </div> : <div className="space-y-1">
          {groups.map(({ label, icon: Icon, ids }) => {
            const current = ids.includes(active);
            if (ids.length === 1) return <button key={label} type="button" onClick={() => select(ids[0])}
              aria-current={current ? "page" : undefined}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-right text-xs font-bold ${current ? "bg-amber-400/15 text-amber-200" : "text-gray-300 hover:bg-white/5"}`}>
              <Icon className="h-4 w-4" />{label}
            </button>;
            const open = openGroup === label;
            return <div key={label}>
              <button type="button" aria-expanded={open} onClick={() => setExpanded(open ? "" : label)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-right text-xs font-bold ${current ? "text-amber-200" : "text-gray-300 hover:bg-white/5"}`}>
                <Icon className="h-4 w-4 shrink-0" /><span className="flex-1">{label}</span>
                <ChevronDown className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} />
              </button>
              {open && <div className="mr-5 space-y-1 border-r border-white/10 pr-2">
                {ids.flatMap((id) => items.filter((item) => item.id === id)).map(({ id, label: name, icon: ChildIcon }) =>
                  <button key={id} type="button" onClick={() => select(id)} aria-current={active === id ? "page" : undefined}
                    className={`flex w-full items-center gap-2 rounded-lg px-2 py-2.5 text-right text-xs ${active === id ? "bg-amber-400/15 font-bold text-amber-200" : "text-gray-300 hover:bg-white/10"}`}>
                    <ChildIcon className="h-3.5 w-3.5 shrink-0" />{name}
                  </button>)}
              </div>}
            </div>;
          })}
        </div>}
      </div>
    </nav>
  );
}

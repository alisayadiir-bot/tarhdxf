"use client";

import { useEffect, useRef, useState } from "react";
import {
  BookOpen, Calculator, ChevronDown, CreditCard, Database, FileText, FolderOpen,
  GraduationCap, LayoutDashboard, Mail, Megaphone, Menu, MessageSquareCode,
  Newspaper, Package, Palette, PanelsTopLeft, PenTool, Search, Settings,
  ShoppingBag, Tag, Trees, Users, X,
} from "lucide-react";

export const sections = {
  dashboard: { label: "نمای کلی", icon: LayoutDashboard, keywords: "داشبورد گزارش" },
  products: { label: "محصولات", icon: Package, keywords: "طرح فایل دانلود قیمت بررسی گروهی رایگان" },
  navigation: { label: "دسته‌بندی و منوها", icon: Tag, keywords: "صفحات مادر زیر دسته" },
  zahedancnc: { label: "زاهدان CNC", icon: Trees, keywords: "کارگاه چوب مدل سی ان سی" },
  "corel-courses": { label: "دوره‌های کورل‌دراو", icon: GraduationCap, keywords: "آموزش آپارات ویدیو ویدئو corel" },
  blog: { label: "مقالات و بلاگ", icon: Newspaper, keywords: "پست انتشار محتوا" },
  pages: { label: "برگه‌ها", icon: FileText, keywords: "صفحات صفحه تماس درباره" },
  orders: { label: "سفارش‌ها و پرداخت", icon: ShoppingBag, keywords: "تایید کارت آرشیو" },
  customers: { label: "مشتریان", icon: Users, keywords: "کاربران CRM" },
  "custom-orders": { label: "طراحی اختصاصی", icon: PenTool, keywords: "درخواست سفارش" },
  accounting: { label: "حسابداری", icon: Calculator, keywords: "درآمد هزینه سود" },
  sms: { label: "پیامک بانکی", icon: MessageSquareCode, keywords: "پرداخت آزادسازی خودکار sms" },
  coupons: { label: "کدهای تخفیف", icon: CreditCard, keywords: "کوپن" },
  ads: { label: "کمپین‌های تبلیغاتی", icon: Megaphone, keywords: "تبلیغات بنر" },
  "ad-requests": { label: "درخواست‌های تبلیغات", icon: Mail, keywords: "همکاری" },
  modules: { label: "ابزارها و جایگاه تبلیغ", icon: PanelsTopLeft, keywords: "مرکز امکانات مدیریت بنر تبلیغات" },
  seo: { label: "سئو و موتورهای خرید", icon: Search, keywords: "ترب دیجی کالا گوگل سرچ کنسول SEO" },
  "visual-builder": { label: "صفحه‌ساز بصری", icon: PanelsTopLeft, keywords: "ویجت چیدمان" },
  appearance: { label: "قالب، هدر و فوتر", icon: Palette, keywords: "ظاهر رنگ لوگو" },
  settings: { label: "تنظیمات و داده‌ها", icon: Database, keywords: "پشتیبان دیتابیس سوپابیس قیمت اشتراک" },
};

export type AdminTab = keyof typeof sections;
export function isAdminTab(value: string | null): value is AdminTab {
  return value !== null && Object.prototype.hasOwnProperty.call(sections, value);
}

export const groups = [
  { label: "فروشگاه", icon: FolderOpen, ids: ["products", "navigation", "zahedancnc"] },
  { label: "فروش و مشتریان", icon: ShoppingBag, ids: ["orders", "customers", "custom-orders", "accounting", "sms"] },
  { label: "محتوا و آموزش", icon: BookOpen, ids: ["corel-courses", "blog", "pages"] },
  { label: "بازاریابی و سئو", icon: Megaphone, ids: ["seo", "coupons", "ads", "ad-requests", "modules"] },
  { label: "مدیریت سایت", icon: Settings, ids: ["visual-builder", "appearance", "settings"] },
] satisfies { label: string; icon: typeof FolderOpen; ids: AdminTab[] }[];

function normalize(value: string) {
  return value.toLowerCase().replace(/[يى]/g, "ی").replace(/ك/g, "ک").replace(/آ/g, "ا").replace(/[\s‌،]/g, "");
}

export default function AdminNavigation({ active, onSelect, counts }: {
  active: AdminTab;
  onSelect: (id: AdminTab) => void;
  counts: Partial<Record<AdminTab, number>>;
}) {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const activeGroup = groups.find(group => group.ids.some(id => id === active))?.label;
  const openGroup = expanded ?? activeGroup;
  const term = normalize(query);
  const results = Object.keys(sections).filter(isAdminTab).filter(id => {
    const { label, keywords } = sections[id];
    return normalize([label, keywords, id].join(" ")).includes(term);
  });
  function reset() {
    setExpanded(null);
    setQuery("");
    setMobileOpen(false);
  }
  useEffect(reset, [active]);
  function select(id: AdminTab) {
    reset();
    onSelect(id);
  }
  function entry(id: AdminTab) {
    const { label, icon: Icon } = sections[id];
    const count = counts[id];
    return <button key={id} type="button" onClick={() => select(id)}
      aria-current={id === active ? "page" : undefined}
      className={`flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 py-2 text-right text-[13px] ${active === id ? "bg-rose-300/15 font-bold text-rose-200 ring-1 ring-inset ring-rose-300/25" : "text-slate-200 hover:bg-white/10"}`}>
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="flex-1">{label}</span>
      {count !== undefined && <span aria-label={id === "orders" ? `${count} در انتظار بررسی` : undefined}
        className={`rounded-md px-1.5 py-0.5 text-[11px] tabular-nums ${id === "orders" && count ? "bg-amber-400/15 text-amber-200" : "bg-white/10"}`}>{count.toLocaleString("fa-IR")}</span>}
    </button>;
  }
  return (
    <nav aria-label="بخش‌های مدیریت" className="admin-nav rounded-2xl border p-3 shadow-lg lg:!max-h-[calc(100dvh-10rem)]"
      onKeyDown={event => {
        if (event.key !== "Escape") return;
        if (query) { setQuery(""); search.current?.focus(); }
        else if (mobileOpen) { reset(); menu.current?.focus(); }
      }}>
      <div className="admin-nav-heading flex items-center justify-between gap-2 px-2 py-2">
        <div className="flex min-w-0 items-center gap-3">
          <span className="admin-nav-mark !border-rose-300/20 !bg-rose-400/10 !text-rose-200"><PanelsTopLeft className="h-5 w-5" aria-hidden="true" /></span>
          <div className="min-w-0"><p className="text-xs font-bold text-rose-200">مرکز مدیریت</p>
            <p className="mt-1 truncate text-sm font-black text-white">{sections[active].label}</p></div>
        </div>
        <button type="button" ref={menu} className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-rose-200/30 bg-rose-300/10 px-3 text-sm font-bold text-rose-100 lg:hidden"
          aria-expanded={mobileOpen} aria-controls="admin-navigation-items" onClick={() => mobileOpen ? reset() : setMobileOpen(true)}>
          {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />} {mobileOpen ? "بستن" : "منو"}
        </button>
      </div>
      <div id="admin-navigation-items" className={mobileOpen ? "block" : "hidden lg:block"}>
        <div className="my-3 flex items-center gap-2 rounded-xl border border-white/15 bg-black/20 px-3 focus-within:border-rose-200">
          <Search className="h-4 w-4 shrink-0 text-slate-300" aria-hidden="true" />
          <input ref={search} aria-label="جستجوی بخش‌های مدیریت" value={query} onChange={event => setQuery(event.target.value)}
            onKeyDown={event => { if (event.key === "Enter" && term && results.length && !event.nativeEvent.isComposing) select(results[0]); }}
            placeholder="جست‌وجوی ابزارها" className="h-11 min-w-0 flex-1 bg-transparent text-sm text-white" />
          {query && <button type="button" aria-label="پاک کردن جستجو" className="p-2 text-white"
            onClick={() => { setQuery(""); search.current?.focus(); }}><X size={16}/></button>}
        </div>
        {term ? <div className="space-y-1">
          <p role="status" className="px-2 py-1 text-xs text-slate-300">{results.length ? `${results.length.toLocaleString("fa-IR")} نتیجه` : "بخشی پیدا نشد."}</p>
          {results.map(entry)}
        </div> : <div className="space-y-1">
          {entry("dashboard")}
          {groups.map(({ label, icon: Icon, ids }) => {
            const current = activeGroup === label;
            const open = openGroup === label;
            const panel = "admin-group-" + ids[0];
            return <div key={label}>
              <button type="button" aria-expanded={open} aria-controls={panel} onClick={() => setExpanded(open ? "" : label)}
                className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-right text-[13px] font-bold hover:bg-white/5 ${current ? "text-rose-200" : "text-slate-100"}`}>
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" /><span className="flex-1">{label}</span>
                <ChevronDown aria-hidden="true" className={`h-4 w-4 motion-safe:transition-transform ${open ? "rotate-180" : ""}`} />
              </button>
              <div id={panel} hidden={!open} className="mr-4 space-y-1 border-r border-white/10 pr-2">{open && ids.map(entry)}</div>
            </div>;
          })}
        </div>}
      </div>
    </nav>
  );
}

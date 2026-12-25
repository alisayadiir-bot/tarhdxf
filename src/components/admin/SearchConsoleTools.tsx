"use client";

import { useMemo, useState } from "react";
import { ExternalLink, FileSearch, Globe, Search } from "lucide-react";
import type { DxfProduct } from "@/types";
import { normalizeDigits } from "@/lib/smsParser";
import GoogleConsoleConnection from "@/components/admin/GoogleConsoleConnection";

const property = "https://tarhdxf.ir/";
const sitemap = property + "sitemap.xml";
function consoleUrl(page: "inspect" | "sitemaps", url?: string) {
  const params = new URLSearchParams({ resource_id: property });
  if (url && page === "inspect") params.set("id", url);
  return `https://search.google.com/search-console/${page}?${params.toString()}`;
}

export default function SearchConsoleTools({ products }: { products: DxfProduct[] }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  const [message, setMessage] = useState("");
  const matches = useMemo(() => {
    const q = normalizeDigits(query.trim()).toLowerCase();
    if (!q) return [];
    return products.filter((p) => [p.title, p.id, p.slug, p.category].some(
      (value) => normalizeDigits(value).toLowerCase().includes(q)
    )).slice(0, 12);
  }, [products, query]);
  const selectedProduct = products.find((p) => p.id === selected);
  const url = selectedProduct ? `${property}product/${encodeURIComponent(selectedProduct.slug)}/` : "";
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setMessage("نشانی محصول کپی شد."); }
    catch { setMessage("کپی نشد. نشانی نمایش‌داده‌شده را انتخاب کنید."); }
  };
  return <section className="space-y-4 rounded-2xl border border-cyan-400/25 bg-[#101924] p-5 lg:col-span-12" dir="rtl">
    <div className="flex items-center gap-3">
      <span className="rounded-xl bg-cyan-400/10 p-2 text-cyan-300"><FileSearch className="h-5 w-5" /></span>
      <div><h2 className="font-black text-white">مرکز گوگل سرچ کنسول</h2>
        <p className="mt-1 text-xs leading-6 text-gray-400">محصول را پیدا کنید و برای بررسی ایندکس در سرچ کنسول باز کنید.</p></div>
    </div>
    <div className="grid gap-4 md:grid-cols-2">
      <div className="space-y-3 rounded-xl border border-white/10 p-4">
        <label className="flex items-center gap-2 text-sm font-bold text-white"><Search className="h-4 w-4" /> انتخاب محصول</label>
        <input value={query} onChange={(e) => { setQuery(e.target.value); setSelected(""); setMessage(""); }}
          placeholder="نام یا کد محصول" className="w-full rounded-xl border border-white/15 bg-black/20 px-3 py-2 text-sm text-white" />
        {query.trim() && !selected && <div className="space-y-1">
          {matches.map((p) => <button key={p.id} type="button" onClick={() => { setSelected(p.id); setQuery(p.title); }}
            className="block w-full rounded-lg bg-white/5 px-3 py-2 text-right text-xs text-gray-200 hover:bg-white/10">{p.title} · {p.id}</button>)}
          {!matches.length && <p className="text-xs text-gray-400">محصولی پیدا نشد.</p>}
        </div>}
        {url && <div className="space-y-2">
          <p dir="ltr" className="break-all text-left text-xs text-gray-400">{url}</p>
          <div className="flex flex-wrap gap-2">
            <a href={consoleUrl("inspect", url)} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-3 py-2 text-xs font-bold text-black">
              بررسی در سرچ کنسول <ExternalLink className="h-3.5 w-3.5" /></a>
            <button type="button" onClick={() => void copy()} className="rounded-xl border border-white/15 px-3 py-2 text-xs text-gray-200">کپی نشانی</button>
          </div>
          {message && <p role="status" className="text-xs text-cyan-300">{message}</p>}
        </div>}
      </div>
      <div className="space-y-3 rounded-xl border border-white/10 p-4">
        <h3 className="flex items-center gap-2 text-sm font-bold text-white"><Globe className="h-4 w-4" /> نقشه سایت</h3>
        <p dir="ltr" className="break-all text-left text-xs text-gray-400">{sitemap}</p>
        <a href={consoleUrl("sitemaps")} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/40 px-3 py-2 text-xs font-bold text-cyan-300">
          باز کردن بخش نقشه سایت <ExternalLink className="h-3.5 w-3.5" /></a>
        <a href={sitemap} target="_blank" rel="noopener noreferrer" className="block text-xs text-gray-300 underline">مشاهده نقشه سایت</a>
      </div>
    </div>
    <GoogleConsoleConnection selectedUrl={url} />
    <p className="text-xs leading-6 text-gray-400">در سرچ کنسول، پس از بررسی صفحه از «Request indexing» استفاده کنید. ارسال نقشه سایت نیز از همان بخش گوگل انجام می‌شود. وضعیت ایندکس را گوگل تعیین می‌کند.</p>
  </section>;
}

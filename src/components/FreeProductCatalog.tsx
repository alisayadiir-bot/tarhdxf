"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import ProductArtwork from "./ProductArtwork";
import FreeDownload from "./FreeDownload";
import { Download } from "lucide-react";
import { usePublicCatalog } from "@/lib/usePublicCatalog";
import { isFreeProduct } from "@/lib/freeProducts";
import { createProductSearch } from "@/lib/productSearch";
import { formatToman, useStore } from "@/lib/store";
import { membershipDiscountPercent, useMembership } from "@/lib/membership";
import type { DxfProduct } from "@/types";

const PAGE_SIZE = 24;

export default function FreeProductCatalog({ initialProducts, total }: {
  initialProducts: DxfProduct[];
  total: number;
}) {
  const { catalog, complete, failed } = usePublicCatalog(initialProducts);
  const { paymentSettings } = useStore();
  const plan = useMembership(paymentSettings);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [format, setFormat] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const free = useMemo(() => catalog.filter(isFreeProduct), [catalog]);
  const categories = useMemo(() => [...new Set(free.map(p => p.category))].sort((a, b) => a.localeCompare(b, "fa")), [free]);
  const formats = useMemo(() => [...new Set(free.flatMap(p => p.formats))].sort(), [free]);
  const matches = useMemo(() => {
    const search = createProductSearch(query);
    return free.filter(p => (!category || p.category === category) && (!format || p.formats.includes(format)) && search(p));
  }, [free, category, format, query]);
  const count = complete ? free.length : total;
  const fieldClass = "min-w-0 rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm text-slate-800 focus-visible:outline-emerald-700";
  return <>
    <section className="rounded-3xl bg-gradient-to-l from-[#064e3b] via-[#047857] to-[#065f46] p-7 sm:p-10 text-white shadow-sm">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold">
        <Download className="h-3.5 w-3.5" /> مخصوص اعضای ثبت‌نام‌شده • عضویت رایگان
      </span>
      <h1 className="mt-3 text-2xl sm:text-3xl font-black leading-snug">
        {count.toLocaleString("fa-IR")} طرح رایگان برای برش لیزر و CNC
      </h1>
      <p className="mt-2 max-w-3xl text-xs sm:text-sm text-emerald-50/90 leading-7">
        پیش‌نمایش هر طرح را ببینید و پس از ثبت‌نام یا ورود با ایمیل، فایل را رایگان دانلود کنید.
        {plan && ` با اشتراک ${(plan.planDays ?? 30).toLocaleString("fa-IR")}روزه (${formatToman(plan.planPrice)})، طرح‌های مشمول را با ${membershipDiscountPercent(plan).toLocaleString("fa-IR")}٪ تخفیف بخرید.`}
      </p>
    </section>
    <section aria-label="جست‌وجو در طرح‌های رایگان" className="grid grid-cols-2 items-center gap-3 sm:grid-cols-[2fr_1fr_1fr]">
      <input type="search" aria-label="جست‌وجوی طرح رایگان" placeholder="نام یا کد طرح را بنویسید" value={query}
        className={fieldClass + " col-span-2 sm:col-span-1"} onChange={e => { setQuery(e.target.value); setLimit(PAGE_SIZE); }} />
      <select aria-label="دسته‌بندی" value={category} className={fieldClass} onChange={e => { setCategory(e.target.value); setLimit(PAGE_SIZE); }}>
        <option value="">همه دسته‌ها</option>
        {categories.map(value => <option key={value}>{value}</option>)}
      </select>
      <select aria-label="فرمت فایل" value={format} className={fieldClass} onChange={e => { setFormat(e.target.value); setLimit(PAGE_SIZE); }}>
        <option value="">همه فرمت‌ها</option>
        {formats.map(value => <option key={value}>{value}</option>)}
      </select>
      <div className="col-span-full flex items-center justify-between gap-2 text-sm text-slate-700">
        <span role="status">{!complete && total > free.length ? (failed ? "فهرست کامل بارگیری نشد. صفحه را تازه کنید." : "در حال دریافت فهرست کامل…") :
          matches.length ? `نمایش ${Math.min(limit, matches.length).toLocaleString("fa-IR")} از ${matches.length.toLocaleString("fa-IR")} طرح` :
          count ? "طرحی با این مشخصات پیدا نشد." : "فعلاً طرح رایگانی در دسترس نیست."}</span>
        {(query || category || format) && <button type="button" className="shrink-0 font-bold text-emerald-800 underline"
          onClick={() => { setQuery(""); setCategory(""); setFormat(""); setLimit(PAGE_SIZE); }}>پاک کردن فیلترها</button>}
      </div>
    </section>
    <section aria-label="طرح‌های رایگان" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {matches.slice(0, limit).map((product) => {
        return <article key={product.id} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-[#e0e0e2] bg-white p-4">
          <Link href={`/product/${product.slug}/`} prefetch={false} className="space-y-3 rounded-xl hover:text-emerald-800">
            <ProductArtwork product={product} />
            <h2 className="text-sm font-bold leading-6">{product.title}</h2>
          </Link>
          <p className="flex flex-wrap justify-between gap-2 text-xs text-[#62666d]"><span>{product.category}</span><bdi dir="ltr">{product.formats.join(" / ")}</bdi></p>
          <FreeDownload id={product.id} />
        </article>;
      })}
    </section>
    {matches.length > limit && <button type="button" onClick={() => setLimit(n => n + PAGE_SIZE)}
      className="mx-auto block min-h-11 rounded-xl border border-emerald-700 bg-white px-6 text-sm font-bold text-emerald-800 hover:bg-emerald-50">
      نمایش {Math.min(PAGE_SIZE, matches.length - limit).toLocaleString("fa-IR")} طرح بیشتر
    </button>}
  </>;
}

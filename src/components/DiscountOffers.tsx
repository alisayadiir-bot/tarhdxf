"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Flame } from "lucide-react";
import { formatToman, useStore } from "@/lib/store";
import type { DxfProduct } from "@/types";
import DxfSvgThumb from "@/components/DxfSvgThumb";

export function OfferCard({ product }: { product: DxfProduct }) {
  const percent = product.originalPrice ? Math.round((1 - product.price / product.originalPrice) * 100) : 0;
  return (
    <Link href={`/product/${product.slug}`} className="flex min-w-0 flex-col rounded-xl bg-white p-2.5 text-[var(--dk-text)] shadow-sm focus-visible:outline-2">
      <div className="aspect-[4/3] overflow-hidden rounded-lg bg-[var(--dk-bg)]">
        {product.previewImage ? <img src={product.previewImage} alt={product.title} loading="lazy" className="h-full w-full object-contain p-1" /> : <DxfSvgThumb pattern={product.pattern} />}
      </div>
      <h3 className="mt-2 line-clamp-2 min-h-10 text-xs font-bold leading-5">{product.title}</h3>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-1 border-t border-[var(--dk-border)] pt-2">
        <span className="rounded-full bg-[var(--dk-red)] px-2 py-0.5 text-[11px] font-bold text-white">{percent.toLocaleString("fa-IR")}٪</span>
        <span className="text-xs font-bold">{formatToman(product.price)}</span>
      </div>
    </Link>
  );
}

export function DiscountCarousel({ products, title, color }: { products: DxfProduct[]; title: string; color?: string }) {
  const [page, setPage] = useState(0);
  const [paused, setPaused] = useState(false);
  const [stopped, setStopped] = useState(false);
  const pages = Math.ceil(products.length / 4);
  useEffect(() => {
    if (pages < 2 || paused || stopped || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setPage(p => (p + 1) % pages), 6000);
    return () => window.clearInterval(timer);
  }, [pages, paused, stopped]);
  if (!products.length) return null;
  const current = page % pages;
  return (
    <section className="rounded-2xl p-4 text-white sm:p-5" style={{ background: `linear-gradient(to left, ${color || "var(--dk-red)"}, #be123c)` }}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false); }}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold"><Flame className="h-4 w-4" /> پیشنهاد شگفت‌انگیز</p>
          <h2 className="mt-1 text-lg font-extrabold">{title}</h2>
        </div>
        <Link href="/discounts/" className="rounded-xl bg-white px-3 py-2 text-xs font-bold text-[var(--dk-red-dark)]">مشاهده همه تخفیف‌ها</Link>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {Array.from({ length: Math.min(4, products.length) }, (_, i) => products[(current * 4 + i) % products.length]).map(p => <OfferCard key={p.id} product={p} />)}
      </div>
      {pages > 1 && <div className="mt-3 flex items-center justify-center gap-3">
        <button type="button" aria-label="اسلاید قبلی" onClick={() => setPage((current + pages - 1) % pages)} className="rounded-lg bg-white/20 p-2"><ChevronRight className="h-4 w-4" /></button>
        <span className="text-xs">{(current + 1).toLocaleString("fa-IR")} از {pages.toLocaleString("fa-IR")}</span>
        <button type="button" aria-label="اسلاید بعدی" onClick={() => setPage((current + 1) % pages)} className="rounded-lg bg-white/20 p-2"><ChevronLeft className="h-4 w-4" /></button>
        <button type="button" onClick={() => setStopped(v => !v)} className="rounded-lg bg-white/20 px-2 py-2 text-xs">{stopped ? "پخش" : "توقف"}</button>
      </div>}
    </section>
  );
}

export function DiscountCatalog() {
  const { products } = useStore();
  const offers = products.filter(p => p.originalPrice && p.originalPrice > p.price);
  return <div className="mx-auto max-w-7xl space-y-5 px-4 py-8">
    <h1 className="text-2xl font-extrabold">همه طرح‌های تخفیف‌دار</h1>
    <p className="text-sm text-[var(--dk-muted)]">{offers.length.toLocaleString("fa-IR")} طرح دارای تخفیف</p>
    {offers.length ? <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
      {offers.map(p => <OfferCard key={p.id} product={p} />)}
    </div> : <p>در حال حاضر طرح تخفیف‌داری موجود نیست.</p>}
  </div>;
}

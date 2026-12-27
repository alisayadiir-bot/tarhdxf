"use client";

import ProductArtwork from "./ProductArtwork";
import FreeDownload from "./FreeDownload";
import { Download } from "lucide-react";
import { useStore } from "@/lib/store";
import { isFreeProduct } from "@/lib/freeProducts";

export default function FreeProductCatalog() {
  const { products } = useStore();
  const free = products.filter(isFreeProduct);
  return <>
    <section className="rounded-3xl bg-gradient-to-l from-[#064e3b] via-[#047857] to-[#065f46] p-7 sm:p-10 text-white shadow-sm">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold">
        <Download className="h-3.5 w-3.5" /> دانلود آنی • بدون نیاز به ثبت‌نام
      </span>
      <h1 className="mt-3 text-2xl sm:text-3xl font-black leading-snug">
        {free.length.toLocaleString("fa-IR")} طرح رایگان از کاتالوگ Tarhdxf
      </h1>
      <p className="mt-2 max-w-3xl text-xs sm:text-sm text-emerald-50/90 leading-7">
        پیش‌نمایش هر طرح را ببینید و فایل آن را دانلود کنید. فرمت فایل کنار هر طرح درج شده است.
      </p>
    </section>
    <section aria-label="طرح‌های رایگان" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {free.map((product) => {
        return <article key={product.id} className="flex flex-col gap-3 rounded-2xl border border-[#e0e0e2] bg-white p-4">
          <div className="rounded-xl"><ProductArtwork product={product} /></div>
          <h2 className="font-bold text-[#0c0c0c]">{product.title}</h2>
          <p className="text-xs text-[#62666d]">{product.formats.join(" و ")}</p>
          <FreeDownload id={product.id} />
        </article>;
      })}
    </section>
  </>;
}

"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { useStore } from "@/lib/store";
import { getSupabaseConfig } from "@/lib/db";
import { isFreeProduct, LEGACY_FREE_FILES } from "@/lib/freeProducts";

export default function FreeProductCatalog() {
  const { products, paymentSettings } = useStore();
  const free = products.filter(isFreeProduct);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function download(id: string) {
    const cfg = getSupabaseConfig(paymentSettings);
    if (!cfg) { setError("اتصال دانلود برقرار نیست. دوباره تلاش کنید."); return; }
    setBusy(id);
    setError("");
    try {
      const response = await fetch(`${cfg.url}/functions/v1/download-free-dxf`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: cfg.anonKey },
        body: JSON.stringify({ productId: id }),
      });
      const result = await response.json();
      if (!response.ok || !result.signedUrl) throw new Error();
      window.location.assign(result.signedUrl);
    } catch {
      setError("دانلود آماده نشد. لطفاً بعداً دوباره تلاش کنید.");
    } finally { setBusy(""); }
  }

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
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    <section aria-label="طرح‌های رایگان" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {free.map((product) => {
        const legacy = LEGACY_FREE_FILES[product.id];
        return <article key={product.id} className="flex flex-col gap-3 rounded-2xl border border-[#e0e0e2] bg-white p-4">
          {product.previewImage && <img src={product.previewImage} alt={product.title} width={400} height={300} loading="lazy" className="aspect-[4/3] w-full rounded-xl bg-[#f5f5f7] object-contain" />}
          <h2 className="font-bold text-[#0c0c0c]">{product.title}</h2>
          <p className="text-xs text-[#62666d]">{product.formats.join(" و ")}</p>
          {legacy ? <a href={`/free-files/${legacy}.zip`} download className="mt-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-3 text-sm font-bold text-white"><Download className="h-4 w-4" /> دانلود رایگان</a>
            : <button type="button" disabled={Boolean(busy)} onClick={() => void download(product.id)} className="mt-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-3 text-sm font-bold text-white disabled:opacity-60"><Download className="h-4 w-4" /> {busy === product.id ? "آماده‌سازی…" : "دانلود رایگان"}</button>}
        </article>;
      })}
    </section>
  </>;
}

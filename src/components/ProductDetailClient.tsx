"use client";

import React, { useState } from "react";
import Link from "next/link";
import { DxfProduct } from "@/types";
import { formatToman, useStore } from "@/lib/store";
import DxfSvgThumb from "@/components/DxfSvgThumb";
import {
  CheckCircle2,
  Cpu,
  Download,
  Layers,
  Ruler,
  ShoppingCart,
  Star,
  Check,
  ArrowRight,
} from "lucide-react";

interface Props {
  product: DxfProduct;
  related: DxfProduct[];
}

export default function ProductDetailClient({ product, related }: Props) {
  const { products, addToCart, setIsCartOpen } = useStore();
  const [license, setLicense] = useState<"personal" | "commercial">("personal");
  const [added, setAdded] = useState(false);

  const liveProduct =
    products.find((p) => p.id === product.id || p.slug === product.slug) ??
    product;
  const liveRelated = related.map(
    (item) => products.find((p) => p.id === item.id) ?? item
  );

  const finalPrice = Math.round(
    liveProduct.price * (license === "commercial" ? 1.8 : 1)
  );

  const handleAdd = () => {
    addToCart(liveProduct, license);
    setAdded(true);
    setIsCartOpen(true);
    setTimeout(() => setAdded(false), 1800);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <nav className="flex items-center gap-2 text-xs text-[#62666d]">
        <Link href="/" className="hover:text-[#ef394e]">
          فروشگاه tarhdxf
        </Link>
        <span>/</span>
        <Link
          href={`/?cat=${encodeURIComponent(liveProduct.category)}#catalog`}
          className="hover:text-[#ef394e]"
        >
          {liveProduct.category}
        </Link>
        <span>/</span>
        <span className="text-[#0c0c0c] font-semibold line-clamp-1">
          {liveProduct.title}
        </span>
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 rounded-3xl border border-[#e0e0e2] bg-white p-5 sm:p-8 shadow-sm">
        {/* Image / Preview */}
        <div className="lg:col-span-6 space-y-3">
          <div className="overflow-hidden rounded-2xl bg-[#f5f5f7] aspect-[4/3] border border-[#e0e0e2]">
            {liveProduct.previewImage ? (
              <img
                src={liveProduct.previewImage}
                alt={`پیش‌نمایش فایل DXF ${liveProduct.title}`}
                className="h-full w-full object-contain bg-white p-2"
              />
            ) : (
              <DxfSvgThumb pattern={liveProduct.pattern} />
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {liveProduct.formats.map((f) => (
              <span
                key={f}
                className="font-[family-name:var(--font-mono)] rounded-lg border border-[#e0e0e2] bg-[#f5f5f7] px-3 py-1 text-xs font-bold text-[#424750]"
              >
                {f}
              </span>
            ))}
          </div>
        </div>

        {/* Details & Buy */}
        <div className="lg:col-span-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-[#ef394e]/10 px-3 py-1 font-bold text-[#ef394e]">
                {liveProduct.category}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 font-bold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                خطوط بسته Cut-Ready
              </span>
              <span className="inline-flex items-center gap-1 font-bold text-[#424750] mr-auto">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {liveProduct.rating.toLocaleString("fa-IR")} ({liveProduct.downloads.toLocaleString("fa-IR")} دانلود)
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-[#0c0c0c] leading-snug">
              {liveProduct.title}
            </h1>

            <p className="text-xs sm:text-sm text-[#424750] leading-7">
              {liveProduct.description}
            </p>

            {/* Specs Grid */}
            <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#f5f5f7] p-4 text-xs">
              <div className="flex items-center gap-2">
                <Ruler className="h-4 w-4 text-[#ef394e]" />
                <div>
                  <span className="block text-[10px] text-[#81858b]">ابعاد استاندارد</span>
                  <strong dir="ltr" className="font-[family-name:var(--font-mono)] text-[#0c0c0c]">
                    {liveProduct.dimensions}
                  </strong>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#ef394e]" />
                <div>
                  <span className="block text-[10px] text-[#81858b]">ضخامت پیشنهادی</span>
                  <strong className="text-[#0c0c0c]">{liveProduct.recommendedThickness}</strong>
                </div>
              </div>
              <div className="col-span-2 flex items-center gap-2">
                <Cpu className="h-4 w-4 text-[#ef394e]" />
                <div>
                  <span className="block text-[10px] text-[#81858b]">دستگاه‌های سازگار</span>
                  <strong className="text-[#0c0c0c]">{liveProduct.machines.join(" • ")}</strong>
                </div>
              </div>
            </div>

            {/* License selector */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-[#0c0c0c]">انتخاب نوع لایسنس:</span>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setLicense("personal")}
                  className={`rounded-xl border p-3 text-right transition cursor-pointer ${
                    license === "personal"
                      ? "border-[#ef394e] bg-[#ef394e]/5"
                      : "border-[#e0e0e2] hover:border-[#ef394e]/40"
                  }`}
                >
                  <p className="text-xs font-bold text-[#0c0c0c]">لایسنس شخصی / تک‌کارگاه</p>
                  <p className="text-[10px] text-[#62666d] mt-0.5">استفاده در یک کارگاه (فایل دانلودی آماده برش)</p>
                </button>
                <button
                  type="button"
                  onClick={() => setLicense("commercial")}
                  className={`rounded-xl border p-3 text-right transition cursor-pointer ${
                    license === "commercial"
                      ? "border-[#ef394e] bg-[#ef394e]/5"
                      : "border-[#e0e0e2] hover:border-[#ef394e]/40"
                  }`}
                >
                  <p className="text-xs font-bold text-[#0c0c0c]">لایسنس تجاری و تولید انبوه (۱.۸×)</p>
                  <p className="text-[10px] text-[#62666d] mt-0.5">مجوز تولید انبوه و فروش محصول نهایی</p>
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#f0f0f1] pt-4">
            <div>
              {liveProduct.originalPrice && license === "personal" && (
                <span className="block text-xs text-[#a1a3a8] line-through tabular-nums">
                  {formatToman(liveProduct.originalPrice)}
                </span>
              )}
              <span className="text-2xl font-black text-[#0c0c0c] tabular-nums">
                {formatToman(finalPrice)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              className="inline-flex items-center gap-2 rounded-xl bg-[#ef394e] px-6 py-3 text-sm font-extrabold text-white hover:bg-[#d91e36] transition cursor-pointer"
            >
              {added ? (
                <>
                  <Check className="h-4 w-4" />
                  به سبد اضافه شد
                </>
              ) : (
                <>
                  <ShoppingCart className="h-4 w-4" />
                  خرید و دانلود آنی DXF
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#0c0c0c]">طرح‌های مشابه در این دسته‌بندی</h2>
            <Link href="/#catalog" className="inline-flex items-center gap-1 text-xs font-bold text-[#ef394e]">
              <ArrowRight className="h-3.5 w-3.5" />
              همه طرح‌ها
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {liveRelated.map((item) => (
              <Link
                key={item.id}
                href={`/product/${item.slug}`}
                className="rounded-2xl border border-[#e0e0e2] bg-white p-4 hover:shadow-md transition space-y-2"
              >
                <div className="aspect-[4/3] rounded-xl bg-[#f5f5f7] overflow-hidden">
                  {item.previewImage ? (
                    <img src={item.previewImage} alt={item.title} className="h-full w-full object-cover" />
                  ) : (
                    <DxfSvgThumb pattern={item.pattern} />
                  )}
                </div>
                <p className="text-xs font-bold text-[#0c0c0c] line-clamp-1">{item.title}</p>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-black text-[#ef394e]">{formatToman(item.price)}</span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#62666d]">
                    <Download className="h-3 w-3" />
                    {item.downloads.toLocaleString("fa-IR")}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

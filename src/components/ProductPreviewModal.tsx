"use client";

import { useMembership, memberPrice } from "@/lib/membership";
import { isFreeProduct, productDescription } from "@/lib/freeProducts";
import FreeDownload from "./FreeDownload";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { DxfProduct } from "@/types";
import { formatToman, useStore } from "@/lib/store";
import ProductArtwork from "./ProductArtwork";
import {
  X,
  ShoppingCart,
  CheckCircle2,
  Ruler,
  Layers,
  Cpu,
  Download,
} from "lucide-react";

interface Props {
  product: DxfProduct | null;
  onClose: () => void;
}

export default function ProductPreviewModal({ product: selected, onClose }: Props) {
  const { addToCart, paymentSettings, products, catalogLoaded } = useStore();
  const product = selected && catalogLoaded ? products.find(p => p.id === selected.id) ?? selected : selected;
  const plan = useMembership(paymentSettings);
  const [license, setLicense] = useState<"personal" | "commercial">("personal");

  useEffect(() => {
    if (!product) return;
    setLicense("personal");

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [product, onClose]);

  if (!product) return null;

  const subscriptionPrice = memberPrice(product, plan);
  const finalPrice = Math.round(
    product.price * (license === "commercial" ? 1.8 : 1)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`پیش‌نمایش ${product.title}`}
        className="relative w-full max-w-4xl rounded-3xl border border-[#e0e0e2] bg-white p-4 sm:p-7 shadow-2xl max-h-[92vh] overflow-y-auto text-[#0c0c0c]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#f0f0f1] pb-3">
          <div className="flex items-center gap-2">
            {product.catalogName && (
              <span className="rounded-full bg-[#ef394e]/10 px-3 py-1 text-xs font-bold text-[#ef394e]">
                کاتالوگ: {product.catalogName}
              </span>
            )}
            <span className="rounded-full bg-[#f5f5f7] px-3 py-1 text-xs font-medium text-[#62666d]">
              {product.category}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="rounded-xl border border-[#e0e0e2] bg-[#f5f5f7] p-2 text-[#424750] hover:bg-[#e0e0e2] transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 items-start">
          {/* Real JPEG Preview */}
          <div className="relative overflow-hidden rounded-2xl border border-[#e0e0e2] bg-[#f9f9fa] aspect-square w-full max-w-md mx-auto flex items-center justify-center">
            <ProductArtwork product={product} />
          </div>

          {/* Specs & Purchase */}
          <div className="space-y-4">
            <div className="space-y-2">
              {product.cutReady && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  خطوط بسته و آماده برش (Cut-Ready)
                </span>
              )}
              <h2 className="text-xl sm:text-2xl font-black text-[#0c0c0c]">
                {product.title}
              </h2>
              <p className="text-sm leading-7 text-[#62666d]">
                {productDescription(product)}
              </p>
            </div>

            {/* Technical Grid */}
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl border border-[#e0e0e2] bg-[#f9f9fa] p-3 space-y-1">
                <span className="flex items-center gap-1.5 text-[#62666d]">
                  <Ruler className="h-3.5 w-3.5 text-[#ef394e]" />
                  ابعاد استاندارد
                </span>
                <p
                  dir="ltr"
                  className="font-[family-name:var(--font-mono)] font-bold text-[#0c0c0c] text-right tabular-nums"
                >
                  {product.dimensions}
                </p>
              </div>
              <div className="rounded-xl border border-[#e0e0e2] bg-[#f9f9fa] p-3 space-y-1">
                <span className="flex items-center gap-1.5 text-[#62666d]">
                  <Layers className="h-3.5 w-3.5 text-[#ef394e]" />
                  ضخامت پیشنهادی
                </span>
                <p className="font-bold text-[#0c0c0c]">
                  {product.recommendedThickness}
                </p>
              </div>
              <div className="rounded-xl border border-[#e0e0e2] bg-[#f9f9fa] p-3 space-y-1">
                <span className="flex items-center gap-1.5 text-[#62666d]">
                  <Cpu className="h-3.5 w-3.5 text-[#ef394e]" />
                  دستگاه‌های سازگار
                </span>
                <p className="font-bold text-[#0c0c0c]">
                  {product.machines.join("، ")}
                </p>
              </div>
              <div className="rounded-xl border border-[#e0e0e2] bg-[#f9f9fa] p-3 space-y-1">
                <span className="flex items-center gap-1.5 text-[#62666d]">
                  <Download className="h-3.5 w-3.5 text-emerald-600" />
                  فرمت‌های پکیج
                </span>
                <p className="font-[family-name:var(--font-mono)] font-bold text-[#0c0c0c]">
                  {product.formats.join(" • ")}
                </p>
              </div>
            </div>

            {!isFreeProduct(product) && (

              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setLicense("personal")}
                  className={`rounded-xl border p-2.5 text-right transition cursor-pointer ${
                    license === "personal"
                      ? "border-[#ef394e] bg-[#ef394e]/5 text-[#0c0c0c]"
                      : "border-[#e0e0e2] bg-white text-[#62666d]"
                  }`}
                >
                  <div className="font-bold">لایسنس شخصی / تک‌کارگاه</div>
                  <div className="text-[11px] text-[#81858b]">استفاده در یک کارگاه (فایل دانلودی آماده برش)</div>
                </button>
                <button
                  type="button"
                  onClick={() => setLicense("commercial")}
                  className={`rounded-xl border p-2.5 text-right transition cursor-pointer ${
                    license === "commercial"
                      ? "border-[#ef394e] bg-[#ef394e]/5 text-[#0c0c0c]"
                      : "border-[#e0e0e2] bg-white text-[#62666d]"
                  }`}
                >
                  <div className="font-bold">لایسنس تجاری و تولید انبوه (۱.۸×)</div>
                  <div className="text-[11px] text-[#81858b]">مجوز تولید انبوه و فروش محصول نهایی</div>
                </button>
              </div>
            )}

            {/* Price & CTA */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#f0f0f1] pt-4">
              {isFreeProduct(product) ? <FreeDownload id={product.id} /> : (
              <div>
                {product.originalPrice && license === "personal" && (
                  <span className="block text-xs text-[#a1a3a8] line-through tabular-nums">
                    {formatToman(product.originalPrice)}
                  </span>
                )}
                <span className="text-2xl font-black text-[#0c0c0c] tabular-nums">
                  {formatToman(finalPrice)}
                </span>
                {license === "personal" && subscriptionPrice !== product.price && (
                  <span className="block text-sm font-bold text-emerald-700 tabular-nums">
                    قیمت فعلی {formatToman(subscriptionPrice)}
                  </span>
                )}
              </div>

              )}
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/product/${product.slug}`}
                  onClick={onClose}
                  className="rounded-xl border border-[#e0e0e2] bg-[#f5f5f7] px-4 py-3 text-xs font-bold text-[#0c0c0c] hover:bg-[#e0e0e2] transition"
                >
                  صفحه کامل محصول
                </Link>
                {!isFreeProduct(product) && <button
                  type="button"
                  onClick={() => {
                    addToCart(product, license);
                    onClose();
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#ef394e] px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-[#d91e36] transition cursor-pointer"
                >
                  <ShoppingCart className="h-4 w-4" />
                  افزودن به سبد خرید
                </button>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

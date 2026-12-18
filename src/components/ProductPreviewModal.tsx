"use client";

import React, { useEffect, useState } from "react";
import { DxfProduct } from "@/types";
import { formatToman, useStore } from "@/lib/store";
import Dxf3DViewer from "./Dxf3DViewer";
import {
  X,
  ShoppingBag,
  CheckCircle2,
  Ruler,
  Layers,
  Cpu,
  Download,
  Image as ImageIcon,
  Box,
} from "lucide-react";

interface Props {
  product: DxfProduct | null;
  onClose: () => void;
}

export default function ProductPreviewModal({ product, onClose }: Props) {
  const { addToCart } = useStore();
  const [viewMode, setViewMode] = useState<"image" | "3d">("image");
  const [license, setLicense] = useState<"personal" | "commercial">("personal");

  useEffect(() => {
    if (!product) return;
    setViewMode(product.previewImage ? "image" : "3d");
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

  const finalPrice = Math.round(
    product.price * (license === "commercial" ? 1.8 : 1)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl rounded-3xl border border-white/15 bg-[#0b0e15] p-4 sm:p-7 shadow-2xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Bar */}
        <div className="mb-4 flex items-center justify-between gap-3">
          {product.previewImage ? (
            <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.04] p-1 text-xs">
              <button
                type="button"
                onClick={() => setViewMode("image")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition cursor-pointer ${
                  viewMode === "image"
                    ? "bg-amber-500 text-black"
                    : "text-gray-300 hover:text-white"
                }`}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                پیش‌نمایش واقعی
              </button>
              <button
                type="button"
                onClick={() => setViewMode("3d")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition cursor-pointer ${
                  viewMode === "3d"
                    ? "bg-cyan-400 text-black"
                    : "text-gray-300 hover:text-white"
                }`}
              >
                <Box className="h-3.5 w-3.5" />
                نمای سه‌بعدی (۳D)
              </button>
            </div>
          ) : (
            <span className="text-xs text-cyan-300 font-semibold">
              پیش‌نمایش سه‌بعدی تعاملی
            </span>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پیش‌نمایش"
            className="rounded-xl border border-white/10 bg-white/5 p-2 text-gray-400 hover:bg-white/10 hover:text-white transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 items-start">
          {/* Preview Column (Real JPEG or 3D Interactive Viewer) */}
          {viewMode === "image" && product.previewImage ? (
            <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#07090e] h-[300px] sm:h-[360px] flex items-center justify-center">
              <img
                src={product.previewImage}
                alt={`پیش‌نمایش طرح ${product.title}`}
                className="h-full w-full object-contain p-2"
              />
              {product.catalogName && (
                <span className="absolute bottom-3 right-3 rounded-full border border-white/15 bg-black/70 px-3 py-1 text-[11px] text-amber-300 backdrop-blur-md">
                  کاتالوگ: {product.catalogName}
                </span>
              )}
            </div>
          ) : (
            <Dxf3DViewer
              pattern={product.pattern}
              initialMaterial={product.defaultMaterial}
              heightClass="h-[300px] sm:h-[360px]"
            />
          )}

          {/* Specs & Purchase */}
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-0.5 text-xs text-amber-300">
                  {product.category}
                </span>
                {product.cutReady && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    خطوط بسته (Cut-Ready)
                  </span>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                {product.title}
              </h2>
              <p className="text-sm leading-7 text-gray-400">
                {product.description}
              </p>
            </div>

            {/* Technical Grid */}
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 space-y-1">
                <span className="flex items-center gap-1.5 text-gray-400">
                  <Ruler className="h-3.5 w-3.5 text-cyan-400" />
                  ابعاد استاندارد
                </span>
                <p
                  dir="ltr"
                  className="font-[family-name:var(--font-mono)] font-semibold text-white text-right tabular-nums"
                >
                  {product.dimensions}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 space-y-1">
                <span className="flex items-center gap-1.5 text-gray-400">
                  <Layers className="h-3.5 w-3.5 text-amber-400" />
                  ضخامت پیشنهادی
                </span>
                <p className="font-semibold text-white">
                  {product.recommendedThickness}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 space-y-1">
                <span className="flex items-center gap-1.5 text-gray-400">
                  <Cpu className="h-3.5 w-3.5 text-cyan-400" />
                  دستگاه‌های سازگار
                </span>
                <p className="font-semibold text-white">
                  {product.machines.join("، ")}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 space-y-1">
                <span className="flex items-center gap-1.5 text-gray-400">
                  <Download className="h-3.5 w-3.5 text-emerald-400" />
                  فرمت‌های پکیج
                </span>
                <p className="font-[family-name:var(--font-mono)] font-semibold text-cyan-300">
                  {product.formats.join(" • ")}
                </p>
              </div>
            </div>

            {/* License Selector */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setLicense("personal")}
                className={`rounded-xl border p-2.5 text-right transition cursor-pointer ${
                  license === "personal"
                    ? "border-amber-500/60 bg-amber-500/10 text-white"
                    : "border-white/10 bg-white/[0.02] text-gray-400 hover:text-white"
                }`}
              >
                <div className="font-bold">لایسنس شخصی</div>
                <div className="text-[11px] text-gray-400">استفاده تک‌پروژه</div>
              </button>
              <button
                type="button"
                onClick={() => setLicense("commercial")}
                className={`rounded-xl border p-2.5 text-right transition cursor-pointer ${
                  license === "commercial"
                    ? "border-amber-500/60 bg-amber-500/10 text-white"
                    : "border-white/10 bg-white/[0.02] text-gray-400 hover:text-white"
                }`}
              >
                <div className="font-bold">تجاری کارگاهی (۱.۸x)</div>
                <div className="text-[11px] text-gray-400">تولید انبوه + اصلاح سایز</div>
              </button>
            </div>

            {/* Price & CTA */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
              <div>
                {product.originalPrice && license === "personal" && (
                  <span className="block text-xs text-gray-500 line-through tabular-nums">
                    {formatToman(product.originalPrice)}
                  </span>
                )}
                <span className="text-2xl font-black text-amber-400 tabular-nums">
                  {formatToman(finalPrice)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  addToCart(product, license);
                  onClose();
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-3 text-sm font-bold text-black shadow-lg shadow-amber-500/25 hover:brightness-110 transition cursor-pointer"
              >
                <ShoppingBag className="h-4 w-4" />
                افزودن به سبد خرید
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

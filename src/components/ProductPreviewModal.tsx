"use client";

import React from "react";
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
} from "lucide-react";

interface Props {
  product: DxfProduct | null;
  onClose: () => void;
}

export default function ProductPreviewModal({ product, onClose }: Props) {
  const { addToCart } = useStore();
  if (!product) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl rounded-3xl border border-white/15 bg-[#0b0e15] p-5 sm:p-7 shadow-2xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute left-4 top-4 z-20 rounded-xl border border-white/10 bg-white/5 p-2 text-gray-400 hover:bg-white/10 hover:text-white transition"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 items-start">
          {/* 3D Interactive Viewer */}
          <Dxf3DViewer
            pattern={product.pattern}
            initialMaterial={product.defaultMaterial}
            heightClass="h-[340px]"
          />

          {/* Specs & Purchase */}
          <div className="space-y-5 pt-1">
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
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 space-y-1">
                <span className="flex items-center gap-1.5 text-gray-400">
                  <Ruler className="h-3.5 w-3.5 text-cyan-400" />
                  ابعاد استاندارد
                </span>
                <p
                  dir="ltr"
                  className="font-[family-name:var(--font-mono)] font-semibold text-white text-right"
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
                  <Cpu className="h-3.5 w-3.5 text-purple-400" />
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

            {/* Price & CTA */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
              <div>
                {product.originalPrice && (
                  <span className="block text-xs text-gray-500 line-through">
                    {formatToman(product.originalPrice)}
                  </span>
                )}
                <span className="text-2xl font-black text-amber-400">
                  {formatToman(product.price)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  addToCart(product, "personal");
                  onClose();
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-3 text-sm font-bold text-black shadow-[0_0_25px_rgba(245,158,11,0.35)] hover:brightness-110 transition cursor-pointer"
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

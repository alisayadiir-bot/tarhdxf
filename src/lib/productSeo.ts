import type { DxfProduct } from "@/types";

export function productSeoMetadata(product: DxfProduct) {
  const title = product.title.trim();
  const formats = [...new Set(product.formats)].join(" و ");
  const dimensions = (product.dimensions || "").trim().replace(/^ابعاد\s*/, "");
  const description = (product.seoDescription || product.description || "").trim();
  const base = description.length >= 65
    ? description
    : `${title} از دستهٔ ${product.category}. پیش‌نمایش و مشخصات فایل ${formats || "برداری"} را پیش از خرید بررسی کنید.`;
  const extra = /[0-9۰-۹٠-٩]/.test(dimensions) && !base.includes(dimensions) && !product.seoDescription?.trim()
    ? ` ابعاد ${dimensions}.` : "";
  const customTitle = product.seoTitle?.trim();
  return {
    title: customTitle && customTitle.length >= 20 && /[\u0600-\u06ff]/.test(customTitle)
      ? customTitle : `${title} | دانلود فایل آماده ${formats || "برداری"}`,
    description: base.replace(/ابعاد\s+ابعاد\s*/g, "ابعاد ") + extra,
  };
}

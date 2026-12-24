import type { DxfProduct } from "@/types";

export function productImageAlt(product: DxfProduct, template?: string): string {
  const fallback = "{title} - فایل آماده DXF {category} مناسب {machines}";
  const values: Record<string, string> = {
    title: product.title,
    category: product.category,
    machines: product.machines.join(" و "),
    dimensions: product.dimensions || "",
    id: product.id,
  };
  return (template?.trim() || fallback).replace(/\{(title|category|machines|dimensions|id)\}/g,
    (_, key: string) => values[key] || "").trim();
}

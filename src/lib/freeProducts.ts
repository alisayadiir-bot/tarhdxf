import type { DxfProduct } from "@/types";

// The four samples already published before the admin toggle was introduced.
export const LEGACY_FREE_FILES: Record<string, string> = {
  "laser-ghab-001": "ghab-ayeneh-001",
  "laser-gol-001": "gol-001",
  "laser-panel-001": "panel-001",
  "laser-panel-002": "panel-002",
};

export function isFreeProduct(product: Pick<DxfProduct, "id" | "isFree">) {
  return product.isFree ?? Object.prototype.hasOwnProperty.call(LEGACY_FREE_FILES, product.id);
}

export function productDescription(product: DxfProduct) {
  if (!isFreeProduct(product)) return product.description;
  return product.description
    .replaceAll("بستهٔ خرید", "بستهٔ دانلود")
    .replace(/(?:پس|بعد) از (?:پرداخت|خرید)(?: موفق)?/g, "با انتخاب دانلود رایگان");
}

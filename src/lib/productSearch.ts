import { normalizeDigits } from "@/lib/smsParser";
import type { DxfProduct } from "@/types";

function normalize(value: string) {
  return normalizeDigits(value)
    .toLowerCase()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\s\u200c]+/g, " ")
    .trim();
}

export function createProductSearch(query: string) {
  const terms = normalize(query).split(" ").filter(Boolean);
  return (product: DxfProduct) => {
    if (!terms.length) return true;
    const sku = "sku" in product && typeof product.sku === "string" ? product.sku : "";
    const searchable = normalize([
      product.id, sku, product.slug, product.title, product.description,
      product.category, product.catalogName, ...product.formats, ...product.machines, ...(product.tags ?? []),
    ].join(" "));
    return terms.every((term) => searchable.includes(term));
  };
}

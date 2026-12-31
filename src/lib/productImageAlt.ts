import type { DxfProduct } from "@/types";

const legacyTemplate = "{title} - فایل آماده DXF {category} مناسب {machines}";
export const DEFAULT_IMAGE_ALT = "{title} - {formats}";

export function imageAltTemplate(template?: string) {
  const saved = template?.trim();
  return !saved || saved === legacyTemplate ? DEFAULT_IMAGE_ALT : saved;
}

type Artwork = Pick<DxfProduct, "id" | "title" | "formats"> &
  Partial<Pick<DxfProduct, "category" | "machines" | "dimensions">>;

export function productImageAlt(product: Artwork, template?: string): string {
  const pattern = imageAltTemplate(template);
  const formats = [...new Set((product.formats || []).map(f => f.trim().replace(/^\./, "").toUpperCase()).filter(Boolean))];
  if (pattern === DEFAULT_IMAGE_ALT) {
    // Product codes like DXF-8001 do not describe the supplied file type.
    const mentioned = new Set(product.title.replace(/\b[A-Z]+-\d+\b/gi, "").toUpperCase().match(/[A-Z0-9]+/g));
    const missing = formats.filter(f => !mentioned.has(f));
    return [product.title, missing.join("، ")].filter(Boolean).join(" - ");
  }
  const values: Record<string, string> = {
    title: product.title,
    formats: formats.join("، "),
    category: product.category || "",
    machines: (product.machines || []).join(" و "),
    dimensions: product.dimensions || "",
    id: product.id,
  };
  return pattern.replace(/\{(title|formats|category|machines|dimensions|id)\}/g,
    (_, key: string) => values[key] || "").replace(/\s+/g, " ").trim() || product.title;
}

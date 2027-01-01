import type { DxfProduct } from "@/types";
import { DEFAULT_PAYMENT_SETTINGS, INITIAL_PRODUCTS } from "./mockData";

export const PUBLISHED_PRODUCT_IDS = new Set([
  "laser-ghab-001",
  "laser-panel-001",
  "laser-gol-001",
  "laser-gol-002",
  "laser-panel-002",
  "dxf-art-009",
  "dxf-art-art003",
  "dxf-m-2423",
  "dxf-m-2428",
  "dxf-m-2435",
  "dxf-mot-011",
  "dxf-mot-04",
  "dxf-new-2442",
]);

const curatedProducts = INITIAL_PRODUCTS.filter((product) =>
  PUBLISHED_PRODUCT_IDS.has(product.id)
);

function publicProduct(product: DxfProduct): DxfProduct {
  // This legacy listing has a placeholder title in the database. The curated
  // catalog identifies the same product by its stable ID and slug.
  if (product.id === "laser-panel-001" && product.title.trim() === "طرح cnc پنل") {
    const curated = curatedProducts.find((item) => item.id === product.id);
    if (curated) product = { ...product, title: curated.title, description: curated.description, seoDescription: curated.seoDescription };
  }
  const { id, title, slug, category, price, originalPrice, dimensions,
    recommendedThickness, formats, machines, pattern, defaultMaterial,
    downloads, rating, featured, cutReady, isFree, pricingTier, competitivePrice, previewImage, previewStlUrl, catalogName,
    tags, seoTitle, seoDescription, description, createdAt } = product;
  return { id, title, slug, category, price, originalPrice, dimensions,
    recommendedThickness, formats, machines, pattern, defaultMaterial,
    downloads, rating, featured, cutReady, isFree, pricingTier, competitivePrice, previewImage, previewStlUrl, catalogName,
    tags, seoTitle, seoDescription, description, createdAt };
}

async function loadPublishedProducts(): Promise<DxfProduct[]> {
  const products = new Map(curatedProducts.map((product) => [product.id, product]));
  const base = DEFAULT_PAYMENT_SETTINGS.supabaseUrl;
  const key = DEFAULT_PAYMENT_SETTINGS.supabaseAnonKey;
  const pageSize = 100;
  const catalog = new Map<string, DxfProduct>();

  try {
    if (!base || !key) throw new Error("Missing public catalog configuration");
    for (let offset = 0; ; offset += pageSize) {
      const url = new URL("/rest/v1/products_public", base);
      url.search = new URLSearchParams({
        select: "id,data",
        order: "id.asc",
        limit: String(pageSize),
        offset: String(offset),
      }).toString();
      const response = await fetch(url, {
        headers: { apikey: key },
        cache: "force-cache",
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error(`Catalog returned HTTP ${response.status}`);
      const rows = await response.json() as { id: string; data: DxfProduct }[];
      if (!Array.isArray(rows)) throw new Error("Unexpected catalog response");
      for (const { id, data } of rows) {
        if (!(PUBLISHED_PRODUCT_IDS.has(id) || /^dxf-\d+$/.test(id) || /^tdxf-\d{4,5}$/.test(id))) continue;
        if (!data || data.id !== id || !/^[a-z0-9][a-z0-9-]*$/.test(data.slug) ||
            typeof data.title !== "string" || typeof data.category !== "string" ||
            typeof data.description !== "string" || !Number.isFinite(data.price) ||
            data.price < 0 || !Array.isArray(data.formats) || !Array.isArray(data.machines)) {
          throw new Error(`Invalid catalog product: ${id}`);
        }
        catalog.set(id, data);
      }
      if (rows.length < pageSize) break;
    }
  } catch (error) {
    if (process.env.GITHUB_ACTIONS === "true") throw error;
    console.warn("Public catalog is unavailable. Using curated products for this local build.", error);
    return [...products.values()].map(publicProduct);
  }

  const slugs = new Set<string>();
  return [...catalog.values()].map((product) => {
    if (slugs.has(product.slug)) throw new Error(`Duplicate product slug: ${product.slug}`);
    slugs.add(product.slug);
    return publicProduct(product);
  });
}

let publishedProducts: Promise<DxfProduct[]> | undefined;

export function getPublishedProducts() {
  publishedProducts ??= loadPublishedProducts();
  return publishedProducts;
}

import type { DxfProduct } from "@/types";

export const CATEGORY_PAGE_SIZE = 24;
export function categoryPages(products: DxfProduct[], name: string) {
  const items = products.filter(p => p.category === name).sort((a, b) => a.id.localeCompare(b.id, "en"));
  return { items, count: Math.max(1, Math.ceil(items.length / CATEGORY_PAGE_SIZE)) };
}
export function categoryPageHref(slug: string, page: number) {
  return page <= 1 ? `/category/${slug}/` : `/category/${slug}/page/${page}/`;
}

import { CATEGORY_SEO_LIST, getCategoryByName } from "@/data/categories";
import type { CustomPage, SiteConfig } from "@/types";

type CategorySetting = NonNullable<SiteConfig["categoryNavigation"]>[number];

export function getCatalogNavigation(settings: CategorySetting[] = []) {
  const categories = new Map<string, CategorySetting>(
    CATEGORY_SEO_LIST.map(({ name, label }) => [name, { id: name, label: label ?? name }])
  );
  for (const setting of settings) categories.set(setting.id, setting);
  return [...categories.values()];
}

export function getCategoryNames(categories: CategorySetting[], selected: string) {
  const children = categories.filter((category) => category.parentId === selected);
  return new Set([selected, ...children.map(({ id }) => id)]);
}

export function getCategoryHref(id: string, includesChildren = false) {
  const category = getCategoryByName(id);
  if (category && !includesChildren) return `/category/${category.slug}/`;
  return `/?cat=${encodeURIComponent(id)}#catalog`;
}

const infoPages = [
  { id: "about", href: "/about/", label: "درباره ما" },
  { id: "contact", href: "/contact/", label: "تماس با ما" },
  { id: "guide", href: "/guide/", label: "راهنمای خرید" },
  { id: "faq", href: "/faq/", label: "سؤالات متداول" },
  { id: "terms", href: "/terms/", label: "قوانین و حریم خصوصی" },
];

export function getInfoPages(pages: CustomPage[], includeHidden = false) {
  return [...infoPages, ...pages.filter((page) => includeHidden || (page.enabled && page.showInHeader))
    .map((page) => ({ id: page.id, label: page.title, href: `/page-view?slug=${encodeURIComponent(page.slug)}` }))];
}

export function groupNavigation<T extends { id: string }>(items: T[], parentOf: (item: T) => string | undefined) {
  const ids = new Set(items.map(({ id }) => id));
  const roots = items.filter((item) => {
    const parent = parentOf(item);
    return !parent || !ids.has(parent);
  });
  return roots.map((item) => ({
    item,
    children: items.filter((child) => parentOf(child) === item.id),
  }));
}

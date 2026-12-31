import { pageMetadata } from "@/lib/pageSeo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CATEGORY_SEO_LIST, getCategoryBySlug } from "@/data/categories";
import { getPublishedProducts } from "@/data/publishedCatalog";
import { CATEGORY_PAGE_SIZE, categoryPageHref, categoryPages } from "@/data/categoryPagination";
import CategoryPageContent from "@/components/CategoryPageContent";
import { catalogCategoryMetadata } from "@/lib/seoCatalog";

type Params = { slug: string; page: string };
export async function generateStaticParams() {
  const products = await getPublishedProducts();
  return CATEGORY_SEO_LIST.flatMap(category => {
    const { count } = categoryPages(products, category.name);
    return Array.from({ length: count - 1 }, (_, i) => ({ slug: category.slug, page: String(i + 2) }));
  });
}
export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug, page } = await params;
  const source = getCategoryBySlug(slug);
  const number = Number(page);
  if (!source || !Number.isInteger(number) || number < 2) return {};
  const products = await getPublishedProducts();
  const { category } = catalogCategoryMetadata(source, products);
  const { items } = categoryPages(products, category.name);
  const current = items.slice((number - 1) * CATEGORY_PAGE_SIZE, number * CATEGORY_PAGE_SIZE);
  if (!current.length) return { robots: { index: false } };
  return pageMetadata(
    categoryPageHref(slug, number),
    `${category.seoTitle} | صفحه ${number.toLocaleString("fa")}`,
    `صفحه ${number.toLocaleString("fa")} از طرح‌های ${category.name} را با پیش‌نمایش، فرمت و مشخصات فایل مقایسه کنید.`,
    current.find(p => p.previewImage)?.previewImage,
  );
}
export default async function CategoryPaginationPage({ params }: { params: Promise<Params> }) {
  const { slug, page } = await params;
  const source = getCategoryBySlug(slug);
  const number = Number(page);
  if (!source || !/^\d+$/.test(page) || number < 2) notFound();
  const { category } = catalogCategoryMetadata(source, await getPublishedProducts());
  return <CategoryPageContent category={category} page={number} />;
}

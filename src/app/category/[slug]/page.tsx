import { pageMetadata } from "@/lib/pageSeo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CATEGORY_SEO_LIST, getCategoryBySlug } from "@/data/categories";
import { getPublishedProducts } from "@/data/publishedCatalog";
import CategoryPageContent from "@/components/CategoryPageContent";
import { catalogCategoryMetadata } from "@/lib/seoCatalog";
import { SEO_TOPICS } from "@/data/seoTopics";

export function generateStaticParams() {
  return CATEGORY_SEO_LIST.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const source = getCategoryBySlug(slug);
  if (!source) return {};
  const products = await getPublishedProducts();
  const { category, populated } = catalogCategoryMetadata(source, products);
  const preview = products.find(p => p.category === source.name && p.previewImage);

  return {
    ...pageMetadata(`/category/${category.slug}/`, category.seoTitle, category.seoDescription, preview?.previewImage),
    keywords: [...category.keywords, ...(SEO_TOPICS.find((topic) => topic.slug === slug)?.keywords ?? [])],
    robots: category.slug === "3d-printing-stl" || populated
      ? undefined
      : { index: false, follow: true },
  };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const source = getCategoryBySlug(slug);
  if (!source) notFound();
  const { category } = catalogCategoryMetadata(source, await getPublishedProducts());
  return <CategoryPageContent category={category} />;
}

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
  const { category, populated } = catalogCategoryMetadata(source, await getPublishedProducts());

  return {
    title: category.seoTitle,
    description: category.seoDescription,
    keywords: [...category.keywords, ...(SEO_TOPICS.find((topic) => topic.slug === slug)?.keywords ?? [])],
    robots: category.slug === "3d-printing-stl" || populated
      ? undefined
      : { index: false, follow: true },
    alternates: {
      canonical: `/category/${category.slug}/`,
    },
    openGraph: {
      type: "website",
      locale: "fa_IR",
      siteName: "tarhdxf",
      title: category.seoTitle,
      description: category.seoDescription,
    },
  };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const source = getCategoryBySlug(slug);
  if (!source) notFound();
  const { category } = catalogCategoryMetadata(source, await getPublishedProducts());
  return <CategoryPageContent category={category} />;
}

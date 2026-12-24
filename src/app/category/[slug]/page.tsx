import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CATEGORY_SEO_LIST, getCategoryBySlug } from "@/data/categories";
import { getPublishedProducts } from "@/data/publishedCatalog";
import CategoryLandingClient from "@/components/CategoryLandingClient";
import CategorySelectionGuide from "@/components/CategorySelectionGuide";
import { getPublishedBlogPosts } from "@/data/publishedContent";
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
  const category = getCategoryBySlug(slug);
  if (!category) return {};

  return {
    title: category.seoTitle,
    description: category.seoDescription,
    keywords: [...category.keywords, ...(SEO_TOPICS.find((topic) => topic.slug === slug)?.keywords ?? [])],
    robots: (await getPublishedProducts()).some((product) => product.category === category.name)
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

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const category = getCategoryBySlug(slug);
  if (!category) notFound();

  const initialProducts = (await getPublishedProducts()).filter(
    (p) => p.category === category.name
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: category.seoTitle,
        description: category.seoDescription,
        url: `https://tarhdxf.ir/category/${category.slug}/`,
        mainEntity: initialProducts.length ? {
          "@type": "ItemList",
          itemListElement: initialProducts.map((product, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: product.title,
            url: `https://tarhdxf.ir/product/${product.slug}/`,
          })),
        } : undefined,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "فروشگاه tarhdxf",
            item: "https://tarhdxf.ir/",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: category.label ?? category.name,
            item: `https://tarhdxf.ir/category/${category.slug}/`,
          },
        ],
      },
      ...(category.faqs.length ? [{
        "@type": "FAQPage",
        mainEntity: category.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.a,
          },
        })),
      }] : []),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <CategoryLandingClient
        category={category}
        initialProducts={initialProducts}
      />
      {["doors-gates", "panels"].includes(category.slug) && initialProducts.length > 0 && (
        <CategorySelectionGuide slug={category.slug} posts={await getPublishedBlogPosts()} />
      )}
    </>
  );
}

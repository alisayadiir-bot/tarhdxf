import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { INITIAL_PRODUCTS } from "@/data/mockData";
import { getCategoryByName } from "@/data/categories";
import ProductDetailClient from "@/components/ProductDetailClient";

export function generateStaticParams() {
  return INITIAL_PRODUCTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = INITIAL_PRODUCTS.find((p) => p.slug === slug);
  if (!product) return {};

  const pageTitle = product.seoTitle || `${product.title} | دانلود فایل آماده DXF`;
  const pageDescription =
    product.seoDescription ||
    `${product.description} ابعاد ${product.dimensions} — مناسب ${product.machines.join("، ")}.`;
  const richAlt = `${product.title} - فایل آماده DXF ${product.category} مناسب ${product.machines.join(" و ")}`;

  return {
    title: pageTitle,
    description: pageDescription,
    keywords: product.tags || [product.category, "فایل DXF", "برش لیزر", "CNC"],
    alternates: {
      canonical: `/product/${product.slug}/`,
    },
    openGraph: {
      type: "website",
      locale: "fa_IR",
      siteName: "tarhdxf",
      title: `${product.title} | tarhdxf`,
      description: pageDescription,
      images: product.previewImage ? [{ url: product.previewImage, alt: richAlt }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.title} | tarhdxf`,
      description: pageDescription,
      images: product.previewImage ? [product.previewImage] : undefined,
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = INITIAL_PRODUCTS.find((p) => p.slug === slug);
  if (!product) notFound();

  const related = INITIAL_PRODUCTS.filter(
    (p) => p.category === product.category && p.id !== product.id
  ).slice(0, 3);

  const categoryInfo = getCategoryByName(product.category);
  const categoryUrl = categoryInfo
    ? `https://tarhdxf.ir/category/${categoryInfo.slug}/`
    : `https://tarhdxf.ir/?cat=${encodeURIComponent(product.category)}#catalog`;

  const imageUrl = product.previewImage
    ? product.previewImage.startsWith("http")
      ? product.previewImage
      : `https://tarhdxf.ir${product.previewImage}`
    : undefined;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        name: product.title,
        description: product.seoDescription || product.description,
        image: imageUrl
          ? {
              "@type": "ImageObject",
              url: imageUrl,
              contentUrl: imageUrl,
              name: product.title,
              caption: `${product.title} - فایل آماده DXF ${product.category} (${product.dimensions}) مناسب ${product.machines.join(" و ")}`,
              representativeOfPage: true,
            }
          : undefined,
        sku: product.id,
        category: product.category,
        brand: {
          "@type": "Brand",
          name: "tarhdxf",
        },
        aggregateRating: {
          "@type": "AggregateRating",
          ratingValue: product.rating || 4.9,
          reviewCount: Math.max(5, Math.round((product.downloads || 60) / 12)),
          bestRating: 5,
          worstRating: 1,
        },
        offers: {
          "@type": "Offer",
          url: `https://tarhdxf.ir/product/${product.slug}/`,
          priceCurrency: "IRR",
          price: product.price * 10,
          availability: "https://schema.org/InStock",
        },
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
            name: product.category,
            item: categoryUrl,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: product.title,
            item: `https://tarhdxf.ir/product/${product.slug}/`,
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductDetailClient product={product} related={related} />
    </>
  );
}

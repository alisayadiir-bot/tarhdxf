import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { INITIAL_PRODUCTS } from "@/data/mockData";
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

  return {
    title: `${product.title} | دانلود فایل آماده DXF`,
    description: `${product.description} ابعاد ${product.dimensions} — مناسب ${product.machines.join("، ")}.`,
    keywords: product.tags || [product.category, "فایل DXF", "برش لیزر", "CNC"],
    alternates: {
      canonical: `/product/${product.slug}/`,
    },
    openGraph: {
      type: "website",
      locale: "fa_IR",
      siteName: "tarhdxf",
      title: `${product.title} | tarhdxf`,
      description: product.description,
      images: product.previewImage ? [{ url: product.previewImage, alt: product.title }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.title} | tarhdxf`,
      description: product.description,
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

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        name: product.title,
        description: product.description,
        image: product.previewImage
          ? `https://tarhdxf.ir${product.previewImage}`
          : undefined,
        sku: product.id,
        category: product.category,
        brand: {
          "@type": "Brand",
          name: "tarhdxf",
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
            item: `https://tarhdxf.ir/?cat=${encodeURIComponent(product.category)}#catalog`,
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

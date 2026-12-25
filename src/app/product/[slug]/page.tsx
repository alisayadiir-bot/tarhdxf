import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { INITIAL_PRODUCTS } from "@/data/mockData";
import { getPublishedProducts } from "@/data/publishedCatalog";
import { getPublishedSiteConfig } from "@/data/publishedSiteConfig";
import { productImageAlt } from "@/lib/productImageAlt";
import { productSeoMetadata } from "@/lib/productSeo";
import { getCategoryByName } from "@/data/categories";
import ProductDetailClient from "@/components/ProductDetailClient";
import ProductSelectionNote from "@/components/ProductSelectionNote";

export async function generateStaticParams() {
  const published = await getPublishedProducts();
  return [...new Set([...INITIAL_PRODUCTS, ...published].map((p) => p.slug))].map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const publishedProduct = (await getPublishedProducts()).find((p) => p.slug === slug);
  const product = publishedProduct ?? INITIAL_PRODUCTS.find((p) => p.slug === slug);
  if (!product) return {};

  const { title: pageTitle, description: pageDescription } = productSeoMetadata(product);
  const config = await getPublishedSiteConfig();
  const richAlt = productImageAlt(product, config.imageAltTemplate);

  return {
    title: pageTitle,
    robots: publishedProduct ? undefined : { index: false, follow: true },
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
  const published = await getPublishedProducts();
  const product = published.find((p) => p.slug === slug) ?? INITIAL_PRODUCTS.find((p) => p.slug === slug);
  if (!product) notFound();

  const related = published.filter(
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
          hasMerchantReturnPolicy: {
            "@type": "MerchantReturnPolicy",
            applicableCountry: "IR",
            returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
          },
          shippingDetails: {
            "@type": "OfferShippingDetails",
            shippingRate: {
              "@type": "MonetaryAmount",
              value: 0,
              currency: "IRR",
            },
            shippingDestination: {
              "@type": "DefinedRegion",
              addressCountry: "IR",
            },
            deliveryTime: {
              "@type": "ShippingDeliveryTime",
              handlingTime: {
                "@type": "QuantitativeValue",
                minValue: 0,
                maxValue: 0,
                unitCode: "DAY",
              },
              transitTime: {
                "@type": "QuantitativeValue",
                minValue: 0,
                maxValue: 0,
                unitCode: "DAY",
              },
            },
          },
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <ProductDetailClient product={product} related={related} />
      <ProductSelectionNote product={product} />
    </>
  );
}

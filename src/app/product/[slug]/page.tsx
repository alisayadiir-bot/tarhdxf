import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isFreeProduct } from "@/lib/freeProducts";
import { getPublishedProducts } from "@/data/publishedCatalog";
import { getPublishedSiteConfig } from "@/data/publishedSiteConfig";
import { productImageAlt } from "@/lib/productImageAlt";
import { catalogProductMetadata } from "@/lib/seoCatalog";
import { getCategoryByName } from "@/data/categories";
import ProductDetailClient from "@/components/ProductDetailClient";
import ProductSelectionNote from "@/components/ProductSelectionNote";

export async function generateStaticParams() {
  const published = await getPublishedProducts();
  return published.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = (await getPublishedProducts()).find((p) => p.slug === slug);
  if (!product) return {};

  const { title: pageTitle, description: pageDescription } = catalogProductMetadata(product);
  const config = await getPublishedSiteConfig();
  const richAlt = productImageAlt(product, config.imageAltTemplate);

  return {
    title: pageTitle,
    description: pageDescription,
    keywords: product.tags || [product.category, ...product.formats, "برش لیزر", "CNC"],
    alternates: {
      canonical: `/product/${product.slug}/`,
    },
    openGraph: {
      type: "website",
      url: `/product/${product.slug}/`,
      locale: "fa_IR",
      siteName: "tarhdxf",
      title: pageTitle,
      description: pageDescription,
      images: product.previewImage ? [{ url: product.previewImage, alt: richAlt }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: pageTitle,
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
  const product = published.find((p) => p.slug === slug);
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
        category: product.category,
        mainEntityOfPage: `https://tarhdxf.ir/product/${product.slug}/`,
        name: product.title,
        description: catalogProductMetadata(product).description,
        image: imageUrl
          ? {
              "@type": "ImageObject",
              url: imageUrl,
              contentUrl: imageUrl,
              name: product.title,
              caption: productImageAlt(product),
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
          price: isFreeProduct(product) ? 0 : product.price * 10,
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

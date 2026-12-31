import { publicImage } from "@/lib/pageSeo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedBlogPosts } from "@/data/publishedContent";
import { getPublishedProducts } from "@/data/publishedCatalog";
import BlogPostClient from "@/components/BlogPostClient";
import { isAcademyOnly } from "@/data/learningPosts";

export async function generateStaticParams() {
  return (await getPublishedBlogPosts()).filter((post) => !isAcademyOnly(post) && (!post.destinations || post.destinations.includes("blog"))).map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = (await getPublishedBlogPosts()).find((p) => p.slug === slug);
  if (!post || isAcademyOnly(post) || (post.destinations && !post.destinations.includes("blog"))) return { robots: { index: false, follow: false } };

  return {
    title: post.seoTitle,
    description: post.description,
    keywords: post.keywords,
    alternates: {
      canonical: `/blog/${post.slug}/`,
    },
    openGraph: {
      type: "article",
      url: `/blog/${post.slug}/`,
      locale: "fa_IR",
      title: post.seoTitle,
      description: post.description,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      images: [
        {
          url: post.coverImage,
          alt: `${post.title} - راهنمای فایل DXF و برش لیزر`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: post.seoTitle,
      description: post.description,
      images: [publicImage(post.coverImage) || "https://tarhdxf.ir/tarhdxf-logo.webp"],
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = (await getPublishedBlogPosts()).find((p) => p.slug === slug);
  if (!post || isAcademyOnly(post) || (post.destinations && !post.destinations.includes("blog"))) notFound();

  const relatedProducts = (await getPublishedProducts()).filter((p) =>
    post.relatedProductSlugs.includes(p.slug)
  );

  const imageUrl = publicImage(post.coverImage);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: post.seoTitle,
        description: post.description,
        image: imageUrl && {
          "@type": "ImageObject",
          url: imageUrl,
          contentUrl: imageUrl,
          name: post.title,
          caption: `${post.title} - راهنمای فایل DXF، برش لیزر و CNC`,
          representativeOfPage: true,
        },
        datePublished: post.publishedAt,
        dateModified: post.updatedAt,
        author: {
          "@id": "https://tarhdxf.ir/#organization",
        },
        publisher: {
          "@id": "https://tarhdxf.ir/#organization",
        },
        mainEntityOfPage: `https://tarhdxf.ir/blog/${post.slug}/`,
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
            name: "مقالات آموزشی",
            item: "https://tarhdxf.ir/blog/",
          },
          {
            "@type": "ListItem",
            position: 3,
            name: post.title,
            item: `https://tarhdxf.ir/blog/${post.slug}/`,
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
      <BlogPostClient
        slug={slug}
        initialPost={post}
        initialRelatedProducts={relatedProducts}
      />
    </>
  );
}

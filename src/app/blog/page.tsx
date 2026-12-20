import type { Metadata } from "next";
import { BLOG_POSTS } from "@/data/blogPosts";
import BlogIndexClient from "@/components/BlogIndexClient";

export const metadata: Metadata = {
  title: "مقالات آموزشی برش لیزر، CNC و فایل‌های DXF",
  description:
    "راهنمای تخصصی انتخاب فایل آماده DXF، نکات کارگاهی برش لیزر فایبر، CO2، پلاسما و CNC روتر و آموزش بستن خطوط در AutoCAD و LightBurn.",
  alternates: {
    canonical: "/blog/",
  },
};

export default function BlogIndexPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: "مجله تخصصی برش لیزر و CNC tarhdxf",
    url: "https://tarhdxf.ir/blog/",
    blogPost: BLOG_POSTS.map((post) => ({
      "@type": "BlogPosting",
      headline: post.seoTitle,
      description: post.description,
      image: `https://tarhdxf.ir${post.coverImage}`,
      datePublished: post.publishedAt,
      dateModified: post.updatedAt,
      url: `https://tarhdxf.ir/blog/${post.slug}/`,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <BlogIndexClient />
    </>
  );
}

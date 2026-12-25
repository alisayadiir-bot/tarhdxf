import type { Metadata } from "next";
import { getPublishedBlogPosts } from "@/data/publishedContent";
import BlogIndexClient from "@/components/BlogIndexClient";
import { isAcademyOnly } from "@/data/learningPosts";

export const metadata: Metadata = {
  title: "مقالات آموزشی برش لیزر، CNC و فایل‌های DXF",
  description:
    "راهنمای تخصصی انتخاب فایل آماده DXF، نکات کارگاهی برش لیزر فایبر، CO2، پلاسما و CNC روتر و آموزش بستن خطوط در AutoCAD و LightBurn.",
  alternates: {
    canonical: "/blog/",
  },
};

export default async function BlogIndexPage() {
  const posts = (await getPublishedBlogPosts()).filter((post) => !isAcademyOnly(post) && (!post.destinations || post.destinations.includes("blog")));
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: "مجله تخصصی برش لیزر و CNC tarhdxf",
    url: "https://tarhdxf.ir/blog/",
    blogPost: posts.map((post) => ({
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
      <BlogIndexClient initialPosts={posts} />
    </>
  );
}

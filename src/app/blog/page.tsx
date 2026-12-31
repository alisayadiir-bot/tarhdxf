import { pageMetadata, publicImage } from "@/lib/pageSeo";
import type { Metadata } from "next";
import { getPublishedBlogPosts } from "@/data/publishedContent";
import BlogIndexClient from "@/components/BlogIndexClient";
import { isAcademyOnly } from "@/data/learningPosts";

export const metadata: Metadata = pageMetadata(
  "/blog/", "مقالات آموزشی برش لیزر، CNC و فایل‌های DXF",
  "راهنمای انتخاب فایل آماده DXF، نکات کارگاهی برش لیزر فایبر، CO2، پلاسما و CNC روتر و آموزش بستن خطوط در AutoCAD و LightBurn."
);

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
      image: publicImage(post.coverImage),
      datePublished: post.publishedAt,
      dateModified: post.updatedAt,
      url: `https://tarhdxf.ir/blog/${post.slug}/`,
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <BlogIndexClient initialPosts={posts} />
    </>
  );
}

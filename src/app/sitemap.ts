import type { MetadataRoute } from "next";
import { getPublishedProducts } from "@/data/publishedCatalog";
import { getPublishedBlogPosts, getPublishedCustomPages } from "@/data/publishedContent";
import { CATEGORY_SEO_LIST } from "@/data/categories";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getPublishedProducts();
  const posts = await getPublishedBlogPosts();
  const pages = await getPublishedCustomPages();
  const base = "https://tarhdxf.ir";
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${base}/`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${base}/blog/`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${base}/free/`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: `${base}/tools/calculator/`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${base}/about/`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${base}/contact/`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${base}/faq/`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.75,
    },
    {
      url: `${base}/guide/`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.75,
    },
    {
      url: `${base}/custom-design/`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: `${base}/terms/`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.5,
    },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = CATEGORY_SEO_LIST
    .filter((category) => products.some((product) => product.category === category.name))
    .map((c) => ({
    url: `${base}/category/${c.slug}/`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${base}/product/${p.slug}/`,
    changeFrequency: "monthly",
    priority: 0.85,
    images: p.previewImage
      ? [p.previewImage.startsWith("http") ? p.previewImage : `${base}${p.previewImage}`]
      : undefined,
  }));

  const blogRoutes: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${base}/blog/${post.slug}/`,
    lastModified: new Date(post.updatedAt),
    changeFrequency: "monthly",
    priority: 0.8,
    images: post.coverImage
      ? [post.coverImage.startsWith("http") ? post.coverImage : `${base}${post.coverImage}`]
      : undefined,
  }));

  const pageRoutes: MetadataRoute.Sitemap = pages.map((page) => ({
    url: `${base}/pages/${encodeURIComponent(page.slug)}/`,
    changeFrequency: "monthly",
  }));
  return [...staticRoutes, ...categoryRoutes, ...productRoutes, ...blogRoutes, ...pageRoutes];
}

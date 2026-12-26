import { videoSitemap } from "@/data/corelVideoSeo";
﻿import type { MetadataRoute } from "next";
import { getPublishedProducts } from "@/data/publishedCatalog";
import { getPublishedCorel, getPublishedBlogPosts, getPublishedCustomPages } from "@/data/publishedContent";
import { CATEGORY_SEO_LIST } from "@/data/categories";
import { categoryPageHref, categoryPages } from "@/data/categoryPagination";
import { isAcademyOnly } from "@/data/learningPosts";
import { getPublishedZahedan } from "@/data/publishedZahedan";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getPublishedProducts();
  const posts = await getPublishedBlogPosts();
  const pages = await getPublishedCustomPages();
  const base = "https://tarhdxf.ir";

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${base}/`,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${base}/blog/`,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${base}/learning/`,
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: `${base}/free/`,
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: `${base}/discounts/`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${base}/tools/calculator/`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${base}/about/`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${base}/contact/`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${base}/faq/`,
      changeFrequency: "monthly",
      priority: 0.75,
    },
    {
      url: `${base}/guide/`,
      changeFrequency: "monthly",
      priority: 0.75,
    },
    {
      url: `${base}/custom-design/`,
      changeFrequency: "monthly",
      priority: 0.85,
    },
    {
      url: `${base}/advertise/`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${base}/terms/`,
      changeFrequency: "yearly",
      priority: 0.5,
    },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = CATEGORY_SEO_LIST
    .filter((category) => category.slug === "3d-printing-stl" || products.some((product) => product.category === category.name))
    .map((c) => ({
    url: `${base}/category/${c.slug}/`,
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  const categoryPagination: MetadataRoute.Sitemap = CATEGORY_SEO_LIST.flatMap(category => {
    const { count } = categoryPages(products, category.name);
    return Array.from({ length: count - 1 }, (_, i) => ({
      url: base + categoryPageHref(category.slug, i + 2),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    }));
  });

  const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${base}/product/${p.slug}/`,
    changeFrequency: "monthly",
    priority: 0.85,
    images: p.previewImage
      ? [p.previewImage.startsWith("http") ? p.previewImage : `${base}${p.previewImage}`]
      : undefined,
  }));

  const blogRoutes: MetadataRoute.Sitemap = posts.filter((post) => !isAcademyOnly(post) && (!post.destinations || post.destinations.includes("blog"))).map((post) => ({
    url: `${base}/blog/${post.slug}/`,
    lastModified: new Date(post.updatedAt),
    changeFrequency: "monthly",
    priority: 0.8,
    images: post.coverImage
      ? [post.coverImage.startsWith("http") ? post.coverImage : `${base}${post.coverImage}`]
      : undefined,
  }));

  const videos = videoSitemap((await getPublishedCorel()).videos);
  const pageRoutes: MetadataRoute.Sitemap = pages.map((page) => ({
    videos: page.slug === "اموزشcoreldraw" ? videos : undefined,
    url: `${base}/pages/${encodeURIComponent(page.slug)}/`,
    changeFrequency: "monthly",
  }));
  const zahedanRoutes: MetadataRoute.Sitemap = (await getPublishedZahedan()).enabled ? [{ url: `${base}/zahedancnc/`, changeFrequency: "monthly" }] : [];
  return [...staticRoutes, ...zahedanRoutes, ...categoryRoutes, ...categoryPagination, ...productRoutes, ...blogRoutes, ...pageRoutes];
}

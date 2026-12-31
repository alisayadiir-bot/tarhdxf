import { getPublishedSiteConfig } from "@/data/publishedSiteConfig";
import { homeMetadata } from "@/lib/pageSeo";
import { getPublishedProducts } from "@/data/publishedCatalog";
import StorefrontHome from "@/components/StorefrontHome";
import VisualBuilderSlot from "@/components/VisualBuilderSlot";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Metadata } from "next";
import CatalogTopicGuide from "@/components/CatalogTopicGuide";
import EditorialFeed from "@/components/EditorialFeed";
import { getPublishedBlogPosts } from "@/data/publishedContent";

export async function generateMetadata(): Promise<Metadata> {
  return homeMetadata(await getPublishedSiteConfig());
}

export default async function HomePage() {
  let heroPreviews: Record<string, string> = {};
  try {
    heroPreviews = JSON.parse(await readFile(path.join(process.cwd(), "public/hero-previews/manifest.json"), "utf8"));
  } catch { /* Development builds can use the original preview URLs. */ }
  const products = await getPublishedProducts();
  const posts = await getPublishedBlogPosts();
  try {
    await writeFile(path.join(process.cwd(), "public/catalog-slim.json"), JSON.stringify(products), "utf8");
  } catch { /* Ignore if public directory is read-only at runtime. */ }
  const initialHomeProducts = [
    ...products.filter((p) => p.featured || (p.originalPrice && p.originalPrice > p.price)),
    ...products,
  ]
    .filter((p, idx, arr) => arr.findIndex((item) => item.id === p.id) === idx)
    .slice(0, 24);
  return <>
    <VisualBuilderSlot slot="home-top" />
    <StorefrontHome initialProducts={initialHomeProducts} heroPreviews={heroPreviews} />
    <VisualBuilderSlot slot="home-bottom" />
    <CatalogTopicGuide products={products} />
    <EditorialFeed posts={posts} destination="home" />
  </>;
}

import { getPublishedProducts } from "@/data/publishedCatalog";
import StorefrontHome from "@/components/StorefrontHome";
import VisualBuilderSlot from "@/components/VisualBuilderSlot";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Metadata } from "next";
import CatalogTopicGuide from "@/components/CatalogTopicGuide";
import EditorialFeed from "@/components/EditorialFeed";
import { getPublishedBlogPosts } from "@/data/publishedContent";

export const metadata: Metadata = {
  alternates: { canonical: "https://tarhdxf.ir/" },
};

export default async function HomePage() {
  let heroPreviews: Record<string, string> = {};
  try {
    heroPreviews = JSON.parse(await readFile(path.join(process.cwd(), "public/hero-previews/manifest.json"), "utf8"));
  } catch { /* Development builds can use the original preview URLs. */ }
  const products = await getPublishedProducts();
  const posts = await getPublishedBlogPosts();
  return <>
    <VisualBuilderSlot slot="home-top" />
    <StorefrontHome initialProducts={products} heroPreviews={heroPreviews} />
    <VisualBuilderSlot slot="home-bottom" />
    <CatalogTopicGuide products={products} />
    <EditorialFeed posts={posts} destination="home" />
  </>;
}

import { getPublishedProducts } from "@/data/publishedCatalog";
import StorefrontHome from "@/components/StorefrontHome";
import { readFile } from "node:fs/promises";
import path from "node:path";

export default async function HomePage() {
  let heroPreviews: Record<string, string> = {};
  try {
    heroPreviews = JSON.parse(await readFile(path.join(process.cwd(), "public/hero-previews/manifest.json"), "utf8"));
  } catch { /* Development builds can use the original preview URLs. */ }
  return <StorefrontHome initialProducts={await getPublishedProducts()} heroPreviews={heroPreviews} />;
}

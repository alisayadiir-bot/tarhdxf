import { pageMetadata } from "@/lib/pageSeo";
import type { Metadata } from "next";
import Link from "next/link";
import LearningCenter from "@/components/LearningCenter";
import { getPublishedBlogPosts, getPublishedCustomPages } from "@/data/publishedContent";
import { getPublishedProducts } from "@/data/publishedCatalog";

export const metadata: Metadata = pageMetadata(
  "/learning/", "مرکز آموزش طراحی CNC، اتوکد و کورل‌دراو | tarhdxf",
  "از ترسیم نقشه در اتوکد و آماده‌سازی طرح برش لیزر در کورل‌دراو تا کار با CNC چوب، آموزش‌های فارسی را بر اساس موضوع و سطح مهارت انتخاب کنید."
);

export default async function LearningPage() {
  const [posts, pages, products] = await Promise.all([
    getPublishedBlogPosts(), getPublishedCustomPages(), getPublishedProducts(),
  ]);
  const legacyIds = pages.filter((page) => page.slug === "اموزشcoreldraw").map((page) => `page:${page.id}`);
  return <main className="mx-auto max-w-6xl space-y-4 px-4 py-6 sm:px-6">
    <nav aria-label="مسیر صفحه" className="text-xs text-slate-600"><Link href="/">صفحه اصلی</Link> / مرکز آموزش</nav>
    <LearningCenter posts={posts.filter((post) => post.destinations?.some((destination) => destination === "academy" || legacyIds.includes(destination)))}
      courses={products.filter((product) => product.category === "دوره آموزشی").map(({ slug, title, price }) => ({ slug, title, price }))} />
  </main>;
}

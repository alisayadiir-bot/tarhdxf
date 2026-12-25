import type { Metadata } from "next";
import Link from "next/link";
import LearningCenter from "@/components/LearningCenter";
import { getPublishedBlogPosts, getPublishedCustomPages } from "@/data/publishedContent";
import { getPublishedProducts } from "@/data/publishedCatalog";

export async function generateMetadata(): Promise<Metadata> {
  const page = (await getPublishedCustomPages()).find((entry) => entry.slug === "اموزشcoreldraw");
  return {
    title: page?.seoTitle || "مرکز آموزش کورل‌دراو، اتوکد و CNC چوب | tarhdxf",
    description: page?.seoDescription || "آموزش فارسی کورل‌دراو، اتوکد و CNC چوب در سطح پایه، متوسط و حرفه‌ای. درس‌ها و دوره‌های کارگاهی طراحی و آماده‌سازی DXF را ببینید.",
    alternates: { canonical: "/learning/" },
  };
}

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

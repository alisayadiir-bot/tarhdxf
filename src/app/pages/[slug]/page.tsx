import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublishedCustomPages } from "@/data/publishedContent";
import { getPublishedSiteConfig } from "@/data/publishedSiteConfig";

export async function generateStaticParams() {
  const pages = await getPublishedCustomPages();
  return pages.length ? pages.map((page) => ({ slug: page.slug })) : [{ slug: "_empty" }];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = (await getPublishedCustomPages()).find((entry) => entry.slug === slug);
  if (!page) return { robots: { index: false, follow: false } };
  return {
    title: page.title,
    description: page.content.replace(/\s+/g, " ").trim().slice(0, 155),
    alternates: { canonical: `/pages/${encodeURIComponent(page.slug)}/` },
  };
}

export default async function CustomPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [pages, config] = await Promise.all([getPublishedCustomPages(), getPublishedSiteConfig()]);
  const page = pages.find((entry) => entry.slug === slug);
  if (!page && slug === "_empty") return null;
  if (!page) notFound();
  const parent = pages.find((entry) => entry.id === config.pageParents?.[page.id]);
  const children = pages.filter((entry) => config.pageParents?.[entry.id] === page.id);
  const href = (value: string) => `/pages/${encodeURIComponent(value)}/`;
  return (
    <article className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <nav className="flex flex-wrap gap-2 text-sm text-[#62666d]" aria-label="مسیر صفحه">
        <Link href="/">صفحه اصلی</Link><span>/</span>
        {parent && <><Link href={href(parent.slug)}>{parent.title}</Link><span>/</span></>}
        <span>{page.title}</span>
      </nav>
      <div className="space-y-5 rounded-2xl bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-black">{page.title}</h1>
        <div className="whitespace-pre-line text-sm leading-8 text-[#424750]">{page.content}</div>
      </div>
      {children.length > 0 && <nav aria-label="زیرصفحه‌ها" className="grid gap-2 sm:grid-cols-2">
        {children.map((child) => <Link key={child.id} href={href(child.slug)} className="rounded-xl bg-white p-4 font-bold">{child.title}</Link>)}
      </nav>}
    </article>
  );
}

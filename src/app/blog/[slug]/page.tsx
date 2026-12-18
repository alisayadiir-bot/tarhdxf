import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BLOG_POSTS } from "@/data/blogPosts";
import { INITIAL_PRODUCTS } from "@/data/mockData";
import { ArrowRight, CheckCircle2, Clock, Tag } from "lucide-react";

export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = BLOG_POSTS.find((p) => p.slug === slug);
  if (!post) return {};

  return {
    title: post.seoTitle,
    description: post.description,
    keywords: post.keywords,
    alternates: {
      canonical: `/blog/${post.slug}/`,
    },
    openGraph: {
      type: "article",
      locale: "fa_IR",
      title: post.seoTitle,
      description: post.description,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      images: [{ url: post.coverImage, alt: post.title }],
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = BLOG_POSTS.find((p) => p.slug === slug);
  if (!post) notFound();

  const relatedProducts = INITIAL_PRODUCTS.filter((p) =>
    post.relatedProductSlugs.includes(p.slug)
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: post.seoTitle,
        description: post.description,
        image: `https://alisayadiir-bot.github.io${post.coverImage}`,
        datePublished: post.publishedAt,
        dateModified: post.updatedAt,
        author: {
          "@type": "Organization",
          name: "tarhdxf",
        },
        publisher: {
          "@type": "Organization",
          name: "tarhdxf",
          logo: {
            "@type": "ImageObject",
            url: "https://alisayadiir-bot.github.io/tarhdxf/logo.svg",
          },
        },
        mainEntityOfPage: `https://alisayadiir-bot.github.io/tarhdxf/blog/${post.slug}/`,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "فروشگاه tarhdxf",
            item: "https://alisayadiir-bot.github.io/tarhdxf/",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "مقالات آموزشی",
            item: "https://alisayadiir-bot.github.io/tarhdxf/blog/",
          },
          {
            "@type": "ListItem",
            position: 3,
            name: post.title,
            item: `https://alisayadiir-bot.github.io/tarhdxf/blog/${post.slug}/`,
          },
        ],
      },
    ],
  };

  return (
    <article className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav className="flex items-center gap-2 text-xs text-[#62666d]">
        <Link href="/" className="hover:text-[#ef394e]">
          فروشگاه
        </Link>
        <span>/</span>
        <Link href="/blog" className="hover:text-[#ef394e]">
          مقالات آموزشی
        </Link>
        <span>/</span>
        <span className="text-[#0c0c0c] font-semibold line-clamp-1">{post.title}</span>
      </nav>

      <header className="rounded-3xl border border-[#e0e0e2] bg-white p-6 sm:p-8 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#62666d]">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#ef394e]/10 px-3 py-1 font-bold text-[#ef394e]">
            <Tag className="h-3.5 w-3.5" />
            {post.category}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            زمان مطالعه: {post.readingTime}
          </span>
          <span>بروزرسانی: {post.updatedAt}</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-black text-[#0c0c0c] leading-snug">
          {post.title}
        </h1>

        <p className="text-sm text-[#424750] leading-7">{post.excerpt}</p>

        <div className="overflow-hidden rounded-2xl bg-[#f5f5f7] aspect-[16/9]">
          <img
            src={post.coverImage}
            alt={post.title}
            className="h-full w-full object-cover"
          />
        </div>
      </header>

      <div className="rounded-3xl border border-[#e0e0e2] bg-white p-6 sm:p-8 shadow-sm space-y-7">
        {post.sections.map((sec) => (
          <section key={sec.heading} className="space-y-3">
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0c0c0c]">
              {sec.heading}
            </h2>
            {sec.paragraphs.map((p, idx) => (
              <p key={idx} className="text-sm text-[#424750] leading-8">
                {p}
              </p>
            ))}
            {sec.bullets && (
              <ul className="space-y-2 pt-1">
                {sec.bullets.map((b) => (
                  <li
                    key={b}
                    className="flex items-start gap-2 text-sm text-[#0c0c0c] font-medium"
                  >
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-1" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}

        <div className="flex flex-wrap gap-2 border-t border-[#f0f0f1] pt-5">
          {post.keywords.map((kw) => (
            <span
              key={kw}
              className="rounded-lg bg-[#f5f5f7] px-3 py-1 text-xs font-semibold text-[#424750]"
            >
              #{kw}
            </span>
          ))}
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section className="rounded-3xl border border-[#e0e0e2] bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base font-extrabold text-[#0c0c0c]">
            طرح‌های آماده DXF مرتبط با این مقاله
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {relatedProducts.map((prod) => (
              <Link
                key={prod.id}
                href={`/product/${prod.slug}`}
                className="flex items-center gap-3 rounded-2xl border border-[#e0e0e2] p-3 hover:border-[#ef394e]/50 transition"
              >
                {prod.previewImage && (
                  <img
                    src={prod.previewImage}
                    alt={prod.title}
                    className="h-16 w-16 rounded-xl object-cover bg-[#f5f5f7] shrink-0"
                  />
                )}
                <div className="space-y-1">
                  <p className="text-xs font-bold text-[#0c0c0c] line-clamp-1">
                    {prod.title}
                  </p>
                  <p className="text-xs font-black text-[#ef394e]">
                    {prod.price.toLocaleString("fa-IR")} تومان
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div>
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ef394e] hover:underline"
        >
          <ArrowRight className="h-4 w-4" />
          بازگشت به لیست مقالات آموزشی
        </Link>
      </div>
    </article>
  );
}

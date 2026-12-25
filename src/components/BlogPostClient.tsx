"use client";

import React from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { BlogPost, DxfProduct } from "@/types";
import { ArrowRight, CheckCircle2, Clock, Tag } from "lucide-react";
import { ContentMediaView, RichContent } from "./RichContent";

interface Props {
  slug: string;
  initialPost: BlogPost;
  initialRelatedProducts: DxfProduct[];
}

export default function BlogPostClient({
  slug,
  initialPost,
  initialRelatedProducts,
}: Props) {
  const { products } = useStore();
  const post = initialPost;

  const relatedProducts =
    products.length > 0
      ? products.filter((p) => post.relatedProductSlugs.includes(p.slug))
      : initialRelatedProducts;

  return (
    <article className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <nav className="flex items-center gap-2 text-xs text-[#62666d]">
        <Link href="/" className="hover:text-[#ef394e]">
          فروشگاه
        </Link>
        <span>/</span>
        <Link href="/blog" className="hover:text-[#ef394e]">
          مقالات آموزشی
        </Link>
        <span>/</span>
        <span className="text-[#0c0c0c] font-semibold line-clamp-1">
          {post.title}
        </span>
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

        {post.coverImage && <div className="overflow-hidden rounded-2xl bg-[#f5f5f7] aspect-[16/9]">
          <img
            src={post.coverImage}
            alt={`${post.title} - راهنمای فایل DXF، برش لیزر و CNC`}
            width={1200}
            height={675}
            fetchPriority="high"
            className="h-full w-full object-cover"
          />
        </div>}
      </header>

      <div className="rounded-3xl border border-[#e0e0e2] bg-white p-6 sm:p-8 shadow-sm space-y-7">
        {post.richContent?.length ? <RichContent blocks={post.richContent} /> : post.sections.map((sec) => (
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
        <ContentMediaView media={post.media} />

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

        {post.sources && post.sources.length > 0 && (
          <section aria-labelledby="article-sources" className="rounded-2xl border border-cyan-100 bg-cyan-50/60 p-4 sm:p-5">
            <h2 id="article-sources" className="text-sm font-extrabold text-[#0c0c0c]">منابع فنی</h2>
            <ul className="mt-3 space-y-2">
              {post.sources.map((source) => (
                <li key={source.url}>
                  <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-sky-800 underline decoration-sky-300 underline-offset-4 hover:text-sky-950">
                    {source.title}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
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
                    alt={`${prod.title} - فایل آماده DXF ${prod.category}`}
                    width={64}
                    height={64}
                    loading="lazy"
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

"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import type { BlogPost } from "@/types";
import { BookOpen, Clock, ArrowLeft, Tag } from "lucide-react";

export default function BlogIndexClient({ initialPosts }: { initialPosts: BlogPost[] }) {
  const { blogPosts } = useStore();
  const posts = useMemo(() => Array.from(
    new Map([...blogPosts, ...initialPosts].map((post) => [post.slug, post])).values()
  ), [blogPosts, initialPosts]);
  const [selectedCategory, setSelectedCategory] = useState("همه مقاله‌ها");
  const categories = useMemo(
    () => ["همه مقاله‌ها", ...Array.from(new Set(posts.map((post) => post.category)))],
    [posts]
  );
  const visiblePosts = selectedCategory === "همه مقاله‌ها"
    ? posts
    : posts.filter((post) => post.category === selectedCategory);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <div className="rounded-3xl bg-gradient-to-l from-[#1e2235] via-[#282c42] to-[#171926] p-7 sm:p-10 text-white shadow-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ef394e] px-3 py-1 text-[11px] font-bold">
          <BookOpen className="h-3.5 w-3.5" />
          مرکز آموزش و سئو تخصصی CNC
        </span>
        <h1 className="mt-3 text-2xl sm:text-3xl font-black leading-snug">
          مقالات و راهنمای تخصصی برش لیزر، پلاسما و فایل‌های DXF
        </h1>
        <p className="mt-2 max-w-2xl text-xs sm:text-sm text-gray-300 leading-7">
          نکات کاربردی برای اپراتورهای دستگاه لیزر فایبر، CO2 و CNC روتر، آموزش تشخیص فایل‌های Cut-Ready و انتخاب بهترین طرح‌های درب، نرده و دکوراتیو.
        </p>
      </div>

      <nav aria-label="دسته‌بندی مقالات" className="flex gap-2 overflow-x-auto pb-1">
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => setSelectedCategory(category)}
            aria-pressed={selectedCategory === category}
            className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition ${selectedCategory === category ? "border-[#ef394e] bg-[#ef394e] text-white" : "border-[#e0e0e2] bg-white text-[#424750] hover:border-[#ef394e] hover:text-[#ef394e]"}`}
          >
            {category}
          </button>
        ))}
      </nav>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {visiblePosts.map((post) => (
          <article
            key={post.slug}
            className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#e0e0e2] bg-white shadow-sm hover:shadow-xl hover:border-[#ef394e]/40 transition"
          >
            <div>
              <Link
                href={`/blog/${post.slug}`}
                className="block aspect-[16/10] bg-[#f5f5f7] overflow-hidden"
              >
                <img
                  src={post.coverImage}
                  alt={`${post.title} - آموزش فایل DXF و برش لیزر`}
                  width={640}
                  height={400}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </Link>
              <div className="p-5 space-y-3">
                <div className="flex items-center justify-between text-[11px] text-[#62666d]">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#ef394e]/10 px-2.5 py-0.5 font-bold text-[#ef394e]">
                    <Tag className="h-3 w-3" />
                    {post.category}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {post.readingTime}
                  </span>
                </div>

                <h2 className="text-base font-extrabold text-[#0c0c0c] group-hover:text-[#ef394e] transition leading-7">
                  <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                </h2>

                <p className="text-xs text-[#62666d] leading-6 line-clamp-3">
                  {post.excerpt}
                </p>
              </div>
            </div>

            <div className="border-t border-[#f0f0f1] px-5 py-3.5 flex items-center justify-between">
              <span className="text-[11px] text-[#81858b]">{post.publishedAt}</span>
              <Link
                href={`/blog/${post.slug}`}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#ef394e] hover:underline"
              >
                مطالعه مقاله
                <ArrowLeft className="h-3.5 w-3.5" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

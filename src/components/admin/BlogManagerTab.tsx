"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { getSupabaseConfig, uploadFileToSupabaseStorage } from "@/lib/db";
import { compressImageForUpload, formatFileSize } from "@/lib/imageCompression";
import { BlogPost } from "@/types";
import {
  BookOpen,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from "lucide-react";

interface SectionDraft {
  heading: string;
  paragraphsText: string;
  bulletsText: string;
}

export default function BlogManagerTab({
  onNotify,
}: {
  onNotify: (msg: string) => void;
}) {
  const {
    blogPosts,
    paymentSettings,
    addBlogPost,
    updateBlogPost,
    deleteBlogPost,
  } = useStore();

  const [search, setSearch] = useState("");
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [uploadingCover, setUploadingCover] = useState(false);

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [description, setDescription] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [category, setCategory] = useState("آموزش برش لیزر");
  const [readingTime, setReadingTime] = useState("۵ دقیقه");
  const [coverImage, setCoverImage] = useState("/previews/new-001.jpg");
  const [keywordsText, setKeywordsText] = useState("فایل آماده برش لیزر, طرح DXF, لیزر فایبر");
  const [relatedSlugsText, setRelatedSlugsText] = useState("mandala-2418, mandala-2430");
  const [sections, setSections] = useState<SectionDraft[]>([
    { heading: "", paragraphsText: "", bulletsText: "" },
  ]);

  const resetForm = () => {
    setEditingSlug(null);
    setTitle("");
    setSlug("");
    setSeoTitle("");
    setDescription("");
    setExcerpt("");
    setCategory("آموزش برش لیزر");
    setReadingTime("۵ دقیقه");
    setCoverImage("/previews/new-001.jpg");
    setKeywordsText("فایل آماده برش لیزر, طرح DXF, لیزر فایبر");
    setRelatedSlugsText("mandala-2418, mandala-2430");
    setSections([{ heading: "", paragraphsText: "", bulletsText: "" }]);
  };

  const startEdit = (post: BlogPost) => {
    setEditingSlug(post.slug);
    setTitle(post.title);
    setSlug(post.slug);
    setSeoTitle(post.seoTitle);
    setDescription(post.description);
    setExcerpt(post.excerpt);
    setCategory(post.category);
    setReadingTime(post.readingTime);
    setCoverImage(post.coverImage);
    setKeywordsText(post.keywords.join("، "));
    setRelatedSlugsText(post.relatedProductSlugs.join(", "));
    setSections(
      post.sections.length > 0
        ? post.sections.map((s) => ({
            heading: s.heading,
            paragraphsText: s.paragraphs.join("\n\n"),
            bulletsText: (s.bullets || []).join("\n"),
          }))
        : [{ heading: "", paragraphsText: "", bulletsText: "" }]
    );
  };

  const handleCoverUpload = async (file: File) => {
    const cfg = getSupabaseConfig(paymentSettings);
    if (!cfg) {
      onNotify("برای آپلود عکس، ابتدا Supabase را در تنظیمات متصل کنید.");
      return;
    }
    setUploadingCover(true);
    try {
      const prepared = await compressImageForUpload(file, 1400, 0.8);
      const res = await uploadFileToSupabaseStorage(cfg, prepared.file, "blog");
      if (res.ok && res.url) {
        setCoverImage(res.url);
        onNotify(
          `کاور فشرده و آپلود شد: ${formatFileSize(prepared.originalBytes)} ← ${formatFileSize(prepared.uploadedBytes)}`
        );
      } else {
        onNotify(res.error || "خطا در آپلود تصویر کاور");
      }
    } catch (error) {
      onNotify(error instanceof Error ? error.message : "آماده‌سازی تصویر ناموفق بود.");
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !excerpt.trim()) return;

    const today = new Date().toISOString().slice(0, 10);
    const cleanSlug =
      slug.trim() ||
      title
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9\u0600-\u06FF_-]/g, "") ||
      `post-${Date.now()}`;

    const parsedSections = sections
      .filter((s) => s.heading.trim() || s.paragraphsText.trim())
      .map((s) => {
        const paragraphs = s.paragraphsText
          .split(/\n+/)
          .map((p) => p.trim())
          .filter(Boolean);
        const bullets = s.bulletsText
          .split(/\n+/)
          .map((b) => b.trim())
          .filter(Boolean);
        return {
          heading: s.heading.trim() || title.trim(),
          paragraphs,
          ...(bullets.length > 0 ? { bullets } : {}),
        };
      });

    const keywords = keywordsText
      .split(/[,،]+/)
      .map((k) => k.trim())
      .filter(Boolean);

    const relatedProductSlugs = relatedSlugsText
      .split(/[,،]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingSlug) {
      updateBlogPost(editingSlug, {
        title: title.trim(),
        seoTitle: seoTitle.trim() || title.trim(),
        description: description.trim() || excerpt.trim(),
        excerpt: excerpt.trim(),
        category: category.trim() || "آموزش برش لیزر",
        readingTime: readingTime.trim() || "۵ دقیقه",
        coverImage: coverImage.trim() || "/previews/new-001.jpg",
        keywords,
        relatedProductSlugs,
        sections: parsedSections,
        updatedAt: today,
      });
      onNotify("مقاله ویرایش شد و در کلاد ذخیره شد.");
    } else {
      const newPost: BlogPost = {
        slug: cleanSlug,
        title: title.trim(),
        seoTitle: seoTitle.trim() || title.trim(),
        description: description.trim() || excerpt.trim(),
        excerpt: excerpt.trim(),
        category: category.trim() || "آموزش برش لیزر",
        readingTime: readingTime.trim() || "۵ دقیقه",
        publishedAt: today,
        updatedAt: today,
        coverImage: coverImage.trim() || "/previews/new-001.jpg",
        keywords,
        relatedProductSlugs,
        sections: parsedSections,
      };
      addBlogPost(newPost);
      onNotify("مقاله جدید منتشر و در کلاد ذخیره شد.");
    }

    resetForm();
  };

  const filteredPosts = blogPosts.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q)
    );
  });

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#0b0e15] p-5 space-y-3.5 h-fit"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-amber-400" />
            {editingSlug ? `ویرایش مقاله (${editingSlug})` : "انتشار مقاله جدید"}
          </h2>
          {editingSlug && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-gray-400 hover:text-white cursor-pointer"
            >
              انصراف
            </button>
          )}
        </div>

        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="عنوان مقاله (H1)"
          className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            type="text"
            dir="ltr"
            disabled={Boolean(editingSlug)}
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="slug (مثلاً dxf-laser-guide)"
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white font-[family-name:var(--font-mono)] disabled:opacity-50"
          />
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="دسته‌بندی مقاله"
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
          />
        </div>

        <input
          type="text"
          value={seoTitle}
          onChange={(e) => setSeoTitle(e.target.value)}
          placeholder="عنوان سئو (Meta Title گوگل)"
          className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
        />

        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="توضیحات متا (Meta Description گوگل)"
          className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white leading-6"
        />

        <textarea
          rows={2}
          required
          value={excerpt}
          onChange={(e) => setExcerpt(e.target.value)}
          placeholder="خلاصه مقاله (Excerpt)"
          className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white leading-6"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            type="text"
            value={readingTime}
            onChange={(e) => setReadingTime(e.target.value)}
            placeholder="زمان مطالعه (مثلاً ۵ دقیقه)"
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
          />
          <div className="flex items-center gap-2">
            <input
              type="text"
              dir="ltr"
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
              placeholder="/previews/new-001.jpg"
              className="flex-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <label className="inline-flex items-center gap-1 rounded-xl bg-cyan-500/15 px-3 py-2 text-[11px] font-bold text-cyan-300 hover:bg-cyan-500/25 cursor-pointer shrink-0">
              <Upload className="h-3.5 w-3.5" />
              {uploadingCover ? "..." : "آپلود"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={uploadingCover}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleCoverUpload(f);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
        </div>

        <input
          type="text"
          value={keywordsText}
          onChange={(e) => setKeywordsText(e.target.value)}
          placeholder="کلمات کلیدی سئو (با کاما جدا کنید)"
          className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
        />

        <input
          type="text"
          dir="ltr"
          value={relatedSlugsText}
          onChange={(e) => setRelatedSlugsText(e.target.value)}
          placeholder="اسلاگ محصولات مرتبط (مثلاً mandala-2418, mandala-2430)"
          className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white font-[family-name:var(--font-mono)]"
        />

        {/* Dynamic Sections */}
        <div className="space-y-3 border-t border-white/10 pt-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-300">بخش‌های محتوای مقاله</span>
            <button
              type="button"
              onClick={() =>
                setSections((prev) => [
                  ...prev,
                  { heading: "", paragraphsText: "", bulletsText: "" },
                ])
              }
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-white/20 cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              افزودن بخش
            </button>
          </div>

          {sections.map((sec, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-white/10 bg-white/[0.02] p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={sec.heading}
                  onChange={(e) =>
                    setSections((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, heading: e.target.value } : item
                      )
                    )
                  }
                  placeholder={`تیتر بخش ${idx + 1} (H2)`}
                  className="flex-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-white"
                />
                {sections.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setSections((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="text-rose-400 hover:text-rose-300 p-1 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <textarea
                rows={3}
                value={sec.paragraphsText}
                onChange={(e) =>
                  setSections((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, paragraphsText: e.target.value } : item
                    )
                  )
                }
                placeholder="پاراگراف‌های این بخش (هر خط جدید یک پاراگراف)"
                className="w-full rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-white leading-6"
              />
              <textarea
                rows={2}
                value={sec.bulletsText}
                onChange={(e) =>
                  setSections((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, bulletsText: e.target.value } : item
                    )
                  )
                }
                placeholder="نکات بولت‌دار (اختیاری - هر خط یک مورد)"
                className="w-full rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-white leading-6"
              />
            </div>
          ))}
        </div>

        <button
          type="submit"
          className="w-full rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-black hover:bg-amber-400 cursor-pointer"
        >
          {editingSlug ? "ذخیره و انتشار تغییرات مقاله" : "انتشار مقاله جدید"}
        </button>
      </form>

      {/* List */}
      <div className="lg:col-span-6 space-y-3">
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو در مقالات..."
            className="w-full rounded-xl border border-white/10 bg-[#0b0e15] pr-9 pl-3 py-2.5 text-xs text-white"
          />
        </div>

        <div className="space-y-3">
          {filteredPosts.map((post) => (
            <div
              key={post.slug}
              className="rounded-2xl border border-white/10 bg-[#0b0e15] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={post.coverImage}
                  alt={post.title}
                  className="h-14 w-20 rounded-xl object-cover bg-white/5 shrink-0"
                />
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-bold text-white line-clamp-1">
                    {post.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-400">
                    <span className="rounded bg-amber-500/15 px-2 py-0.5 text-amber-300">
                      {post.category}
                    </span>
                    <span dir="ltr" className="font-[family-name:var(--font-mono)]">
                      /blog/{post.slug}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <Link
                  href={`/blog/${post.slug}`}
                  className="rounded-lg border border-white/10 bg-white/5 p-2 text-gray-300 hover:text-white"
                  title="مشاهده"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => startEdit(post)}
                  className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 p-2 text-cyan-300 hover:bg-cyan-500/20 cursor-pointer"
                  title="ویرایش"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`مقاله «${post.title}» حذف شود؟`)) {
                      deleteBlogPost(post.slug);
                      onNotify("مقاله حذف شد.");
                    }
                  }}
                  className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                  title="حذف"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

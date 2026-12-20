"use client";

import React, { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { getSupabaseConfig } from "@/lib/db";
import {
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  Globe,
  RefreshCw,
  Rocket,
  Search,
  Sparkles,
} from "lucide-react";

const GH_PAT_STORAGE_KEY = "tarhdxf_gh_pat";
const GH_REPO_STORAGE_KEY = "tarhdxf_gh_repo";

function csvCell(value: string | number | undefined): string {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default function SeoManagerTab({
  onNotify,
}: {
  onNotify: (msg: string) => void;
}) {
  const { products, siteConfig, paymentSettings, updateSiteConfig } = useStore();

  const [seoTitle, setSeoTitle] = useState(siteConfig.seoTitle || "");
  const [seoDescription, setSeoDescription] = useState(
    siteConfig.seoDescription || ""
  );
  const [seoKeywordsText, setSeoKeywordsText] = useState(
    (siteConfig.seoKeywords || []).join("، ")
  );
  const [ogImage, setOgImage] = useState(siteConfig.ogImage || "/previews/new-001.jpg");
  const [imageAltTemplate, setImageAltTemplate] = useState(
    siteConfig.imageAltTemplate ||
      "{title} - فایل آماده DXF {category} مناسب {machines}"
  );
  const [clustersText, setClustersText] = useState(
    (siteConfig.keywordClusters || []).join("\n")
  );

  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [ghPat, setGhPat] = useState("");
  const [ghRepo, setGhRepo] = useState("alisa1368/tarhdxf");
  const [deploying, setDeploying] = useState(false);

  useEffect(() => {
    setSeoTitle(siteConfig.seoTitle || "");
    setSeoDescription(siteConfig.seoDescription || "");
    setSeoKeywordsText((siteConfig.seoKeywords || []).join("، "));
    setOgImage(siteConfig.ogImage || "/previews/new-001.jpg");
    setImageAltTemplate(
      siteConfig.imageAltTemplate ||
        "{title} - فایل آماده DXF {category} مناسب {machines}"
    );
    setClustersText((siteConfig.keywordClusters || []).join("\n"));
  }, [siteConfig]);

  useEffect(() => {
    try {
      const savedPat = localStorage.getItem(GH_PAT_STORAGE_KEY);
      const savedRepo = localStorage.getItem(GH_REPO_STORAGE_KEY);
      if (savedPat) setGhPat(savedPat);
      if (savedRepo) setGhRepo(savedRepo);
    } catch {
      // ignore
    }
  }, []);

  const cfg = getSupabaseConfig(paymentSettings);
  const liveTorobUrl = cfg
    ? `${cfg.url}/functions/v1/torob-feed`
    : "https://jzzpbmciaqbpqvhvhvzj.supabase.co/functions/v1/torob-feed";
  const staticTorobUrl = "https://tarhdxf.ir/torob-products.json";

  const copyText = async (val: string, key: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedUrl(key);
      setTimeout(() => setCopiedUrl(null), 1800);
      onNotify("آدرس در حافظه کپی شد.");
    } catch {
      onNotify("کپی خودکار انجام نشد؛ لطفاً دستی کپی کنید.");
    }
  };

  const handleSaveSeo = (e: React.FormEvent) => {
    e.preventDefault();
    const seoKeywords = seoKeywordsText
      .split(/[,،]+/)
      .map((k) => k.trim())
      .filter(Boolean);
    const keywordClusters = clustersText
      .split(/\n+/)
      .map((c) => c.trim())
      .filter(Boolean);

    updateSiteConfig({
      seoTitle: seoTitle.trim(),
      seoDescription: seoDescription.trim(),
      seoKeywords,
      ogImage: ogImage.trim(),
      imageAltTemplate: imageAltTemplate.trim(),
      keywordClusters,
    });
    onNotify("تنظیمات سئو ذخیره و به کلاد ارسال شد.");
  };

  const handleDownloadTorobJson = () => {
    const base = "https://tarhdxf.ir";
    const payload = {
      products: products.map((p) => ({
        page_url: `${base}/product/${p.slug}/`,
        title: p.title,
        price: Math.round(p.price * 10),
        ...(p.originalPrice && p.originalPrice > p.price
          ? { old_price: Math.round(p.originalPrice * 10) }
          : {}),
        availability: "instock",
        category_name: p.category,
        image_url: p.previewImage
          ? p.previewImage.startsWith("http")
            ? p.previewImage
            : `${base}${p.previewImage}`
          : `${base}/previews/new-001.jpg`,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "torob-products.json";
    a.click();
    URL.revokeObjectURL(url);
    onNotify("فایل torob-products.json با اطلاعات به‌روز دانلود شد.");
  };

  const handleDownloadDigikalaCsv = () => {
    const base = "https://tarhdxf.ir";
    const headers = [
      "شناسه محصول",
      "عنوان محصول",
      "دسته‌بندی",
      "قیمت (تومان)",
      "قیمت قبل از تخفیف (تومان)",
      "وضعیت موجودی",
      "لینک محصول",
      "لینک تصویر",
      "فرمت‌ها",
      "دستگاه‌های سازگار",
      "ابعاد",
      "توضیحات",
    ];
    const rows = products.map((p) => [
      csvCell(p.id),
      csvCell(p.title),
      csvCell(p.category),
      csvCell(p.price),
      csvCell(p.originalPrice ?? ""),
      csvCell("موجود"),
      csvCell(`${base}/product/${p.slug}/`),
      csvCell(
        p.previewImage
          ? p.previewImage.startsWith("http")
            ? p.previewImage
            : `${base}${p.previewImage}`
          : ""
      ),
      csvCell(p.formats.join(" / ")),
      csvCell(p.machines.join(" / ")),
      csvCell(p.dimensions),
      csvCell(p.description),
    ]);

    const csvContent =
      "\uFEFF" + [headers.map(csvCell).join(","), ...rows.map((r) => r.join(","))].join("\r\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "digikala-products.csv";
    a.click();
    URL.revokeObjectURL(url);
    onNotify("فایل CSV استاندارد دیجی‌کالا دانلود شد.");
  };

  const handleTriggerGithubRebuild = async () => {
    const token = ghPat.trim();
    const repo = ghRepo.trim();
    if (!token || !repo.includes("/")) {
      onNotify("لطفاً نام مخزن (owner/repo) و GitHub Token (PAT) را وارد کنید.");
      return;
    }
    try {
      localStorage.setItem(GH_PAT_STORAGE_KEY, token);
      localStorage.setItem(GH_REPO_STORAGE_KEY, repo);
    } catch {
      // ignore
    }

    setDeploying(true);
    try {
      const res = await fetch(
        `https://api.github.com/repos/${repo}/actions/workflows/deploy.yml/dispatches`,
        {
          method: "POST",
          headers: {
            Accept: "application/vnd.github+json",
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ ref: "main" }),
        }
      );
      if (res.ok || res.status === 204) {
        onNotify("بیلد و انتشار مجدد سایت در GitHub Actions با موفقیت شروع شد!");
      } else {
        const txt = await res.text();
        onNotify(`خطا در ارسال دستور بیلد (HTTP ${res.status}): ${txt.slice(0, 120)}`);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "خطا در ارتباط با GitHub");
    } finally {
      setDeploying(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Site-wide SEO & Keyword Clusters */}
      <form
        onSubmit={handleSaveSeo}
        className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#0b0e15] p-6 space-y-4"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h2 className="text-base font-black text-white flex items-center gap-2">
              <Search className="h-4 w-4 text-amber-400" />
              مدیریت سئو و کلمات کلیدی کلاه‌سفید (Google SEO)
            </h2>
            <p className="text-[11px] text-gray-400 mt-1">
              تنظیمات متای سراسری، الگوی تگ Alt تصاویر برای گوگل ایمیجز و خوشه‌های کلیدواژه تخصصی
            </p>
          </div>
        </div>

        <div>
          <label className="block text-[11px] text-gray-400 mb-1">
            عنوان سئو صفحه اصلی (Title Tag)
          </label>
          <input
            type="text"
            value={seoTitle}
            onChange={(e) => setSeoTitle(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
          />
        </div>

        <div>
          <label className="block text-[11px] text-gray-400 mb-1">
            توضیحات متا (Meta Description)
          </label>
          <textarea
            rows={3}
            value={seoDescription}
            onChange={(e) => setSeoDescription(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white leading-6"
          />
        </div>

        <div>
          <label className="block text-[11px] text-gray-400 mb-1">
            کلمات کلیدی اصلی سایت (با کاما جدا کنید)
          </label>
          <textarea
            rows={2}
            value={seoKeywordsText}
            onChange={(e) => setSeoKeywordsText(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white leading-6"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] text-gray-400 mb-1">
              تصویر پیش‌فرض اشتراک‌گذاری (OG Image)
            </label>
            <input
              type="text"
              dir="ltr"
              value={ogImage}
              onChange={(e) => setOgImage(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white font-[family-name:var(--font-mono)]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-gray-400 mb-1">
              الگوی Alt تصاویر (گوگل ایمیجز)
            </label>
            <input
              type="text"
              value={imageAltTemplate}
              onChange={(e) => setImageAltTemplate(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] text-amber-300 mb-1 flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5" />
            خوشه‌های کلیدواژه تخصصی حوزه لیزر و CNC (هر خط یک عبارت هدف)
          </label>
          <textarea
            rows={5}
            value={clustersText}
            onChange={(e) => setClustersText(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white leading-6"
          />
        </div>

        <button
          type="submit"
          className="rounded-xl bg-amber-500 px-6 py-2.5 text-xs font-bold text-black hover:bg-amber-400 cursor-pointer"
        >
          ذخیره تنظیمات سئو در کلاد
        </button>
      </form>

      {/* Right: Torob, Digikala & GitHub Actions Rebuild */}
      <div className="lg:col-span-5 space-y-5">
        {/* Torob & Digikala */}
        <div className="rounded-2xl border border-cyan-500/30 bg-[#0b0e15] p-5 space-y-4">
          <h3 className="text-sm font-black text-cyan-300 flex items-center gap-2">
            <Globe className="h-4 w-4" />
            اتصال به ترب (Torob) و دیجی‌کالا (Digikala)
          </h3>

          <div className="space-y-2">
            <p className="text-[11px] text-gray-300">
              آدرس فید زنده ترب (مستقیم از دیتابیس Supabase — بدون نیاز به بیلد مجدد):
            </p>
            <div className="flex items-center gap-2">
              <code
                dir="ltr"
                className="flex-1 rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-[11px] text-amber-300 font-[family-name:var(--font-mono)] truncate"
              >
                {liveTorobUrl}
              </code>
              <button
                type="button"
                onClick={() => void copyText(liveTorobUrl, "live")}
                className="rounded-xl border border-white/10 bg-white/5 p-2 text-gray-300 hover:text-white cursor-pointer"
              >
                {copiedUrl === "live" ? (
                  <Check className="h-4 w-4 text-emerald-400" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] text-gray-400">
              آدرس فایل استاتیک پشتیبان در هاست:
            </p>
            <div className="flex items-center gap-2">
              <code
                dir="ltr"
                className="flex-1 rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-[11px] text-gray-300 font-[family-name:var(--font-mono)] truncate"
              >
                {staticTorobUrl}
              </code>
              <button
                type="button"
                onClick={() => void copyText(staticTorobUrl, "static")}
                className="rounded-xl border border-white/10 bg-white/5 p-2 text-gray-300 hover:text-white cursor-pointer"
              >
                {copiedUrl === "static" ? (
                  <Check className="h-4 w-4 text-emerald-400" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleDownloadTorobJson}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 py-2.5 text-xs font-bold text-cyan-300 hover:bg-cyan-500/20 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              دانلود torob-products.json
            </button>
            <button
              type="button"
              onClick={handleDownloadDigikalaCsv}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
            >
              <FileSpreadsheet className="h-4 w-4" />
              خروجی اکسل/CSV دیجی‌کالا
            </button>
          </div>
        </div>

        {/* GitHub Actions Rebuild Trigger */}
        <div className="rounded-2xl border border-white/10 bg-[#0b0e15] p-5 space-y-3">
          <h3 className="text-sm font-black text-white flex items-center gap-2">
            <Rocket className="h-4 w-4 text-amber-400" />
            بازسازی استاتیک سایت (GitHub Pages Rebuild)
          </h3>
          <p className="text-[11px] text-gray-400 leading-6">
            تغییرات محصولات و مقالات بلافاصله در کلاد ذخیره و نمایش داده می‌شوند؛ اما برای به‌روزرسانی متای استاتیک و Sitemap گوگل، می‌توانید با یک کلیک بیلد مجدد GitHub Actions را اجرا کنید (توکن فقط در مرورگر خودتان ذخیره می‌شود).
          </p>
          <input
            type="text"
            dir="ltr"
            value={ghRepo}
            onChange={(e) => setGhRepo(e.target.value)}
            placeholder="owner/repo (مثلاً alisa1368/tarhdxf)"
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white font-[family-name:var(--font-mono)]"
          />
          <input
            type="password"
            dir="ltr"
            value={ghPat}
            onChange={(e) => setGhPat(e.target.value)}
            placeholder="GitHub Personal Access Token (workflow scope)"
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white font-[family-name:var(--font-mono)]"
          />
          <button
            type="button"
            disabled={deploying}
            onClick={() => void handleTriggerGithubRebuild()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 py-2.5 text-xs font-bold text-white hover:bg-white/20 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${deploying ? "animate-spin" : ""}`} />
            {deploying ? "در حال ارسال دستور بیلد..." : "شروع بیلد و انتشار مجدد سایت"}
          </button>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useMembership, memberPrice } from "@/lib/membership";
import { isFreeProduct, productDescription } from "@/lib/freeProducts";
import FreeDownload from "./FreeDownload";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { DxfProduct } from "@/types";
import { formatToman, useStore } from "@/lib/store";
import { downloadSampleDxf } from "@/lib/dxfGenerator";
import { productImageAlt } from "@/lib/productImageAlt";
import { getCategoryHref } from "@/lib/siteNavigation";
import ProductArtwork from "./ProductArtwork";
import DxfSvgThumb from "@/components/DxfSvgThumb";
import StlPreview from "@/components/StlPreview";
import {
  CheckCircle2,
  Cpu,
  Download,
  Layers,
  Ruler,
  ShoppingCart,
  Star,
  Check,
  ArrowRight,
  Heart,
  Share2,
  Maximize2,
  X,
  Code2,
  MessageSquare,
  HelpCircle,
  Send,
  FileCode2,
} from "lucide-react";

interface Props {
  product: DxfProduct;
  related: DxfProduct[];
}

export default function ProductDetailClient({ product, related }: Props) {
  const {
    products,
    catalogLoaded,
    addToCart,
    setIsCartOpen,
    wishlistIds,
    toggleWishlist,
    productReviews,
    addProductReview,
    paymentSettings,
    currentUser,
    siteConfig,
  } = useStore();

  const [license, setLicense] = useState<"personal" | "commercial">("personal");
  const [added, setAdded] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Review / Q&A form state
  const [reviewKind, setReviewKind] = useState<"review" | "question">("review");
  const [authorName, setAuthorName] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewError, setReviewError] = useState("");

  useEffect(() => {
    if (currentUser?.name) {
      setAuthorName((prev) => prev || currentUser.name);
    }
  }, [currentUser]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxOpen]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const liveProduct = catalogLoaded
    ? products.find((p) => p.id === product.id || p.slug === product.slug) ?? product
    : product;
  const liveRelated = catalogLoaded ? related.map(
    (item) => products.find((p) => p.id === item.id) ?? item
  ) : related;

  const isWishlisted = wishlistIds.includes(liveProduct.id);
  const itemReviews = productReviews.filter(
    (r) => r.productId === liveProduct.id
  );
  const ratedReviews = itemReviews.filter((r) => r.kind === "review");
  const avgUserRating =
    ratedReviews.length > 0
      ? ratedReviews.reduce((sum, r) => sum + r.rating, 0) / ratedReviews.length
      : null;

  const plan = useMembership(paymentSettings);
  const subscriptionPrice = memberPrice(liveProduct, plan);
  const finalPrice = Math.round(
    liveProduct.price * (license === "commercial" ? 1.8 : 1)
  );

  const handleAdd = () => {
    addToCart(liveProduct, license);
    setAdded(true);
    setIsCartOpen(true);
    setTimeout(() => setAdded(false), 1800);
  };

  const handleShare = async () => {
    const url =
      typeof window !== "undefined" ? window.location.href : "";
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      showToast("لینک طرح کپی شد");
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = url;
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand("copy");
        showToast("لینک طرح کپی شد");
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const handleToggleWishlist = () => {
    toggleWishlist(liveProduct.id);
    showToast(
      isWishlisted
        ? "طرح از علاقه‌مندی‌ها حذف شد"
        : "طرح به علاقه‌مندی‌ها اضافه شد"
    );
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !comment.trim()) {
      setReviewError("لطفاً نام و متن دیدگاه یا سوال خود را وارد کنید.");
      return;
    }
    setReviewError("");
    addProductReview({
      productId: liveProduct.id,
      authorName: authorName.trim(),
      rating,
      comment: comment.trim(),
      kind: reviewKind,
    });
    setComment("");
    setRating(5);
    showToast(
      reviewKind === "review"
        ? "دیدگاه شما با موفقیت ثبت شد"
        : "سوال فنی شما با موفقیت ثبت شد"
    );
  };

  return (
    <div className="product-detail mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] inline-flex items-center gap-2 rounded-2xl bg-[var(--dk-text)] px-5 py-3 text-xs font-bold text-white shadow-xl"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-[var(--dk-muted)]">
        <Link href="/" className="hover:text-[var(--dk-red)]">
          فروشگاه tarhdxf
        </Link>
        <span>/</span>
        <Link
          href={getCategoryHref(liveProduct.category)}
          className="hover:text-[var(--dk-red)]"
        >
          {liveProduct.category}
        </Link>
        <span>/</span>
        <span className="text-[var(--dk-text)] font-semibold line-clamp-1">
          {liveProduct.title}
        </span>
      </nav>

      {/* Main Product Card */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 rounded-3xl border border-[var(--dk-border)] bg-white p-5 sm:p-8 shadow-sm">
        {/* Image / Preview */}
        <div className="lg:col-span-6 space-y-3">
          {liveProduct.formats.includes("STL") && liveProduct.previewStlUrl && <StlPreview url={liveProduct.previewStlUrl} />}
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label="بزرگ‌نمایی تصویر پیش‌نمایش طرح"
            className="group relative block w-full overflow-hidden rounded-2xl bg-[var(--dk-bg)] aspect-square border border-[var(--dk-border)] cursor-zoom-in text-right"
          >
            <ProductArtwork product={liveProduct} priority alt={productImageAlt(liveProduct, siteConfig.imageAltTemplate)} />
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 rounded-xl bg-black/70 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-xs opacity-0 group-focus-visible:opacity-100 group-hover:opacity-100 transition">
              <Maximize2 className="h-3.5 w-3.5" />
              بزرگ‌نمایی تصویر
            </span>
          </button>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              {liveProduct.formats.map((f) => (
                <span
                  key={f}
                  className="font-[family-name:var(--font-mono)] rounded-lg border border-[var(--dk-border)] bg-[var(--dk-bg)] px-3 py-1 text-xs font-bold text-[var(--dk-secondary)]"
                >
                  {f}
                </span>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleWishlist}
                aria-pressed={isWishlisted}
                aria-label={
                  isWishlisted ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"
                }
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  isWishlisted
                    ? "border-[var(--dk-red)]/40 bg-[var(--dk-red)]/10 text-[var(--dk-red)]"
                    : "border-[var(--dk-border)] bg-[var(--dk-bg)] text-[var(--dk-secondary)] hover:border-[var(--dk-red)]/40 hover:text-[var(--dk-red)]"
                }`}
              >
                <Heart
                  className={`h-3.5 w-3.5 ${
                    isWishlisted ? "fill-[var(--dk-red)] text-[var(--dk-red)]" : ""
                  }`}
                />
                {isWishlisted ? "نشان‌شده" : "علاقه‌مندی"}
              </button>

              <button
                type="button"
                onClick={handleShare}
                aria-label="اشتراک‌گذاری و کپی لینک طرح"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--dk-border)] bg-[var(--dk-bg)] px-3 py-1.5 text-xs font-bold text-[var(--dk-secondary)] hover:border-[var(--dk-red)]/40 hover:text-[var(--dk-red)] transition cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
                اشتراک‌گذاری
              </button>
            </div>
          </div>
          {!isFreeProduct(liveProduct) && <a href="#purchase-options" className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[var(--dk-red)] px-4 text-sm font-bold text-white lg:hidden">
            انتخاب لایسنس و مشاهده قیمت
          </a>}
        </div>

        {/* Details & Buy */}
        <div className="lg:col-span-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-[var(--dk-red)]/10 px-3 py-1 font-bold text-[var(--dk-red)]">
                {liveProduct.category}
              </span>
              {liveProduct.cutReady ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/70 bg-emerald-50 px-3 py-1 font-bold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" /> خطوط بسته (Cut-Ready)
                </span>
              ) : (
                <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 font-bold text-amber-800">
                  فایل برداری • بررسی نهایی پیش از برش
                </span>
              )}
              {avgUserRating !== null && (
                <span className="inline-flex items-center gap-1 font-bold text-[var(--dk-secondary)] mr-auto">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  {avgUserRating.toLocaleString("fa-IR", { maximumFractionDigits: 1 })} ({ratedReviews.length.toLocaleString("fa-IR")} امتیاز)
                </span>
              )}
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-[var(--dk-text)] leading-snug">
              {liveProduct.title}
            </h1>

            {isFreeProduct(liveProduct) && <div id="purchase-options" className="scroll-mt-40 space-y-2">
              <FreeDownload id={liveProduct.id} />
              <p className="text-center text-xs text-emerald-800">دانلود فایل اصلی بدون ثبت‌نام</p>
            </div>}

            <p className="text-xs sm:text-sm text-[var(--dk-secondary)] leading-7">
              {productDescription(liveProduct)}
            </p>

            {/* Upgraded Engineering Specs Table */}
            <div className="rounded-2xl border border-[var(--dk-border)] bg-[var(--dk-bg)] p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--dk-border)] pb-2">
                <span className="text-xs font-extrabold text-[var(--dk-text)]">
                  مشخصات فنی و مهندسی فایل
                </span>
                <span className={`inline-flex items-center gap-1 text-[11px] font-bold ${liveProduct.cutReady ? "text-emerald-700" : "text-amber-700"}`}>
                  {liveProduct.cutReady && <CheckCircle2 className="h-3.5 w-3.5" />}
                  {liveProduct.cutReady ? "آماده برش صنعتی" : "فایل برداری قابل بررسی"}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="flex items-center gap-2.5 rounded-xl bg-white p-2.5 border border-[var(--dk-border)]/80">
                  <Ruler className="h-4 w-4 text-[var(--dk-red)] shrink-0" />
                  <div>
                    <span className="block text-[10px] text-[var(--dk-placeholder)]">
                      ابعاد استاندارد
                    </span>
                    <strong dir="auto" className="text-sm text-[var(--dk-text)]">
                      {liveProduct.dimensions}
                    </strong>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 rounded-xl bg-white p-2.5 border border-[var(--dk-border)]/80">
                  <Layers className="h-4 w-4 text-[var(--dk-red)] shrink-0" />
                  <div>
                    <span className="block text-[10px] text-[var(--dk-placeholder)]">
                      ضخامت پیشنهادی
                    </span>
                    <strong className="text-[var(--dk-text)]">
                      {liveProduct.recommendedThickness}
                    </strong>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 rounded-xl bg-white p-2.5 border border-[var(--dk-border)]/80">
                  <FileCode2 className="h-4 w-4 text-[var(--dk-red)] shrink-0" />
                  <div>
                    <span className="block text-[10px] text-[var(--dk-placeholder)]">
                      فرمت‌های موجود در پکیج
                    </span>
                    <strong
                      dir="ltr"
                      className="font-[family-name:var(--font-mono)] text-[var(--dk-text)]"
                    >
                      {liveProduct.formats.join(" / ")}
                    </strong>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 rounded-xl bg-white p-2.5 border border-[var(--dk-border)]/80">
                  <Cpu className="h-4 w-4 text-[var(--dk-red)] shrink-0" />
                  <div>
                    <span className="block text-[10px] text-[var(--dk-placeholder)]">
                      دستگاه‌های برش سازگار
                    </span>
                    <strong className="text-[var(--dk-text)]">
                      {liveProduct.machines.length ? liveProduct.machines.join("، ") : "سازگاری دستگاه نیازمند بررسی است"}
                    </strong>
                  </div>
                </div>

                <div className="sm:col-span-2 flex items-center gap-2.5 rounded-xl bg-white p-2.5 border border-[var(--dk-border)]/80">
                  <Code2 className="h-4 w-4 text-[var(--dk-red)] shrink-0" />
                  <div>
                    <span className="block text-[10px] text-[var(--dk-placeholder)]">
                      نرم‌افزارهای سازگار
                    </span>
                    <strong
                      dir="ltr"
                      className="font-[family-name:var(--font-mono)] text-[var(--dk-text)]"
                    >
                      AutoCAD / LightBurn / RDWorks / CorelDRAW
                    </strong>
                  </div>
                </div>
              </div>

              {!isFreeProduct(liveProduct) && liveProduct.formats.includes("DXF") && <button
                type="button"
                onClick={() =>
                  downloadSampleDxf(
                    `${liveProduct.slug}-sample.dxf`,
                    liveProduct.pattern
                  )
                }
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-600/40 bg-emerald-50 py-2.5 text-xs font-extrabold text-emerald-700 hover:bg-emerald-600 hover:text-white transition cursor-pointer"
              >
                <Download className="h-4 w-4" />
                دانلود نمونه تست رایگان DXF
              </button>}
            </div>

            {/* License selector */}
            {!isFreeProduct(liveProduct) && (
              <div id="purchase-options" className="scroll-mt-40 space-y-2">
                <span className="text-xs font-bold text-[var(--dk-text)]">
                  انتخاب نوع لایسنس:
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    aria-pressed={license === "personal"}
                    onClick={() => setLicense("personal")}
                    className={`rounded-xl border p-3 text-right transition cursor-pointer ${
                      license === "personal"
                        ? "border-[var(--dk-red)] bg-[var(--dk-red)]/5"
                        : "border-[var(--dk-border)] hover:border-[var(--dk-red)]/40"
                    }`}
                  >
                    <p className="text-xs font-bold text-[var(--dk-text)]">
                      لایسنس شخصی / تک‌کارگاه
                    </p>
                    <p className="text-[10px] text-[var(--dk-muted)] mt-0.5">
                      استفاده در یک کارگاه (فایل دانلودی آماده برش)
                    </p>
                  </button>
                  <button
                    type="button"
                    aria-pressed={license === "commercial"}
                    onClick={() => setLicense("commercial")}
                    className={`rounded-xl border p-3 text-right transition cursor-pointer ${
                      license === "commercial"
                        ? "border-[var(--dk-red)] bg-[var(--dk-red)]/5"
                        : "border-[var(--dk-border)] hover:border-[var(--dk-red)]/40"
                    }`}
                  >
                    <p className="text-xs font-bold text-[var(--dk-text)]">
                      لایسنس تجاری و تولید انبوه (۱.۸×)
                    </p>
                    <p className="text-[10px] text-[var(--dk-muted)] mt-0.5">
                      مجوز تولید انبوه و فروش محصول نهایی
                    </p>
                  </button>
                </div>
              </div>
            )}
          </div>

          {!isFreeProduct(liveProduct) && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--dk-soft)] pt-4">
            <div>
              {liveProduct.originalPrice && license === "personal" && (
                <span className="block text-xs text-[#a1a3a8] line-through tabular-nums">
                  {formatToman(liveProduct.originalPrice)}
                </span>
              )}
              <span className="text-2xl font-black text-[var(--dk-text)] tabular-nums">
                {formatToman(finalPrice)}
              </span>
              {license === "personal" && subscriptionPrice !== liveProduct.price && <span className="block text-sm font-bold text-emerald-700">قیمت فعلی {formatToman(subscriptionPrice)}</span>}
            </div>

            <button
              type="button"
              onClick={handleAdd}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--dk-red)] px-6 py-3 text-sm font-extrabold text-white hover:bg-[var(--dk-red-dark)] transition cursor-pointer"
            >
              {added ? (
                <>
                  <Check className="h-4 w-4" />
                  به سبد اضافه شد
                </>
              ) : (
                <>
                  <ShoppingCart className="h-4 w-4" />
                  خرید و دانلود آنی {liveProduct.formats.join(" / ")}
                </>
              )}
            </button>
          </div>
          )}
        </div>
      </div>

      {/* Reviews & Q&A Section (No fake/pre-seeded reviews) */}
      <section className="rounded-3xl border border-[var(--dk-border)] bg-white p-5 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--dk-soft)] pb-4">
          <div className="space-y-1">
            <h2 className="text-base sm:text-lg font-black text-[var(--dk-text)] flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-[var(--dk-red)]" />
              دیدگاه کاربران و پرسش‌های فنی
            </h2>
            <p className="text-xs text-[var(--dk-muted)]">
              تجربه برش خود یا سوالات فنی درباره این طرح DXF را با دیگر کارگاه‌ها به اشتراک بگذارید.
            </p>
          </div>
          <span className="rounded-full bg-[var(--dk-bg)] px-3 py-1 text-xs font-bold text-[var(--dk-secondary)] tabular-nums">
            {itemReviews.length.toLocaleString("fa-IR")} دیدگاه و پرسش
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Submission Form */}
          <form
            onSubmit={handleReviewSubmit}
            className="lg:col-span-5 rounded-2xl border border-[var(--dk-border)] bg-[var(--dk-bg)] p-4 sm:p-5 space-y-4 h-fit"
          >
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-white p-1 border border-[var(--dk-border)] text-xs">
              <button
                type="button"
                onClick={() => setReviewKind("review")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-bold transition cursor-pointer ${
                  reviewKind === "review"
                    ? "bg-[var(--dk-red)] text-white"
                    : "text-[var(--dk-muted)] hover:text-[var(--dk-text)]"
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5" />
                ثبت دیدگاه
              </button>
              <button
                type="button"
                onClick={() => setReviewKind("question")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-bold transition cursor-pointer ${
                  reviewKind === "question"
                    ? "bg-[var(--dk-red)] text-white"
                    : "text-[var(--dk-muted)] hover:text-[var(--dk-text)]"
                }`}
              >
                <HelpCircle className="h-3.5 w-3.5" />
                پرسش فنی
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--dk-secondary)] mb-1.5">
                نام و نام خانوادگی *
              </label>
              <input
                type="text"
                required
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="مثلاً علی رضایی"
                className="w-full rounded-xl border border-[var(--dk-border)] bg-white px-3.5 py-2.5 text-sm text-[var(--dk-text)] focus:border-[var(--dk-red)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--dk-red-dark)]"
              />
            </div>

            {reviewKind === "review" && (
              <div>
                <span className="block text-xs font-bold text-[var(--dk-secondary)] mb-1.5">
                  امتیاز شما به این طرح:
                </span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`امتیاز ${star} از ۵`}
                      className="rounded-lg p-1 hover:bg-white transition cursor-pointer"
                    >
                      <Star
                        className={`h-6 w-6 transition ${
                          star <= rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-[#c0c2c5]"
                        }`}
                      />
                    </button>
                  ))}
                  <span className="mr-2 text-xs font-bold text-[var(--dk-secondary)] tabular-nums">
                    {rating.toLocaleString("fa-IR")} از ۵
                  </span>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[var(--dk-secondary)] mb-1.5">
                {reviewKind === "review" ? "متن دیدگاه *" : "سوال فنی شما *"}
              </label>
              <textarea
                rows={4}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={
                  reviewKind === "review"
                    ? "کیفیت خطوط، نتیجه برش روی ورق یا تجربه استفاده در نرم‌افزار..."
                    : "مثلاً سوال درباره ضخامت ورق یا تغییر ابعاد..."
                }
                className="w-full rounded-xl border border-[var(--dk-border)] bg-white px-3.5 py-2.5 text-sm text-[var(--dk-text)] focus:border-[var(--dk-red)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--dk-red-dark)]"
              />
            </div>

            {reviewError && (
              <p className="text-xs font-semibold text-[var(--dk-red)]">
                {reviewError}
              </p>
            )}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--dk-red)] py-2.5 text-xs font-extrabold text-white hover:bg-[var(--dk-red-dark)] transition cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              {reviewKind === "review" ? "ارسال دیدگاه" : "ارسال پرسش فنی"}
            </button>
          </form>

          {/* Submitted Reviews / Questions List */}
          <div className="lg:col-span-7 space-y-3">
            {itemReviews.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#d0d0d5] bg-[#f9f9fa] py-14 px-6 text-center space-y-2">
                <MessageSquare className="h-8 w-8 text-[#c0c2c5]" />
                <p className="text-sm font-bold text-[var(--dk-secondary)]">
                  هنوز دیدگاه یا پرسشی برای این طرح ثبت نشده است.
                </p>
                <p className="text-xs text-[var(--dk-placeholder)]">
                  اولین نفری باشید که نظر یا سوال فنی خود را درباره این فایل DXF ثبت می‌کند.
                </p>
              </div>
            ) : (
              itemReviews.map((rev) => (
                <article
                  key={rev.id}
                  className="rounded-2xl border border-[var(--dk-border)] bg-[#f9f9fa] p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-[var(--dk-text)]">
                        {rev.authorName}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          rev.kind === "question"
                            ? "bg-blue-50 text-blue-700 border border-blue-200/70"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                        }`}
                      >
                        {rev.kind === "question" ? "پرسش فنی" : "دیدگاه"}
                      </span>
                    </div>
                    <span className="text-[11px] text-[var(--dk-placeholder)]">
                      {rev.createdAt}
                    </span>
                  </div>

                  {rev.kind === "review" && (
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-3.5 w-3.5 ${
                            star <= rev.rating
                              ? "fill-amber-400 text-amber-400"
                              : "text-[#d0d0d5]"
                          }`}
                        />
                      ))}
                    </div>
                  )}

                  <p className="text-xs leading-6 text-[var(--dk-secondary)] whitespace-pre-line">
                    {rev.comment}
                  </p>
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[var(--dk-text)]">
              طرح‌های مشابه در این دسته‌بندی
            </h2>
            <Link
              href="/#catalog"
              className="inline-flex items-center gap-1 text-xs font-bold text-[var(--dk-red)]"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              همه طرح‌ها
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {liveRelated.map((item) => (
              <Link
                key={item.id}
                href={`/product/${item.slug}`}
                className="rounded-2xl border border-[var(--dk-border)] bg-white p-4 hover:shadow-md transition space-y-2"
              >
                <div className="aspect-square rounded-xl bg-[var(--dk-bg)] overflow-hidden">
                  <ProductArtwork product={item} alt={productImageAlt(item, siteConfig.imageAltTemplate)} />
                </div>
                <p className="text-xs font-bold text-[var(--dk-text)] line-clamp-1">
                  {item.title}
                </p>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-black text-[var(--dk-red)]">
                    {isFreeProduct(item) ? "رایگان" : formatToman(item.price)}
                  </span>
                  <span className="text-[11px] text-[var(--dk-muted)]">{item.category}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Full-Screen Image Zoom / Lightbox Modal */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`بزرگ‌نمایی پیش‌نمایش ${liveProduct.title}`}
            className="relative flex max-h-[92vh] w-full max-w-5xl flex-col rounded-3xl bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[var(--dk-soft)] pb-3 mb-3">
              <span className="text-xs sm:text-sm font-extrabold text-[var(--dk-text)] line-clamp-1">
                {liveProduct.title}
              </span>
              <button
                type="button"
                aria-label="بستن"
                onClick={() => setLightboxOpen(false)}
                className="rounded-xl border border-[var(--dk-border)] bg-[var(--dk-bg)] p-2 text-[var(--dk-secondary)] hover:bg-[var(--dk-border)] transition cursor-pointer shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex flex-1 items-center justify-center overflow-auto rounded-2xl bg-[var(--dk-bg)] p-2 min-h-[300px]">
              {liveProduct.previewImage ? (
                <img
                  src={liveProduct.previewImage}
                  alt={`نمای بزرگ ${productImageAlt(liveProduct, siteConfig.imageAltTemplate)}`}
                  width={1200}
                  height={900}
                  className="max-h-[75vh] w-auto object-contain rounded-xl bg-white"
                />
              ) : (
                <div className="w-full max-w-2xl p-6">
                  <DxfSvgThumb pattern={liveProduct.pattern} />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

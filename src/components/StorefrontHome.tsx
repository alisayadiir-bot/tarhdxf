"use client";

import { useMembership, memberPrice } from "@/lib/membership";
import { isFreeProduct } from "@/lib/freeProducts";
import { usePublicCatalog } from "@/lib/usePublicCatalog";
import FreeDownload from "./FreeDownload";
import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { getResourceNavigation, getCatalogNavigation, getCategoryHref, getCategoryNames } from "@/lib/siteNavigation";
import { formatToman, useStore } from "@/lib/store";
import { normalizeDigits } from "@/lib/smsParser";
import { createProductSearch } from "@/lib/productSearch";
import { productImageAlt } from "@/lib/productImageAlt";
import { DxfProduct, MachineType } from "@/types";
import ProductArtwork from "./ProductArtwork";
import ProductPreviewModal from "@/components/ProductPreviewModal";
import AdBannerSlot from "@/components/AdBannerSlot";
import { DiscountCarousel } from "@/components/DiscountOffers";
import {
  Sparkles,
  Search,
  ShoppingCart,
  Download,
  Star,
  CheckCircle2,
  Check,
  ArrowLeft,
  SlidersHorizontal,
  PenTool,
  DoorOpen,
  Shield,
  Grid,
  Frame,
  Compass,
  Armchair,
  Percent,
  BookOpen,
  ChevronDown,
  Heart,
  BadgeCheck,
  FileCode2,
  Trees,
  LampDesk,
  Gift,
} from "lucide-react";

const PAGE_SIZE = 12;

function getCreatedAtRank(value: string): number {
  if (!value) return 0;
  const norm = normalizeDigits(value).trim();
  if (norm.includes("امروز")) return 99999999;
  const digits = norm.replace(/[^\d]/g, "");
  return digits ? Number(digits) : 0;
}

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  "درب و ست ورودی": DoorOpen,
  "نرده و حفاظ نما": Shield,
  "پارتیشن و فضای باز": Grid,
  "دکوراتیو و تابلو دیواری": Frame,
  "ماندالا و گره‌های دایره‌ای": Compass,
  "مبلمان و سازه فلزی": Armchair,
  "طرح CNC چوب و MDF": Trees,
  "چراغ و آباژور": LampDesk,
  "جعبه و هدیه": Gift,
};

interface HomeProps {
  initialProducts: DxfProduct[];
  heroPreviews: Record<string, string>;
}

function SearchParamsSync({
  onSync,
}: {
  onSync: (cat: string, q: string) => void;
}) {
  const searchParams = useSearchParams();
  useEffect(() => {
    onSync(searchParams.get("cat") || "همه طرح‌ها", searchParams.get("q") ?? "");
  }, [searchParams, onSync]);
  return null;
}

function HomePageInner({ initialProducts, heroPreviews, initialCat, initialQuery }: HomeProps & { initialCat?: string; initialQuery?: string }) {
  const { paymentSettings, productReviews, addToCart, siteConfig, wishlistIds, toggleWishlist } = useStore();
  const { catalog: products } = usePublicCatalog(initialProducts);
  const hasFree = products.some(isFreeProduct);
  const hasEligible = products.some(p => !isFreeProduct(p) && p.pricingTier !== "manual");
  const categories = useMemo(() => getCatalogNavigation(siteConfig.categoryNavigation), [siteConfig.categoryNavigation]);
  const plan = useMembership(paymentSettings);
  const shownCategories = categories.filter((category) => !category.hidden);

  const [selectedCategory, setSelectedCategory] = useState(initialCat || "همه طرح‌ها");
  const [selectedMachine, setSelectedMachine] = useState<MachineType | "همه">("همه");
  const [selectedFormat, setSelectedFormat] = useState<"همه" | "DXF" | "DWG" | "CDR" | "SVG">("همه");
  const [priceRange, setPriceRange] = useState<"همه" | "free" | "under150" | "150to300" | "over300">("همه");
  const [onlyDiscounted, setOnlyDiscounted] = useState(false);
  const [sortBy, setSortBy] = useState<"popular" | "newest" | "price-asc" | "price-desc">("popular");
  const [searchQuery, setSearchQuery] = useState(initialQuery ?? "");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [previewProduct, setPreviewProduct] = useState<DxfProduct | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [heroSlide, setHeroSlide] = useState(0);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const categoryMenuRef = useRef<HTMLDivElement>(null);
  const categoryButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!categoryMenuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!categoryMenuRef.current?.contains(event.target as Node)) setCategoryMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setCategoryMenuOpen(false);
        categoryButtonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [categoryMenuOpen]);

  // Reset pagination when filters/sort change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    selectedCategory,
    selectedMachine,
    selectedFormat,
    priceRange,
    onlyDiscounted,
    searchQuery,
    sortBy,
  ]);

  const amazingOffers = useMemo(
    () => products.filter((p) => !isFreeProduct(p) && p.originalPrice && p.originalPrice > p.price),
    [products]
  );

  const heroSlides = useMemo(() => {
    const current = products.filter((p) => /^(dxf-\d+|tdxf-\d{4})$/.test(p.id) && p.previewImage);
    const featured = current.filter((p) => p.featured);
    return [...featured, ...current.filter((p) => !p.featured)].slice(0, 4);
  }, [products]);
  const activeSlide = heroSlides[heroSlide] ?? products[0];

  const handleQuickBuy = (product: DxfProduct) => {
    addToCart(product, "personal");
    setAddedId(product.id);
    setTimeout(() => {
      setAddedId((prev) => (prev === product.id ? null : prev));
    }, 1400);
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = Object.create(null);
    counts["همه طرح‌ها"] = products.length;
    for (const p of products) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    }
    for (const category of categories) {
      if (category.parentId) counts[category.parentId] = (counts[category.parentId] || 0) + (counts[category.id] || 0);
    }
    return counts;
  }, [products, categories]);

  const hasActiveFilters =
    selectedCategory !== "همه طرح‌ها" ||
    selectedMachine !== "همه" ||
    selectedFormat !== "همه" ||
    priceRange !== "همه" ||
    onlyDiscounted ||
    Boolean(searchQuery);

  const resetAllFilters = () => {
    setSelectedCategory("همه طرح‌ها");
    setSelectedMachine("همه");
    setSelectedFormat("همه");
    setPriceRange("همه");
    setOnlyDiscounted(false);
    setSearchQuery("");
  };

  const filteredProducts = useMemo(() => {
    const matchesSearch = createProductSearch(searchQuery);
    const displayPrice = (p: DxfProduct) => isFreeProduct(p) ? 0 : memberPrice(p, plan);
    const categoryNames = getCategoryNames(categories, selectedCategory);
    return products
      .filter((p) => {
        const matchCat =
          selectedCategory === "همه طرح‌ها" || categoryNames.has(p.category);
        const matchMachine =
          selectedMachine === "همه" || p.machines.includes(selectedMachine);
        const matchFormat =
          selectedFormat === "همه" ||
          p.formats.some((f) => f.toUpperCase() === selectedFormat);
        const price = displayPrice(p);
        const matchPrice =
          priceRange === "همه" ||
          (priceRange === "free" && isFreeProduct(p)) ||
          (priceRange === "under150" && price < 150000) ||
          (priceRange === "150to300" && price >= 150000 && price <= 300000) ||
          (priceRange === "over300" && price > 300000);
        const matchDiscount =
          !onlyDiscounted || (!isFreeProduct(p) && p.originalPrice && p.originalPrice > p.price);
        return (
          matchCat &&
          matchMachine &&
          matchFormat &&
          matchPrice &&
          matchDiscount &&
          matchesSearch(p)
        );
      })
      .sort((a, b) => {
        if (sortBy === "newest") {
          const rankDiff =
            getCreatedAtRank(b.createdAt) - getCreatedAtRank(a.createdAt);
          if (rankDiff !== 0) return rankDiff;
          return b.id.localeCompare(a.id);
        }
        if (sortBy === "price-asc") return displayPrice(a) - displayPrice(b);
        if (sortBy === "price-desc") return displayPrice(b) - displayPrice(a);
        const ratingFor = (productId: string) => {
          const reviews = productReviews.filter((review) => review.productId === productId && review.kind === "review");
          return reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0;
        };
        return ratingFor(b.id) - ratingFor(a.id);
      });
  }, [
    products,
    plan,
    categories,
    productReviews,
    selectedCategory,
    selectedMachine,
    selectedFormat,
    priceRange,
    onlyDiscounted,
    searchQuery,
    sortBy,
  ]);

  const visibleProducts = filteredProducts.slice(0, visibleCount);
  const remainingCount = Math.max(0, filteredProducts.length - visibleCount);

  return (
    <div className="storefront-home mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-8">
      {/* 1. FULL-WIDTH HERO SLIDER */}
      <section>
        <div className="storefront-hero relative overflow-hidden rounded-3xl text-white shadow-sm">
            <div className="relative grid grid-cols-1 items-center sm:min-h-[355px] sm:grid-cols-12">
              <div className={`hero-copy space-y-2.5 p-4 sm:space-y-4 sm:p-10 ${activeSlide?.previewImage ? "sm:col-span-7" : "sm:col-span-12"}`}>
                <span
                  className="hero-eyebrow inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold text-white"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {hasFree && siteConfig.heroBadge.includes("پس از پرداخت") ? "پیش‌نمایش طرح‌ها و دانلود رایگان بدون ثبت‌نام" : siteConfig.heroBadge}
                </span>
                <h1 className="hero-title max-w-xl text-lg font-extrabold leading-snug sm:text-4xl sm:leading-snug">
                  {siteConfig.heroTitle}
                </h1>
                <p className="max-w-lg text-xs leading-5 text-gray-300 sm:text-sm sm:leading-7">
                  {siteConfig.heroDescription}
                </p>
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <a
                    href="#catalog"
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white transition hover:opacity-90"
                    style={{ backgroundColor: siteConfig.primaryColor || "#ef394e" }}
                  >
                    {siteConfig.heroCtaText}
                    <ArrowLeft className="h-4 w-4" />
                  </a>
                  {hasFree && <Link href="/free/" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/40 bg-white/10 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/20">
                    <Download className="h-4 w-4" /> دانلود رایگان
                  </Link>}
                </div>
              </div>

              {activeSlide?.previewImage && (
              <div className="hero-showcase flex flex-col items-center justify-center px-4 pb-3 sm:col-span-5 sm:py-6">
                  <div className="hero-showcase-label" aria-hidden="true">
                    <span className="hero-live-dot" /> پیش‌نمایش طرح منتخب
                  </div>
                  <div className="hero-3d-stage group relative flex w-full items-center justify-center sm:h-64" style={{ perspective: "1100px" }}>
                    <div className="hero-3d-orbit pointer-events-none absolute hidden h-60 w-60 rounded-full border border-cyan-200/15 sm:block" />
                    <div className="hero-3d-orbit hero-3d-orbit-delayed pointer-events-none absolute hidden h-44 w-64 rounded-[50%] border border-rose-200/15 sm:block" />
                    <button type="button" className="hero-3d-card relative z-10 flex w-full items-center gap-3 cursor-pointer rounded-xl border border-white/60 bg-white/95 p-2 text-right shadow-lg shadow-black/25 transition sm:block sm:w-[86%] sm:rounded-2xl sm:shadow-2xl sm:shadow-black/40 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-safe:hover:[transform:translateY(-4px)]" onClick={() => setPreviewProduct(activeSlide)}>
                      <span className="mx-auto block w-16 shrink-0 rounded-lg sm:w-48"><ProductArtwork priority product={{...activeSlide, previewImage: heroPreviews[activeSlide.previewImage || ""] || activeSlide.previewImage}} alt={productImageAlt(activeSlide, siteConfig.imageAltTemplate)} /></span>
                      <div className="flex min-w-0 flex-1 flex-col items-start justify-between gap-1 px-1 text-[11px] font-bold text-[#111827] sm:flex-row sm:items-center sm:gap-2 sm:px-2 sm:pb-1 sm:pt-2">
                        <span className="line-clamp-2 sm:truncate">{activeSlide.title}</span>
                        <span className="shrink-0 rounded-md bg-[#111827] px-2 py-1 text-white">مشاهدهٔ طرح</span>
                      </div>
                    </button>
                  </div>
                <div className="mt-3 flex items-center gap-1.5">
                  {heroSlides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setHeroSlide(idx)}
                      aria-label={`اسلاید ${idx + 1}`}
                      aria-pressed={heroSlide === idx}
                      className={`h-2 rounded-full transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${
                        heroSlide === idx ? "w-6 bg-[var(--dk-red)]" : "w-2 bg-white/40"
                      }`}
                    />
                  ))}
                </div>
              </div>
              )}
            </div>
        </div>
      </section>

      <section className="storefront-benefits grid grid-cols-2 gap-2.5 lg:grid-cols-4" aria-label="مزیت‌های خرید از طرح دی‌ایکس‌اف">
        {[
          { icon: Search, title: "پیش‌نمایش هر طرح", detail: "تصویر طرح را پیش از دانلود ببینید" },
          hasFree ? { icon: Download, title: "دانلود رایگان", detail: "طرح‌های رایگان را بدون ثبت‌نام بگیرید" } :
            { icon: BadgeCheck, title: "مجوز روشن", detail: "پیش از پرداخت، نوع استفاده را انتخاب کنید" },
          { icon: FileCode2, title: "جست‌وجو با کد طرح", detail: "با وارد کردن کد، طرح را دوباره پیدا کنید" },
          { icon: CheckCircle2, title: "مشخصات فایل", detail: "فرمت و دستگاه سازگار را بررسی کنید" },
        ].map((item) => (
          <div
            key={item.title}
            className="group flex items-center gap-3 rounded-2xl border border-[var(--dk-border)] bg-white px-3.5 py-3.5 shadow-sm transition hover:-translate-y-0.5 hover:border-[var(--dk-red)]/40 hover:shadow-md sm:px-4"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--dk-red)]/10 text-[var(--dk-red)] transition group-hover:bg-[var(--dk-red)] group-hover:text-white">
              <item.icon className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <strong className="block truncate text-[11px] font-black text-[var(--dk-text)] sm:text-xs">{item.title}</strong>
              <small className="mt-1 block text-[10px] leading-5 text-[var(--dk-muted)] sm:text-[11px]">{item.detail}</small>
            </span>
          </div>
        ))}
      </section>

      {/* HERO SPONSOR AD SLOT */}
      <AdBannerSlot position="hero" />

      {/* Compact category menu keeps products near the top of the page. */}
      <div ref={categoryMenuRef} className="relative z-20 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--dk-border)] bg-white px-3 py-2.5 shadow-sm sm:px-4">
        <button ref={categoryButtonRef} type="button" aria-expanded={categoryMenuOpen}
          aria-controls="home-category-menu" onClick={() => setCategoryMenuOpen((open) => !open)}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--dk-border)] bg-[var(--dk-bg)] px-3 text-xs font-black text-[#242b35] transition hover:border-[var(--dk-red)]/50 hover:text-[var(--dk-red-dark)] sm:text-sm">
          <Grid className="h-4 w-4 text-[var(--dk-red)]" />
          دسته‌بندی طرح‌ها
          <ChevronDown className={"h-4 w-4 transition-transform " + (categoryMenuOpen ? "rotate-180" : "")} />
        </button>
        <div className="hidden min-w-0 flex-1 items-center gap-1.5 lg:flex" aria-label="دسترسی سریع به دسته‌ها">
          {[...shownCategories].filter((category) => !category.parentId && categoryCounts[category.id] > 0)
            .sort((a, b) => categoryCounts[b.id] - categoryCounts[a.id]).slice(0, 4)
            .map((category) => (
              <Link key={category.id} href={getCategoryHref(category.id, shownCategories.some((item) => item.parentId === category.id))}
                className="truncate rounded-lg bg-[var(--dk-bg)] px-2.5 py-2 text-xs font-semibold text-[var(--dk-secondary)] hover:text-[var(--dk-red-dark)]">
                {category.label}
              </Link>
            ))}
        </div>
        <Link href={amazingOffers.length ? "/discounts/" : "/#catalog"} onClick={() => setCategoryMenuOpen(false)} className="inline-flex min-h-10 items-center gap-1 text-xs font-bold text-[var(--dk-red-dark)] hover:underline">
          {amazingOffers.length ? "طرح‌های تخفیف‌دار" : "مشاهده همه طرح‌ها"} <ArrowLeft className="h-3.5 w-3.5" />
        </Link>
        {categoryMenuOpen && (
          <nav id="home-category-menu" aria-label="دسته‌بندی طرح‌ها"
            className="absolute inset-x-0 top-full mt-2 max-h-[60vh] overflow-y-auto rounded-2xl border border-[var(--dk-border)] bg-white p-2 shadow-lg sm:p-3">
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
              {shownCategories.map(({ id: cat, label }) => {
                const Icon = CATEGORY_ICONS[cat] || Grid;
                const href = getCategoryHref(cat, shownCategories.some((category) => category.parentId === cat));
                return (
                  <Link key={cat} href={href} onClick={() => setCategoryMenuOpen(false)}
                    className={"flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold transition hover:bg-[var(--dk-red)]/10 hover:text-[var(--dk-red-dark)] " +
                      (selectedCategory === cat ? "bg-[var(--dk-red)]/10 text-[var(--dk-red-dark)]" : "bg-[#f7f7f8] text-[var(--dk-secondary)]")}>
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="min-w-0 flex-1">{label}</span>
                    <span className="shrink-0 text-[10px] font-medium text-[var(--dk-muted)]">{(categoryCounts[cat] || 0).toLocaleString("fa-IR")} طرح</span>
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </div>
      {/* MID-CATALOG AD SLOT */}
      <AdBannerSlot position="mid-catalog" />

      {/* 4. WOOCOMMERCE / DIGIKALA SHOP ARCHIVE (COLLAPSIBLE FILTER BAR + FULL-WIDTH GRID) */}
      {hasEligible && plan && plan.eligibleCount > 0 && paymentSettings.bitpayEnabled && (
        <section aria-labelledby="membership-offer-title" className="mb-6 grid gap-5 rounded-2xl bg-slate-950 p-5 text-white sm:grid-cols-[1.4fr_1fr] sm:items-center sm:p-7">
          <div className="space-y-3">
            <h2 id="membership-offer-title" className="text-xl font-black sm:text-2xl">تخفیف خرید طرح‌های مشمول اشتراک</h2>
            <p className="text-sm leading-7 text-slate-200">
              اشتراک ۳۰روزه {formatToman(plan.planPrice)} است.
              {plan.eligibleCount >= 2 && 2 * (plan.singlePrice - plan.memberPrice) > plan.planPrice && (
                <> با خرید دو طرح عادی، {formatToman(2 * (plan.singlePrice - plan.memberPrice) - plan.planPrice)} کمتر می‌پردازی.</>
              )}
            </p>
            <div className="flex flex-wrap gap-2">
              <a href="/panel/#membership" className="rounded-xl bg-rose-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-rose-800">خرید اشتراک</a>
              <a href="#catalog" className="rounded-xl border border-slate-500 px-4 py-2.5 text-sm font-bold">مشاهدهٔ طرح‌ها و خرید تکی</a>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-xl bg-white/10 p-3"><dt className="text-xs text-slate-200">خرید تکی طرح عادی</dt><dd className="mt-1 text-sm font-bold">{formatToman(plan.singlePrice)}</dd></div>
            <div className="rounded-xl bg-white/10 p-3"><dt className="text-xs text-slate-200">هر طرح با اشتراک فعال</dt><dd className="mt-1 text-sm font-bold text-emerald-300">{formatToman(plan.memberPrice)}</dd></div>
          </dl>
        </section>
      )}

      <section id="catalog" className="scroll-mt-40 space-y-4 sm:scroll-mt-32" aria-labelledby="catalog-title">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="mb-1 text-[11px] font-bold text-[var(--dk-red-dark)]">مرور فروشگاه</p>
            <h2 id="catalog-title" className="text-xl font-black text-[#111827] sm:text-2xl">کاتالوگ طرح‌ها</h2>
          </div>
          <span aria-live="polite" className="text-xs tabular-nums text-[var(--dk-muted)]">{filteredProducts.length.toLocaleString("fa-IR")} طرح</span>
        </div>
        {/* Compact Toolbar: Filter Icon Button + Sort + Count */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--dk-border)] bg-white px-4 py-3 shadow-sm">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              aria-expanded={filtersOpen}
              aria-controls="catalog-filters"
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition cursor-pointer ${
                filtersOpen || hasActiveFilters
                  ? "border-[var(--dk-red)] bg-[var(--dk-red)] text-white shadow-sm"
                  : "border-[var(--dk-border)] bg-[var(--dk-bg)] text-[var(--dk-text)] hover:border-[var(--dk-red)]/50 hover:text-[var(--dk-red)]"
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>فیلترها</span>
              {hasActiveFilters && (
                <span className="rounded-md bg-white/25 px-1.5 py-0.5 text-[10px] font-black">
                  فعال
                </span>
              )}
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-[11px] font-bold text-[var(--dk-red)] hover:underline cursor-pointer"
              >
                حذف فیلترها
              </button>
            )}

            <span className="hidden sm:block h-5 w-px bg-[var(--dk-border)]" />

            <label className="sm:hidden">
              <span className="sr-only">مرتب‌سازی محصولات</span>
              <select value={sortBy} onChange={(event) => setSortBy(event.target.value as typeof sortBy)} className="min-h-10 rounded-xl border border-[var(--dk-border)] bg-white px-2 text-xs font-semibold text-[var(--dk-secondary)]">
                <option value="popular">بالاترین امتیاز</option>
                <option value="newest">جدیدترین</option>
                <option value="price-asc">ارزان‌ترین</option>
                <option value="price-desc">گران‌ترین</option>
              </select>
            </label>
            <div className="hidden flex-wrap items-center gap-1.5 text-xs sm:flex">
              <span className="font-bold text-[var(--dk-text)] hidden sm:inline">مرتب‌سازی:</span>
              {[
                { id: "popular", label: "بالاترین امتیاز" },
                { id: "newest", label: "جدیدترین" },
                { id: "price-asc", label: "ارزان‌ترین" },
                { id: "price-desc", label: "گران‌ترین" },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() =>
                    setSortBy(
                      s.id as "popular" | "newest" | "price-asc" | "price-desc"
                    )
                  }
                  className={`rounded-lg px-2.5 py-1.5 font-semibold transition cursor-pointer ${
                    sortBy === s.id
                      ? "bg-[var(--dk-red)]/10 text-[var(--dk-red)]"
                      : "text-[var(--dk-muted)] hover:text-[var(--dk-text)]"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* Collapsible Filter Panel (only shown when user clicks the Filter icon) */}
        {filtersOpen && (
          <div id="catalog-filters" className="space-y-5 rounded-2xl border border-[var(--dk-border)] bg-white p-4 shadow-sm sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-[#111827]">فیلتر طرح‌ها</h3>
              <button type="button" onClick={() => {
                setFiltersOpen(false);
                requestAnimationFrame(() => document.getElementById("catalog")?.scrollIntoView());
              }} className="min-h-10 rounded-lg bg-[var(--dk-bg)] px-3 text-xs font-bold text-[var(--dk-secondary)]">
                نمایش {filteredProducts.length.toLocaleString("fa-IR")} نتیجه
              </button>
            </div>
            {/* Search inside catalog */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--dk-soft)] pb-4">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--dk-placeholder)]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="جستجو در کاتالوگ..."
                  aria-label="جستجو در کاتالوگ"
                  className="w-full rounded-xl border border-[var(--dk-border)] bg-[var(--dk-bg)] pr-9 pl-3 py-2 text-sm text-[var(--dk-text)] focus:bg-white focus:border-[var(--dk-red)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--dk-red-dark)]"
                />
              </div>

              {(amazingOffers.length > 0 || onlyDiscounted) && <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyDiscounted}
                  onChange={(e) => setOnlyDiscounted(e.target.checked)}
                  className="h-4 w-4 accent-[var(--dk-red)] cursor-pointer"
                />
                <span className="flex items-center gap-1 text-xs font-bold text-[var(--dk-text)]">
                  <Percent className="h-3.5 w-3.5 text-[var(--dk-red)]" />
                  فقط طرح‌های تخفیف‌دار
                </span>
              </label>}
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
              {/* Categories with Persian product counts */}
              <div className="space-y-2 lg:col-span-2">
                <p className="text-xs font-bold text-[var(--dk-text)]">دسته‌بندی محصولات</p>
                <div className="flex flex-wrap gap-1.5">
                  {[{ id: "همه طرح‌ها", label: "همه طرح‌ها" }, ...shownCategories].map(({ id: cat, label }) => {
                    const count = categoryCounts[cat] ?? 0;
                    const active = selectedCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                          active
                            ? "border-[var(--dk-red)] bg-[var(--dk-red)]/10 font-bold text-[var(--dk-red)]"
                            : "border-[var(--dk-border)] bg-[var(--dk-bg)] text-[var(--dk-secondary)] hover:border-[var(--dk-red)]/40"
                        }`}
                      >
                        <span>{label}</span>
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                            active
                              ? "bg-[var(--dk-red)]/15 text-[var(--dk-red)]"
                              : "bg-white text-[var(--dk-muted)]"
                          }`}
                        >
                          {count.toLocaleString("fa-IR")}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Format & Machine Filters */}
              <div className="space-y-3">
                <div className="space-y-2">
                  <p className="text-xs font-bold text-[var(--dk-text)]">فرمت فایل</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(["همه", "DXF", "DWG", "CDR", "SVG"] as const).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setSelectedFormat(fmt)}
                        className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                          fmt !== "همه" ? "font-[family-name:var(--font-mono)]" : ""
                        } ${
                          selectedFormat === fmt
                            ? "border-[var(--dk-red)] bg-[var(--dk-red)] text-white"
                            : "border-[var(--dk-border)] bg-[var(--dk-bg)] text-[var(--dk-secondary)] hover:border-[var(--dk-red)]/40"
                        }`}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold text-[var(--dk-text)]">نوع دستگاه برش</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(["همه", "لیزر فایبر", "لیزر CO2", "CNC روتر", "پلاسما"] as const).map(
                      (m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setSelectedMachine(m)}
                          className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                            selectedMachine === m
                              ? "border-[var(--dk-red)] bg-[var(--dk-red)] text-white"
                              : "border-[var(--dk-border)] bg-[var(--dk-bg)] text-[var(--dk-secondary)] hover:border-[var(--dk-red)]/40"
                          }`}
                        >
                          {m}
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>

              {/* Price Range Filter */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-[var(--dk-text)]">محدوده قیمت</p>
                <div className="space-y-1">
                  {[
                    { id: "همه", label: "همه قیمت‌ها" },
                    { id: "free", label: "فقط طرح‌های رایگان" },
                    { id: "under150", label: "زیر ۱۵۰ هزار تومان" },
                    { id: "150to300", label: "۱۵۰ تا ۳۰۰ هزار تومان" },
                    { id: "over300", label: "بالای ۳۰۰ هزار تومان" },
                  ].map((pr) => (
                    <button
                      key={pr.id}
                      type="button"
                      onClick={() =>
                        setPriceRange(
                          pr.id as typeof priceRange
                        )
                      }
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                        priceRange === pr.id
                          ? "bg-[var(--dk-red)]/10 font-bold text-[var(--dk-red)]"
                          : "text-[var(--dk-secondary)] hover:bg-[var(--dk-bg)]"
                      }`}
                    >
                      <span>{pr.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end border-t border-[var(--dk-soft)] pt-3">
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="rounded-xl bg-[var(--dk-red)] px-5 py-2 text-xs font-bold text-white hover:bg-[var(--dk-red-dark)] transition cursor-pointer"
              >
                مشاهده {filteredProducts.length.toLocaleString("fa-IR")} طرح
              </button>
            </div>
          </div>
        )}

        {/* Full-Width Product Area */}
        <div className="space-y-4">

          {/* Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-[var(--dk-border)] bg-white py-16 text-center space-y-4 shadow-sm">
              <p className="text-base font-bold text-[var(--dk-text)]">
                طرحی با این فیلتر پیدا نشد.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="rounded-xl bg-[var(--dk-soft)] px-4 py-2.5 text-xs font-bold text-[var(--dk-text)] cursor-pointer"
                >
                  نمایش همه طرح‌ها
                </button>
                <Link
                  href="/panel?tab=new-request"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--dk-red)] px-4 py-2.5 text-xs font-bold text-white"
                >
                  <PenTool className="h-3.5 w-3.5" />
                  سفارش طراحی اختصاصی همین عنوان
                </Link>
              </div>
            </div>
          ) : (
            <>
            <div className="catalog-grid grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
              {visibleProducts.map((product) => {
                const subscriptionPrice = memberPrice(product, plan);
                const isWishlisted = wishlistIds.includes(product.id);
                const discountPct =
                  !isFreeProduct(product) && product.originalPrice && product.originalPrice > product.price
                    ? Math.round(
                        ((product.originalPrice - product.price) /
                          product.originalPrice) *
                          100
                      )
                    : 0;

                return (
                  <div
                    key={product.id}
                    className="catalog-card group flex flex-col justify-between rounded-2xl border border-[var(--dk-border)] bg-white p-3 shadow-sm transition hover:border-[var(--dk-red)]/40 hover:shadow-lg sm:p-4"
                  >
                    <div className="space-y-3">
                      <div className="catalog-preview relative overflow-hidden rounded-xl aspect-square">
                        <ProductArtwork product={product} alt={productImageAlt(product, siteConfig.imageAltTemplate)} />
                        <button
                          type="button"
                          aria-label={`پیش‌نمایش ${product.title}`}
                          onClick={() => setPreviewProduct(product)}
                          className="absolute inset-0 rounded-xl focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--dk-red-dark)]"
                        />
                      </div>
                      <div className="flex items-center gap-1 text-xs">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleWishlist(product.id);
                          }}
                          aria-pressed={isWishlisted}
                          aria-label={
                            isWishlisted
                              ? "حذف از علاقه‌مندی‌ها"
                              : "افزودن به علاقه‌مندی‌ها"
                          }
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border shadow-sm transition cursor-pointer ${
                            isWishlisted
                              ? "border-[var(--dk-red)]/40 bg-white text-[var(--dk-red)]"
                              : "border-white/70 bg-white/90 text-[var(--dk-muted)] hover:text-[var(--dk-red)]"
                          }`}
                        >
                          <Heart
                            className={`h-4 w-4 ${
                              isWishlisted ? "fill-[var(--dk-red)]" : ""
                            }`}
                          />
                        </button>
                        {product.catalogName && (
                          <span className="min-w-0 truncate rounded-lg bg-white/95 px-2.5 py-0.5 text-[10px] font-bold text-[var(--dk-text)] shadow-sm">
                            {product.catalogName}
                          </span>
                        )}
                        {discountPct > 0 && (
                          <span className="pointer-events-none rounded-full bg-[var(--dk-red)] px-2.5 py-0.5 text-[11px] font-black text-white shadow-sm tabular-nums">
                            {discountPct.toLocaleString("fa-IR")}٪
                          </span>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className={`inline-flex items-center gap-1 font-semibold ${product.cutReady ? "text-emerald-700" : "text-[var(--dk-muted)]"}`}>
                            {product.cutReady ? <CheckCircle2 className="h-3.5 w-3.5" /> : <span className="h-3.5 w-3.5 rounded-full border border-[#aeb2b9]" />}
                            {product.cutReady ? "آماده برش" : "فایل برداری"}
                          </span>
                          {productReviews.some((review) => review.productId === product.id && review.kind === "review") ? (
                            <span className="inline-flex items-center gap-1 font-bold text-[var(--dk-secondary)]">
                              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                              {(productReviews.filter((review) => review.productId === product.id && review.kind === "review").reduce((sum, review, _, rows) => sum + review.rating / rows.length, 0)).toLocaleString("fa-IR", { maximumFractionDigits: 1 })}
                            </span>
                          ) : null}
                        </div>

                        <h3 className="text-sm font-extrabold text-[var(--dk-text)] group-hover:text-[var(--dk-red)] transition line-clamp-2 leading-6">
                          <Link href={`/product/${product.slug}`}>
                            {product.title}
                          </Link>
                        </h3>

                        <div className="flex flex-wrap gap-1">
                          {product.formats.slice(0, 3).map((fmt) => (
                            <span
                              key={fmt}
                              className="font-[family-name:var(--font-mono)] rounded bg-[var(--dk-bg)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--dk-muted)]"
                            >
                              {fmt}
                            </span>
                          ))}
                          <span
                            dir="auto"
                            className="rounded bg-[var(--dk-bg)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--dk-secondary)] tabular-nums"
                          >
                            {product.dimensions}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Card Footer */}
                    {isFreeProduct(product) ? <FreeDownload id={product.id} /> : (
                      <div className="catalog-card-footer mt-4 flex items-center justify-between border-t border-[var(--dk-soft)] pt-3">
                        <div>
                          {product.originalPrice && (
                            <span className="block text-[11px] text-[#a1a3a8] line-through tabular-nums">
                              {formatToman(product.originalPrice)}
                            </span>
                          )}
                          <span className="text-sm font-black text-[var(--dk-text)] tabular-nums">
                            {formatToman(product.price)}
                          </span>
                          {subscriptionPrice !== product.price && <span className="block text-xs font-bold text-emerald-700">قیمت فعلی {formatToman(subscriptionPrice)}</span>}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleQuickBuy(product)}
                          className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                            addedId === product.id
                              ? "bg-emerald-600 text-white"
                              : "bg-[var(--dk-red)]/10 text-[var(--dk-red)] hover:bg-[var(--dk-red)] hover:text-white"
                          }`}
                        >
                          {addedId === product.id ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              اضافه شد
                            </>
                          ) : (
                            <>
                              <ShoppingCart className="h-3.5 w-3.5" />
                              افزودن به سبد
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {remainingCount > 0 && (
              <div className="flex flex-col items-center gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  className="inline-flex items-center gap-2 rounded-2xl border border-[var(--dk-border)] bg-white px-7 py-3 text-xs sm:text-sm font-extrabold text-[var(--dk-text)] shadow-sm hover:border-[var(--dk-red)] hover:text-[var(--dk-red)] transition cursor-pointer"
                >
                  <ChevronDown className="h-4 w-4" />
                  نمایش ۱۲ طرح بیشتر
                  <span className="rounded-lg bg-[var(--dk-bg)] px-2 py-0.5 text-[11px] font-bold text-[var(--dk-muted)] tabular-nums">
                    {remainingCount.toLocaleString("fa-IR")} طرح باقی‌مانده
                  </span>
                </button>
              </div>
            )}
            </>
          )}
        </div>
      </section>

      <DiscountCarousel products={amazingOffers} title={siteConfig.amazingTitle} color={siteConfig.primaryColor} />

      <section className="flex flex-col gap-3 rounded-2xl border border-cyan-100 bg-gradient-to-l from-[#102234] to-[#1d3043] p-5 text-white shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-3">
          <span className="rounded-xl bg-cyan-300/15 p-2.5 text-cyan-200"><BookOpen className="h-5 w-5" /></span>
          <div>
            <h2 className="text-base font-black">مجلهٔ آموزشی DXF و CNC</h2>
            <p className="mt-1 text-xs leading-6 text-white/75">راهنماهای مستقل برای آماده‌سازی فایل، برش لیزر و طراحی CNC؛ دسته‌بندی‌شده جدا از محصولات.</p>
          </div>
        </div>
        <Link href="/blog/" className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-black text-[#102234] hover:bg-cyan-100">
          دیدن مقاله‌ها <ArrowLeft className="h-4 w-4" />
        </Link>
      </section>

      {/* FOOTER SPONSOR AD SLOT */}
      <AdBannerSlot position="footer" />
      {getResourceNavigation(siteConfig.resourceNavigation).some(item => item.id === "zahedancnc" && !item.hidden) && (
        <section aria-label="معرفی کارگاه زاهدان سی‌ان‌سی" className="relative isolate my-6 overflow-hidden rounded-2xl bg-[#291c15] text-white">
          <img src="/zahedancnc/wood-studio.webp" alt="" loading="lazy" className="absolute inset-y-0 left-0 -z-20 h-full w-full object-cover object-center sm:w-2/3"/>
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-l from-[#241810] via-[#241810]/80 to-[#241810]/15 sm:via-[#241810]/65 sm:to-transparent"/>
          <div className="max-w-md p-5 sm:px-9 sm:py-7">
            <p className="flex items-center gap-2 text-xs font-bold text-[#f7cf98]"><Armchair className="size-4"/> کارگاه چوب زاهدان سی‌ان‌سی</p>
            <h2 className="mt-2 text-xl font-black leading-relaxed text-white sm:text-2xl">ساخت میز، شلف و دیوارکوب چوبی</h2>
            <p className="mt-1 text-sm leading-7 text-white">مدل‌ها را سه‌بعدی ببینید و با ابعاد دلخواه سفارش دهید.</p>
            <Link href="/zahedancnc/" className="mt-4 inline-flex items-center gap-3 rounded-xl bg-[#ffdbac] px-4 py-3 text-sm font-black text-[#382417] transition hover:bg-white">مشاهده زاهدان CNC <ArrowLeft className="size-4"/></Link>
          </div>
        </section>
      )}
      <div className="mb-5 text-center text-xs"><Link href="/advertise/" className="font-bold text-[var(--dk-secondary)] underline underline-offset-4">درخواست تبلیغات</Link></div>

      {/* SEO GUIDE & FAQ SECTION (Boosts Google rankings for "طرح DXF", "فایل برش لیزر", "طرح CNC") */}
      <section className="rounded-2xl border border-[var(--dk-border)] bg-white p-6 sm:p-8 shadow-sm space-y-6">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: [
                {
                  "@type": "Question",
                  name: "فایل‌های طرح DXF در tarhdxf با چه نرم‌افزارها و دستگاه‌هایی سازگارند؟",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "فرمت‌های هر طرح در صفحه محصول درج شده‌اند. سازگاری فایل به نسخه نرم‌افزار و تنظیمات دستگاه شما بستگی دارد؛ پیش از تولید، فایل را در محیط کارگاهی بررسی کنید.",
                  },
                },
                {
                  "@type": "Question",
                  name: "آیا خطوط فایل‌های برش لیزر کاملاً بسته (Cut-Ready) هستند؟",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "وضعیت آماده‌برش بودن هر محصول در صفحه همان محصول مشخص است. پیش از استفاده نهایی، مسیرها و مقیاس را در نرم‌افزار کارگاهی بررسی کنید.",
                  },
                },
                {
                  "@type": "Question",
                  name: "نحوه خرید و دانلود آنی طرح‌های DXF به چه صورت است؟",
                  acceptedAnswer: {
                    "@type": "Answer",
                    text: "روی «دانلود رایگان» بزنید تا فایل بدون ثبت‌نام دانلود شود. برای طرح‌های پولی، لینک دانلود پس از تأیید پرداخت در پنل مشتری فعال می‌شود.",
                  },
                },
              ],
            }),
          }}
        />
        <div className="space-y-2">
          <h2 className="text-lg sm:text-xl font-black text-[var(--dk-text)]">
            مرجع تخصصی خرید و دانلود طرح DXF و فایل آماده برش لیزر و CNC
          </h2>
          <p className="text-xs sm:text-sm leading-7 text-[var(--dk-muted)]">
            در فروشگاه <strong>tarhdxf</strong> مجموعه کاملی از{" "}
            <strong>طرح‌های آماده DXF، DWG، SVG و CDR</strong> برای کارگاه‌های
            برش لیزر فلزات (فایبر)، لیزر غیرفلزات (CO2)، پلاسما و CNC روتر
            ارائه شده است؛ از <strong>درب تک‌لت و درب ماشین‌رو دو‌لت</strong>،{" "}
            <strong>نرده رمپ راست و نرده پیچ</strong> و{" "}
            <strong>حفاظ تراس و کندانسور</strong> گرفته تا{" "}
            <strong>ماندالا، ساعت دیواری، قاب آینه و تابلو دکوراتیو</strong>.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3 text-xs">
          <div className="rounded-xl border border-[var(--dk-soft)] bg-[#f9f9fa] p-4 space-y-1.5">
            <h3 className="font-extrabold text-[var(--dk-text)]">
              فرمت‌های مشخص برای هر محصول
            </h3>
            <p className="leading-6 text-[var(--dk-muted)]">
              فرمت‌های هر محصول را پیش از دانلود ببینید و سازگاری آن را با نرم‌افزار
              و دستگاه کارگاه خود بررسی کنید.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--dk-soft)] bg-[#f9f9fa] p-4 space-y-1.5">
            <h3 className="font-extrabold text-[var(--dk-text)]">
              وضعیت آماده‌برش روشن
            </h3>
            <p className="leading-6 text-[var(--dk-muted)]">
              هر محصول برچسب وضعیت آماده‌برش دارد. پیش از برش واقعی، فایل را
              با تنظیمات کارگاه بررسی کنید.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--dk-soft)] bg-[#f9f9fa] p-4 space-y-1.5">
            <h3 className="font-extrabold text-[var(--dk-text)]">
              دانلود فایل طرح
            </h3>
            <p className="leading-6 text-[var(--dk-muted)]">
              روی «دانلود رایگان» بزنید تا فایل بدون ثبت‌نام دانلود شود. برای طرح‌های پولی، لینک دانلود پس از تأیید پرداخت در پنل مشتری فعال می‌شود.
            </p>
          </div>
        </div>
      </section>

      <ProductPreviewModal
        product={previewProduct}
        onClose={() => setPreviewProduct(null)}
      />
    </div>
  );
}

export default function StorefrontHome({ initialProducts, heroPreviews }: HomeProps) {
  const [urlFilters, setUrlFilters] = useState<{ cat: string; q: string } | null>(null);
  return (
    <>
      <Suspense fallback={null}>
        <SearchParamsSync
          onSync={useCallback((cat: string, q: string) => {
            setUrlFilters({ cat, q });
          }, [])}
        />
      </Suspense>
      <HomePageInnerWithUrl
        initialProducts={initialProducts}
        heroPreviews={heroPreviews}
        urlFilters={urlFilters}
      />
    </>
  );
}

function HomePageInnerWithUrl({
  initialProducts,
  heroPreviews,
  urlFilters,
}: HomeProps & { urlFilters: { cat: string; q: string } | null }) {
  return (
    <HomePageInner
      initialProducts={initialProducts}
      heroPreviews={heroPreviews}
      key={urlFilters ? `${urlFilters.cat}::${urlFilters.q}` : "initial"}
      initialCat={urlFilters?.cat}
      initialQuery={urlFilters?.q}
    />
  );
}

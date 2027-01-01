"use client";

import { useMembership, memberPrice, checkoutPrice, isMembershipActive } from "@/lib/membership";
import { isFreeProduct } from "@/lib/freeProducts";
import FreeDownload from "./FreeDownload";
import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CategorySeoInfo, CATEGORY_SEO_LIST } from "@/data/categories";
import { formatToman, useStore } from "@/lib/store";
import { DxfProduct } from "@/types";
import ProductArtwork from "./ProductArtwork";
import ProductPreviewModal from "@/components/ProductPreviewModal";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ShoppingCart,
  Star,
  Tag,
} from "lucide-react";

interface Props {
  category: CategorySeoInfo;
  initialProducts: DxfProduct[];
  featuredProducts?: Pick<DxfProduct, "slug" | "title">[];
  totalCount: number;
  pageNumber: number;
  availableFormats: string[];
  availableMachines: string[];
}

export default function CategoryLandingClient({
  category,
  initialProducts,
  featuredProducts,
  totalCount,
  pageNumber,
  availableFormats,
  availableMachines,
}: Props) {
  const Heading = category.slug === "3d-printing-stl" && pageNumber === 1 ? "h2" : "h1";
  const { products, catalogLoaded, paymentSettings, productReviews, addToCart } = useStore();
  const plan = useMembership(paymentSettings);
  const [previewProduct, setPreviewProduct] = useState<DxfProduct | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"popular" | "price-asc" | "price-desc">(
    "popular"
  );

  const categoryProducts = useMemo(() => {
    const source = new Map(initialProducts.map((product) => [product.id, product]));
    if (catalogLoaded) {
      for (const product of products) if (source.has(product.id)) source.set(product.id, product);
    }
    const price = (p: DxfProduct) => isFreeProduct(p) ? 0 : checkoutPrice(p, plan);
    return [...source.values()]
      .filter((p) => p.category === category.name)
      .sort((a, b) => {
        if (sortBy === "price-asc") return price(a) - price(b);
        if (sortBy === "price-desc") return price(b) - price(a);
        const ratingFor = (productId: string) => {
          const reviews = productReviews.filter((review) => review.productId === productId && review.kind === "review");
          return reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0;
        };
        return ratingFor(b.id) - ratingFor(a.id);
      });
  }, [products, catalogLoaded, plan, productReviews, initialProducts, category.name, sortBy]);
  const handleQuickBuy = (product: DxfProduct) => {
    addToCart(product);
    setAddedId(product.id);
    setTimeout(() => {
      setAddedId((prev) => (prev === product.id ? null : prev));
    }, 1400);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-[var(--dk-muted)]">
        <Link href="/" className="hover:text-[var(--dk-red)]">
          فروشگاه tarhdxf
        </Link>
        <span>/</span>
        <span className="text-[var(--dk-text)] font-semibold">{category.name}</span>
      </nav>

      {/* Hero Header */}
      <header className="storefront-hero category-hero relative overflow-hidden rounded-3xl p-6 sm:p-9 text-white shadow-sm space-y-4">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--dk-red)] px-3 py-1 text-[11px] font-bold">
          <Tag className="h-3.5 w-3.5" />
          دسته‌بندی تخصصی: {category.name}
        </span>
        <Heading className="text-2xl sm:text-3xl font-black leading-snug">
          {category.h1}
          {pageNumber > 1 && <span>، صفحه {pageNumber.toLocaleString("fa")}</span>}
        </Heading>
        <p className="max-w-3xl text-xs sm:text-sm text-gray-300 leading-7">
          {category.intro}
        </p>
        <div className="grid gap-2 border-t border-white/10 pt-4 sm:grid-cols-2">
          <p className="text-xs sm:text-sm leading-6 text-gray-200">
            <strong className="text-white">فرمت‌های موجود: </strong>
            {availableFormats.length ? availableFormats.join("، ") : "در حال آماده‌سازی"}
          </p>
          <p className="text-xs sm:text-sm leading-6 text-gray-200">
            <strong className="text-white">دستگاه‌های قابل استفاده: </strong>
            {availableMachines.length ? availableMachines.join("، ") : "جزئیات در صفحه محصول"}
          </p>
        </div>
      </header>

      {featuredProducts && featuredProducts.length > 0 && (
        <nav aria-labelledby="category-featured-products" className="space-y-3 rounded-2xl border border-[var(--dk-border)] bg-white p-4">
          <h2 id="category-featured-products" className="text-sm font-extrabold text-[var(--dk-text)]">
            طرح‌های منتخب {category.slug === "doors-gates" ? "درب" : category.name}
          </h2>
          <ul className="flex flex-wrap gap-2">
            {featuredProducts.map(({ slug, title }) => (
              <li key={slug}>
                <Link href={`/product/${slug}/`} className="block rounded-lg bg-[var(--dk-bg)] px-3 py-2 text-sm text-[var(--dk-text)] hover:text-[var(--dk-red)]">
                  {title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--dk-border)] bg-white px-4 py-3 shadow-sm">
        <span className="text-xs font-bold text-[var(--dk-text)] tabular-nums">
          {totalCount.toLocaleString("fa-IR")} محصول در این دسته
        </span>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-[var(--dk-muted)]">مرتب‌سازی این صفحه:</span>
          {[
            { id: "popular", label: "بالاترین امتیاز" },
            { id: "price-asc", label: "ارزان‌ترین" },
            { id: "price-desc", label: "گران‌ترین" },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() =>
                setSortBy(s.id as "popular" | "price-asc" | "price-desc")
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

      {/* Products Grid */}
      <div className="catalog-grid grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
        {categoryProducts.map((product) => {
          const memberActive = isMembershipActive(plan);
          const subscriptionPrice = memberPrice(product, plan);
          const currentPrice = memberActive ? checkoutPrice(product, plan) : product.price;
          const memberPreview = !memberActive && !isFreeProduct(product) && product.pricingTier !== "manual" && subscriptionPrice < product.price ? subscriptionPrice : null;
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
              className="catalog-card group flex flex-col justify-between rounded-2xl border border-[var(--dk-border)] bg-white p-3 sm:p-4 hover:shadow-xl hover:border-[var(--dk-red)]/40 transition"
            >
              <div className="space-y-3">
                <div className="catalog-preview relative overflow-hidden rounded-xl aspect-square">
                  <ProductArtwork product={product} />
                  <button
                    type="button"
                    aria-label={`پیش‌نمایش ${product.title}`}
                    onClick={() => setPreviewProduct(product)}
                    className="absolute inset-0 rounded-xl focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--dk-red-dark)]"
                  />
                </div>
                {discountPct > 0 && (<div>
                    <span className="pointer-events-none rounded-full bg-[var(--dk-red)] px-2.5 py-0.5 text-[11px] font-black text-white shadow-sm tabular-nums">
                      {discountPct.toLocaleString("fa-IR")}٪
                    </span>
                  </div>)}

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

                  <h2 className="text-sm font-extrabold text-[var(--dk-text)] group-hover:text-[var(--dk-red)] transition line-clamp-2 leading-6">
                    <Link href={`/product/${product.slug}`}>{product.title}</Link>
                  </h2>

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

              {isFreeProduct(product) ? <FreeDownload id={product.id} /> : (
                <div className="catalog-card-footer mt-4 flex items-center justify-between border-t border-[var(--dk-soft)] pt-3">
                  <div>
                    {((memberActive && (product.originalPrice || product.price > currentPrice)) || (!memberActive && product.originalPrice)) && (
                      <span className="block text-[11px] text-[#a1a3a8] line-through tabular-nums">
                        {formatToman(memberActive ? (product.originalPrice || product.price) : product.originalPrice!)}
                      </span>
                    )}
                    <span className="text-sm font-black text-[var(--dk-text)] tabular-nums">
                      {formatToman(currentPrice)}
                    </span>
                    {memberActive && currentPrice < product.price && <span className="block text-[10px] font-bold text-emerald-700">قیمت اشتراک فعال</span>}
                    {memberPreview && (
                      <span className="block text-xs font-bold text-emerald-700 tabular-nums">
                        با اشتراک: {formatToman(memberPreview)}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleQuickBuy(product)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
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

      {pageNumber === 1 && category.buyingGuide && (
        <section className="space-y-4 rounded-2xl border border-[var(--dk-border)] bg-white p-5 sm:p-8" aria-labelledby="category-buying-guide">
          <h2 id="category-buying-guide" className="text-lg font-black text-[var(--dk-text)]">{category.buyingGuide.title}</h2>
          <ul className="list-disc space-y-2 pr-5 text-sm leading-7 text-[var(--dk-secondary)]">
            {category.buyingGuide.steps.map((step) => <li key={step}>{step}</li>)}
          </ul>
          <nav aria-label="راهنما و دسته‌بندی مرتبط" className="flex flex-wrap gap-2">
            {category.buyingGuide.links.map(({ href, label }) => (
              <Link key={href} href={href} className="rounded-lg bg-[var(--dk-bg)] px-3 py-2 text-xs font-bold text-[var(--dk-secondary)] hover:text-[var(--dk-red)]">
                {label}
              </Link>
            ))}
          </nav>
        </section>
      )}

      {/* Category FAQ */}
      {pageNumber === 1 && <section className="rounded-2xl border border-[var(--dk-border)] bg-white p-6 sm:p-8 shadow-sm space-y-4">
        <h2 className="text-lg font-black text-[var(--dk-text)]">
          سوالات متداول درباره {category.name}
        </h2>
        <div className="space-y-3">
          {category.faqs.map((faq) => (
            <div
              key={faq.q}
              className="rounded-xl border border-[var(--dk-soft)] bg-[#f9f9fa] p-4 space-y-1.5"
            >
              <h3 className="text-sm font-extrabold text-[var(--dk-text)] flex items-center gap-1.5">
                <ChevronDown className="h-4 w-4 text-[var(--dk-red)]" />
                {faq.q}
              </h3>
              <p className="text-xs text-[var(--dk-secondary)] leading-7 pr-5">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>}

      {/* Other Categories */}
      <section className="rounded-2xl border border-[var(--dk-border)] bg-white p-5 shadow-sm space-y-3">
        <h2 className="text-sm font-extrabold text-[var(--dk-text)]">
          سایر دسته‌بندی‌های فایل آماده DXF
        </h2>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_SEO_LIST.filter((c) => c.slug !== category.slug).map((c) => (
            <Link
              key={c.slug}
              href={`/category/${c.slug}`}
              className="rounded-xl border border-[var(--dk-border)] bg-[var(--dk-bg)] px-3.5 py-2 text-xs font-bold text-[var(--dk-secondary)] hover:border-[var(--dk-red)]/50 hover:text-[var(--dk-red)] transition"
            >
              {c.name}
            </Link>
          ))}
        </div>
      </section>

      <ProductPreviewModal
        product={previewProduct}
        onClose={() => setPreviewProduct(null)}
      />
    </div>
  );
}

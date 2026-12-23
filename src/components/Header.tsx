"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { formatToman, useStore } from "@/lib/store";
import { CATEGORIES } from "@/data/mockData";
import { getCategoryByName } from "@/data/categories";
import DxfSvgThumb from "@/components/DxfSvgThumb";
import {
  ShoppingCart,
  Search,
  User,
  Menu,
  X,
  Sparkles,
  Download,
  Calculator,
  ArrowLeft,
  ChevronDown,
} from "lucide-react";

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const { products, cart, setIsCartOpen, currentUser, siteConfig, customPages } = useStore();
  const headerPages = customPages.filter((p) => p.enabled && p.showInHeader);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [headerQuery, setHeaderQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchContainerRef = useRef<HTMLFormElement>(null);

  const liveResults = useMemo(() => {
    const q = headerQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (p.catalogName && p.catalogName.toLowerCase().includes(q)) ||
          (p.tags && p.tags.some((t) => t.toLowerCase().includes(q)))
      )
      .slice(0, 5);
  }, [products, headerQuery]);

  // Close search dropdown on route navigation
  useEffect(() => {
    setSearchOpen(false);
    setMobileOpen(false);
    setCategoriesOpen(false);
    setMoreOpen(false);
  }, [pathname]);

  // Close search dropdown on Escape or outside click
  useEffect(() => {
    if (!searchOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSearchOpen(false);
    };
    const onMouseDown = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onMouseDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onMouseDown);
    };
  }, [searchOpen]);

  const handleHeaderSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = headerQuery.trim();
    router.push(q ? `/?q=${encodeURIComponent(q)}#catalog` : "/#catalog");
    setSearchOpen(false);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#e0e0e2] bg-white shadow-sm">
      {/* Top Promo Strip (Digikala style) */}
      <div
        className="text-white text-[11px] sm:text-xs py-1.5 px-4 text-center font-medium"
        style={{ backgroundColor: siteConfig.primaryColor || "#ef394e" }}
      >
        <span>{siteConfig.promoText}</span>
      </div>

      {/* Main Header Row */}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Right: Logo + Search Bar */}
        <div className="flex flex-1 items-center gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
            <img
              src="/brand-logo.jpg"
              alt="نشان برند طرح DXF"
              className="h-10 w-10 rounded-xl shadow-sm transition-transform group-hover:scale-105"
            />
            <div className="leading-tight">
              <span
                className="font-[family-name:var(--font-mono)] text-xl font-black tracking-tight"
                style={{ color: siteConfig.primaryColor || "#ef394e" }}
              >
                {siteConfig.brandName}
              </span>
              <span className="hidden sm:block text-[10px] text-[#62666d]">
                {siteConfig.brandSubtitle}
              </span>
            </div>
          </Link>

          {/* Wide Digikala Search Box + Live Dropdown */}
          <form
            ref={searchContainerRef}
            onSubmit={handleHeaderSearch}
            className="hidden md:flex flex-1 max-w-xl relative"
          >
            <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#81858b] pointer-events-none" />
            <input
              type="text"
              value={headerQuery}
              onFocus={() => {
                if (headerQuery.trim()) setSearchOpen(true);
              }}
              onChange={(e) => {
                const val = e.target.value;
                setHeaderQuery(val);
                setSearchOpen(Boolean(val.trim()));
              }}
              placeholder="جستجو در میان طرح‌های آماده DXF (درب، نرده، ماندالا، آتشکده...)"
              aria-label="جستجوی طرح‌های DXF"
              className="w-full rounded-xl bg-[#f0f0f1] pr-10 pl-9 py-2.5 text-xs text-[#0c0c0c] placeholder:text-[#81858b] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#ef394e]/30 transition"
            />
            {headerQuery && (
              <button
                type="button"
                aria-label="پاک کردن جستجو"
                onClick={() => {
                  setHeaderQuery("");
                  setSearchOpen(false);
                }}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#81858b] hover:text-[#0c0c0c] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}

            {searchOpen && headerQuery.trim() && (
              <div
                role="listbox"
                aria-label="نتایج سریع جستجو"
                className="absolute top-full right-0 left-0 mt-2 z-50 overflow-hidden rounded-2xl border border-[#e0e0e2] bg-white shadow-2xl"
              >
                {liveResults.length === 0 ? (
                  <div className="px-4 py-6 text-center space-y-2">
                    <p className="text-xs font-bold text-[#424750]">
                      طرحی برای «{headerQuery.trim()}» پیدا نشد.
                    </p>
                    <Link
                      href={`/?q=${encodeURIComponent(headerQuery.trim())}#catalog`}
                      onClick={() => setSearchOpen(false)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#ef394e] hover:underline"
                    >
                      جستجو در کل فروشگاه
                      <ArrowLeft className="h-3 w-3" />
                    </Link>
                  </div>
                ) : (
                  <>
                    <div className="divide-y divide-[#f0f0f1]">
                      {liveResults.map((item) => (
                        <Link
                          key={item.id}
                          href={`/product/${item.slug}`}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-[#f5f5f7] transition"
                        >
                          <div className="h-11 w-14 shrink-0 overflow-hidden rounded-lg border border-[#e0e0e2] bg-[#f5f5f7]">
                            {item.previewImage ? (
                              <img
                                src={item.previewImage}
                                alt={item.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <DxfSvgThumb pattern={item.pattern} />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-[#0c0c0c] truncate">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-[#62666d] truncate">
                              {item.category}
                            </p>
                          </div>
                          <span className="shrink-0 text-xs font-black text-[#ef394e] tabular-nums">
                            {formatToman(item.price)}
                          </span>
                        </Link>
                      ))}
                    </div>

                    <Link
                      href={`/?q=${encodeURIComponent(headerQuery.trim())}#catalog`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center justify-center gap-1.5 border-t border-[#e0e0e2] bg-[#f5f5f7] px-4 py-2.5 text-xs font-bold text-[#ef394e] hover:bg-[#ef394e] hover:text-white transition"
                    >
                      مشاهده همه نتایج برای «{headerQuery.trim()}»
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </Link>
                  </>
                )}
              </div>
            )}
          </form>
        </div>

        {/* Left: Auth + Cart */}
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/panel"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#e0e0e2] bg-white px-3 py-2 text-xs font-bold text-[#0c0c0c] hover:border-[#ef394e]/50 hover:text-[#ef394e] transition"
          >
            <User className="h-4 w-4 text-[#424750]" />
            <span className="hidden sm:inline">
              {currentUser ? currentUser.name : "ورود | ثبت‌نام"}
            </span>
          </Link>

          <span className="hidden sm:block h-6 w-px bg-[#e0e0e2]" />

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="relative inline-flex items-center gap-2 rounded-xl bg-[#f0f0f1] px-3.5 py-2 text-xs font-bold text-[#0c0c0c] hover:bg-[#ef394e] hover:text-white transition cursor-pointer group"
            aria-label="سبد خرید"
          >
            <ShoppingCart className="h-4 w-4 text-[#424750] group-hover:text-white transition" />
            <span className="hidden sm:inline">سبد خرید</span>
            {cart.length > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-md bg-[#ef394e] group-hover:bg-white group-hover:text-[#ef394e] px-1.5 text-[11px] font-extrabold text-white transition">
                {cart.length.toLocaleString("fa-IR")}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label="منو"
            className="md:hidden rounded-xl border border-[#e0e0e2] p-2 text-[#424750]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Compact category navigation with a scan-friendly mega menu. */}
      <div className="hidden md:block border-t border-[#f0f0f1] bg-white">
        <div className="relative mx-auto flex max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8 min-h-10 py-1 text-[11px] lg:text-xs">
          <button
            type="button"
            aria-expanded={categoriesOpen}
            aria-controls="desktop-category-menu"
            onClick={() => {
              setCategoriesOpen((open) => !open);
              setMoreOpen(false);
            }}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 font-bold text-[#20232a] hover:bg-[#f5f5f7] hover:text-[#ef394e]"
          >
            دسته‌بندی طرح‌ها
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${categoriesOpen ? "rotate-180" : ""}`} />
          </button>
          {categoriesOpen && (
            <div id="desktop-category-menu" className="absolute right-4 top-full z-50 grid w-[min(760px,calc(100vw-2rem))] grid-cols-2 gap-2 rounded-2xl border border-[#e0e0e2] bg-white p-3 shadow-2xl sm:grid-cols-3 lg:grid-cols-4">
              {CATEGORIES.filter((c) => c !== "همه طرح‌ها").map((cat) => {
                const catInfo = getCategoryByName(cat);
                const href = catInfo
                  ? `/category/${catInfo.slug}`
                  : `/?cat=${encodeURIComponent(cat)}#catalog`;
                return (
                  <Link
                    key={cat}
                    href={href}
                    onClick={() => setCategoriesOpen(false)}
                    className="rounded-xl border border-transparent bg-[#f7f7f8] px-3 py-2.5 font-semibold leading-5 text-[#424750] hover:border-[#ef394e]/30 hover:bg-[#fff7f8] hover:text-[#ef394e]"
                  >
                    {cat}
                  </Link>
                );
              })}
            </div>
          )}

          <nav aria-label="پیوندهای اصلی" className="flex min-w-0 flex-1 items-center justify-end gap-2 whitespace-nowrap lg:gap-4">
            <Link
              href="/tools/calculator"
              className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 font-semibold text-[#424750] hover:text-[#ef394e] transition"
            >
              <Calculator className="h-3.5 w-3.5" />
              ماشین‌حساب برش
            </Link>
            <Link
              href="/blog"
              className="shrink-0 whitespace-nowrap font-semibold text-[#424750] hover:text-[#ef394e] transition"
            >
              مقالات
            </Link>
            <Link
              href="/free"
              className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 font-semibold text-emerald-600 hover:text-emerald-700 transition"
            >
              <Download className="h-3.5 w-3.5" />
              طرح رایگان
            </Link>
            <Link
              href="/panel?tab=new-request"
              className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 font-semibold text-[#ef394e] hover:text-[#d91e36]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              طراحی اختصاصی
            </Link>
            <div className="relative shrink-0">
              <button
                type="button"
                aria-expanded={moreOpen}
                aria-controls="desktop-more-menu"
                onClick={() => {
                  setMoreOpen((open) => !open);
                  setCategoriesOpen(false);
                }}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 font-semibold text-[#424750] hover:bg-[#f5f5f7] hover:text-[#ef394e]"
              >
                بیشتر
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${moreOpen ? "rotate-180" : ""}`} />
              </button>
              {moreOpen && (
                <div id="desktop-more-menu" className="absolute left-0 top-full z-50 mt-1 grid min-w-48 gap-1 rounded-xl border border-[#e0e0e2] bg-white p-2 shadow-xl">
                  {[
                    { href: "/guide", label: "راهنمای خرید" },
                    { href: "/faq", label: "سوالات متداول" },
                    { href: "/contact", label: "تماس با ما" },
                    ...headerPages.map((pg) => ({ href: `/page-view?slug=${encodeURIComponent(pg.slug)}`, label: pg.title })),
                  ].map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMoreOpen(false)}
                      className="rounded-lg px-3 py-2 font-medium text-[#424750] hover:bg-[#f5f5f7] hover:text-[#ef394e]"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </nav>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="max-h-[65dvh] space-y-3 overflow-y-auto overscroll-contain border-t border-[#e0e0e2] bg-white px-4 py-4 md:hidden">
          <form onSubmit={handleHeaderSearch} className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#81858b]" />
            <input
              type="text"
              value={headerQuery}
              onChange={(e) => setHeaderQuery(e.target.value)}
              placeholder="جستجوی طرح، کاتالوگ یا کد..."
              className="w-full rounded-xl bg-[#f0f0f1] pr-9 pl-3 py-2.5 text-xs text-[#0c0c0c] focus:outline-none"
            />
          </form>

          <div className="grid grid-cols-2 gap-2">
            {CATEGORIES.filter((c) => c !== "همه طرح‌ها").map((cat) => {
              const catInfo = getCategoryByName(cat);
              const href = catInfo
                ? `/category/${catInfo.slug}`
                : `/?cat=${encodeURIComponent(cat)}#catalog`;
              return (
                <Link
                  key={cat}
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-[#f5f5f7] px-3 py-2 text-xs font-medium text-[#424750] hover:text-[#ef394e]"
                >
                  {cat}
                </Link>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-[#f0f0f1] pt-3">
            {[
              { href: "/free", label: "طرح رایگان DXF" },
              { href: "/tools/calculator", label: "ماشین‌حساب برش" },
              { href: "/blog", label: "مقالات آموزشی" },
              { href: "/guide", label: "راهنمای خرید" },
              { href: "/faq", label: "سوالات متداول" },
              { href: "/contact", label: "تماس با ما" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl border border-[#e0e0e2] bg-white px-3 py-2 text-xs font-semibold text-[#424750] hover:border-[#ef394e]/40 hover:text-[#ef394e]"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="flex gap-2 pt-1">
            <Link
              href="/panel?tab=new-request"
              onClick={() => setMobileOpen(false)}
              className="flex-1 text-center rounded-xl bg-[#ef394e] py-2.5 text-xs font-bold text-white"
            >
              سفارش طراحی اختصاصی
            </Link>
            <Link
              href="/free"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-50 px-3 py-2.5 text-xs font-bold text-emerald-700"
            >
              <Download className="h-3.5 w-3.5" />
              طرح رایگان
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

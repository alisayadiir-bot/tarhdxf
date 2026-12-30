"use client";

import { isFreeProduct } from "@/lib/freeProducts";
import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { formatToman, useStore } from "@/lib/store";
import { getCatalogNavigation, getCategoryHref, getInfoPages, getResourceNavigation, groupNavigation } from "@/lib/siteNavigation";
import { createProductSearch } from "@/lib/productSearch";
import DxfSvgThumb from "@/components/DxfSvgThumb";
import { getChrome, getVisualBuilder } from "@/lib/visualBuilder";
import type { CSSProperties } from "react";
import {
  ShoppingCart,
  Search,
  User,
  Menu,
  X,
  Sparkles,
  Download,
  Calculator,
  Trees,
  GraduationCap,
  ArrowLeft,
  ChevronDown,
} from "lucide-react";

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const { products, catalogLoaded, cart, setIsCartOpen, currentUser, siteConfig, customPages } = useStore();
  const showFreePromo = catalogLoaded && products.length > 0 && products.every(isFreeProduct)
    && /\bTARH10\b/i.test(siteConfig.promoText);
  const builder = getVisualBuilder(siteConfig);
  const desktopChrome = getChrome(builder, "desktop"), mobileChrome = getChrome(builder, "mobile");
  const categoryGroups = groupNavigation(
    getCatalogNavigation(siteConfig.categoryNavigation).filter((entry) => !entry.hidden),
    (entry) => entry.parentId,
  );
  const pageGroups = groupNavigation(getInfoPages(customPages.filter(page => page.slug !== "اموزشcoreldraw")), (page) => siteConfig.pageParents?.[page.id]);
  const resources = getResourceNavigation(siteConfig.resourceNavigation).filter((entry) => !entry.hidden);
  const featuredLinks = (close: () => void) => ["zahedancnc", "corel"].map(id => {
    const entry = resources.find(item => item.id === id);
    if (!entry) return null;
    const workshop = id === "zahedancnc";
    const Icon = workshop ? Trees : GraduationCap;
    return <Link key={id} href={entry.href} onClick={close}
      className={`inline-flex min-w-0 items-center justify-center gap-1 rounded-lg px-2 py-2 text-xs font-bold transition md:py-1.5 ${workshop ? "bg-[#f8eee1] text-[#754525] hover:bg-[#f1dec6]" : "bg-teal-50 text-teal-900 hover:bg-teal-100"}`}>
      <Icon className="size-4 shrink-0" aria-hidden="true"/><span className="truncate md:max-w-28">{entry.label}</span>
    </Link>;
  });
  const categoryMenu = (close: () => void) => <>{categoryGroups.map(({ item, children }) => (
    <div key={item.id} className="space-y-1 rounded-xl bg-[#f7f7f8] p-1">
      <Link href={getCategoryHref(item.id, children.length > 0)} onClick={close} className="block rounded-lg px-2 py-2 font-semibold leading-5 text-[var(--dk-secondary)] hover:bg-white hover:text-[var(--dk-red)]">
        {item.label}
      </Link>
      {children.map((child) => (
        <Link key={child.id} href={getCategoryHref(child.id)} onClick={close} className="block rounded-lg border-r border-[#dedee2] px-2 py-1.5 text-[var(--dk-muted)] hover:text-[var(--dk-red)]">
          {child.label}
        </Link>
      ))}
    </div>
  ))}<div className="space-y-1 rounded-xl bg-[#eef6f5] p-1">
    {resources.filter((entry) => ["learning", "autocad", "wood-cnc"].includes(entry.id)).map((entry) =>
      <Link key={entry.id} href={entry.href} onClick={close} className={entry.id === "learning"
        ? "block rounded-lg px-2 py-2 font-semibold text-teal-900 hover:bg-white"
        : "block rounded-lg border-r border-teal-200 px-2 py-1.5 text-[var(--dk-muted)] hover:text-[var(--dk-red)]"}>{entry.label}</Link>)}
  </div>
  {resources.filter((entry) => entry.id === "stl").map((entry) =>
    <Link key={entry.id} href={entry.href} onClick={close} className="block rounded-xl bg-[#f7f7f8] px-3 py-3 font-semibold text-[var(--dk-secondary)] hover:bg-white hover:text-[var(--dk-red)]">{entry.label}</Link>)}
  </>;
  const infoMenu = (close: () => void) => pageGroups.map(({ item, children }) => (
    <div key={item.id} className="rounded-lg border border-[var(--dk-border)]">
      <Link href={item.href} onClick={close} className="block px-3 py-2 font-semibold text-[var(--dk-secondary)] hover:text-[var(--dk-red)]">{item.label}</Link>
      {children.map((child) => (
        <Link key={child.id} href={child.href} onClick={close} className="block border-t border-[var(--dk-border)] px-4 py-2 text-[var(--dk-muted)] hover:text-[var(--dk-red)]">{child.label}</Link>
      ))}
    </div>
  ));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [headerQuery, setHeaderQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchContainerRef = useRef<HTMLFormElement>(null);

  const liveResults = useMemo(() => {
    if (!headerQuery.trim()) return [];
    return products.filter(createProductSearch(headerQuery)).slice(0, 5);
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
    <header className="vb-header sticky top-0 z-40 border-b border-[var(--dk-border)] bg-white shadow-sm"
      style={{ "--vb-header-d-bg": desktopChrome.headerBackground, "--vb-header-m-bg": mobileChrome.headerBackground } as CSSProperties}
      data-desktop-promo={desktopChrome.showPromo} data-mobile-promo={mobileChrome.showPromo}
      data-desktop-compact={desktopChrome.compactHeader} data-mobile-compact={mobileChrome.compactHeader}>
      {/* Top Promo Strip (Digikala style) */}
      <div
        className="vb-promo text-white text-[11px] sm:text-xs py-1.5 px-4 text-center font-medium"
        style={{ backgroundColor: siteConfig.primaryColor || "#ef394e" }}
      >
        {showFreePromo ? <Link href="/free/" className="inline-flex items-center gap-2 hover:underline">
          <Download className="size-3.5" aria-hidden="true" /> دانلود رایگان طرح‌های CNC و برش لیزر بدون ثبت‌نام
        </Link> : <span>{siteConfig.promoText}</span>}
      </div>

      {/* Main Header Row */}
      <div className="vb-header-row mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6 lg:px-8">
        {/* Right: Logo + Search Bar */}
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <Link href="/" className="store-brand group flex min-w-0 max-w-full items-center gap-2 sm:gap-2.5" aria-label={siteConfig.brandName}>
            <img
              src="/tarhdxf-logo.webp"
              alt="نشان برند طرح DXF"
              className="h-12 w-[72px] shrink-0 rounded-lg shadow-sm sm:h-14 sm:w-[84px]"
            />
            <div className="hidden min-w-0 overflow-hidden leading-tight sm:block">
              <span
                className="block truncate font-[family-name:var(--font-vazirmatn)] text-lg font-extrabold leading-6 sm:text-xl sm:leading-7"
                title={siteConfig.brandName}
                style={{ color: siteConfig.primaryColor || "#ef394e" }}
              >
                {siteConfig.brandName.length > 24 ? "tarhdxf" : siteConfig.brandName}
              </span>
              <span className="hidden sm:block text-[10px] text-[var(--dk-muted)]">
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
            <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--dk-placeholder)] pointer-events-none" />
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
              className="w-full rounded-xl bg-[var(--dk-soft)] pr-10 pl-9 py-2.5 text-sm text-[var(--dk-text)] placeholder:text-[var(--dk-placeholder)] focus:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--dk-red-dark)] transition-colors"
            />
            {headerQuery && (
              <button
                type="button"
                aria-label="پاک کردن جستجو"
                onClick={() => {
                  setHeaderQuery("");
                  setSearchOpen(false);
                }}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dk-placeholder)] hover:text-[var(--dk-text)] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}

            {searchOpen && headerQuery.trim() && (
              <div
                role="listbox"
                aria-label="نتایج سریع جستجو"
                className="absolute top-full right-0 left-0 mt-2 z-50 overflow-hidden rounded-2xl border border-[var(--dk-border)] bg-white shadow-2xl"
              >
                {liveResults.length === 0 ? (
                  <div className="px-4 py-6 text-center space-y-2">
                    <p className="text-xs font-bold text-[var(--dk-secondary)]">
                      طرحی برای «{headerQuery.trim()}» پیدا نشد.
                    </p>
                    <Link
                      href={`/?q=${encodeURIComponent(headerQuery.trim())}#catalog`}
                      onClick={() => setSearchOpen(false)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--dk-red)] hover:underline"
                    >
                      جستجو در کل فروشگاه
                      <ArrowLeft className="h-3 w-3" />
                    </Link>
                  </div>
                ) : (
                  <>
                    <div className="divide-y divide-[var(--dk-soft)]">
                      {liveResults.map((item) => (
                        <Link
                          key={item.id}
                          href={`/product/${item.slug}`}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-[var(--dk-bg)] transition"
                        >
                          <div className="h-11 w-14 shrink-0 overflow-hidden rounded-lg border border-[var(--dk-border)] bg-[var(--dk-bg)]">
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
                            <p className="text-xs font-bold text-[var(--dk-text)] truncate">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-[var(--dk-muted)] truncate">
                              {item.category}
                            </p>
                          </div>
                          <span className="shrink-0 text-xs font-black text-[var(--dk-red)] tabular-nums">
                            {isFreeProduct(item) ? "رایگان" : formatToman(item.price)}
                          </span>
                        </Link>
                      ))}
                    </div>

                    <Link
                      href={`/?q=${encodeURIComponent(headerQuery.trim())}#catalog`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center justify-center gap-1.5 border-t border-[var(--dk-border)] bg-[var(--dk-bg)] px-4 py-2.5 text-xs font-bold text-[var(--dk-red)] hover:bg-[var(--dk-red)] hover:text-white transition"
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
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <Link
            href="/panel"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--dk-border)] bg-white px-3 py-2 text-xs font-bold text-[var(--dk-text)] hover:border-[var(--dk-red)]/50 hover:text-[var(--dk-red)] transition"
          >
            <User className="h-4 w-4 text-[var(--dk-secondary)]" />
            <span className="hidden sm:inline">
              {currentUser ? currentUser.name : "ورود | ثبت‌نام"}
            </span>
          </Link>

          <span className="hidden sm:block h-6 w-px bg-[var(--dk-border)]" />

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="relative inline-flex items-center gap-2 rounded-xl bg-[var(--dk-soft)] px-3.5 py-2 text-xs font-bold text-[var(--dk-text)] hover:bg-[var(--dk-red)] hover:text-white transition cursor-pointer group"
            aria-label="سبد خرید"
          >
            <ShoppingCart className="h-4 w-4 text-[var(--dk-secondary)] group-hover:text-white transition" />
            <span className="hidden sm:inline">سبد خرید</span>
            {cart.length > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-md bg-[var(--dk-red)] group-hover:bg-white group-hover:text-[var(--dk-red)] px-1.5 text-[11px] font-extrabold text-white transition">
                {cart.length.toLocaleString("fa-IR")}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label="منو"
            className="md:hidden rounded-xl border border-[var(--dk-border)] p-2 text-[var(--dk-secondary)]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Compact category navigation with a scan-friendly mega menu. */}
      <div className="hidden md:block border-t border-[var(--dk-soft)] bg-white">
        <div className="relative mx-auto flex max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8 min-h-10 py-1 text-[11px] lg:text-xs">
          <button
            type="button"
            aria-expanded={categoriesOpen}
            aria-controls="desktop-category-menu"
            onClick={() => {
              setCategoriesOpen((open) => !open);
              setMoreOpen(false);
            }}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 font-bold text-[#20232a] hover:bg-[var(--dk-bg)] hover:text-[var(--dk-red)]"
          >
            دسته‌بندی طرح‌ها
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${categoriesOpen ? "rotate-180" : ""}`} />
          </button>
          {categoriesOpen && (
            <div id="desktop-category-menu" className="absolute right-4 top-full z-50 grid max-h-[60dvh] w-[min(760px,calc(100vw-2rem))] grid-cols-2 items-start gap-2 overflow-y-auto rounded-2xl border border-[var(--dk-border)] bg-white p-3 shadow-2xl sm:grid-cols-3 lg:grid-cols-4">
              {categoryMenu(() => setCategoriesOpen(false))}
            </div>
          )}

          <nav aria-label="پیوندهای اصلی" className="flex min-w-0 flex-1 items-center justify-end gap-2 whitespace-nowrap lg:gap-4">
            {featuredLinks(() => { setCategoriesOpen(false); setMoreOpen(false); })}
            <Link
              href="/blog"
              className="shrink-0 whitespace-nowrap font-semibold text-[var(--dk-secondary)] hover:text-[var(--dk-red)] transition"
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
              className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 font-semibold text-[var(--dk-red)] hover:text-[var(--dk-red-dark)]"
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
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 font-semibold text-[var(--dk-secondary)] hover:bg-[var(--dk-bg)] hover:text-[var(--dk-red)]"
              >
                بیشتر
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${moreOpen ? "rotate-180" : ""}`} />
              </button>
              {moreOpen && (
                <div id="desktop-more-menu" className="absolute left-0 top-full z-50 mt-1 grid max-h-[60dvh] min-w-48 gap-1 overflow-y-auto rounded-xl border border-[var(--dk-border)] bg-white p-2 shadow-xl">
                  <Link href="/tools/calculator/" onClick={() => setMoreOpen(false)} className="flex items-center gap-2 rounded-lg border border-[var(--dk-border)] px-3 py-2 font-semibold text-[var(--dk-secondary)] hover:text-[var(--dk-red)]">
                    <Calculator className="size-4" aria-hidden="true"/> ماشین‌حساب برش
                  </Link>
                  {infoMenu(() => setMoreOpen(false))}
                </div>
              )}
            </div>
          </nav>
        </div>
      </div>

      <form onSubmit={handleHeaderSearch} role="search" className="flex items-center gap-2 px-4 pb-2 md:hidden">
            <input
              type="search"
              aria-label="جست‌وجوی عنوان یا کد طرح"
              value={headerQuery}
              onChange={(e) => setHeaderQuery(e.target.value)}
              placeholder="جست‌وجوی عنوان یا کد طرح"
              className="min-h-10 min-w-0 flex-1 rounded-xl bg-[var(--dk-soft)] px-3 text-base text-[var(--dk-text)] focus-visible:outline-[var(--dk-red)]"
            />
            <button type="submit" aria-label="جست‌وجو" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--dk-red)] text-white">
              <Search className="h-4 w-4" />
            </button>
      </form>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="max-h-[60dvh] space-y-3 overflow-y-auto overscroll-contain border-t border-[var(--dk-border)] bg-white px-4 py-4 md:hidden">
          <nav aria-label="دسترسی سریع" className="grid grid-cols-2 gap-2">{featuredLinks(() => setMobileOpen(false))}</nav>
          <div className="grid grid-cols-2 items-start gap-2 text-xs">
            {categoryMenu(() => setMobileOpen(false))}
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-[var(--dk-soft)] pt-3">
            {[
              { href: "/free", label: "طرح رایگان DXF" },
              { href: "/blog", label: "مقالات آموزشی" },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl border border-[var(--dk-border)] bg-white px-3 py-2 text-xs font-semibold text-[var(--dk-secondary)] hover:border-[var(--dk-red)]/40 hover:text-[var(--dk-red)]"
              >
                {item.label}
              </Link>
            ))}
            <details className="col-span-2 text-xs">
              <summary className="cursor-pointer rounded-xl border border-[var(--dk-border)] px-3 py-3 font-bold">بیشتر</summary>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link href="/tools/calculator/" onClick={() => setMobileOpen(false)} className="flex items-center gap-1 rounded-lg border border-[var(--dk-border)] px-3 py-2 font-semibold"><Calculator className="size-4"/> ماشین‌حساب برش</Link>
                {infoMenu(() => setMobileOpen(false))}
              </div>
            </details>
          </div>

          <div className="flex gap-2 pt-1">
            <Link
              href="/panel?tab=new-request"
              onClick={() => setMobileOpen(false)}
              className="flex-1 text-center rounded-xl bg-[var(--dk-red)] py-2.5 text-xs font-bold text-white"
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

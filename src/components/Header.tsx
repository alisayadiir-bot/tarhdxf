"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { CATEGORIES } from "@/data/mockData";
import {
  ShoppingCart,
  Search,
  User,
  Menu,
  X,
  Sparkles,
  Download,
  Calculator,
} from "lucide-react";

export default function Header() {
  const router = useRouter();
  const { cart, setIsCartOpen, currentUser, siteConfig } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [headerQuery, setHeaderQuery] = useState("");

  const handleHeaderSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = headerQuery.trim();
    router.push(q ? `/?q=${encodeURIComponent(q)}#catalog` : "/#catalog");
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#e0e0e2] shadow-sm">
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
              src="/logo.svg"
              alt="لوگوی tarhdxf"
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

          {/* Wide Digikala Search Box */}
          <form
            onSubmit={handleHeaderSearch}
            className="hidden md:flex flex-1 max-w-xl relative"
          >
            <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#81858b]" />
            <input
              type="text"
              value={headerQuery}
              onChange={(e) => setHeaderQuery(e.target.value)}
              placeholder="جستجو در میان طرح‌های آماده DXF (درب، نرده، ماندالا، آتشکده...)"
              className="w-full rounded-xl bg-[#f0f0f1] pr-10 pl-4 py-2.5 text-xs text-[#0c0c0c] placeholder:text-[#81858b] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#ef394e]/30 transition"
            />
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

      {/* Category Sub-Bar (Desktop) */}
      <div className="hidden md:block border-t border-[#f0f0f1] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 h-10 text-[11px] lg:text-xs">
          <nav className="flex min-w-0 flex-1 items-center gap-3.5 xl:gap-5 overflow-x-auto no-scrollbar">
            {CATEGORIES.filter((c) => c !== "همه طرح‌ها").map((cat) => (
              <Link
                key={cat}
                href={`/?cat=${encodeURIComponent(cat)}#catalog`}
                className="shrink-0 whitespace-nowrap font-medium text-[#424750] hover:text-[#ef394e] transition py-2"
              >
                {cat}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0 whitespace-nowrap">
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
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#e0e0e2] bg-white px-4 py-4 space-y-3">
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
            {CATEGORIES.filter((c) => c !== "همه طرح‌ها").map((cat) => (
              <Link
                key={cat}
                href={`/?cat=${encodeURIComponent(cat)}#catalog`}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-[#f5f5f7] px-3 py-2 text-xs font-medium text-[#424750] hover:text-[#ef394e]"
              >
                {cat}
              </Link>
            ))}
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

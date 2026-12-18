"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import {
  ShoppingBag,
  Sparkles,
  User,
  Menu,
  X,
  Cpu,
} from "lucide-react";

export default function Header() {
  const pathname = usePathname();
  const { cart, setIsCartOpen, currentUser } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: "/", label: "فروشگاه طرح‌ها" },
    { href: "/#catalog", label: "کاتالوگ‌ها" },
    { href: "/#custom-design", label: "طراحی اختصاصی" },
    {
      href: "/panel",
      label: currentUser ? currentUser.name : "ورود / پنل مشتری",
      icon: User,
    },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#050609]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/40 bg-gradient-to-br from-amber-500/20 to-cyan-500/10 shadow-lg shadow-amber-500/15 group-hover:scale-105 transition-transform">
            <Cpu className="h-5 w-5 text-amber-400" />
            <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-emerald-400" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-[family-name:var(--font-mono)] text-lg font-bold tracking-wider text-white">
                tarh<span className="text-amber-400">dxf</span>
              </span>
              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-amber-300">
                DXF
              </span>
            </div>
            <p className="text-[11px] text-gray-400 hidden sm:block">
              مرجع فایل‌های آماده CNC و لیزر
            </p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : item.href.startsWith("/panel") && pathname.startsWith("/panel");
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-white/10 text-amber-300"
                    : "text-gray-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                {Icon && <Icon className="h-4 w-4" />}
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2.5">
          <Link
            href="/panel?tab=new-request"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 transition"
          >
            <Sparkles className="h-3.5 w-3.5" />
            سفارش طرح اختصاصی
          </Link>

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="relative inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-sm font-medium text-white hover:border-amber-500/40 hover:bg-amber-500/10 transition cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4 text-amber-400" />
            <span className="hidden sm:inline">سبد خرید</span>
            {cart.length > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 text-xs font-bold text-black">
                {cart.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            className="md:hidden rounded-xl border border-white/10 bg-white/5 p-2 text-gray-300"
            aria-label="منو"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#080b11] px-4 py-3 space-y-1">
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block rounded-xl px-3 py-2.5 text-sm font-medium text-gray-300 hover:bg-white/5 hover:text-white"
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/panel?tab=new-request"
            onClick={() => setMobileOpen(false)}
            className="mt-2 flex items-center justify-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-2.5 text-xs font-semibold text-cyan-300"
          >
            <Sparkles className="h-3.5 w-3.5" />
            ثبت سفارش طراحی اختصاصی
          </Link>
        </div>
      )}
    </header>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import { normalizeDigits } from "@/lib/smsParser";
import {
  Headphones,
  X,
  Phone,
  MessageCircle,
  MessageSquare,
  BookOpen,
  Sparkles,
} from "lucide-react";

function normalizeIranPhone(raw: string) {
  const digits = normalizeDigits(raw || "").replace(/\D/g, "");
  if (!digits) {
    return { local: "09395775806", intl: "989395775806" };
  }
  if (digits.startsWith("98") && digits.length >= 12) {
    return { local: `0${digits.slice(2)}`, intl: digits };
  }
  if (digits.startsWith("0")) {
    return { local: digits, intl: `98${digits.slice(1)}` };
  }
  return { local: digits, intl: digits };
}

export default function FloatingSupport() {
  const pathname = usePathname();
  const { siteConfig, isCartOpen } = useStore();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", handleKey);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  if (pathname?.startsWith("/admin") || isCartOpen) {
    return null;
  }

  const { local, intl } = normalizeIranPhone(siteConfig.supportPhone || "09395775806");

  return (
    <div ref={containerRef} className={pathname === "/"
      ? "relative z-30 flex flex-col-reverse items-start gap-2.5 px-4 py-3 md:fixed md:bottom-5 md:left-5 md:flex-col md:p-0"
      : "fixed bottom-5 left-5 z-30 flex flex-col items-start gap-2.5"}>
      {open && (
        <div
          role="dialog"
          aria-label="پشتیبانی سریع tarhdxf"
          className="w-72 rounded-2xl border border-[#e0e0e2] bg-white shadow-2xl overflow-hidden"
        >
          <div className="flex items-center justify-between bg-[#ef394e] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <Headphones className="h-4 w-4" />
              <div>
                <p className="text-xs font-black">پشتیبانی سریع {siteConfig.brandName}</p>
                <p className="text-[10px] text-white/85">پاسخ‌گویی در ساعات کاری</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="بستن پنجره پشتیبانی"
              className="rounded-lg p-1 hover:bg-white/15 transition cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-3 space-y-2">
            <a
              href={`tel:${local}`}
              className="flex items-center justify-between rounded-xl border border-[#e0e0e2] bg-[#f9f9fa] px-3.5 py-2.5 text-xs font-bold text-[#0c0c0c] hover:border-[#ef394e]/50 hover:text-[#ef394e] transition"
            >
              <span className="inline-flex items-center gap-2">
                <Phone className="h-4 w-4 text-[#ef394e]" />
                تماس تلفنی مستقیم
              </span>
              <span dir="ltr" className="font-[family-name:var(--font-mono)] text-[11px] text-[#62666d]">
                {siteConfig.supportPhone || "0939 577 5806"}
              </span>
            </a>

            <a
              href={`https://wa.me/${intl}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition"
            >
              <MessageCircle className="h-4 w-4 text-emerald-600" />
              گفتگو در واتساپ
            </a>

            <a
              href={`sms:${local}`}
              className="flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs font-bold text-sky-800 hover:bg-sky-100 transition"
            >
              <MessageSquare className="h-4 w-4 text-sky-600" />
              ارسال پیامک
            </a>

            {(siteConfig.telegramUrl || siteConfig.eitaaUrl || siteConfig.instagramUrl) && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {siteConfig.telegramUrl && (
                  <a
                    href={siteConfig.telegramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 text-center rounded-xl border border-sky-200 bg-sky-50/70 px-2.5 py-1.5 text-[11px] font-bold text-sky-700 hover:bg-sky-100 transition"
                  >
                    تلگرام
                  </a>
                )}
                {siteConfig.eitaaUrl && (
                  <a
                    href={siteConfig.eitaaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 text-center rounded-xl border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-[11px] font-bold text-amber-700 hover:bg-amber-100 transition"
                  >
                    ایتا
                  </a>
                )}
                {siteConfig.instagramUrl && (
                  <a
                    href={siteConfig.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 text-center rounded-xl border border-pink-200 bg-pink-50/70 px-2.5 py-1.5 text-[11px] font-bold text-pink-700 hover:bg-pink-100 transition"
                  >
                    اینستاگرام
                  </a>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 border-t border-[#f0f0f1] pt-2">
              <Link
                href="/guide"
                onClick={() => setOpen(false)}
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#f5f5f7] px-2.5 py-2 text-[11px] font-bold text-[#424750] hover:text-[#ef394e] transition"
              >
                <BookOpen className="h-3.5 w-3.5" />
                راهنمای خرید
              </Link>
              <Link
                href="/panel?tab=new-request"
                onClick={() => setOpen(false)}
                className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#ef394e]/10 px-2.5 py-2 text-[11px] font-bold text-[#ef394e] hover:bg-[#ef394e]/15 transition"
              >
                <Sparkles className="h-3.5 w-3.5" />
                طراحی اختصاصی
              </Link>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="باز کردن ویجت پشتیبانی"
        className={`inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#ef394e] text-white shadow-lg shadow-[#ef394e]/30 transition hover:bg-[#d91e36] ${pathname === "/" ? "px-4 md:w-12 md:px-0" : "w-12"}`}
      >
        {open ? <X className="h-5 w-5" /> : <Headphones className="h-5 w-5" />}
        {pathname === "/" && <span className="text-sm font-bold md:sr-only">پشتیبانی</span>}
      </button>
    </div>
  );
}

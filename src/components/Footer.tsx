"use client";

import React from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { getChrome, getVisualBuilder } from "@/lib/visualBuilder";
import type { CSSProperties } from "react";
import {
  Mail,
  Phone,
  ShieldCheck,
  Zap,
  CheckCircle2,
  CreditCard,
} from "lucide-react";

export default function Footer() {
  const { siteConfig, customPages } = useStore();
  const builder = getVisualBuilder(siteConfig);
  const desktopChrome = getChrome(builder, "desktop"), mobileChrome = getChrome(builder, "mobile");
  const footerPages = customPages.filter((p) => p.enabled && p.showInFooter);
  return (
    <footer className="vb-footer border-t border-[#e0e0e2] bg-white text-[#424750]"
      style={{ "--vb-footer-d-bg": desktopChrome.footerBackground, "--vb-footer-m-bg": mobileChrome.footerBackground } as CSSProperties}
      data-desktop-trust={desktopChrome.showTrust} data-mobile-trust={mobileChrome.showTrust}
      data-desktop-compact={desktopChrome.compactFooter} data-mobile-compact={mobileChrome.compactFooter}>
      <div className="vb-footer-inner mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Digikala-style 4 Trust Badges */}
        <div className="vb-trust grid grid-cols-2 gap-4 border-b border-[#f0f0f1] pb-8 sm:grid-cols-4">
          {[
            {
              icon: Zap,
              title: "تحویل آنی فایل‌ها",
              sub: "بلافاصله پس از تایید پرداخت",
            },
            {
              icon: CheckCircle2,
              title: "مشخصات روشن محصول",
              sub: "فرمت و وضعیت آماده‌برش در صفحهٔ طرح",
            },
            {
              icon: CreditCard,
              title: "پرداخت کارت‌به‌کارت",
              sub: "تایید سریع توسط مدیریت",
            },
            {
              icon: ShieldCheck,
              title: "پشتیبانی کارگاهی",
              sub: "پیگیری مشکل سفارش و فایل",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="flex flex-col items-center text-center gap-2 p-3 rounded-2xl bg-[#f9f9fa]"
            >
              <item.icon
                className="h-7 w-7"
                style={{ color: siteConfig.primaryColor || "#ef394e" }}
              />
              <p className="text-xs font-bold text-[#0c0c0c]">{item.title}</p>
              <p className="text-[11px] text-[#81858b]">{item.sub}</p>
            </div>
          ))}
        </div>

        {/* Columns */}
        <div className="vb-footer-columns mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-5">
          <div className="sm:col-span-2 lg:col-span-2 space-y-3">
            <div className="flex items-center gap-2.5">
              <img
                src="/tarhdxf-logo.webp"
                alt="نشان برند طرح DXF"
                className="h-16 w-24 rounded-lg shadow-sm"
              />
              <span
                className="font-[family-name:var(--font-mono)] text-lg font-black"
                style={{ color: siteConfig.primaryColor || "#ef394e" }}
              >
                {siteConfig.brandName}
              </span>
            </div>
            <p className="text-xs leading-7 text-[#62666d] max-w-md">
              {siteConfig.footerAbout}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {["DXF", "DWG", "CDR", "SVG"].map((f) => (
                <span
                  key={f}
                  className="font-[family-name:var(--font-mono)] rounded-md border border-[#e0e0e2] bg-[#f5f5f7] px-2.5 py-1 text-[10px] font-bold text-[#424750]"
                >
                  {f}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#0c0c0c]">دسترسی سریع</h3>
            <ul className="space-y-2 text-xs text-[#62666d]">
              <li>
                <Link href="/advertise/" className="font-bold text-[#c42b40] hover:text-[#ef394e]">
                  تبلیغات و همکاری با ما
                </Link>
              </li>
              <li>
                <Link href="/free" className="hover:text-[#ef394e] transition">
                  دانلود طرح رایگان DXF
                </Link>
              </li>
              <li>
                <Link
                  href="/tools/calculator"
                  className="hover:text-[#ef394e] transition"
                >
                  ماشین‌حساب وزن ورق و برش
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-[#ef394e] transition">
                  مقالات آموزشی برش لیزر
                </Link>
              </li>
              <li>
                <Link
                  href="/panel?tab=new-request"
                  className="hover:text-[#ef394e] transition"
                >
                  سفارش طراحی اختصاصی
                </Link>
              </li>
              <li>
                <Link href="/custom-design/" className="hover:text-[#ef394e] transition">
                  طراحی اختصاصی DXF و CNC چوب
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#0c0c0c]">راهنما و قوانین</h3>
            <ul className="space-y-2 text-xs text-[#62666d]">
              <li>
                <Link href="/guide" className="hover:text-[#ef394e] transition">
                  راهنمای خرید و دانلود
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-[#ef394e] transition">
                  سوالات متداول
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#ef394e] transition">
                  درباره tarhdxf
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#ef394e] transition">
                  قوانین و حریم خصوصی
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#ef394e] transition">
                  تماس با ما
                </Link>
              </li>
              {footerPages.map((pg) => (
                <li key={pg.id}>
                  <Link
                    href={`/pages/${encodeURIComponent(pg.slug)}/`}
                    className="hover:text-[#ef394e] transition"
                  >
                    {pg.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#0c0c0c]">پشتیبانی و اعتماد</h3>
            <ul className="space-y-2.5 text-xs text-[#62666d]">
              <li className="flex items-center gap-2">
                <Phone
                  className="h-4 w-4 shrink-0"
                  style={{ color: siteConfig.primaryColor || "#ef394e" }}
                />
                <span dir="ltr">{siteConfig.supportPhone}</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-[#62666d]" />
                <span className="font-[family-name:var(--font-mono)] truncate">
                  {siteConfig.supportEmail}
                </span>
              </li>
            </ul>
            <div className="pt-2">
              <div
                className="inline-flex items-center justify-center rounded-xl border border-[#e0e0e2] bg-[#f9f9fa] p-2 hover:border-[#ef394e]/40 transition"
                dangerouslySetInnerHTML={{
                  __html:
                    "<a referrerpolicy='origin' target='_blank' rel='noopener noreferrer' href='https://trustseal.enamad.ir/?id=9370245&Code=44OELwh0Ztm5Sz8ylspnz7T5yYXnun1T'><img referrerpolicy='origin' loading='lazy' decoding='async' onerror=\"this.style.display='none'\" src='https://trustseal.enamad.ir/logo.aspx?id=9370245&Code=44OELwh0Ztm5Sz8ylspnz7T5yYXnun1T' alt='نماد اعتماد الکترونیکی' style='cursor:pointer;max-height:80px;width:auto' code='44OELwh0Ztm5Sz8ylspnz7T5yYXnun1T'></a>",
                }}
              />
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-[#f0f0f1] pt-5 text-[11px] text-[#81858b]">
          <p>{siteConfig.copyrightText}</p>
          <p>{siteConfig.footerTagline}</p>
        </div>
      </div>
    </footer>
  );
}

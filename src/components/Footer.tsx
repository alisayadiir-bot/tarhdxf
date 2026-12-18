import React from "react";
import Link from "next/link";
import { Cpu, Mail, Phone, ShieldCheck, Zap } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#040508] text-gray-400">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          {/* Brand */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/10">
                <Cpu className="h-5 w-5 text-amber-400" />
              </div>
              <span className="font-[family-name:var(--font-mono)] text-xl font-bold text-white">
                tarh<span className="text-amber-400">dxf</span>
              </span>
            </div>
            <p className="max-w-md text-sm leading-7 text-gray-400">
              پلتفرم تخصصی فروش طرح‌های آماده برش لیزر، CNC و پلاسما با خطوط کاملاً بسته و بهینه‌شده، به همراه پیش‌نمایش سه‌بعدی متریال و سرویس طراحی اختصاصی برای کارگاه‌ها و طراحان.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {["DXF", "DWG", "SVG", "CDR", "LightBurn Ready"].map((fmt) => (
                <span
                  key={fmt}
                  className="font-[family-name:var(--font-mono)] rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-gray-300"
                >
                  {fmt}
                </span>
              ))}
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white">دسترسی سریع</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/" className="hover:text-amber-400 transition">
                  فروشگاه طرح‌های DXF
                </Link>
              </li>
              <li>
                <Link href="/panel" className="hover:text-amber-400 transition">
                  پنل مشتری و دانلودها
                </Link>
              </li>
              <li>
                <Link
                  href="/panel?tab=new-request"
                  className="hover:text-amber-400 transition"
                >
                  ثبت سفارش طراحی اختصاصی
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-amber-400 transition">
                  پنل مدیریت فروشگاه
                </Link>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white">پشتیبانی و کیفیت</h3>
            <ul className="space-y-2.5 text-sm">
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                <span>تضمین خطوط بسته (Cut-Ready)</span>
              </li>
              <li className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-amber-400" />
                <span>تحویل آنی پس از پرداخت</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-cyan-400" />
                <span dir="ltr">021 - 8800 4510</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-gray-400" />
                <span className="font-[family-name:var(--font-mono)] text-xs">
                  support@tarhdxf.ir
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-gray-500">
          <p>© ۱۴۰۵ فروشگاه تخصصی tarhdxf — تمامی حقوق محفوظ است.</p>
          <p>مهندسی‌شده برای دستگاه‌های لیزر فایبر، CO2، پلاسما و CNC کارگاهی</p>
        </div>
      </div>
    </footer>
  );
}

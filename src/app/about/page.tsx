import type { Metadata } from "next";
import Link from "next/link";
import {
  ShieldCheck,
  CheckCircle2,
  Cpu,
  Layers,
  Zap,
  Sparkles,
  Wrench,
  ArrowLeft,
  Download,
  FileCheck2,
} from "lucide-react";

export const metadata: Metadata = {
  title: "درباره ما | مرجع تخصصی فایل آماده DXF",
  description:
    "آشنایی با تیم مهندسی tarhdxf، ماموریت ما برای کارگاه‌های برش لیزر، CNC و پلاسما در ایران، استانداردهای کیفیت Cut-Ready و تضمین خطوط کاملاً بسته.",
  alternates: {
    canonical: "https://tarhdxf.ir/about/",
  },
  openGraph: {
    title: "درباره tarhdxf | مرجع تخصصی فایل آماده DXF",
    description:
      "فایل‌های آماده برش لیزر، پلاسما و CNC با خطوط بسته، بدون خطای تودرتو و تست‌شده در نرم‌افزارهای کارگاهی.",
    url: "https://tarhdxf.ir/about/",
    type: "website",
  },
};

const STANDARDS = [
  {
    icon: FileCheck2,
    title: "خطوط کاملاً بسته (Closed Polylines)",
    desc: "تمام مسیرهای برش قبل از انتشار بررسی می‌شوند تا هیچ شکاف باز، خط اضافی یا نقطه رهاشده‌ای باعث توقف دستگاه نشود.",
  },
  {
    icon: Layers,
    title: "حذف خطوط هم‌پوشان و دوبل",
    desc: "خطوط تکراری که موجب دوباره‌بری، سوختگی لبه ورق و هدررفت زمان و گاز می‌شوند به‌طور کامل پاکسازی (Overkill) شده‌اند.",
  },
  {
    icon: Cpu,
    title: "سازگار با تمام دستگاه‌های کارگاهی",
    desc: "خروجی استاندارد AC1015 برای لیزر فایبر، لیزر CO2، پلاسما و CNC روتر در AutoCAD، LightBurn، RDWorks و CorelDRAW.",
  },
  {
    icon: Wrench,
    title: "پشتیبانی فنی و اصلاح رایگان",
    desc: "اگر روی دستگاه یا ورق شما خطای هندسی مشاهده شود، تیم مهندسی فایل را بدون هزینه اضافه اصلاح و ارسال می‌کند.",
  },
];

const STATS = [
  { value: "Cut-Ready", label: "استاندارد کنترل کیفیت مسیرها" },
  { value: "۴ فرمت", label: "DXF / DWG / CDR / SVG" },
  { value: "آنی", label: "فعال‌سازی دانلود پس از تایید" },
  { value: "۱۰۰٪", label: "تضمین اصلاح رایگان خطای خط" },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Hero */}
      <section className="rounded-3xl bg-gradient-to-l from-[#1e2235] via-[#282c42] to-[#171926] p-7 sm:p-10 text-white shadow-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ef394e] px-3 py-1 text-[11px] font-bold">
          <ShieldCheck className="h-3.5 w-3.5" />
          درباره tarhdxf
        </span>
        <h1 className="mt-3 text-2xl sm:text-3xl font-black leading-snug">
          همراه تخصصی کارگاه‌های برش لیزر، CNC و پلاسما در ایران
        </h1>
        <p className="mt-3 max-w-3xl text-xs sm:text-sm text-gray-300 leading-8">
          هدف ما در <span className="font-bold text-white">tarhdxf</span> حذف وقت‌تلف‌کردن‌های
          کارگاهی روی فایل‌های بی‌کیفیت، خطوط باز و نقشه‌های غیرقابل برش است. هر طرح پیش از
          قرار گرفتن در فروشگاه از نظر پیوستگی مسیر، مقیاس میلی‌متری، فاصله پل‌ها و سازگاری با
          نرم‌افزارهای رایج برش بررسی می‌شود تا مستقیم روی ورق اجرا شود.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/#catalog"
            className="inline-flex items-center gap-2 rounded-xl bg-[#ef394e] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#d91e36] transition"
          >
            مشاهده کاتالوگ طرح‌ها
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <Link
            href="/free"
            className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-xs font-bold text-white hover:bg-white/20 transition"
          >
            <Download className="h-4 w-4" />
            دانلود ۶ طرح رایگان تست
          </Link>
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {STATS.map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-[#e0e0e2] bg-white p-5 text-center shadow-sm"
          >
            <p className="text-lg sm:text-xl font-black text-[#ef394e] font-[family-name:var(--font-mono)]">
              {item.value}
            </p>
            <p className="mt-1 text-xs font-medium text-[#62666d]">{item.label}</p>
          </div>
        ))}
      </section>

      {/* Mission & Story */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-[#e0e0e2] bg-white p-6 sm:p-8 shadow-sm space-y-4">
          <h2 className="text-lg sm:text-xl font-black text-[#0c0c0c]">
            ماموریت ما چیست؟
          </h2>
          <p className="text-xs sm:text-sm leading-8 text-[#424750]">
            بسیاری از اپراتورها و صاحبان کارگاه‌های ساخت درب، نرده، پارتیشن و دکوراتیو فلزی یا
            چوبی، ساعت‌ها از زمان مفید تولید خود را صرف ویرایش فایل‌های ناقص دانلودشده از
            منابع نامعتبر می‌کنند. خطوط تکراری، کمان‌های شکسته و نداشتن پیش‌نمایش واقعی از
            مشکلات همیشگی این بازار است.
          </p>
          <p className="text-xs sm:text-sm leading-8 text-[#424750]">
            در tarhdxf تلاش کرده‌ایم یک مرجع مرتب، شفاف و قابل اتکا بسازیم که در آن پیش از
            خرید، تصویر واقعی طرح، ابعاد پیشنهادی، ضخامت مناسب ورق و دستگاه‌های سازگار را
            ببینید و بلافاصله پس از تایید پرداخت، فایل استاندارد آماده برش را از پنل کاربری
            دانلود کنید.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {[
              "پیش‌نمایش واقعی JPEG و اطلاعات دقیق ابعاد",
              "پشتیبانی از خرید لایسنس شخصی و تجاری کارگاهی",
              "امکان ثبت سفارش طراحی اختصاصی با ابعاد دلخواه",
              "ارائه ابزارهای رایگان مانند ماشین‌حساب ورق و طرح تست",
            ].map((point) => (
              <div
                key={point}
                className="flex items-center gap-2 rounded-xl bg-[#f5f5f7] px-3.5 py-2.5 text-xs font-medium text-[#0c0c0c]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{point}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[#e0e0e2] bg-white p-6 shadow-sm flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700 border border-emerald-200">
              <Zap className="h-3.5 w-3.5" />
              تضمین کیفیت کارگاهی
            </span>
            <h3 className="text-base font-black text-[#0c0c0c]">
              استاندارد فنی فایل‌های tarhdxf
            </h3>
            <ul className="space-y-2.5 text-xs text-[#424750]">
              <li className="flex justify-between border-b border-[#f0f0f1] pb-2">
                <span className="text-[#62666d]">نسخه استاندارد DXF</span>
                <span className="font-[family-name:var(--font-mono)] font-bold text-[#0c0c0c]">
                  AC1015 (AutoCAD 2000)
                </span>
              </li>
              <li className="flex justify-between border-b border-[#f0f0f1] pb-2">
                <span className="text-[#62666d]">واحد اندازه‌گیری</span>
                <span className="font-bold text-[#0c0c0c]">میلی‌متر (1:1)</span>
              </li>
              <li className="flex justify-between border-b border-[#f0f0f1] pb-2">
                <span className="text-[#62666d]">نوع خطوط برش</span>
                <span className="font-bold text-[#0c0c0c]">بسته و بدون دوبل</span>
              </li>
              <li className="flex justify-between pb-1">
                <span className="text-[#62666d]">نرم‌افزارهای تست‌شده</span>
                <span className="font-bold text-[#0c0c0c]">LightBurn / RDWorks / CAD</span>
              </li>
            </ul>
          </div>

          <Link
            href="/panel?tab=new-request"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#ef394e]/30 bg-[#ef394e]/5 px-4 py-2.5 text-xs font-bold text-[#ef394e] hover:bg-[#ef394e] hover:text-white transition"
          >
            <Sparkles className="h-4 w-4" />
            سفارش طراحی اختصاصی
          </Link>
        </div>
      </section>

      {/* Quality Standards Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-black text-[#0c0c0c]">
            چرا کارگاه‌ها به tarhdxf اعتماد می‌کنند؟
          </h2>
          <Link
            href="/faq"
            className="text-xs font-bold text-[#ef394e] hover:underline"
          >
            سوالات متداول
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STANDARDS.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-[#e0e0e2] bg-white p-5 shadow-sm hover:border-[#ef394e]/40 transition space-y-2.5"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ef394e]/10 text-[#ef394e]">
                <item.icon className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-extrabold text-[#0c0c0c]">{item.title}</h3>
              <p className="text-xs leading-6 text-[#62666d]">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="rounded-2xl border border-[#e0e0e2] bg-white p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base sm:text-lg font-black text-[#0c0c0c]">
            قبل از خرید، کیفیت فایل‌ها را رایگان روی دستگاه خود تست کنید
          </h2>
          <p className="text-xs text-[#62666d]">
            ۶ فایل نمونه واقعی DXF بدون نیاز به ثبت‌نام و ورود آماده دانلود مستقیم هستند.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link
            href="/free"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 transition"
          >
            <Download className="h-4 w-4" />
            دریافت طرح‌های رایگان
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#e0e0e2] bg-[#f5f5f7] px-4 py-2.5 text-xs font-bold text-[#0c0c0c] hover:border-[#ef394e]/40 hover:text-[#ef394e] transition"
          >
            تماس با پشتیبانی
          </Link>
        </div>
      </section>
    </div>
  );
}

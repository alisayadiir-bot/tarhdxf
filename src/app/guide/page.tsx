import type { Metadata } from "next";
import Link from "next/link";
import {
  BookOpen,
  Search,
  Shield,
  ShoppingCart,
  CreditCard,
  Download,
  Monitor,
  CheckCircle2,
  ArrowLeft,
} from "lucide-react";

export const metadata: Metadata = {
  title: "راهنمای خرید، دانلود و باز کردن فایل DXF",
  description:
    "آموزش گام‌به‌گام خرید طرح از tarhdxf، انتخاب لایسنس، ثبت کد تخفیف، پرداخت کارت‌به‌کارت، دانلود از پنل کاربری و باز کردن فایل در AutoCAD، LightBurn، RDWorks و CorelDRAW.",
  alternates: {
    canonical: "https://tarhdxf.ir/guide/",
  },
  openGraph: {
    title: "راهنمای خرید و دانلود فایل DXF | tarhdxf",
    description:
      "از انتخاب طرح تا اجرای روی دستگاه لیزر، پلاسما و CNC در ۶ مرحله ساده.",
    url: "https://tarhdxf.ir/guide/",
    type: "website",
  },
};

const STEPS = [
  {
    num: "۱",
    icon: Search,
    title: "انتخاب طرح از کاتالوگ",
    desc: "از صفحه اصلی، دسته‌بندی‌ها یا نوار جستجو طرح مورد نظر خود را پیدا کنید. در صفحه محصول می‌توانید پیش‌نمایش واقعی JPEG، ابعاد پیشنهادی، ضخامت ورق و فرمت‌های همراه را بررسی کنید.",
  },
  {
    num: "۲",
    icon: Shield,
    title: "انتخاب نوع لایسنس (شخصی یا تجاری)",
    desc: "اگر برای پروژه شخصی یا محدود خرید می‌کنید لایسنس شخصی و اگر برای تولید انبوه و فروش محصول برش‌خورده در کارگاه استفاده می‌کنید لایسنس تجاری را انتخاب کنید.",
  },
  {
    num: "۳",
    icon: ShoppingCart,
    title: "افزودن به سبد خرید و اعمال کد تخفیف",
    desc: "محصولات انتخاب‌شده در سبد خرید جمع می‌شوند. اگر کد تخفیف فعال دارید آن را در سبد خرید وارد کنید تا مبلغ نهایی به‌صورت خودکار محاسبه شود.",
  },
  {
    num: "۴",
    icon: CreditCard,
    title: "پرداخت کارت‌به‌کارت و ثبت کد پیگیری",
    desc: "مبلغ سفارش را به شماره کارت نمایش‌داده‌شده واریز کنید، سپس نام، شماره موبایل، کد پیگیری و ۴ رقم آخر کارت مبدا را ثبت نمایید.",
  },
  {
    num: "۵",
    icon: Download,
    title: "تایید سفارش و دانلود آنی از پنل کاربری",
    desc: "بلافاصله پس از تایید پرداخت (توسط وب‌هوک پیامک بانکی یا مدیریت)، وضعیت سفارش در بخش «پنل کاربری (/panel)» به تاییدشده تغییر می‌کند و دکمه دانلود مستقیم فایل فعال می‌شود.",
  },
  {
    num: "۶",
    icon: Monitor,
    title: "باز کردن فایل در نرم‌افزار کارگاهی",
    desc: "فایل DXF دانلودشده را مستقیماً در نرم‌افزار دستگاه خود Import کنید، مقیاس میلی‌متری را چک نمایید و سرعت/توان را متناسب با جنس و ضخامت ورق تنظیم کنید.",
  },
];

const SOFTWARE_TIPS = [
  {
    name: "AutoCAD",
    tip: "فایل با دستور Open باز می‌شود. برای بررسی واحدها دستور UNITS را بزنید (Millimeters) و با دستور OVERKILL از نبود خطوط دوبل مطمئن شوید.",
  },
  {
    name: "LightBurn",
    tip: "از منوی File → Import فایل DXF را وارد کنید. در صورت نیاز با Select All و Alt+J خطوط متصل را یکپارچه کرده و لایه Cut را روی Line قرار دهید.",
  },
  {
    name: "RDWorks",
    tip: "گزینه File → Import را انتخاب کنید. پیش از ارسال به دستگاه (Download) یک‌بار از Preview مسیر حرکت هد و زمان برش را بررسی نمایید.",
  },
  {
    name: "CorelDRAW",
    tip: "هنگام Import واحد را روی Millimeters قرار دهید و حالت Scaling را 1:1 بگذارید. ضخامت خط برای برش لیزر معمولاً Hairline تنظیم می‌شود.",
  },
];

export default function GuidePage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Hero */}
      <section className="rounded-3xl bg-gradient-to-l from-[#1e2235] via-[#282c42] to-[#171926] p-7 sm:p-10 text-white shadow-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ef394e] px-3 py-1 text-[11px] font-bold">
          <BookOpen className="h-3.5 w-3.5" />
          راهنمای گام‌به‌گام
        </span>
        <h1 className="mt-3 text-2xl sm:text-3xl font-black leading-snug">
          راهنمای خرید، دانلود و اجرای فایل‌های DXF
        </h1>
        <p className="mt-2 max-w-2xl text-xs sm:text-sm text-gray-300 leading-7">
          در ۶ مرحله ساده از انتخاب طرح در کاتالوگ تا باز کردن فایل استاندارد در نرم‌افزارهای
          برش لیزر، پلاسما و CNC روتر.
        </p>
      </section>

      {/* 6 Steps */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {STEPS.map((step) => (
          <div
            key={step.num}
            className="rounded-2xl border border-[#e0e0e2] bg-white p-6 shadow-sm hover:border-[#ef394e]/40 transition space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ef394e]/10 text-[#ef394e]">
                <step.icon className="h-5 w-5" />
              </div>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f5f5f7] text-xs font-black text-[#0c0c0c]">
                {step.num}
              </span>
            </div>
            <h2 className="text-sm font-black text-[#0c0c0c]">{step.title}</h2>
            <p className="text-xs leading-7 text-[#62666d]">{step.desc}</p>
          </div>
        ))}
      </section>

      {/* Software Tips */}
      <section className="space-y-4">
        <h2 className="text-lg sm:text-xl font-black text-[#0c0c0c]">
          نکات مهم هنگام باز کردن فایل در نرم‌افزارها
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {SOFTWARE_TIPS.map((item) => (
            <div
              key={item.name}
              className="rounded-2xl border border-[#e0e0e2] bg-white p-5 shadow-sm space-y-2"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <h3 className="font-[family-name:var(--font-mono)] text-sm font-black text-[#0c0c0c]">
                  {item.name}
                </h3>
              </div>
              <p className="text-xs leading-7 text-[#424750]">{item.tip}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="rounded-2xl border border-[#e0e0e2] bg-white p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-black text-[#0c0c0c]">
            آماده شروع هستید؟
          </h2>
          <p className="text-xs text-[#62666d]">
            می‌توانید ابتدا یک فایل رایگان را روی دستگاه خود تست کنید یا مستقیم وارد کاتالوگ شوید.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link
            href="/#catalog"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#ef394e] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#d91e36] transition"
          >
            مشاهده فروشگاه
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <Link
            href="/free"
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition"
          >
            <Download className="h-4 w-4" />
            دانلود طرح رایگان
          </Link>
          <Link
            href="/panel"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#e0e0e2] bg-[#f5f5f7] px-4 py-2.5 text-xs font-bold text-[#0c0c0c] hover:border-[#ef394e]/40 hover:text-[#ef394e] transition"
          >
            ورود به پنل کاربری
          </Link>
        </div>
      </section>
    </div>
  );
}

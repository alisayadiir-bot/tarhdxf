import type { Metadata } from "next";
import Link from "next/link";
import { FileText, ShieldCheck, RefreshCw, Scale, Lock } from "lucide-react";

export const metadata: Metadata = {
  title: "قوانین و مقررات، لایسنس و حریم خصوصی",
  description:
    "شرایط استفاده از فروشگاه tarhdxf، سیاست بازگشت وجه محصولات دیجیتال، تضمین اصلاح رایگان خطوط برش، قوانین لایسنس شخصی و تجاری و سیاست حریم خصوصی کاربران.",
  alternates: {
    canonical: "https://tarhdxf.ir/terms/",
  },
  openGraph: {
    title: "قوانین و مقررات | tarhdxf",
    description:
      "قوانین خرید فایل‌های دیجیتال DXF، ضمانت اصلاح خطای برش، محدودیت‌های لایسنس و حفظ حریم خصوصی.",
    url: "https://tarhdxf.ir/terms/",
    type: "website",
  },
};

const SECTIONS = [
  {
    icon: FileText,
    title: "۱. شرایط عمومی استفاده از خدمات",
    items: [
      "استفاده از سایت tarhdxf و ثبت سفارش به معنای پذیرش کامل قوانین مندرج در این صفحه است.",
      "مسئولیت بررسی ابعاد، ضخامت ورق و سازگاری طرح با نوع دستگاه پیش از شروع برش نهایی بر عهده خریدار/اپراتور است.",
      "ثبت اطلاعات صحیح هنگام پرداخت کارت‌به‌کارت (شماره موبایل، کد پیگیری و ۴ رقم آخر کارت) برای تایید سریع سفارش ضروری است.",
    ],
  },
  {
    icon: RefreshCw,
    title: "۲. سیاست بازگشت وجه محصولات دیجیتال و ضمانت اصلاح",
    items: [
      "به دلیل ماهیت دیجیتال و قابل کپی‌برداری بودن فایل‌های DXF، پس از فعال‌سازی و تحویل لینک دانلود امکان لغو یا بازگشت سلیقه‌ای وجه وجود ندارد.",
      "اگر فایل خریداری‌شده دارای خطای فنی یا هندسی (مانند خط باز، خطوط هم‌پوشان یا خرابی فایل) باشد، تیم tarhdxf متعهد به اصلاح رایگان و ارسال نسخه سالم در کوتاه‌ترین زمان است.",
      "در صورتی که فایل معیوب قابل اصلاح نباشد و با توافق پشتیبانی امکان جایگزینی آن فراهم نشود، وجه پرداخت‌شده به خریدار عودت داده خواهد شد.",
    ],
  },
  {
    icon: Scale,
    title: "۳. قوانین لایسنس شخصی و تجاری",
    items: [
      "لایسنس شخصی صرفاً برای اجرای محدود و غیرانبوه توسط خریدار در کارگاه یا پروژه شخصی صادر می‌شود.",
      "لایسنس تجاری به کارگاه اجازه می‌دهد محصول فیزیکی برش‌خورده از روی فایل را به‌صورت تجاری تولید و به مشتریان خود بفروشد.",
      "در هر دو نوع لایسنس، فروش مجدد، واگذاری رایگان، آپلود در کانال‌ها و سایت‌های دیگر یا توزیع فایل خام DXF/DWG/CDR/SVG اکیداً ممنوع است.",
    ],
  },
  {
    icon: Lock,
    title: "۴. حریم خصوصی و حفاظت از اطلاعات کاربران",
    items: [
      "اطلاعات تماس شما (نام و شماره موبایل) تنها برای مدیریت حساب کاربری، تایید پرداخت، ارائه لینک دانلود و پشتیبانی فنی سفارش‌ها استفاده می‌شود.",
      "فروشگاه tarhdxf اطلاعات کاربران را به هیچ فرد یا سازمان ثالثی برای مقاصد تبلیغاتی واگذار یا فروخته نمی‌کند.",
      "برای حفظ امنیت سفارش‌ها، هرگونه درخواست اصلاح یا پیگیری پرداخت تنها از طریق راه‌های ارتباطی رسمی درج‌شده در صفحه «تماس با ما» انجام می‌شود.",
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <section className="rounded-3xl bg-gradient-to-l from-[#1e2235] via-[#282c42] to-[#171926] p-7 sm:p-10 text-white shadow-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ef394e] px-3 py-1 text-[11px] font-bold">
          <ShieldCheck className="h-3.5 w-3.5" />
          قوانین و حقوق مصرف‌کننده
        </span>
        <h1 className="mt-3 text-2xl sm:text-3xl font-black leading-snug">
          قوانین و مقررات، لایسنس و حریم خصوصی
        </h1>
        <p className="mt-2 max-w-2xl text-xs sm:text-sm text-gray-300 leading-7">
          برای شفافیت کامل میان فروشگاه tarhdxf و کارگاه‌های همکار، ضوابط خرید فایل‌های دیجیتال،
          ضمانت اصلاح رایگان و شرایط استفاده از لایسنس‌ها در ادامه آمده است.
        </p>
      </section>

      {/* Sections */}
      <div className="space-y-4">
        {SECTIONS.map((sec) => (
          <section
            key={sec.title}
            className="rounded-2xl border border-[#e0e0e2] bg-white p-6 shadow-sm space-y-3"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#ef394e]/10 text-[#ef394e]">
                <sec.icon className="h-4.5 w-4.5" />
              </div>
              <h2 className="text-base font-black text-[#0c0c0c]">{sec.title}</h2>
            </div>
            <ul className="space-y-2.5 pr-4 list-disc text-xs sm:text-sm leading-7 text-[#424750]">
              {sec.items.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {/* Footer note */}
      <section className="rounded-2xl border border-[#e0e0e2] bg-white p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#62666d]">
        <p>
          در صورت بروز هرگونه ابهام درباره قوانین یا لایسنس، پیش از خرید با پشتیبانی تماس بگیرید.
        </p>
        <div className="flex gap-2 shrink-0">
          <Link
            href="/contact"
            className="rounded-xl bg-[#ef394e] px-4 py-2 font-bold text-white hover:bg-[#d91e36] transition"
          >
            تماس با ما
          </Link>
          <Link
            href="/faq"
            className="rounded-xl border border-[#e0e0e2] bg-[#f5f5f7] px-4 py-2 font-bold text-[#0c0c0c] hover:text-[#ef394e] transition"
          >
            سوالات متداول
          </Link>
        </div>
      </section>
    </div>
  );
}

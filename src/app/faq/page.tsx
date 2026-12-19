import type { Metadata } from "next";
import Link from "next/link";
import { HelpCircle, ChevronDown, ArrowLeft, PhoneCall } from "lucide-react";

export const metadata: Metadata = {
  title: "سوالات متداول خرید و استفاده از فایل DXF",
  description:
    "پاسخ به سوالات رایج کارگاه‌ها درباره فرمت‌های DXF، DWG، CDR و SVG، تضمین خطوط بسته، پرداخت کارت‌به‌کارت و تایید خودکار پیامکی، لایسنس شخصی و تجاری و ضمانت اصلاح رایگان.",
  alternates: {
    canonical: "https://tarhdxf.ir/faq/",
  },
  openGraph: {
    title: "سوالات متداول | tarhdxf",
    description:
      "همه چیز درباره خرید، دانلود، فرمت‌ها، لایسنس و پشتیبانی فنی فایل‌های برش لیزر و CNC.",
    url: "https://tarhdxf.ir/faq/",
    type: "website",
  },
};

const FAQ_ITEMS = [
  {
    q: "فایل‌های فروشگاه با چه فرمت‌هایی ارائه می‌شوند؟",
    a: "فرمت اصلی تمام طرح‌ها DXF استاندارد (نسخه AC1015) است تا در اکثر دستگاه‌های لیزر فایبر، CO2، پلاسما و CNC روتر بدون خطا باز شود. بسته به هر محصول، فرمت‌های مکمل DWG، CDR و SVG نیز همراه آن در بسته دانلود قرار می‌گیرد.",
  },
  {
    q: "آیا خطوط طرح‌ها کاملاً بسته و آماده برش (Cut-Ready) هستند؟",
    a: "بله. تمام طرح‌ها پیش از انتشار از نظر بسته بودن مسیرها (Closed Polylines)، نبود خطوط هم‌پوشان یا دوبل، مقیاس میلی‌متری و تمیز بودن کمان‌ها بررسی می‌شوند تا بدون نیاز به ترسیم مجدد روی دستگاه اجرا شوند.",
  },
  {
    q: "فایل‌ها در کدام نرم‌افزارهای کارگاهی باز می‌شوند؟",
    a: "فایل‌های DXF در AutoCAD، LightBurn، RDWorks، CypCut، CorelDRAW، ArtCAM و Aspire به‌راحتی باز و قابل ویرایش یا تغییر مقیاس هستند.",
  },
  {
    q: "فرآیند پرداخت کارت‌به‌کارت و آزادسازی دانلود چگونه است؟",
    a: "پس از انتخاب طرح و ثبت سفارش با روش کارت‌به‌کارت، مبلغ را واریز کرده و کد پیگیری و ۴ رقم آخر کارت مبدا را ثبت کنید. سفارش‌ها هم به‌صورت خودکار از طریق وب‌هوک پیامک بانکی و هم با تایید سریع مدیریت بررسی می‌شوند و بلافاصله پس از تایید، لینک دانلود در پنل کاربری (/panel) فعال می‌گردد.",
  },
  {
    q: "تفاوت لایسنس شخصی و تجاری چیست؟",
    a: "لایسنس شخصی برای ساخت محدود یا اجرای یک پروژه شخصی/کارگاهی است. لایسنس تجاری مجوز تولید و فروش محصول فیزیکی برش‌خورده توسط کارگاه شما را می‌دهد. در هر دو لایسنس، فروش مجدد، اشتراک‌گذاری یا انتشار فایل خام DXF مجاز نیست.",
  },
  {
    q: "اگر فایل روی دستگاه من خطای برش داشت چه می‌شود؟",
    a: "با تضمین اصلاح رایگان tarhdxf، کافی است نام طرح یا شماره سفارش و تصویر خطا را از طریق واتساپ، پیامک یا تلفن پشتیبانی ارسال کنید تا تیم فنی فایل را بدون هیچ هزینه اضافه‌ای اصلاح و مجدداً در پنل کاربری قرار دهد.",
  },
  {
    q: "آیا امکان سفارش طراحی اختصاصی با ابعاد دلخواه وجود دارد؟",
    a: "بله. از بخش «سفارش طراحی اختصاصی» در پنل کاربری می‌توانید نوع دستگاه، جنس و ضخامت ورق، ابعاد دقیق و توضیحات پروژه خود را ثبت کنید تا پس از بررسی مهندس و اعلام هزینه، فایل اختصاصی شما آماده شود.",
  },
  {
    q: "آیا قبل از خرید می‌توانم یک فایل نمونه را رایگان تست کنم؟",
    a: "بله. در صفحه «طرح رایگان» می‌توانید ۶ فایل واقعی و آماده برش DXF (ماندالا، اسلامی، هندسی، درب، کوهستان و ساعت) را بدون نیاز به ثبت‌نام و ورود، به‌صورت آنی دانلود و روی دستگاه خود آزمایش کنید.",
  },
];

export default function FaqPage() {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_ITEMS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* Header */}
      <section className="rounded-3xl bg-gradient-to-l from-[#1e2235] via-[#282c42] to-[#171926] p-7 sm:p-10 text-white shadow-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ef394e] px-3 py-1 text-[11px] font-bold">
          <HelpCircle className="h-3.5 w-3.5" />
          پاسخ به سوالات رایج
        </span>
        <h1 className="mt-3 text-2xl sm:text-3xl font-black leading-snug">
          سوالات متداول خرید و اجرای فایل‌های DXF
        </h1>
        <p className="mt-2 max-w-2xl text-xs sm:text-sm text-gray-300 leading-7">
          اگر درباره فرمت‌ها، نحوه دانلود پس از کارت‌به‌کارت، لایسنس یا ضمانت اصلاح فایل سوالی
          دارید، پاسخ دقیق آن را این‌جا بخوانید.
        </p>
      </section>

      {/* Accordion List */}
      <section className="space-y-3">
        {FAQ_ITEMS.map((item, idx) => (
          <details
            key={item.q}
            open={idx === 0}
            className="group rounded-2xl border border-[#e0e0e2] bg-white shadow-sm open:border-[#ef394e]/40 transition"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-sm font-extrabold text-[#0c0c0c] select-none">
              <span>{item.q}</span>
              <ChevronDown className="h-4 w-4 shrink-0 text-[#62666d] transition-transform duration-200 group-open:rotate-180 group-open:text-[#ef394e]" />
            </summary>
            <div className="border-t border-[#f0f0f1] px-5 pb-5 pt-3 text-xs sm:text-sm leading-8 text-[#424750]">
              {item.a}
            </div>
          </details>
        ))}
      </section>

      {/* Bottom Help Box */}
      <section className="rounded-2xl border border-[#e0e0e2] bg-white p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-black text-[#0c0c0c]">
            پاسخ سوال خود را پیدا نکردید؟
          </h2>
          <p className="text-xs text-[#62666d]">
            پشتیبانی کارگاهی tarhdxf آماده راهنمایی مستقیم پیش از خرید و هنگام اجرای برش است.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link
            href="/contact"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#ef394e] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#d91e36] transition"
          >
            <PhoneCall className="h-4 w-4" />
            تماس با پشتیبانی
          </Link>
          <Link
            href="/guide"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#e0e0e2] bg-[#f5f5f7] px-4 py-2.5 text-xs font-bold text-[#0c0c0c] hover:border-[#ef394e]/40 hover:text-[#ef394e] transition"
          >
            راهنمای خرید
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}

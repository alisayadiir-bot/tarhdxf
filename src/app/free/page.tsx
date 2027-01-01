import { pageMetadata } from "@/lib/pageSeo";
import type { Metadata } from "next";
import Link from "next/link";
import FreeProductCatalog from "@/components/FreeProductCatalog";
import { CheckCircle2, Sparkles, ArrowLeft, Calculator } from "lucide-react";
import { getPublishedProducts } from "@/data/publishedCatalog";
import { isFreeProduct } from "@/lib/freeProducts";

const freeTitle = "دانلود رایگان طرح CNC و فایل برش لیزر DXF و CDR";
const freeDescription = "طرح‌های رایگان برش لیزر و سی‌ان‌سی را بر اساس دسته و فرمت فیلتر کنید. پیش‌نمایش هر طرح را ببینید و پس از ثبت‌نام و ورود با ایمیل، فایل را رایگان دانلود کنید.";

export async function generateMetadata(): Promise<Metadata> {
  const preview = (await getPublishedProducts()).find(p => isFreeProduct(p) && p.previewImage);
  return pageMetadata("/free/", freeTitle, freeDescription, preview?.previewImage);
}

const TEST_CHECKLIST = [
  "اگر فایل ZIP است، آن را از حالت فشرده خارج کنید. واحد و ابعاد طرح را در نرم‌افزار خود بررسی کنید.",
  "لایه‌ها و ترتیب برش را با توجه به دستگاه و متریال تنظیم کنید.",
  "پیش از برش روی ورق اصلی، یک‌بار در Preview حرکت هد و نبود پرش‌های اضافی را کنترل نمایید.",
  "بعد از تغییر اندازه، عرض شیارها و محل اتصال قطعات را با ضخامت ورق تطبیق دهید.",
];

export default async function FreeDxfPage() {
  const free = (await getPublishedProducts()).filter(isFreeProduct);
  const initial = free.slice(0, 24);
  const url = "https://tarhdxf.ir/free/";
  const schema = {
    "@context": "https://schema.org", "@type": "CollectionPage", url,
    name: freeTitle, description: freeDescription, isAccessibleForFree: true,
    isPartOf: { "@id": "https://tarhdxf.ir/#website" },
    breadcrumb: {
      "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "فروشگاه", item: "https://tarhdxf.ir/" },
        { "@type": "ListItem", position: 2, name: "طرح‌های رایگان", item: url },
      ],
    },
    mainEntity: initial.length ? {
      "@type": "ItemList",
      itemListElement: initial.map((p, index) => ({
        "@type": "ListItem", position: index + 1, name: p.title,
        url: "https://tarhdxf.ir/product/" + p.slug + "/",
      })),
    } : undefined,
  };
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <FreeProductCatalog initialProducts={initial} total={free.length} />

      {/* Workshop Test Checklist */}
      <section className="rounded-2xl border border-[#e0e0e2] bg-white p-6 sm:p-8 shadow-sm space-y-4">
        <h2 className="text-lg font-black text-[#0c0c0c]">
          پیش از برش فایل رایگان چه چیزهایی را بررسی کنیم؟
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {TEST_CHECKLIST.map((item) => (
            <div
              key={item}
              className="flex items-start gap-2.5 rounded-xl bg-[#f5f5f7] p-3.5 text-xs leading-6 text-[#424750]"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Upsell CTAs */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="md:col-span-2 rounded-2xl border border-[#e0e0e2] bg-white p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-black text-[#0c0c0c]">
              به طرح‌های حرفه‌ای درب، نرده، پارتیشن و ماندالا نیاز دارید؟
            </h2>
            <p className="text-xs text-[#62666d]">
              در کاتالوگ می‌توانید طرح‌ها را بر اساس دسته، دستگاه و فرمت فایل پیدا کنید.
            </p>
          </div>
          <Link
            href="/#catalog"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#ef394e] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#d91e36] transition"
          >
            ورود به کاتالوگ اصلی
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>

        <div className="rounded-2xl border border-[#e0e0e2] bg-white p-6 shadow-sm flex flex-col justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-sm font-black text-[#0c0c0c]">طرح اختصاصی یا محاسبه ورق؟</h3>
            <p className="text-[11px] leading-5 text-[#62666d]">
              سفارش طراحی با ابعاد دلخواه یا برآورد وزن و هزینه برش لیزر.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/panel?tab=new-request"
              className="inline-flex items-center gap-1 rounded-xl border border-[#ef394e]/30 bg-[#ef394e]/5 px-3 py-2 text-[11px] font-bold text-[#ef394e] hover:bg-[#ef394e]/10 transition"
            >
              <Sparkles className="h-3.5 w-3.5" />
              طراحی اختصاصی
            </Link>
            <Link
              href="/tools/calculator"
              className="inline-flex items-center gap-1 rounded-xl border border-[#e0e0e2] bg-[#f5f5f7] px-3 py-2 text-[11px] font-bold text-[#0c0c0c] hover:text-[#ef394e] transition"
            >
              <Calculator className="h-3.5 w-3.5" />
              ماشین‌حساب برش
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

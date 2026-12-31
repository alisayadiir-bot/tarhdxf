import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, DraftingCompass, Ruler, Wrench } from "lucide-react";

const pageTitle = "طراحی اختصاصی فایل DXF و CNC چوب | tarhdxf";
const pageDescription =
  "برای طرح اختصاصی DXF، CNC چوب و MDF، اندازه، ضخامت متریال و نوع دستگاه را ثبت کنید تا درخواست در پنل بررسی و برآورد شود.";

const faqs = [
  {
    question: "برای ثبت سفارش طراحی اختصاصی چه اطلاعاتی لازم است؟",
    answer:
      "عنوان پروژه، ابعاد، جنس و ضخامت متریال، نوع دستگاه و توضیح نیازتان را وارد کنید. هرچه اندازه و کاربرد قطعه روشن‌تر باشد، بررسی درخواست دقیق‌تر خواهد بود.",
  },
  {
    question: "برای CNC چوب و MDF هم طراحی انجام می‌شود؟",
    answer:
      "بله، می‌توانید نوع چوب یا MDF، ضخامت، ابعاد قطعه و دستگاه CNC روتر را در درخواست بنویسید. امکان اجرا و جزئیات طراحی پس از بررسی پروژه اعلام می‌شود.",
  },
  {
    question: "بعد از ثبت درخواست از کجا وضعیت را پیگیری کنم؟",
    answer:
      "وارد پنل مشتری شوید و بخش درخواست‌های طراحی را باز کنید. وضعیت بررسی، برآورد و آماده‌شدن فایل در همان بخش نمایش داده می‌شود.",
  },
];

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: { canonical: "/custom-design/" },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: "tarhdxf",
    title: pageTitle,
    description: pageDescription,
    images: [{ url: "/tarhdxf-logo.webp", alt: "نشان برند tarhdxf" }],
  },
};

export default function CustomDesignPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        name: "طراحی اختصاصی فایل DXF و CNC چوب",
        serviceType: "طراحی فایل برداری و آماده‌سازی طرح برای برش و CNC",
        provider: { "@type": "Organization", name: "tarhdxf", url: "https://tarhdxf.ir/" },
        areaServed: "IR",
        url: "https://tarhdxf.ir/custom-design/",
        description: pageDescription,
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: { "@type": "Answer", text: faq.answer },
        })),
      },
    ],
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav aria-label="مسیر صفحه" className="flex items-center gap-2 text-xs text-[#62666d]">
        <Link href="/" className="hover:text-[#ef394e]">فروشگاه tarhdxf</Link>
        <span>/</span>
        <span className="font-semibold text-[#0c0c0c]">طراحی اختصاصی</span>
      </nav>

      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-[#111827] via-[#20283a] to-[#161b2a] p-6 text-white shadow-xl sm:p-10">
        <div className="absolute -left-12 -top-16 h-56 w-56 rounded-full bg-[#ef394e]/15 blur-3xl" />
        <div className="relative max-w-3xl space-y-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-bold text-rose-100">
            <DraftingCompass className="h-4 w-4" /> فایل متناسب با پروژهٔ کارگاه شما
          </span>
          <h1 className="text-2xl font-black leading-relaxed sm:text-4xl">
            طراحی اختصاصی DXF برای برش لیزر و CNC چوب
          </h1>
          <p className="text-sm leading-8 text-slate-200 sm:text-base">
            اگر طرح آماده با ابعاد یا اتصالات پروژه‌ات جور نیست، مشخصات قطعه را بفرست. درخواست در پنل بررسی می‌شود و می‌توانی وضعیت و برآورد را همان‌جا دنبال کنی.
          </p>
          <Link
            href="/panel?tab=new-request"
            className="inline-flex items-center gap-2 rounded-xl bg-[#ef394e] px-5 py-3 text-sm font-black text-white shadow-lg shadow-rose-950/30 transition hover:-translate-y-0.5 hover:bg-[#d91e36]"
          >
            ثبت درخواست طراحی <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { icon: Ruler, title: "ابعاد و متریال", text: "اندازه، ضخامت MDF یا چوب و جنس قطعه را در درخواست بنویس." },
          { icon: Wrench, title: "دستگاه و کاربرد", text: "نوع دستگاه، مثل CNC روتر یا لیزر، و کاربرد نهایی قطعه را مشخص کن." },
          { icon: CheckCircle2, title: "پیگیری در پنل", text: "بررسی درخواست، برآورد و وضعیت آماده‌شدن فایل را در پنل مشتری ببین." },
        ].map((item) => (
          <article key={item.title} className="rounded-2xl border border-[#e0e0e2] bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <span className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#ef394e]/10 text-[#ef394e]">
              <item.icon className="h-5 w-5" />
            </span>
            <h2 className="text-sm font-black">{item.title}</h2>
            <p className="mt-2 text-xs leading-7 text-[#62666d]">{item.text}</p>
          </article>
        ))}
      </section>

      <section className="rounded-3xl border border-[#e0e0e2] bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-black">چه چیزهایی را در درخواست بنویسم؟</h2>
        <p className="mt-3 text-sm leading-8 text-[#62666d]">
          برای طراحی فایل آمادهٔ برش یا CNC، ابعاد قطعه، ضخامت و جنس متریال، نوع دستگاه و نکات مونتاژ را ثبت کن. اگر نمونه یا نقشه داری، نام فایل یا توضیحاتش را در فرم اضافه کن. درخواست‌های ساخت میز و صندلی، پنل دکوراتیو، قطعات MDF، سازه‌های چوبی و فایل‌های سفارشی کارگاهی از همین مسیر قابل بررسی هستند.
        </p>
        <Link href="/category/cnc-wood-mdf/" className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#ef394e] hover:underline">
          دیدن فایل‌های آماده CNC چوب و MDF <ArrowLeft className="h-3.5 w-3.5" />
        </Link>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-black">پرسش‌های طراحی اختصاصی DXF</h2>
        <div className="grid gap-3">
          {faqs.map((faq) => (
            <details key={faq.question} className="group rounded-2xl border border-[#e0e0e2] bg-white p-4 shadow-sm">
              <summary className="cursor-pointer list-none text-sm font-bold marker:hidden">
                <span className="flex items-center justify-between gap-4">
                  {faq.question}
                  <span className="text-[#ef394e] transition group-open:rotate-180">⌄</span>
                </span>
              </summary>
              <p className="mt-3 border-t border-[#f0f0f1] pt-3 text-xs leading-7 text-[#62666d]">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}

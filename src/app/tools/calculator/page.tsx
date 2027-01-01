import type { Metadata } from "next";
import Link from "next/link";
import LaserCalculatorClient from "@/components/LaserCalculatorClient";
import { Calculator, Download, ArrowLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "ماشین‌حساب وزن ورق و برآورد هزینه برش لیزر و CNC",
  description:
    "ابزار آنلاین محاسبه دقیق وزن ورق آهن ST37، استیل 304، آلومینیوم، برنج، MDF و پلکسی به همراه برآورد درصد پرت و هزینه متراژ برش لیزر و CNC.",
  alternates: {
    canonical: "https://tarhdxf.ir/tools/calculator/",
  },
  openGraph: {
    title: "ماشین‌حساب وزن ورق و هزینه برش لیزر | tarhdxf",
    description:
      "محاسبه آنلاین وزن تک‌ورق، وزن کل با درصد پرت و برآورد هزینه برش لیزر و CNC با ارقام فارسی.",
    url: "https://tarhdxf.ir/tools/calculator/",
    type: "website",
  },
};

export default function CalculatorPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Hero */}
      <section className="rounded-3xl bg-gradient-to-l from-[#1e2235] via-[#282c42] to-[#171926] p-7 sm:p-10 text-white shadow-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ef394e] px-3 py-1 text-[11px] font-bold">
          <Calculator className="h-3.5 w-3.5" />
          ابزار رایگان کارگاهی
        </span>
        <h1 className="mt-3 text-2xl sm:text-3xl font-black leading-snug">
          ماشین‌حساب وزن ورق و برآورد هزینه برش لیزر / CNC
        </h1>
        <p className="mt-2 max-w-3xl text-xs sm:text-sm text-gray-300 leading-7">
          وزن دقیق ورق‌های آهن سیاه ST37، استیل 304، آلومینیوم، برنج، MDF و پلکسی را همراه با
          درصد پرت و برآورد هزینه متراژ برش به‌صورت لحظه‌ای محاسبه کنید.
        </p>
      </section>

      {/* Interactive Calculator */}
      <LaserCalculatorClient />

      {/* Formula Info + CTA */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-[#e0e0e2] bg-white p-6 shadow-sm space-y-2">
          <h2 className="text-sm font-black text-[#0c0c0c]">
            فرمول محاسبه وزن ورق
          </h2>
          <p className="text-xs leading-7 text-[#424750]">
            وزن تک‌ورق بر حسب کیلوگرم از ضرب مساحت ورق (مترمربع) در ضخامت (میلی‌متر) در چگالی
            متریال (گرم بر سانتی‌مترمکعب) به دست می‌آید:
          </p>
          <p
            dir="ltr"
            className="rounded-xl bg-[#f5f5f7] px-4 py-3 text-center font-[family-name:var(--font-mono)] text-xs font-bold text-[#0c0c0c]"
          >
            Weight (kg) = (Width mm × Height mm / 1,000,000) × Thickness (mm) × Density
          </p>
        </div>

        <div className="rounded-2xl border border-[#e0e0e2] bg-white p-6 shadow-sm flex flex-col justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-sm font-black text-[#0c0c0c]">
              فایل آماده برش نیاز دارید؟
            </h3>
            <p className="text-xs leading-6 text-[#62666d]">
              طرح‌های DXF رایگان را پس از ثبت‌نام دانلود کنید یا کاتالوگ فروشگاه را ببینید.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/free"
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition"
            >
              <Download className="h-3.5 w-3.5" />
              طرح‌های رایگان
            </Link>
            <Link
              href="/#catalog"
              className="inline-flex items-center gap-1 rounded-xl border border-[#e0e0e2] bg-[#f5f5f7] px-3.5 py-2 text-xs font-bold text-[#0c0c0c] hover:text-[#ef394e] transition"
            >
              کاتالوگ طرح‌ها
              <ArrowLeft className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

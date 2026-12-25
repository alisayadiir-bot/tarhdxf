import Link from "next/link";
import { Box, FileBox, Layers3, ScanLine } from "lucide-react";
import PageServices from "./PageServices";

export function StlCategoryIntro() {
  return <section className="mx-auto mb-5 max-w-7xl px-4" dir="rtl">
    <div className="grid items-center gap-5 overflow-hidden rounded-3xl border border-cyan-900/10 bg-gradient-to-bl from-[#0e273a] to-[#20566b] p-6 text-white shadow-md sm:grid-cols-[1.3fr_1fr] sm:p-9">
      <div>
        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-cyan-100"><Box size={15} /> کاتالوگ چاپ سه‌بعدی</span>
        <h1 className="mt-4 text-2xl font-black leading-snug sm:text-4xl">فایل‌های سه‌بعدی آماده STL</h1>
        <p className="mt-3 max-w-xl text-sm leading-8 text-slate-200">مدل‌های قابل استفاده در نرم‌افزار اسلایسر را با تصویر، ابعاد و مشخصات فایل بررسی کنید. پیش‌نمایش هر محصول به انتخاب مدل مناسب کمک می‌کند.</p>
        <a href="#stl-products" className="mt-5 inline-flex rounded-xl bg-white px-5 py-3 text-sm font-black text-[#16394c]">مشاهده مدل‌ها</a>
      </div>
      <svg viewBox="0 0 300 190" role="img" aria-label="نمای شماتیک مش سه‌بعدی" className="mx-auto max-h-44 w-full max-w-sm">
        <defs><linearGradient id="mesh-face" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#67e8f9" stopOpacity=".45"/><stop offset="1" stopColor="#22d3ee" stopOpacity=".06"/></linearGradient></defs>
        <g stroke="#a5f3fc" strokeWidth="1.2" strokeLinejoin="round" fill="url(#mesh-face)">
          <path d="M150 16 253 65 253 126 150 174 47 126 47 65Z"/>
          <path d="M47 65 150 113 253 65 M150 113 150 174" fill="none"/>
          <path d="M150 16 150 113 M47 65 201 40 M99 40 253 65 M73 77 175 28 M99 89 201 40 M124 101 227 52 M47 65 150 65 253 65 M47 65 150 16 150 65 253 65 M47 96 150 144 253 96 M72 77 72 138 M98 89 98 150 M124 101 124 162 M176 101 176 162 M202 89 202 150 M228 77 228 138 M47 96 98 150 150 113 202 150 253 96" fill="none"/>
        </g>
      </svg>
    </div>
  </section>;
}

export function StlCategoryGuide() {
  return <section className="mx-auto max-w-7xl space-y-4 px-4 pb-8" dir="rtl">
    <h2 className="text-xl font-black text-slate-900">راهنمای انتخاب فایل STL</h2>
    <div className="grid gap-3 md:grid-cols-3">
      {[
        { icon: FileBox, title: "فرمت فایل", text: "STL سطح مدل را با مش مثلثی ذخیره می‌کند. برای چاپ، مدل را در اسلایسر سازگار با دستگاه باز کنید." },
        { icon: ScanLine, title: "کنترل ابعاد", text: "اندازه مدل را در اسلایسر با اندازه موردنظر مقایسه کنید. STL واحد اندازه‌گیری مشخصی ذخیره نمی‌کند." },
        { icon: Layers3, title: "آماده‌سازی چاپ", text: "جهت قرارگیری، سلامت مش، نیاز به ساپورت و پیش‌نمایش لایه‌ها را پیش از چاپ بررسی کنید." },
      ].map(({ icon: Icon, title, text }) => <article key={title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <Icon className="text-cyan-800" size={22}/><h3 className="mt-3 font-black">{title}</h3><p className="mt-2 text-sm leading-7 text-slate-600">{text}</p>
      </article>)}
    </div>
    <a href="https://help.prusa3d.com/article/modeling-with-3d-printing-in-mind_164135?product=core-one-l" className="text-xs font-bold text-cyan-800 underline" target="_blank" rel="noopener noreferrer">منبع فنی، راهنمای مدل‌سازی Prusa</a>
    <div><Link href="/learning/" className="text-sm font-bold text-cyan-800">مرکز آموزش طراحی و CNC</Link></div>
    <PageServices page="stl" />
  </section>;
}

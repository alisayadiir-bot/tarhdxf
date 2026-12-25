"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { useStore } from "@/lib/store";
import { getSupabaseConfig } from "@/lib/db";
import { COREL_SETTINGS_ID, safeCheckoutUrl, type CorelCourse } from "@/data/corelCourses";

export default function CorelCourses() {
  const { paymentSettings, products } = useStore();
  const [courses, setCourses] = useState<CorelCourse[]>([]);
  useEffect(() => {
    const cfg = getSupabaseConfig(paymentSettings);
    if (!cfg) return;
    const controller = new AbortController();
    void fetch(`${cfg.url}/rest/v1/settings?select=data&id=eq.${COREL_SETTINGS_ID}`, { headers: { apikey: cfg.anonKey }, signal: controller.signal })
      .then(r => r.ok ? r.json() : []).then((rows: {data?: {courses?: CorelCourse[]}}[]) => {
        if (!controller.signal.aborted && Array.isArray(rows[0]?.data?.courses)) setCourses(rows[0].data.courses);
      }).catch(() => {});
    return () => controller.abort();
  }, [paymentSettings]);
  return <section id="courses" className="scroll-mt-52 space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
    <h2 className="flex items-center gap-2 text-xl font-black text-[#153247]"><GraduationCap/> فروشگاه دوره‌های آموزشی کورل‌دراو</h2>
    {!courses.some(c => safeCheckoutUrl(c.checkoutUrl) || products.some(p => p.slug === c.productSlug)) &&
      <div className="grid gap-4 lg:grid-cols-3">
        {[
          ["table", "پایه", "ترسیم صفحه میز و خروجی DXF", "تنظیم واحد، ترسیم دایره و کنترل ابعاد فایل برش", "با ابزار Ellipse و نگه داشتن Ctrl یک دایره بکشید. عرض و ارتفاع را ۸۰۰ میلی‌متر تنظیم کنید. از طرح خروجی DXF بگیرید و قطر را با باز کردن مجدد فایل بسنجید."],
          ["wall", "متوسط", "طراحی نقش شعاعی در کورل", "تنظیم مرکز چرخش، تکثیر و ترکیب مسیرها", "یک گلبرگ رسم کنید. مرکز دوران را به مرکز تابلو ببرید و ۱۱ کپی با فاصله زاویه‌ای ۳۰ درجه بسازید."],
          ["shelf", "پروژه‌محور", "طراحی قطعات شلف CNC", "نمای روبه‌رو، اندازه‌گذاری طبقات و چیدمان روی ورق", "عرض بیرونی شلف را ۵۰۰ و ضخامت هر دیواره را ۱۸ میلی‌متر بگیرید. برای طبقه بین دو دیواره بدون شیار، عرض ۴۶۴ میلی‌متر را در نقشه کنترل کنید."],
        ].map(([image,level,title,topics,exercise]) => <article key={image} className="overflow-hidden rounded-2xl border border-slate-200">
          <img alt="" src={"/zahedancnc/"+image+".webp"} className="aspect-[2/1] w-full bg-[#f2e7d6] object-contain"/>
          <div className="space-y-3 p-4">
            <span className="text-xs font-bold text-teal-800">{level} · نمونه دوره · فروش به‌زودی</span>
            <h3 className="font-black text-slate-900">{title}</h3>
            <p className="text-sm leading-7 text-slate-600">{topics}</p>
            <details className="text-sm leading-7"><summary className="cursor-pointer font-bold text-teal-800">تمرین رایگان</summary>{exercise}</details>
          </div>
        </article>)}
      </div>}
    <div className="grid gap-4 md:grid-cols-2">{courses.map(course => {
      const external = safeCheckoutUrl(course.checkoutUrl);
      const product = products.find(p => p.slug === course.productSlug);
      if (!external && !product) return null;
      const cover = safeCheckoutUrl(course.cover);
      const price = product?.price ?? Number(course.price);
      return <article key={course.id} className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-5">
        {cover && <img src={cover} alt={course.title} loading="lazy" className="aspect-video w-full rounded-xl object-cover"/>}
        <p className="text-xs font-bold text-teal-800">{[course.level, course.duration, course.teacher].filter(Boolean).join(" · ")}</p>
        <h3 className="font-black text-slate-900">{course.title}</h3>
        <p className="whitespace-pre-line text-sm leading-7 text-slate-600">{course.description}</p>
        {price > 0 && <p className="text-sm font-bold">{price.toLocaleString("fa-IR")} تومان</p>}
        {external ? <a href={external} target="_blank" rel="noopener noreferrer" className="inline-flex rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white">مشاهده صفحه خرید دوره</a>
          : <Link href={`/product/${product!.slug}/`} className="inline-flex rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white">مشاهده و خرید دوره</Link>}
      </article>;
    })}</div>
  </section>;
}

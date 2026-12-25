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
  return <section id="courses" className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
    <h2 className="flex items-center gap-2 text-xl font-black text-[#153247]"><GraduationCap/> دوره‌های آموزشی کورل‌دراو</h2>
    {!courses.length && <p className="text-sm leading-7 text-slate-600">درس‌های رایگان در ادامه در دسترس هستند. دوره‌های قابل خرید پس از انتشار توسط مدیریت در این بخش نمایش داده می‌شوند.</p>}
    <div className="grid gap-4 md:grid-cols-2">{courses.map(course => {
      const external = safeCheckoutUrl(course.checkoutUrl);
      const product = products.find(p => p.slug === course.productSlug);
      if (!external && !product) return null;
      return <article key={course.id} className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-5">
        <h3 className="font-black text-slate-900">{course.title}</h3>
        <p className="text-sm leading-7 text-slate-600">{course.description}</p>
        {course.price && <p className="text-sm font-bold">{course.price}</p>}
        {external ? <a href={external} target="_blank" rel="noopener noreferrer" className="inline-flex rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white">مشاهده صفحه خرید دوره</a>
          : <Link href={`/product/${product!.slug}/`} className="inline-flex rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white">مشاهده و خرید دوره</Link>}
      </article>;
    })}</div>
  </section>;
}

import CorelVideos from "./CorelVideos";
import Link from "next/link";
import { GraduationCap } from "lucide-react";
import type { BlogPost, CustomPage } from "@/types";
import EditorialFeed from "./EditorialFeed";
import CorelCourses from "./CorelCourses";


export default function CorelPage({ page, posts }: { page: CustomPage; posts: BlogPost[] }) {
  return <main dir="rtl" className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
    <nav aria-label="مسیر صفحه" className="text-xs text-slate-600"><Link href="/">صفحه اصلی</Link> / {page.title}</nav>
    <header className="rounded-3xl bg-gradient-to-bl from-[#10283b] to-[#24536a] p-6 text-white shadow-lg sm:p-10">
      <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold"><GraduationCap size={16}/> آموزش کارگاهی</span>
      <h1 className="mt-4 text-3xl font-black sm:text-4xl">{page.title}</h1>
      <p className="mt-3 max-w-3xl text-sm leading-8 text-slate-200">{page.content || "آموزش فارسی کورل‌دراو برای طراحی برداری، تنظیم ابعاد و آماده‌سازی فایل DXF برای برش لیزر و CNC."}</p>
      <div className="mt-5 flex flex-wrap gap-3"><a href="#courses" className="rounded-xl bg-white px-4 py-3 text-sm font-bold text-[#16394c]">فروشگاه دوره‌ها</a>
        <a href="#lessons" className="rounded-xl border border-white/30 px-4 py-3 text-sm font-bold">ویدئوهای رایگان</a></div>
    </header>
    <CorelCourses />
    <section id="lessons" className="scroll-mt-52 space-y-5">
      <CorelVideos />
    </section>
    <EditorialFeed posts={posts} destination={`page:${page.id}`} />
  </main>;
}

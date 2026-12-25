import CorelVideos from "./CorelVideos";
import Link from "next/link";
import { BookOpen, GraduationCap } from "lucide-react";
import type { BlogPost, CustomPage } from "@/types";
import { ContentMediaView, RichContent } from "./RichContent";
import CorelCourses from "./CorelCourses";

const levels = { basic: "پایه", intermediate: "متوسط", advanced: "حرفه‌ای" };
export default function CorelPage({ page, posts }: { page: CustomPage; posts: BlogPost[] }) {
  return <main dir="rtl" className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
    <nav aria-label="مسیر صفحه" className="text-xs text-slate-600"><Link href="/">صفحه اصلی</Link> / {page.title}</nav>
    <header className="rounded-3xl bg-gradient-to-bl from-[#10283b] to-[#24536a] p-6 text-white shadow-lg sm:p-10">
      <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold"><GraduationCap size={16}/> آموزش کارگاهی</span>
      <h1 className="mt-4 text-3xl font-black sm:text-4xl">{page.title}</h1>
      <p className="mt-3 max-w-3xl text-sm leading-8 text-slate-200">{page.content || "آموزش فارسی کورل‌دراو برای طراحی برداری، تنظیم ابعاد و آماده‌سازی فایل DXF برای برش لیزر و CNC."}</p>
      <div className="mt-5 flex flex-wrap gap-3"><a href="#lessons" className="rounded-xl bg-white px-4 py-3 text-sm font-bold text-[#16394c]">درس‌های رایگان</a>
        <a href="#courses" className="rounded-xl border border-white/30 px-4 py-3 text-sm font-bold">فروشگاه دوره‌ها</a></div>
    </header>
    <CorelCourses />
    <section id="lessons" className="scroll-mt-52 space-y-5">
      <CorelVideos />
      <h2 className="text-2xl font-black text-[#153247]">آموزش کورل‌دراو از پایه تا حرفه‌ای</h2>
      {(["basic", "intermediate", "advanced"] as const).map(level => {
        const lessons = posts.filter(p => (p.learningLevel || "basic") === level);
        return lessons.length > 0 && <div key={level} className="space-y-3">
          <h3 className="text-lg font-black text-teal-800">سطح {levels[level]}</h3>
          <div className="grid gap-4 md:grid-cols-2">{lessons.map(post => <article id={post.slug} key={post.slug} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h4 className="flex items-start gap-2 font-black text-[#153247]"><BookOpen size={18} className="mt-1 shrink-0 text-teal-700"/>{post.title}</h4>
            {post.richContent?.length ? <RichContent blocks={post.richContent}/> : post.sections.map((s, i) => <div key={i} className="space-y-2 text-sm leading-8 text-slate-700">
              {s.heading !== post.title && <h5 className="font-bold">{s.heading}</h5>}
              {s.paragraphs.map((p, n) => <p key={n}>{p}</p>)}
              {s.bullets && <ul className="list-inside list-disc">{s.bullets.map((b, n) => <li key={n}>{b}</li>)}</ul>}
            </div>)}
            <ContentMediaView media={post.media}/>
          </article>)}</div>
        </div>;
      })}
    </section>

  </main>;
}

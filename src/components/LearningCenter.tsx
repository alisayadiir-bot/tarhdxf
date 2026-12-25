import Link from "next/link";
import { BookOpen, Boxes, DraftingCompass, GraduationCap, Layers3, TreePine } from "lucide-react";
import type { BlogPost } from "@/types";
import { ContentMediaView, RichContent } from "./RichContent";

const topics = [
  { id: "corel", title: "کورل‌دراو", icon: DraftingCompass, description: "طراحی برداری و خروجی برای برش" },
  { id: "autocad", title: "اتوکد", icon: Layers3, description: "نقشه دوبعدی و آماده‌سازی DXF" },
  { id: "wood-cnc", title: "CNC چوب", icon: TreePine, description: "مسیر ابزار و آماده‌سازی کار" },
] as const;
const levels = { basic: "پایه", intermediate: "متوسط", advanced: "حرفه‌ای" };

export default function LearningCenter({ posts, courses }: { posts: BlogPost[]; courses: { slug: string; title: string; price: number }[] }) {
  const uncategorized = posts.filter((post) => !post.learningTopic || post.learningTopic === "stl");
  return <div className="space-y-8" dir="rtl">
    <header className="overflow-hidden rounded-3xl bg-gradient-to-l from-[#10283b] via-[#18374b] to-[#24536a] p-6 text-white shadow-lg sm:p-10">
      <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-cyan-100"><GraduationCap size={16} /> مرکز آموزش کارگاهی</span>
      <h1 className="mt-4 text-2xl font-black leading-snug sm:text-4xl">آموزش طراحی کورل‌دراو، اتوکد و CNC چوب</h1>
      <p className="mt-3 max-w-3xl text-sm leading-8 text-slate-200">از مبانی طراحی برداری تا بررسی مسیر ابزار، آموزش‌ها را بر اساس نرم‌افزار و سطح یادگیری پیدا کنید.</p>
      <nav aria-label="بخش‌های آموزش" className="mt-6 flex flex-wrap gap-2">
        {topics.map(({ id, title }) => <a key={id} href={`#${id}`} className="rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold hover:bg-white/20">{title}</a>)}
        <Link href="/category/3d-printing-stl/" className="rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold hover:bg-white/20">فایل‌های سه‌بعدی</Link>
      </nav>
    </header>
    <div className="grid gap-3 sm:grid-cols-3">
      {topics.map(({ id, title, icon: Icon, description }) => <a key={id} href={`#${id}`} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-cyan-600 hover:shadow-md">
        <span className="inline-flex rounded-xl bg-cyan-50 p-3 text-cyan-800"><Icon size={22} /></span>
        <h2 className="mt-3 font-black">{title}</h2><p className="mt-1 text-xs leading-6 text-slate-600">{description}</p>
      </a>)}
    </div>
    {[...topics, ...(uncategorized.length ? [{ id: "other", title: "آموزش‌های دیگر", icon: Boxes, description: "" }] : [])].map(({ id, title, icon: Icon }) => {
      const items = id === "other" ? uncategorized : posts.filter((post) => post.learningTopic === id);
      return <section key={id} id={id} className="scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <h2 className="flex items-center gap-3 text-xl font-black text-[#153247]"><Icon size={22} /> آموزش {title}</h2>
        {items.length === 0 && <p className="mt-3 text-sm text-slate-600">هنوز آموزشی در این بخش منتشر نشده است.</p>}
        {(["basic", "intermediate", "advanced"] as const).map((level) => {
          const lessons = items.filter((post) => (post.learningLevel || "basic") === level);
          return lessons.length > 0 && <div key={level} className="mt-6">
            <h3 className="mb-3 inline-flex rounded-full bg-cyan-50 px-3 py-1 text-xs font-bold text-cyan-900">سطح {levels[level]}</h3>
            <div className="grid gap-4 md:grid-cols-2">
              {lessons.map((post) => <article key={post.slug} id={post.slug} className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <h4 className="flex items-start gap-2 font-extrabold text-[#172c3b]"><BookOpen size={17} className="mt-1 shrink-0 text-cyan-700" />{post.title}</h4>
                {post.richContent?.length ? <RichContent blocks={post.richContent} /> : post.sections.map((s, i) => <div key={i} className="space-y-2 text-sm leading-8 text-slate-700">
                  {s.heading !== post.title && <h5 className="font-bold">{s.heading}</h5>}
                  {s.paragraphs.map((p, n) => <p key={n}>{p}</p>)}
                  {s.bullets && <ul className="list-inside list-disc">{s.bullets.map((b, n) => <li key={n}>{b}</li>)}</ul>}
                </div>)}
                <ContentMediaView media={post.media} />
                {courses.find((course) => course.slug === post.courseProductSlug) && (() => {
                  const course = courses.find((item) => item.slug === post.courseProductSlug)!;
                  return <Link href={`/product/${course.slug}/`} className="inline-flex rounded-xl bg-[#16394c] px-4 py-2 text-xs font-bold text-white">مشاهده و خرید دوره، {course.price.toLocaleString("fa-IR")} تومان</Link>;
                })()}
                {post.sources?.map((source) => /^https?:\/\//i.test(source.url) && <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer" className="block text-xs font-semibold text-cyan-800 underline">منبع، {source.title}</a>)}
              </article>)}
            </div>
          </div>;
        })}
      </section>;
    })}
    <Link href="/category/3d-printing-stl/" className="inline-flex rounded-xl bg-[#153247] px-5 py-3 text-sm font-bold text-white">مشاهده فایل‌های سه‌بعدی STL</Link>
  </div>;
}

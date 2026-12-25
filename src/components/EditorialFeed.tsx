import Link from "next/link";
import type { BlogPost } from "@/types";
import { ContentMediaView, RichContent } from "./RichContent";

export default function EditorialFeed({ posts, destination }: { posts: BlogPost[]; destination: string }) {
  const selected = posts.filter((post) => post.destinations?.includes(destination));
  if (!selected.length) return null;
  return <section className="mx-auto max-w-6xl space-y-4 px-4 py-6" aria-label="مطالب منتخب">
    <h2 className="text-xl font-black">مطالب منتخب</h2>
    <div className="grid gap-4 md:grid-cols-2">{selected.map((post) => <article key={post.slug} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-lg font-black">{post.title}</h3>
      <p className="text-sm leading-7 text-slate-600">{post.excerpt}</p>
      {post.richContent?.length ? <RichContent blocks={post.richContent} /> : post.sections.map((s, i) => <div key={i}><h4 className="font-bold">{s.heading}</h4>{s.paragraphs.map((p, n) => <p key={n} className="text-sm leading-7">{p}</p>)}</div>)}
      <ContentMediaView media={post.media} />
      {post.destinations?.some((d) => d === "blog" || d === "academy") && <Link className="text-sm font-bold text-cyan-800" href={post.destinations.includes("blog") ? `/blog/${post.slug}/` : `/pages/%D8%A7%D9%85%D9%88%D8%B2%D8%B4coreldraw/#${post.slug}`}>مشاهده مطلب</Link>}
    </article>)}</div>
  </section>;
}

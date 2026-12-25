import Link from "next/link";
import type { BlogPost } from "@/types";

const guides: Record<string, { heading: string; rows: { title: string; detail: string }[]; topics: string[] }> = {
  "doors-gates": {
    heading: "مقایسه طرح‌های درب پیش از انتخاب فایل",
    rows: [
      { title: "درب تک‌لنگه", detail: "عرض قاب، جهت بازشو و محل دستگیره را در نقشه اجرایی مشخص کنید. طرح‌های متقارن و نامتقارن را با توجه به جهت نصب مقایسه کنید." },
      { title: "درب دولنگه", detail: "محل اتصال دو لنگه و پیوستگی نقش در خط میانی را بررسی کنید. ابعاد هر لنگه را جداگانه با قاب واقعی تطبیق دهید." },
      { title: "ست ورودی و پنل تزئینی", detail: "مشخص کنید فایل شامل کدام بخش‌های ورودی است. جای اتصال پنل به قاب و فاصله از یراق را پیش از برش کنترل کنید." },
    ],
    topics: ["best-cnc-gate-partition-designs-1405", "dxf-cut-ready-laser-guide", "lightburn-find-open-duplicate-paths"],
  },
  panels: {
    heading: "انتخاب پنل مشبک برای قاب و پارتیشن",
    rows: [
      { title: "پنل هندسی", detail: "تراکم خطوط و جهت تکرار نقش را در پیش‌نمایش ببینید. فاصله برش‌ها و عرض اتصال‌ها را در اندازه نهایی کنترل کنید." },
      { title: "پنل اسلیمی و گل‌وبوته", detail: "برای نقش‌های ظریف، باریک‌ترین اتصال و فضای خالی میان منحنی‌ها را با ضخامت متریال و توان دستگاه تطبیق دهید." },
      { title: "پنل تکرارشونده", detail: "پیش از تکثیر، لبه‌های طرح را کنار هم قرار دهید و پیوستگی نقش و حاشیه نصب را بررسی کنید." },
    ],
    topics: ["closed-polyline-autocad-lightburn", "lightburn-find-open-duplicate-paths", "lightburn-dxf-import-scale-units"],
  },
  "railings-guards": {
    heading: "راهنمای انتخاب فایل نرده و حفاظ",
    rows: [
      { title: "نرده پله", detail: "شیب راه‌پله و فاصله پایه‌ها را در محل اندازه بگیرید. جهت نقش و اتصال پنل به دست‌انداز را با نقشه اجرایی تطبیق دهید." },
      { title: "حفاظ تراس", detail: "عرض هر دهانه، محل پایه‌ها و ارتفاع نهایی را مشخص کنید. پیش‌نمایش تزئینی جایگزین طراحی سازه و کنترل ایمنی نصب نیست." },
      { title: "نقش پیچ و اسلیمی", detail: "پیوستگی طرح در دو لبه و فاصله اجزای باریک را پس از تغییر مقیاس بررسی کنید. واحد فایل را پیش از ورود به دستگاه کنترل کنید." },
    ],
    topics: ["dxf-cut-ready-laser-guide", "closed-polyline-autocad-lightburn", "lightburn-find-open-duplicate-paths"],
  },
};

export default function CategorySelectionGuide({ slug, posts }: { slug: string; posts: BlogPost[] }) {
  const guide = guides[slug];
  if (!guide) return null;
  const related = guide.topics.flatMap((topic) => {
    const post = posts.find((item) => item.slug === topic);
    return post ? [post] : [];
  });
  return (
    <section className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8" aria-labelledby="selection-guide">
      <div className="space-y-5 rounded-2xl border border-[#e0e0e2] bg-white p-5 sm:p-8">
        <h2 id="selection-guide" className="text-xl font-black text-[#111827]">{guide.heading}</h2>
        <dl className="grid gap-3 md:grid-cols-3">
          {guide.rows.map((row) => (
            <div key={row.title} className="rounded-xl bg-[#f5f5f7] p-4">
              <dt className="font-bold text-[#111827]">{row.title}</dt>
              <dd className="mt-2 text-sm leading-7 text-[#424750]">{row.detail}</dd>
            </div>
          ))}
        </dl>
        {related.length > 0 && (
          <nav aria-label="مقاله‌های مرتبط" className="space-y-2">
            <h3 className="font-bold text-[#111827]">راهنماهای مرتبط</h3>
            <ul className="space-y-2 text-sm">
              {related.map((post) => (
                <li key={post.slug}><Link className="text-[#b91c32] underline underline-offset-4" href={`/blog/${post.slug}/`}>{post.title}</Link></li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </section>
  );
}

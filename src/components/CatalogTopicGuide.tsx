import Link from "next/link";
import { SEO_TOPICS } from "@/data/seoTopics";
import type { DxfProduct } from "@/types";
import { getCategoryBySlug } from "@/data/categories";

export default function CatalogTopicGuide({ products }: { products: DxfProduct[] }) {
  const topics = SEO_TOPICS.filter(({ slug }) => {
    const category = getCategoryBySlug(slug);
    return category && products.some((product) => product.category === category.name);
  });
  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8" aria-labelledby="catalog-topics">
      <div className="space-y-5 rounded-2xl border border-[#e0e0e2] bg-white p-5 sm:p-8">
        <h2 id="catalog-topics" className="text-xl font-black text-[#111827]">راهنمای انتخاب فایل آماده DXF و CNC</h2>
        <p className="text-sm leading-7 text-[#424750]">
          برای خرید فایل DXF یا دانلود طرح CNC از tarhdxf، دستهٔ متناسب با پروژه را انتخاب کنید.
          فرمت‌های DWG و CorelDRAW، سازگاری با لیزر فایبر، CO2 یا پلاسما و وضعیت آماده‌برش را در مشخصات هر محصول بررسی کنید.
          برای ابعاد یا طرح ویژه می‌توانید سفارش طراحی اختصاصی ثبت کنید.
        </p>
        <p className="text-sm leading-7 text-[#424750]">
          برای طرح CNC فلز، فایل آماده برش لیزر فایبر فلزات یا فایل پلاسما، پیش از خرید ابعاد و مسیرهای برش را بررسی کنید.
          اگر با اتوکد یا CorelDRAW کار می‌کنید، فرمت DXF، نقشه DWG و سازگاری فایل برش لیزر CO2 را در صفحه محصول کنترل کنید.
        </p>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {topics.map((topic) => (
            <li key={topic.slug} className="rounded-xl bg-[#f5f5f7] p-4">
              <Link className="font-bold text-[#b91c32] underline underline-offset-4" href={`/category/${topic.slug}/`}>{topic.title}</Link>
              <p className="mt-2 text-sm leading-7 text-[#424750]">{topic.description}</p>
            </li>
          ))}
        </ul>
        <Link href="/custom-design/" className="inline-block font-bold text-[#b91c32] underline underline-offset-4">سفارش طراحی اختصاصی DXF و CNC</Link>
      </div>
    </section>
  );
}

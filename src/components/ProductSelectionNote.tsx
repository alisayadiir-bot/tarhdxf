import Link from "next/link";
import type { DxfProduct } from "@/types";
import { productSelectionNotes } from "@/data/productSelectionNotes";
import { getCategoryByName } from "@/data/categories";

export default function ProductSelectionNote({ product }: { product: DxfProduct }) {
  const note = productSelectionNotes[product.slug];
  const category = getCategoryByName(product.category);
  if (!note) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 pb-8 sm:px-6 lg:px-8">
      <div className="space-y-3 rounded-2xl border border-[#e0e0e2] bg-white p-5">
        <h2 className="text-lg font-black">نکات انتخاب و اجرای {product.title}</h2>
        <p className="text-sm leading-7 text-[#424750]">{note}</p>
        {category && <Link className="text-sm font-bold text-[#b91c32] underline" href={`/category/${category.slug}/`}>مشاهده طرح‌های دسته {category.label ?? category.name}</Link>}
      </div>
    </section>
  );
}

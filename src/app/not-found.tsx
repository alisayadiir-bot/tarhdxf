import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "صفحه پیدا نشد | tarhdxf",
  robots: {
    index: false,
    follow: true,
  },
};

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-6">
      <p className="text-6xl font-black text-[#ef394e] tabular-nums">۴۰۴</p>
      <div className="space-y-2">
        <h1 className="text-2xl font-black text-[#0c0c0c]">صفحهٔ مورد نظر پیدا نشد</h1>
        <p className="text-sm leading-7 text-[#62666d]">
          ممکن است نشانی تغییر کرده باشد یا این طرح از کاتالوگ برداشته شده باشد.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="rounded-xl bg-[#ef394e] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#d91e36] transition"
        >
          بازگشت به فروشگاه
        </Link>
        <Link
          href="/free/"
          className="rounded-xl border border-[#e0e0e2] bg-white px-5 py-2.5 text-sm font-bold text-[#0c0c0c] hover:border-[#ef394e]/40 hover:text-[#ef394e] transition"
        >
          طرح‌های رایگان
        </Link>
        <Link
          href="/blog/"
          className="rounded-xl border border-[#e0e0e2] bg-white px-5 py-2.5 text-sm font-bold text-[#0c0c0c] hover:border-[#ef394e]/40 hover:text-[#ef394e] transition"
        >
          مقالات آموزشی
        </Link>
      </div>
    </div>
  );
}

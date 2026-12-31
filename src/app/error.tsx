"use client";

import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-black text-[#0c0c0c]">خطایی در نمایش صفحه رخ داد</h1>
        <p className="text-sm leading-7 text-[#62666d]">
          لطفاً یک بار دوباره تلاش کنید. اگر مشکل ادامه داشت به صفحهٔ اصلی فروشگاه برگردید.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-xl bg-[#ef394e] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#d91e36] transition cursor-pointer"
        >
          تلاش دوباره
        </button>
        <Link
          href="/"
          className="rounded-xl border border-[#e0e0e2] bg-white px-5 py-2.5 text-sm font-bold text-[#0c0c0c] hover:border-[#ef394e]/40 hover:text-[#ef394e] transition"
        >
          صفحهٔ اصلی فروشگاه
        </Link>
      </div>
    </div>
  );
}

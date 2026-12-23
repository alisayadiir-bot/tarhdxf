"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { getInfoPages } from "@/lib/siteNavigation";
import { ArrowRight, FileText } from "lucide-react";

function DynamicPageInner() {
  const params = useSearchParams();
  const slug = (params.get("slug") || "").trim();
  const { customPages, siteConfig } = useStore();

  const page = customPages.find((p) => p.enabled && p.slug === slug);

  if (!page) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f0f0f1] text-[#62666d]">
          <FileText className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-black text-[#0c0c0c]">برگه مورد نظر پیدا نشد</h1>
        <p className="text-xs text-[#62666d]">
          ممکن است این صفحه غیرفعال شده یا آدرس آن تغییر کرده باشد.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#ef394e] px-5 py-2.5 text-xs font-bold text-white"
        >
          <ArrowRight className="h-4 w-4" />
          بازگشت به صفحه اصلی
        </Link>
      </div>
    );
  }

  const linkedPages = getInfoPages(customPages);
  const parent = linkedPages.find((entry) => entry.id === siteConfig.pageParents?.[page.id]);
  const children = linkedPages.filter((entry) => siteConfig.pageParents?.[entry.id] === page.id);

  return (
    <article className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex items-center gap-2 text-xs text-[#62666d]">
        <Link href="/" className="hover:text-[#ef394e]">
          صفحه اصلی
        </Link>
        <span>/</span>
        {parent && <><Link href={parent.href}>{parent.label}</Link><span>/</span></>}
        <span className="font-bold text-[#0c0c0c]">{page.title}</span>
      </div>
      {children.length > 0 && (
        <nav aria-label="زیرصفحه‌ها" className="grid gap-2 sm:grid-cols-2">
          {children.map((child) => (
            <Link key={child.id} href={child.href} className="rounded-xl border border-[#e0e0e2] bg-white px-4 py-3 text-sm font-bold text-[#424750] hover:text-[#ef394e]">
              {child.label}
            </Link>
          ))}
        </nav>
      )}

      <div className="rounded-3xl border border-[#e0e0e2] bg-white p-6 sm:p-8 shadow-sm space-y-5">
        <div className="border-b border-[#f0f0f1] pb-4 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-black text-[#0c0c0c]">{page.title}</h1>
          <span className="text-[11px] text-[#81858b]">
            به‌روزرسانی: {page.updatedAt}
          </span>
        </div>

        <div className="text-sm leading-8 text-[#424750] whitespace-pre-line">
          {page.content}
        </div>
      </div>
    </article>
  );
}

export default function CustomPageView() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-12 text-center text-xs text-[#62666d]">
          در حال بارگذاری برگه...
        </div>
      }
    >
      <DynamicPageInner />
    </Suspense>
  );
}

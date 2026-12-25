import Link from "next/link";
import { Megaphone, MessageSquare, PencilRuler } from "lucide-react";
import AdBannerSlot from "./AdBannerSlot";
import type { AdPageTarget } from "@/types";

export default function PageServices({ page }: { page: AdPageTarget }) {
  return <section dir="rtl" className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-black text-slate-900"><PencilRuler size={21} className="text-teal-700"/> طراحی اختصاصی</h2>
        <p className="mt-1 text-sm leading-7 text-slate-600">برای طراحی متناسب با نیازتان درخواست تماس بدهید و با ما در ارتباط باشید.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href={`/contact/?purpose=${page}#quick-callback`} className="rounded-xl bg-[#16394c] px-4 py-3 text-sm font-bold text-white">درخواست طراحی اختصاصی</Link>
        <Link href="/contact/" className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold text-slate-700"><MessageSquare size={16}/> تماس با ما</Link>
      </div>
    </div>
    {page !== "zahedancnc" && <div className="space-y-3 border-t border-slate-100 pt-4">
      <AdBannerSlot position="footer" pageTarget={page} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="flex items-center gap-2 font-black text-slate-900"><Megaphone size={18} className="text-rose-600"/> همکاری تبلیغاتی</h2>
          <p className="mt-1 text-xs leading-6 text-slate-600">برای معرفی خدمات و محصولات مرتبط در این صفحه درخواست تبلیغات بفرستید.</p></div>
        <Link href={`/advertise/?page=${page}#request`} className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700">درخواست تبلیغات</Link>
      </div>
    </div>}
  </section>;
}

export function WorkshopBanner() {
  return <aside aria-label="تبلیغات کارگاه" className="space-y-3">
    <AdBannerSlot position="footer" pageTarget="zahedancnc" />
    <Link href="/advertise/?page=zahedancnc#request" className="relative isolate flex flex-wrap items-center justify-between gap-5 overflow-hidden rounded-2xl bg-[#193f38] p-6 text-white sm:px-9">
      <span aria-hidden className="absolute -left-20 -top-32 -z-10 size-96 rounded-full opacity-25" style={{background:"repeating-radial-gradient(circle,#efc991 0 1px,transparent 2px 11px)"}}/>
      <div><span className="flex items-center gap-2 text-xs font-bold text-[#ffdbac]"><Megaphone size={18}/> همکاری تبلیغاتی</span>
        <h2 className="mt-2 text-xl font-black">کسب‌وکارتان را به مشتریان زاهدان CNC معرفی کنید</h2>
        <p className="mt-2 text-sm text-white/85">جایگاه نمایش محصولات چوبی، ابزار و خدمات کارگاهی</p>
      </div>
      <span className="rounded-xl bg-[#ffdbac] px-5 py-3 text-sm font-black text-[#342517]">درخواست تبلیغات ←</span>
    </Link>
  </aside>;
}

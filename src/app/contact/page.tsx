import type { Metadata } from "next";
import Link from "next/link";
import QuickCallbackForm from "@/components/QuickCallbackForm";
import {
  Phone,
  Mail,
  Clock,
  MessageCircle,
  MessageSquare,
  Sparkles,
  Headphones,
  ArrowLeft,
} from "lucide-react";

export const metadata: Metadata = {
  title: "تماس با ما و پشتیبانی کارگاهی",
  description:
    "ارتباط مستقیم با پشتیبانی فروش و تیم فنی tarhdxf از طریق تلفن، واتساپ، پیامک، ایمیل یا فرم درخواست تماس سریع.",
  alternates: {
    canonical: "https://tarhdxf.ir/contact/",
  },
  openGraph: {
    title: "تماس با ما | پشتیبانی tarhdxf",
    description:
      "پشتیبانی فروش، مشاوره انتخاب طرح DXF، رفع خطای فایل و پیگیری سفارش‌های اختصاصی.",
    url: "https://tarhdxf.ir/contact/",
    type: "website",
  },
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <section className="rounded-3xl bg-gradient-to-l from-[#1e2235] via-[#282c42] to-[#171926] p-7 sm:p-10 text-white shadow-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ef394e] px-3 py-1 text-[11px] font-bold">
          <Headphones className="h-3.5 w-3.5" />
          پشتیبانی فروش و فنی
        </span>
        <h1 className="mt-3 text-2xl sm:text-3xl font-black leading-snug">
          تماس با تیم tarhdxf
        </h1>
        <p className="mt-2 max-w-2xl text-xs sm:text-sm text-gray-300 leading-7">
          برای مشاوره پیش از خرید، پیگیری پرداخت کارت‌به‌کارت، گزارش خطای هندسی یا ثبت سفارش
          طراحی اختصاصی از طریق راه‌های زیر با ما در ارتباط باشید.
        </p>
      </section>

      {/* Contact Info Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <a
          href="tel:09395775806"
          className="group rounded-2xl border border-[#e0e0e2] bg-white p-5 shadow-sm hover:border-[#ef394e]/50 transition space-y-2.5"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ef394e]/10 text-[#ef394e]">
            <Phone className="h-5 w-5" />
          </div>
          <p className="text-xs font-bold text-[#62666d]">تلفن پشتیبانی</p>
          <p
            dir="ltr"
            className="text-base font-black text-[#0c0c0c] font-[family-name:var(--font-mono)] text-right group-hover:text-[#ef394e] transition"
          >
            0939 577 5806
          </p>
          <p className="text-[11px] text-[#81858b]">کلیک کنید تا مستقیم تماس بگیرید</p>
        </a>

        <a
          href="mailto:info@tarhdxf.ir"
          className="group rounded-2xl border border-[#e0e0e2] bg-white p-5 shadow-sm hover:border-[#ef394e]/50 transition space-y-2.5"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <Mail className="h-5 w-5" />
          </div>
          <p className="text-xs font-bold text-[#62666d]">ایمیل پشتیبانی</p>
          <p className="text-base font-black text-[#0c0c0c] font-[family-name:var(--font-mono)] group-hover:text-[#ef394e] transition">
            info@tarhdxf.ir
          </p>
          <p className="text-[11px] text-[#81858b]">مناسب ارسال فایل‌های نمونه و مکاتبات رسمی</p>
        </a>

        <div className="rounded-2xl border border-[#e0e0e2] bg-white p-5 shadow-sm space-y-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Clock className="h-5 w-5" />
          </div>
          <p className="text-xs font-bold text-[#62666d]">ساعات پاسخ‌گویی</p>
          <p className="text-base font-black text-[#0c0c0c]">
            شنبه تا پنج‌شنبه: ۹ تا ۲۱
          </p>
          <p className="text-[11px] text-[#81858b]">جمعه‌ها و ایام تعطیل از طریق پیامک و واتساپ</p>
        </div>
      </section>

      {/* 1-Field Quick Callback + Messaging Channels */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl border border-[#e0e0e2] bg-white p-6 sm:p-8 shadow-sm space-y-4">
          <div className="space-y-1">
            <span className="inline-flex items-center rounded-full bg-[#ef394e]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#ef394e]">
              سریع‌ترین راه مشاوره
            </span>
            <h2 className="text-lg sm:text-xl font-black text-[#0c0c0c]">
              درخواست تماس سریع با کارشناس
            </h2>
            <p className="text-xs leading-6 text-[#62666d]">
              فقط شماره موبایل خود را وارد کنید تا در اولین فرصت با شما تماس بگیریم و در انتخاب
              طرح، فرمت یا برآورد هزینه طراحی اختصاصی راهنمایی‌تان کنیم.
            </p>
          </div>

          <div id="quick-callback" className="scroll-mt-24"><QuickCallbackForm /></div>

          <p className="text-[11px] text-[#81858b]">
            شماره شما صرفاً برای پاسخ به همین درخواست استفاده می‌شود و در اختیار هیچ شخص یا
            مجموعه ثالثی قرار نمی‌گیرد.
          </p>
        </div>

        <div className="rounded-2xl border border-[#e0e0e2] bg-white p-6 shadow-sm space-y-3">
          <h3 className="text-sm font-black text-[#0c0c0c]">ارتباط از طریق پیام‌رسان‌ها</h3>

          <a
            href="https://wa.me/989395775806"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition"
          >
            <span className="inline-flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-emerald-600" />
              پیام در واتساپ
            </span>
            <ArrowLeft className="h-4 w-4" />
          </a>

          <a
            href="sms:09395775806"
            className="flex items-center justify-between rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs font-bold text-sky-800 hover:bg-sky-100 transition"
          >
            <span className="inline-flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-sky-600" />
              ارسال پیامک مستقیم
            </span>
            <ArrowLeft className="h-4 w-4" />
          </a>

          <Link
            href="/panel?tab=new-request"
            className="flex items-center justify-between rounded-xl border border-[#ef394e]/25 bg-[#ef394e]/5 px-4 py-3 text-xs font-bold text-[#ef394e] hover:bg-[#ef394e]/10 transition"
          >
            <span className="inline-flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              ثبت سفارش طراحی اختصاصی
            </span>
            <ArrowLeft className="h-4 w-4" />
          </Link>

          <div className="pt-2 border-t border-[#f0f0f1] text-[11px] leading-6 text-[#62666d]">
            پیش از تماس می‌توانید{" "}
            <Link href="/faq" className="font-bold text-[#ef394e] hover:underline">
              سوالات متداول
            </Link>{" "}
            یا{" "}
            <Link href="/guide" className="font-bold text-[#ef394e] hover:underline">
              راهنمای خرید و دانلود
            </Link>{" "}
            را بررسی کنید.
          </div>
        </div>
      </section>
    </div>
  );
}

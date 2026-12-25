"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Megaphone, Phone, Send, LayoutTemplate } from "lucide-react";
import { placementLabels, submitAdRequest, type Placement } from "@/lib/advertising";
import { getSupabaseConfig } from "@/lib/db";
import { useStore } from "@/lib/store";
import { normalizeDigits } from "@/lib/smsParser";

export default function AdvertisingPage() {
  const { paymentSettings, siteConfig } = useStore();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [placement, setPlacement] = useState<Placement>("unsure");
  const [message, setMessage] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");
  const [page, setPage] = useState("");
  useEffect(() => {
    const target = new URLSearchParams(window.location.search).get("page");
    if (target === "stl" || target === "zahedancnc") setPage(target);
  }, []);
  const support = siteConfig.supportPhone || "09395775806";
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (state === "busy") return;
    let mobile = normalizeDigits(phone).replace(/\D/g, "");
    if (mobile.startsWith("0098")) mobile = "0" + mobile.slice(4);
    else if (mobile.startsWith("98")) mobile = "0" + mobile.slice(2);
    if (!/^09\d{9}$/.test(mobile) || name.trim().length < 2 || message.trim().length < 10) {
      setError("نام، شماره موبایل معتبر و توضیح حداقل ۱۰ حرفی را وارد کنید.");
      return;
    }
    setError(""); setState("busy");
    try {
      const source = page === "stl" ? "صفحه فایل‌های سه‌بعدی" : page === "zahedancnc" ? "صفحه زاهدان CNC" : "";
      const fullMessage = source ? `${source}، درخواست جایگاه تبلیغاتی\n${message.trim()}` : message.trim();
      if (fullMessage.length > 2000) { setError("توضیحات را کوتاه‌تر کنید."); setState("idle"); return; }
      await submitAdRequest({ name: name.trim(), phone: mobile, placement: source ? "unsure" : placement, message: fullMessage }, getSupabaseConfig(paymentSettings));
      setState("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "ثبت درخواست ناموفق بود.");
      setState("idle");
    }
  };
  return (
    <main dir="rtl" className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <section className="rounded-3xl bg-gradient-to-bl from-[#283749] to-[#141b29] p-7 text-white shadow-lg sm:p-12">
        <span className="inline-flex items-center gap-2 rounded-full bg-rose-500 px-3 py-1.5 text-xs font-bold"><Megaphone className="h-4 w-4" /> همکاری تبلیغاتی</span>
        <h1 className="mt-4 text-2xl font-black sm:text-4xl">معرفی کسب‌وکار شما در tarhdxf</h1>
        <p className="mt-3 max-w-2xl text-sm leading-8 text-gray-200">خدمات و تجهیزات مرتبط با برش لیزر، CNC و طراحی صنعتی را به بازدیدکنندگان فروشگاه معرفی کنید. برای بررسی جایگاه و دریافت شرایط همکاری درخواست بفرستید.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <a href="#request" className="rounded-xl bg-rose-500 px-5 py-3 text-sm font-bold">ثبت درخواست تبلیغات</a>
          <a href={`tel:${support}`} className="inline-flex items-center gap-2 rounded-xl border border-white/30 px-5 py-3 text-sm font-bold"><Phone className="h-4 w-4" /> تماس مستقیم</a>
        </div>
      </section>
      <section>
        <h2 className="text-xl font-black text-[#182331]">جایگاه‌های قابل درخواست</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {(["hero", "mid-catalog", "footer"] as Placement[]).map((slot, i) => (
            <button key={slot} type="button" onClick={() => { setPlacement(slot); document.getElementById("request")?.scrollIntoView({ behavior: "smooth" }); }}
              className="rounded-2xl border border-gray-200 bg-white p-5 text-right shadow-sm hover:border-rose-400">
              <LayoutTemplate className="h-5 w-5 text-rose-500" />
              <h3 className="mt-3 font-bold">{placementLabels[slot]}</h3>
              <p className="mt-1 text-xs leading-6 text-gray-600">{["نمایش نزدیک معرفی فروشگاه", "نمایش پیش از فهرست محصولات", "نمایش پس از کاتالوگ"][i]}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-rose-600">درخواست این جایگاه <ArrowLeft className="h-3 w-3" /></span>
            </button>
          ))}
        </div>
      </section>
      <section id="request" className="scroll-mt-24 rounded-3xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-black">درخواست همکاری تبلیغاتی</h2>
        {page && <p className="mt-2 text-sm font-bold text-rose-700">جایگاه درخواستی، {page === "stl" ? "فایل‌های سه‌بعدی" : "زاهدان CNC"}</p>}
        <p className="mt-2 text-sm leading-7 text-gray-600">نام و راه تماس را بفرستید تا برای هماهنگی محتوا، مدت و هزینه با شما تماس بگیریم.</p>
        {state === "done" ? <div role="status" className="mt-4 rounded-xl bg-emerald-50 p-4 text-emerald-800">درخواست ثبت شد. برای هماهنگی با شما تماس می‌گیریم.</div> :
          <form onSubmit={submit} className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="space-y-1 text-sm font-bold">نام یا نام کسب‌وکار
              <input required minLength={2} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-xl border border-gray-300 p-3 font-normal" /></label>
            <label className="space-y-1 text-sm font-bold">شماره موبایل
              <input required type="tel" dir="ltr" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="09123456789" className="mt-1 w-full rounded-xl border border-gray-300 p-3 font-normal" /></label>
            <label className="space-y-1 text-sm font-bold sm:col-span-2">جایگاه مورد نظر
              <select value={placement} onChange={(e) => setPlacement(e.target.value as Placement)} className="mt-1 w-full rounded-xl border border-gray-300 bg-white p-3 font-normal">
                {Object.entries(placementLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select></label>
            <label className="space-y-1 text-sm font-bold sm:col-span-2">درباره تبلیغ و مدت مورد نظر
              <textarea required minLength={10} maxLength={2000} rows={4} value={message} onChange={(e) => setMessage(e.target.value)} className="mt-1 w-full rounded-xl border border-gray-300 p-3 font-normal" /></label>
            {error && <p role="alert" className="text-sm text-rose-700 sm:col-span-2">{error}</p>}
            <button disabled={state === "busy"} className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-6 py-3 text-sm font-bold text-white disabled:opacity-50"><Send className="h-4 w-4" />{state === "busy" ? "در حال ثبت…" : "ارسال درخواست"}</button>
          </form>}
        <Link href="/contact/" className="mt-5 inline-block text-sm font-bold text-rose-700">راه‌های دیگر تماس با ما</Link>
      </section>
    </main>
  );
}

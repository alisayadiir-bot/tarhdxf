"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { normalizeDigits } from "@/lib/smsParser";
import type { WoodSection } from "@/data/zahedancnc";

export default function ZahedanOrderForm({ sections, kind, setKind }: { sections: WoodSection[]; kind: string; setKind: (value: string) => void }) {
  const { saveCustomRequest } = useStore();
  const [name, setName] = useState(""), [phone, setPhone] = useState("");
  const [dimensions, setDimensions] = useState("");
  const [details, setDetails] = useState(""), [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  return <form onSubmit={async (e) => {
    e.preventDefault(); setMessage("");
    const mobile = normalizeDigits(phone).replace(/\D/g, "");
    if (!/^09\d{9}$/.test(mobile)) { setMessage("شماره موبایل ۱۱ رقمی معتبر وارد کنید."); return; }
    if (!name.trim() || !kind || !details.trim()) { setMessage("نام، نوع محصول و توضیحات را وارد کنید."); return; }
    setBusy(true);
    try {
      const result = await saveCustomRequest({ customerName: name.trim(), customerPhone: mobile,
        title: `سفارش محصول چوبی زاهدان سی‌ان‌سی، ${kind}`, machine: "CNC روتر", material: "چوب / MDF",
        thickness: "پس از بررسی", dimensions: dimensions.trim() || "نامشخص", budget: 0,
        description: `درخواست ساخت محصول فیزیکی در کارگاه zahedancnc\n${details.trim()}` });
      if (!result.ok) { setMessage("ثبت درخواست ناموفق بود. دوباره تلاش کنید."); return; }
      setMessage(`درخواست ثبت شد. کد پیگیری ${result.id}`);
      setName(""); setPhone(""); setKind(""); setDimensions(""); setDetails("");
    } catch { setMessage("ارتباط برقرار نشد. دوباره تلاش کنید."); } finally { setBusy(false); }
  }} className="grid gap-4 sm:grid-cols-2">
    {[[name, setName, "نام شما"], [phone, setPhone, "شماره موبایل"]].map(([value, setter, label]) =>
      <label key={String(label)} className="space-y-1 text-sm font-bold"><span>{String(label)}</span><input required value={value as string} onChange={(e) => (setter as (s: string) => void)(e.target.value)} className="block w-full rounded-xl border border-stone-300 bg-white px-3 py-3 font-normal" /></label>)}
    <label className="space-y-1 text-sm font-bold">نوع محصول<select required value={kind} onChange={(e) => setKind(e.target.value)} className="block w-full rounded-xl border border-stone-300 bg-white px-3 py-3 font-normal">
      <option value="">انتخاب کنید</option>{sections.map((s) => <option key={s.id} value={s.title}>{s.title}</option>)}<option value="سفارش اختصاصی">سفارش اختصاصی</option>
    </select></label>
    <label className="space-y-1 text-sm font-bold">ابعاد تقریبی<input value={dimensions} onChange={(e) => setDimensions(e.target.value)} placeholder="مثلاً ۱۲۰ × ۶۰ سانتی‌متر" className="block w-full rounded-xl border border-stone-300 bg-white px-3 py-3 font-normal" /></label>
    <label className="space-y-1 text-sm font-bold sm:col-span-2">توضیحات سفارش<textarea required rows={4} value={details} onChange={(e) => setDetails(e.target.value)} className="block w-full rounded-xl border border-stone-300 bg-white px-3 py-3 font-normal" placeholder="جنس چوب، رنگ و طرح دلخواه را بنویسید" /></label>
    <button disabled={busy} className="rounded-xl bg-[#68432d] px-6 py-3 text-sm font-black text-white disabled:opacity-60">{busy ? "در حال ثبت..." : "ثبت درخواست ساخت"}</button>
    {message && <p role="status" className="text-sm font-bold text-[#68432d] sm:col-span-2">{message}</p>}
  </form>;
}

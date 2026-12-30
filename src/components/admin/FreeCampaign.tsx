"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { isCatalogDesign, isFreeProduct } from "@/lib/freeProducts";
import { getAdminClient, checkAdminAccess } from "@/lib/adminAuth";
import { getSupabaseConfig } from "@/lib/db";

export default function FreeCampaign({busy, setBusy}: {busy: boolean; setBusy: (b: boolean) => void}) {
  const { products, catalogLoaded, paymentSettings, updateProduct } = useStore();
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const designs = products.filter(isCatalogDesign);
  const paid = designs.filter(p => !isFreeProduct(p));
  const paths = new Map<string, number>();
  for (const product of products) {
    const path = product.privateFilePath?.trim();
    if (path) paths.set(path, (paths.get(path) ?? 0) + 1);
  }
  const ready = paid.filter(p => paths.get(p.privateFilePath?.trim() ?? "") === 1);
  const n = (value: number) => value.toLocaleString("fa-IR");

  async function run() {
    if (busy || !catalogLoaded || !ready.length) return;
    const cfg = getSupabaseConfig(paymentSettings);
    if (!cfg || !await checkAdminAccess(cfg)) {
      setMessage("دسترسی مدیر تأیید نشد. دوباره وارد شوید.");
      return;
    }
    if (!window.confirm(`همهٔ ${n(ready.length)} طرح دارای فایل در کل فروشگاه، حتی خارج از فیلتر فعلی، رایگان شوند؟ هر بازدیدکننده می‌تواند فایل را دریافت کند. نسخه‌های دانلودشده قابل پس گرفتن نیستند.`)) return;
    setBusy(true);
    setErrors([]);
    const failed: string[] = [];
    const storage = getAdminClient(cfg).storage.from("dxf-private");
    let updated = 0;
    try {
      for (let i = 0; i < ready.length; i += 4) {
        await Promise.all(ready.slice(i, i + 4).map(async p => {
          try {
            const file = await storage.info(p.privateFilePath!.trim());
            if (!file.error && file.data && (await updateProduct(p.id, { isFree: true }, p.privateFilePath)).ok) {
              updated++;
              return;
            }
          } catch { /* leave unverified files untouched */ }
          failed.push(p.id);
        }));
        setMessage(`بررسی ${n(updated + failed.length)} از ${n(ready.length)} طرح… پنل را باز نگه دارید.`);
        if (!updated && failed.length >= 8) break;
      }
      setErrors(failed);
      setMessage(`${n(updated)} طرح رایگان شد. ${n(failed.length)} خطا و ${n(ready.length - updated - failed.length)} بررسی‌نشده. برای تلاش دوباره صفحه را تازه کنید.`);
    } finally { setBusy(false); }
  }

  if (!catalogLoaded) return null;
  return <details className="rounded-xl border border-emerald-400/25 bg-emerald-400/5 p-3 text-sm text-emerald-100">
    <summary className="cursor-pointer font-bold">دانلود رایگان گروهی · {n(designs.length - paid.length)} از {n(designs.length)} طرح رایگان</summary>
    <p className="my-3 text-xs leading-6">فایل اصلی هر طرح پیش از تغییر بررسی می‌شود. دوره‌ها و خریدهای قبلی تغییر نمی‌کنند. برای فروش دوباره، «ویرایش کامل» و سپس «روش عرضه» را انتخاب کنید. قیمت قبلی حفظ می‌شود.</p>
    {paid.length > ready.length && <p>{n(paid.length - ready.length)} طرح با مسیر خالی یا مشترک نیاز به بررسی دارد.</p>}
    {!!ready.length && <button type="button" disabled={busy} onClick={run} className="rounded-lg bg-emerald-300 px-4 py-2 font-bold text-slate-950 disabled:opacity-50">رایگان کردن همهٔ {n(ready.length)} طرح دارای فایل</button>}
    <p role="status" className="mt-2">{message}</p>
    {!!errors.length && <p dir="ltr" className="break-words text-xs text-amber-200">{errors.join(", ")}</p>}
  </details>;
}

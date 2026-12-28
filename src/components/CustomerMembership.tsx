"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createServerCheckout, getSupabaseConfig, requestBitpayPayment, saveCheckoutToken } from "@/lib/db";
import { getCustomerClient, membershipEnabled } from "@/lib/customerAuth";
import { useMembership } from "@/lib/membership";
import { formatToman, useStore } from "@/lib/store";
import { normalizeDigits } from "@/lib/smsParser";

function sanitizeMobile(value: string): string {
  let digits = normalizeDigits(value).replace(/\D/g, "");
  if (digits.startsWith("0098")) digits = "0" + digits.slice(4);
  else if (digits.startsWith("98") && digits.length >= 12) digits = "0" + digits.slice(2);
  return digits.slice(0, 11);
}

export default function CustomerMembership() {
  const { paymentSettings, rememberCheckoutOrder } = useStore();
  const cfg = getSupabaseConfig(paymentSettings);
  const client = membershipEnabled && cfg ? getCustomerClient(cfg) : null;
  const [email, setEmail] = useState("");
  const plan = useMembership(paymentSettings);
  const account = plan?.email;
  const [sent, setSent] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (account) {
      setSent(false);
      return;
    }
    if (typeof window === "undefined") return;
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const query = new URLSearchParams(window.location.search);
    if (hash.get("error") || hash.get("error_description") || query.get("error_description")) {
      setNotice("لینک ورود معتبر نیست یا منقضی شده است. دوباره لینک جدید درخواست کنید.");
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }, [account]);

  if (!client || !cfg) return null;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!client || !cfg || busy) return;
    setNotice("");
    setBusy(true);
    try {
      if (!account) {
        const cleanEmail = email.trim();
        const emailRedirectTo = new URL("/panel/", window.location.origin).href;
        const { error } = await client.auth.signInWithOtp({
          email: cleanEmail,
          options: { emailRedirectTo },
        });
        if (error) throw new Error("ارسال لینک ورود انجام نشد. کمی بعد دوباره تلاش کنید.");
        setEmail(cleanEmail);
        setSent(true);
        setNotice("لینک ورود به ایمیل شما ارسال شد. روی لینک داخل ایمیل (صندوق اصلی یا Spam) بزنید تا وارد شوید.");
        return;
      }
      const cleanPhone = sanitizeMobile(phone);
      if (!/^09\d{9}$/.test(cleanPhone)) {
        throw new Error("شماره موبایل معتبر ۱۱ رقمی با شروع 09 وارد کنید.");
      }
      const { data: { session } } = await client.auth.getSession();
      if (!session) throw new Error("دوباره وارد حساب شوید.");
      const order = await createServerCheckout(cfg, {
        items: [], coupon: "", customerName: name.trim(), customerPhone: cleanPhone,
        paymentMethod: "bitpay", trackingCode: "", cardLast4: "",
        customerAccessToken: session.access_token,
      }, "membership");
      if (!order.ok || !order.data) throw new Error(order.error || "ثبت سفارش عضویت انجام نشد.");
      const { order: record, accessToken } = order.data;
      saveCheckoutToken(record.id, accessToken);
      rememberCheckoutOrder(record);
      if (plan && record.total !== plan.planPrice && !window.confirm(
        `مبلغ قطعی عضویت ${formatToman(record.total)} است. به درگاه بیت‌پی برویم؟`
      )) {
        setNotice("سفارش ثبت شد. درگاه پرداخت باز نشد.");
        return;
      }
      const callbackUrl = new URL("/panel/", window.location.origin);
      callbackUrl.searchParams.set("gateway", "bitpay");
      callbackUrl.searchParams.set("orderId", record.id);
      const payment = await requestBitpayPayment(cfg, { orderId: record.id, callbackUrl: callbackUrl.href });
      if (!payment.ok || !payment.paymentUrl) throw new Error(payment.error || "درگاه پرداخت در دسترس نیست.");
      window.location.assign(payment.paymentUrl);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "عملیات انجام نشد.");
    } finally {
      setBusy(false);
    }
  }

  return <section id="membership" className="scroll-mt-24 rounded-2xl border border-rose-200 bg-rose-50/80 p-5 space-y-3" aria-label="خرید اشتراک ۳۰روزه">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-lg font-extrabold text-rose-950">خرید اشتراک ویژه ۳۰روزه</h2>
      <span className="rounded-full bg-rose-700 px-3 py-1 text-xs font-bold text-white">
        {plan ? `${formatToman(plan.planPrice)} / ماه` : "۵۰,۰۰۰ تومان / ماه"}
      </span>
    </div>
    {plan && (
      <p className="text-sm text-rose-950">
        با اشتراک فعال، قیمت هر طرح مشمول به جای {formatToman(plan.singlePrice)} فقط{" "}
        <strong>{formatToman(plan.memberPrice)}</strong> محاسبه می‌شود
        {plan.eligibleCount ? ` (${plan.eligibleCount.toLocaleString("fa-IR")} طرح مشمول).` : "."}
      </p>
    )}
    {plan?.expiresAt ? (
      <p className="text-sm font-semibold text-emerald-800">
        اشتراک فعال تا {new Date(plan.expiresAt).toLocaleDateString("fa-IR")}. تمدید، ۳۰ روز به اعتبار باقی‌مانده اضافه می‌کند.
      </p>
    ) : account && plan ? (
      <p className="text-sm text-rose-900">حساب ایمیل تایید شد — برای فعال‌سازی اشتراک، نام و موبایل را وارد کنید و روی دکمه پرداخت بزنید.</p>
    ) : (
      <p className="text-xs text-rose-900/90">
        مراحل خرید اشتراک: <strong>۱)</strong> تایید ایمیل برای اتصال اشتراک به حساب شما · <strong>۲)</strong> پرداخت آنی با درگاه بیت‌پی.
      </p>
    )}
    {plan && !plan.eligibleCount && (
      <p className="text-sm text-amber-800">خرید عضویت تا اضافه شدن طرح‌های مشمول بسته است.</p>
    )}
    {account && <p className="text-sm"><bdi>{account}</bdi> <button type="button" onClick={() => { setSent(false); setNotice(""); void client.auth.signOut(); }} className="underline ms-2 cursor-pointer">خروج از حساب عضویت</button></p>}
    <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
      {!account ? <>
        <label className="grid gap-1 text-sm">ایمیل شما <input required disabled={busy} dir="ltr" type="email" placeholder="name@example.com" value={email} onChange={e => setEmail(e.target.value)} className="rounded-lg border border-rose-200 bg-white p-2 min-w-[220px]" /></label>
        {sent && <button type="button" onClick={() => { setSent(false); setNotice(""); }} className="underline p-2 text-sm cursor-pointer">تغییر ایمیل</button>}
      </> : <>
        <label className="grid gap-1 text-sm">نام <input required maxLength={120} value={name} onChange={e => setName(e.target.value)} className="rounded-lg border border-rose-200 bg-white p-2" /></label>
        <label className="grid gap-1 text-sm">موبایل <input required placeholder="09123456789" type="tel" inputMode="numeric" autoComplete="tel" pattern="09[0-9]{9}" title="شماره موبایل ۱۱ رقمی با شروع 09" dir="ltr" value={phone} onChange={e => setPhone(sanitizeMobile(e.target.value))} className="rounded-lg border border-rose-200 bg-white p-2" /></label>
      </>}
      <button disabled={busy || (Boolean(account) && !plan?.eligibleCount)} className="rounded-xl bg-rose-700 hover:bg-rose-800 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60 cursor-pointer">
        {busy ? "در حال انجام…" : account ? (plan?.expiresAt ? "تمدید ۳۰روزه با بیت‌پی" : "پرداخت و خرید اشتراک ۳۰روزه (بیت‌پی)") : sent ? "ارسال مجدد لینک تایید" : "مرحله ۱: تایید ایمیل و ادامه خرید اشتراک"}
      </button>
    </form>
    {notice && <p role="status" className="text-sm font-medium text-rose-950">{notice}</p>}
  </section>;
}

"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { createServerCheckout, getSupabaseConfig, requestBitpayPayment, saveCheckoutToken } from "@/lib/db";
import { getCustomerClient, membershipEnabled } from "@/lib/customerAuth";
import { useMembership, membershipDiscountPercent } from "@/lib/membership";
import { formatToman, useStore } from "@/lib/store";
import { normalizeDigits } from "@/lib/smsParser";
import type { StoreOrder } from "@/types";

function sanitizeMobile(value: string): string {
  let digits = normalizeDigits(value).replace(/\D/g, "");
  if (digits.startsWith("0098")) digits = "0" + digits.slice(4);
  else if (digits.startsWith("98") && digits.length >= 12) digits = "0" + digits.slice(2);
  return digits.slice(0, 11);
}

function formatRemaining(expiresAt: string, nowMs: number, planDays = 30) {
  const diffMs = Math.max(0, Date.parse(expiresAt) - nowMs);
  const totalHours = Math.floor(diffMs / 3_600_000);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const totalMs = Math.max(1, planDays) * 86_400_000;
  const percent = Math.min(100, Math.max(4, Math.round((diffMs / totalMs) * 100)));
  const label =
    days > 0
      ? `${days.toLocaleString("fa-IR")} روز${hours > 0 ? ` و ${hours.toLocaleString("fa-IR")} ساعت` : ""}`
      : `${Math.max(1, hours).toLocaleString("fa-IR")} ساعت`;
  return { diffMs, days, hours, percent, label };
}

export default function CustomerMembership({ paidOrders }: { paidOrders?: StoreOrder[] }) {
  const { paymentSettings, rememberCheckoutOrder, currentUser, orders } = useStore();
  const cfg = getSupabaseConfig(paymentSettings);
  const client = membershipEnabled && cfg ? getCustomerClient(cfg) : null;
  const [email, setEmail] = useState("");
  const plan = useMembership(paymentSettings);
  const account = plan?.email;
  const [sent, setSent] = useState(false);

  const profilePhone = sanitizeMobile(currentUser?.phone || "");
  const profileName = (currentUser?.name || "").trim();
  const hasCompleteProfile = Boolean(profileName && /^09\d{9}$/.test(profilePhone));

  const [name, setName] = useState(profileName);
  const [phone, setPhone] = useState(profilePhone);
  const [editingBuyer, setEditingBuyer] = useState(false);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (profileName && !name) setName(profileName);
    if (profilePhone && !phone) setPhone(profilePhone);
  }, [profileName, profilePhone, name, phone]);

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

  const effectiveOrders = paidOrders ?? orders.filter((o) => o.status === "paid");
  const discountPercent = membershipDiscountPercent(plan);

  const savingsStats = useMemo(() => {
    if (!plan || discountPercent <= 0) return { discountedItems: 0, totalSaved: 0 };
    let discountedItems = 0;
    let totalSaved = 0;
    for (const order of effectiveOrders) {
      for (const item of order.items) {
        if (item.listPrice && item.listPrice > item.price && item.price > 0) {
          discountedItems += 1;
          totalSaved += item.listPrice - item.price;
        }
      }
    }
    return { discountedItems, totalSaved };
  }, [effectiveOrders, plan, discountPercent]);

  if (!client || !cfg) return null;

  const planDays = plan?.planDays && plan.planDays > 0 ? plan.planDays : 30;
  const planDaysFa = planDays.toLocaleString("fa-IR");
  const isActive = Boolean(plan?.expiresAt && Date.parse(plan.expiresAt) > nowMs);
  const remaining = isActive && plan?.expiresAt ? formatRemaining(plan.expiresAt, nowMs, planDays) : null;
  const isExpiringSoon = Boolean(remaining && remaining.days <= 5);

  const effectiveName = (hasCompleteProfile && !editingBuyer ? profileName : name).trim();
  const effectivePhone = sanitizeMobile(hasCompleteProfile && !editingBuyer ? profilePhone : phone);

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
        setNotice("لینک تایید به ایمیل شما ارسال شد. روی لینک داخل ایمیل (صندوق اصلی یا Spam) بزنید تا اشتراک به حسابتان وصل شود.");
        return;
      }
      if (!effectiveName) {
        throw new Error("نام و نام خانوادگی را وارد کنید.");
      }
      if (!/^09\d{9}$/.test(effectivePhone)) {
        throw new Error("شماره موبایل معتبر ۱۱ رقمی با شروع 09 وارد کنید.");
      }
      const { data: { session } } = await client.auth.getSession();
      if (!session) throw new Error("دوباره وارد حساب شوید.");
      const order = await createServerCheckout(cfg, {
        items: [],
        coupon: "",
        customerName: effectiveName,
        customerPhone: effectivePhone,
        paymentMethod: "bitpay",
        trackingCode: "",
        cardLast4: "",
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

  if (plan?.eligibleCount === 0) return (
    <section id="membership" className="scroll-mt-24 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm leading-7 text-emerald-950">
      <h2 className="font-black">وضعیت اشتراک ویژه</h2>
      <p>در حال حاضر طرح مشمول تخفیف اشتراک در کاتالوگ ثبت نشده است؛ برای دانلود طرح‌های رایگان با ایمیل وارد حساب کاربری شوید.</p>
      {isActive && plan.expiresAt && <p>اعتبار اشتراک فعلی شما تا {new Date(plan.expiresAt).toLocaleDateString("fa-IR")} است.</p>}
      <Link className="mt-2 inline-block font-bold underline" href="/free/">مشاهدهٔ طرح‌های رایگان</Link>
    </section>
  );
  return (
    <section
      id="membership"
      className={`scroll-mt-24 rounded-2xl border p-5 space-y-4 ${
        isActive
          ? "border-emerald-200 bg-gradient-to-br from-emerald-50/80 via-white to-emerald-50/40"
          : "border-rose-200 bg-rose-50/80"
      }`}
      aria-label={`مدیریت و خرید اشتراک ${planDaysFa}روزه`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-extrabold text-[#111827]">
            {isActive ? `مدیریت اشتراک ویژه ${planDaysFa}روزه` : `خرید اشتراک ویژه ${planDaysFa}روزه`}
          </h2>
          {isActive ? (
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                isExpiringSoon ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"
              }`}
            >
              {isExpiringSoon ? "رو به اتمام" : "فعال"}
            </span>
          ) : (
            <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-800">
              غیرفعال
            </span>
          )}
        </div>
        <span className="rounded-full bg-rose-700 px-3 py-1 text-xs font-bold text-white">
          {plan ? `${formatToman(plan.planPrice)} / ${planDaysFa} روز` : "۱٬۰۰۰٬۰۰۰ تومان / ۳۰ روز"}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-black/10 bg-white p-3.5">
          <p className="text-[11px] font-semibold text-[#62666d]">تخفیف هر خرید</p>
          <p className="mt-1 text-base font-black text-rose-700">
            {discountPercent.toLocaleString("fa-IR")}٪ تخفیف روی هر طرح
          </p>
          <p className="mt-1 text-xs text-[#62666d]">
            {plan
              ? `قیمت هر طرح برای اعضای فعال ${discountPercent.toLocaleString("fa-IR")}٪ کمتر محاسبه می‌شود (${plan.eligibleCount.toLocaleString("fa-IR")} طرح مشمول)`
              : "قیمت اعضا روی همهٔ طرح‌های غیررایگان اعمال می‌شود"}
          </p>
        </div>

        <div className="rounded-xl border border-black/10 bg-white p-3.5">
          <p className="text-[11px] font-semibold text-[#62666d]">مانده اشتراک</p>
          {isActive && remaining && plan?.expiresAt ? (
            <>
              <p className="mt-1 text-base font-black text-emerald-700">{remaining.label}</p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-emerald-100">
                <div
                  className={`h-full rounded-full ${isExpiringSoon ? "bg-amber-500" : "bg-emerald-600"}`}
                  style={{ width: `${remaining.percent}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-[#62666d]">
                انقضا: {new Date(plan.expiresAt).toLocaleDateString("fa-IR")}
              </p>
            </>
          ) : (
            <>
              <p className="mt-1 text-base font-black text-[#111827]">۰ روز (غیرفعال)</p>
              <p className="mt-1 text-xs text-[#62666d]">
                بلافاصله پس از پرداخت، {planDaysFa} روز کامل فعال می‌شود.
              </p>
            </>
          )}
        </div>

        <div className="rounded-xl border border-black/10 bg-white p-3.5">
          <p className="text-[11px] font-semibold text-[#62666d]">
            {savingsStats.discountedItems > 0 ? "صرفه‌جویی شما تا الان" : "بازگشت هزینه اشتراک"}
          </p>
          {savingsStats.discountedItems > 0 ? (
            <>
              <p className="mt-1 text-base font-black text-emerald-700">
                {formatToman(savingsStats.totalSaved)}
              </p>
              <p className="mt-1 text-xs text-[#62666d]">
                از {savingsStats.discountedItems.toLocaleString("fa-IR")} طرح خریداری‌شده با تخفیف اشتراک
              </p>
            </>
          ) : (
            <>
              <p className="mt-1 text-base font-black text-[#111827]">با اولین خرید جبران می‌شود</p>
              <p className="mt-1 text-xs text-[#62666d]">
                هر خرید با اشتراک {discountPercent.toLocaleString("fa-IR")}٪ ارزان‌تر می‌شود؛ با چند خرید، هزینهٔ اشتراک جبران می‌شود.
              </p>
            </>
          )}
        </div>
      </div>

      {!account && (
        <p className="text-xs text-rose-900/90">
          {hasCompleteProfile
            ? `سلام ${profileName}! برای اتصال اشتراک به حساب شما، فقط یک‌بار ایمیلتان را تایید کنید (نیازی به ورود دوباره نام و موبایل نیست).`
            : "مراحل خرید اشتراک: ۱) تایید ایمیل (فقط یک‌بار برای اتصال اشتراک به حساب) · ۲) پرداخت آنی با درگاه بیت‌پی."}
        </p>
      )}


      {account && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/80 px-3.5 py-2 text-xs border border-black/10">
          <div className="flex flex-wrap items-center gap-2 text-[#111827]">
            <span>حساب اشتراک: <strong dir="ltr">{account}</strong></span>
            {hasCompleteProfile && !editingBuyer && (
              <span className="text-[#62666d]">
                · خریدار: <strong>{profileName}</strong> (<span dir="ltr">{profilePhone}</span>)
                <button
                  type="button"
                  onClick={() => setEditingBuyer(true)}
                  className="ms-2 underline text-rose-700 cursor-pointer"
                >
                  ویرایش
                </button>
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setSent(false);
              setNotice("");
              void client.auth.signOut();
            }}
            className="underline text-[#62666d] hover:text-rose-700 cursor-pointer"
          >
            تغییر ایمیل اشتراک
          </button>
        </div>
      )}

      <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
        {!account ? (
          <>
            <label className="grid gap-1 text-sm">
              ایمیل شما (فقط یک‌بار برای اتصال اشتراک)
              <input
                required
                disabled={busy}
                dir="ltr"
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-lg border border-rose-200 bg-white p-2 min-w-[240px]"
              />
            </label>
            {sent && (
              <button
                type="button"
                onClick={() => {
                  setSent(false);
                  setNotice("");
                }}
                className="underline p-2 text-sm cursor-pointer"
              >
                تغییر ایمیل
              </button>
            )}
          </>
        ) : (!hasCompleteProfile || editingBuyer) ? (
          <>
            <label className="grid gap-1 text-sm">
              نام
              <input
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-lg border border-rose-200 bg-white p-2"
              />
            </label>
            <label className="grid gap-1 text-sm">
              موبایل
              <input
                required
                placeholder="09123456789"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                pattern="09[0-9]{9}"
                title="شماره موبایل ۱۱ رقمی با شروع 09"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(sanitizeMobile(e.target.value))}
                className="rounded-lg border border-rose-200 bg-white p-2"
              />
            </label>
          </>
        ) : null}

        <button
          disabled={busy || (Boolean(account) && !plan?.eligibleCount)}
          className="rounded-xl bg-rose-700 hover:bg-rose-800 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60 cursor-pointer"
        >
          {busy
            ? "در حال اتصال به درگاه…"
            : account
              ? isActive
                ? `تمدید ${planDaysFa}روزه با بیت‌پی (اضافه به اعتبار فعلی)`
                : `پرداخت و فعال‌سازی آنی ${planDaysFa}روزه (بیت‌پی)`
              : sent
                ? "ارسال مجدد لینک تایید"
                : "تایید ایمیل و ادامه"}
        </button>

        {isActive && (
          <Link
            href="/"
            className="rounded-xl border border-emerald-300 bg-white px-4 py-2.5 text-sm font-bold text-emerald-800 hover:bg-emerald-50"
          >
            مشاهده طرح‌های مشمول اشتراک
          </Link>
        )}
      </form>

      {notice && <p role="status" className="text-sm font-medium text-rose-950">{notice}</p>}
    </section>
  );
}

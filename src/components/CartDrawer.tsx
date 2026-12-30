"use client";

import React, { useEffect, useState } from "react";
import { getCustomerClient, membershipEnabled } from "@/lib/customerAuth";
import { useMembership, memberPrice } from "@/lib/membership";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useStore, formatToman } from "@/lib/store";
import {
  createServerCheckout,
  getSupabaseConfig,
  requestBitpayPayment,
  saveCheckoutToken,
  serverCheckoutEnabled,
  upsertOrderToSupabase,
} from "@/lib/db";
import { normalizeDigits } from "@/lib/smsParser";
import { PaymentMethodType } from "@/types";
import {
  X,
  Trash2,
  ShoppingCart,
  CreditCard,
  Clock,
  Tag,
  Copy,
  Check,
  Wallet,
} from "lucide-react";

export default function CartDrawer() {
  const router = useRouter();
  const {
    cart,
    coupons,
    paymentSettings,
    currentUser,
    isCartOpen,
    setIsCartOpen,
    removeFromCart,
    updateLicense,
    checkoutCardToCard,
    rememberCheckoutOrder,
    clearCart,
  } = useStore();

  const plan = useMembership(paymentSettings);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>(membershipEnabled && paymentSettings.bitpayEnabled ? "bitpay" : "card_to_card");
  const [trackingCode, setTrackingCode] = useState("");
  const [cardLast4, setCardLast4] = useState("");
  const [coupon, setCoupon] = useState("");
  const [appliedPercent, setAppliedPercent] = useState(0);
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [couponError, setCouponError] = useState("");
  const [formError, setFormError] = useState("");
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [copiedCard, setCopiedCard] = useState(false);
  const [completedOrderId, setCompletedOrderId] = useState<string | null>(null);
  const [completionType, setCompletionType] = useState<PaymentMethodType | null>(null);
  const [paymentFailure, setPaymentFailure] = useState("");

  const sanitizeMobile = (value: string) => {
    let digits = normalizeDigits(value).replace(/\D/g, "");
    if (digits.startsWith("0098")) digits = "0" + digits.slice(4);
    else if (digits.startsWith("98") && digits.length >= 12) digits = "0" + digits.slice(2);
    return digits.slice(0, 11);
  };

  useEffect(() => {
    if (currentUser) {
      setCustomerName((prev) => prev || currentUser.name);
      setCustomerPhone((prev) => prev || sanitizeMobile(currentUser.phone));
    }
  }, [currentUser]);

  useEffect(() => {
    if (!isCartOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCompletedOrderId(null);
        setCompletionType(null);
        setPaymentFailure("");
        setIsCartOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isCartOpen, setIsCartOpen]);

  if (!isCartOpen) return null;

  const subtotal = cart.reduce((sum, item) => {
    const mult = item.license === "commercial" ? 1.8 : 1;
    return sum + Math.round((memberPrice(item.product, plan)) * mult);
  }, 0);

  const total =
    appliedPercent > 0
      ? Math.round(subtotal * (1 - appliedPercent / 100))
      : subtotal;

  const applyCoupon = () => {
    const clean = coupon.trim().toUpperCase();
    const found = coupons.find((c) => c.code === clean && c.active);
    if (found) {
      setAppliedPercent(found.percent);
      setAppliedCoupon(found.code);
      setCouponError("");
    } else {
      setAppliedPercent(0);
      setAppliedCoupon("");
      setCouponError("کد تخفیف معتبر یا فعال نیست.");
    }
  };

  const copyCardNumber = () => {
    navigator.clipboard.writeText(paymentSettings.cardNumber.replace(/[^\d]/g, ""));
    setCopiedCard(true);
    setTimeout(() => setCopiedCard(false), 2000);
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0 || isRedirecting) return;
    const normalizedPhone = sanitizeMobile(customerPhone);
    const normalizedTracking = normalizeDigits(trackingCode).trim();
    const normalizedCardLast4 = normalizeDigits(cardLast4).trim();
    if (!customerName.trim() || !normalizedPhone) {
      setFormError("لطفاً نام و شماره موبایل خود را وارد کنید.");
      return;
    }
    if (!/^09\d{9}$/.test(normalizedPhone)) {
      setFormError("شماره موبایل معتبر ۱۱ رقمی با شروع 09 وارد کنید.");
      return;
    }
    if (
      paymentMethod === "card_to_card" &&
      (normalizedTracking.length < 4 || normalizedCardLast4.length < 4)
    ) {
      setFormError("کد پیگیری و ۴ رقم آخر کارت مبدا را دقیق وارد کنید.");
      return;
    }
    setFormError("");
    if (serverCheckoutEnabled) {
      const cfg = getSupabaseConfig(paymentSettings);
      if (!cfg || (paymentMethod !== "bitpay" && paymentMethod !== "card_to_card")) {
        setFormError("روش پرداخت یا اتصال فروشگاه آماده نیست.");
        return;
      }
      setIsRedirecting(true);
      try {
        const session = membershipEnabled
          ? (await getCustomerClient(cfg).auth.getSession()).data.session : null;
        const result = await createServerCheckout(cfg, {
          customerAccessToken: session?.access_token,
          items: cart.map(({ product, license }) => ({ productId: product.id, license })),
          coupon: appliedCoupon,
          customerName: customerName.trim(),
          customerPhone: normalizedPhone,
          paymentMethod,
          trackingCode: normalizedTracking,
          cardLast4: normalizedCardLast4,
        });
        if (!result.ok || !result.data?.order || !result.data.accessToken) {
          setFormError(result.error || "ثبت سفارش ناموفق بود. دوباره تلاش کن.");
          return;
        }
        const order = result.data.order;
        saveCheckoutToken(order.id, result.data.accessToken);
        rememberCheckoutOrder(order);
        if (paymentMethod === "bitpay") {
          if (order.total !== total && !window.confirm(
            `مبلغ قطعی سفارش ${formatToman(order.total)} است. به درگاه بیت‌پی برویم؟`
          )) {
            setCompletedOrderId(order.id);
            setCompletionType(paymentMethod);
            setPaymentFailure("سفارش ثبت شد و پرداخت انجام نشد.");
            return;
          }
          const callbackUrl = `${window.location.origin}/panel?gateway=bitpay&orderId=${encodeURIComponent(order.id)}`;
          const payment = await requestBitpayPayment(cfg, { orderId: order.id, callbackUrl });
          if (!payment.ok || !payment.paymentUrl) {
            setCompletedOrderId(order.id);
            setCompletionType(paymentMethod);
            setPaymentFailure(payment.error || "اتصال به درگاه برقرار نشد.");
            return;
          }
          window.location.assign(payment.paymentUrl);
          return;
        }
        clearCart();
        setAppliedCoupon("");
        setAppliedPercent(0);
        setCoupon("");
        setTrackingCode("");
        setCardLast4("");
        setCompletedOrderId(order.id);
        setCompletionType(paymentMethod);
        setPaymentFailure("");
      } catch {
        setFormError("ثبت یا ذخیرهٔ سفارش در مرورگر ناموفق بود. تنظیمات مرورگر را بررسی کن.");
      } finally {
        setIsRedirecting(false);
      }
      return;
    }
    const isOnlinePayment = paymentMethod === "bitpay";
    const order = checkoutCardToCard({
      customerName,
      customerPhone: normalizedPhone,
      paymentMethod,
      trackingCode:
        paymentMethod === "card_to_card"
          ? normalizedTracking
          : `${paymentMethod.toUpperCase()}-${Date.now().toString().slice(-5)}`,
      cardLast4:
        paymentMethod === "card_to_card"
          ? normalizedCardLast4
          : paymentMethod === "zarinpal"
            ? "ZPAL"
            : paymentMethod === "bitpay"
              ? "BPAY"
              : "BNPL",
      discountPercent: appliedPercent,
    }, { preserveCart: isOnlinePayment });
    setAppliedPercent(0);
    setCoupon("");
    setTrackingCode("");
    setCardLast4("");

    if (paymentMethod === "bitpay") {
      const cfg = getSupabaseConfig(paymentSettings);
      if (!cfg) {
        setCompletedOrderId(order.id);
        setCompletionType(paymentMethod);
        setPaymentFailure("اتصال Supabase برای پرداخت آنلاین تنظیم نشده است.");
        setFormError(
          "اتصال Supabase برای پرداخت آنلاین تنظیم نشده است؛ سفارش ثبت شد."
        );
        return;
      }
      setIsRedirecting(true);
      const orderSaved = await upsertOrderToSupabase(cfg, order);
      if (!orderSaved) {
        setIsRedirecting(false);
        setCompletedOrderId(order.id);
        setCompletionType(paymentMethod);
        setPaymentFailure("سفارش در سرور ذخیره نشد؛ برای جلوگیری از پرداخت بدون سفارش، به درگاه منتقل نشدیم. اتصال Supabase را بررسی کنید.");
        return;
      }
      const callbackUrl = `${window.location.origin}/panel?gateway=${paymentMethod}&orderId=${encodeURIComponent(order.id)}`;
      const res = await requestBitpayPayment(cfg, { orderId: order.id, callbackUrl });
      setIsRedirecting(false);
      if (res.ok && res.paymentUrl) {
        window.location.href = res.paymentUrl;
        return;
      }
      setCompletedOrderId(order.id);
      setCompletionType(paymentMethod);
      setPaymentFailure(
        `اتصال به درگاه برقرار نشد: ${res.error || "خطای نامشخص"}`
      );
      setFormError(
        `سفارش ثبت شد اما اتصال به درگاه برقرار نشد: ${res.error || "خطای نامشخص"}`
      );
      return;
    }

    setCompletedOrderId(order.id);
    setCompletionType("card_to_card");
    setPaymentFailure("");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
      onClick={() => {
        setCompletedOrderId(null);
        setCompletionType(null);
        setPaymentFailure("");
        setIsCartOpen(false);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="سبد خرید و پرداخت کارت‌به‌کارت"
        className="relative flex h-full w-full max-w-md flex-col bg-white text-[#0c0c0c] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#e0e0e2] px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-[#ef394e]" />
            <h2 className="text-base font-extrabold">سبد خرید و پرداخت کارت‌به‌کارت</h2>
          </div>
          <button
            type="button"
            aria-label="بستن"
            onClick={() => {
              setCompletedOrderId(null);
              setCompletionType(null);
              setPaymentFailure("");
              setIsCartOpen(false);
            }}
            className="rounded-lg p-1.5 text-[#62666d] hover:bg-[#f5f5f7] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#f5f5f7]">
          {completedOrderId ? (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 text-center space-y-4">
              <Clock className="mx-auto h-12 w-12 text-amber-600" />
              <div className="space-y-1">
                <h3 className="text-lg font-extrabold text-[#0c0c0c]">
                  {completionType === "card_to_card"
                    ? "فیش کارت‌به‌کارت ثبت شد!"
                    : "اتصال به درگاه برقرار نشد"}
                </h3>
                <p className="text-xs text-[#62666d]">
                  کد سفارش:{" "}
                  <span className="font-[family-name:var(--font-mono)] font-bold text-[#ef394e]">
                    {completedOrderId}
                  </span>
                </p>
              </div>
              <p className="text-sm text-[#424750] leading-7">
                {completionType === "card_to_card" ? (
                  <>سفارش شما در وضعیت <strong>در انتظار تایید مدیر</strong> است. بلافاصله پس از تایید واریز، دکمه دانلود فایل‌ها در پنل کاربری باز می‌شود.</>
                ) : (
                  <>سفارش ثبت شد، اما پرداخت آنلاین شروع نشد. لطفاً تنظیمات اتصال درگاه را بررسی کنید.</>
                )}
              </p>
              {paymentFailure && (
                <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold leading-6 text-rose-700">
                  {paymentFailure}
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  setCompletedOrderId(null);
                  setCompletionType(null);
                  setPaymentFailure("");
                  setIsCartOpen(false);
                  router.push("/panel");
                }}
                className="w-full rounded-xl bg-[#ef394e] px-4 py-3 text-sm font-bold text-white hover:bg-[#d91e36] transition cursor-pointer"
              >
                {completionType === "card_to_card"
                  ? "پیگیری وضعیت و دانلود در پنل مشتری"
                  : "مشاهده سفارش در پنل مشتری"}
              </button>
            </div>
          ) : cart.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <ShoppingCart className="mx-auto h-12 w-12 text-[#c0c2c5]" />
              <p className="text-sm font-bold text-[#424750]">سبد خرید شما خالی است.</p>
              <p className="text-xs text-[#81858b]">
                از کاتالوگ طرح‌ها، فایل مورد نظر خود را اضافه کنید.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {cart.map((item) => {
                  const itemPrice = Math.round(
                    (memberPrice(item.product, plan)) * (item.license === "commercial" ? 1.8 : 1)
                  );
                  return (
                    <div
                      key={item.product.id}
                      className="rounded-2xl border border-[#e0e0e2] bg-white p-3.5 space-y-2.5 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h4 className="text-sm font-bold text-[#0c0c0c]">
                            {item.product.title}
                          </h4>
                          <p className="text-xs text-[#81858b] mt-0.5">
                            {item.product.formats.join(" • ")}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.product.id)}
                          className="rounded-lg p-1.5 text-[#81858b] hover:bg-rose-50 hover:text-[#ef394e] transition"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => updateLicense(item.product.id, "personal")}
                          className={`rounded-lg border px-2.5 py-1.5 font-semibold transition cursor-pointer ${
                            item.license === "personal"
                              ? "border-[#ef394e] bg-[#ef394e]/5 text-[#ef394e]"
                              : "border-[#e0e0e2] text-[#62666d]"
                          }`}
                        >
                          لایسنس شخصی / تک‌کارگاه
                        </button>
                        <button
                          type="button"
                          onClick={() => updateLicense(item.product.id, "commercial")}
                          className={`rounded-lg border px-2.5 py-1.5 font-semibold transition cursor-pointer ${
                            item.license === "commercial"
                              ? "border-[#ef394e] bg-[#ef394e]/5 text-[#ef394e]"
                              : "border-[#e0e0e2] text-[#62666d]"
                          }`}
                        >
                          لایسنس تجاری و تولید انبوه (۱.۸×)
                        </button>
                      </div>

                      <div className="flex items-center justify-between pt-1 text-sm">
                        <span className="text-[#62666d]">مبلغ:</span>
                        <span className="font-black text-[#0c0c0c] tabular-nums">
                          {formatToman(itemPrice)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {membershipEnabled && plan && plan.eligibleCount > 0 && cart.some(item => item.product.pricingTier !== "manual") && (!plan.expiresAt || Date.parse(plan.expiresAt) <= Date.now()) && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-950 flex items-center justify-between gap-2">
                  <span>با اشتراک ۳۰روزه، هر طرح مشمول را ۵۰٪ ارزان‌تر بخرید.</span>
                  <Link
                    href="/panel/#membership"
                    onClick={() => setIsCartOpen(false)}
                    className="shrink-0 rounded-lg bg-rose-700 px-2.5 py-1 font-bold text-white hover:bg-rose-800"
                  >
                    خرید اشتراک
                  </Link>
                </div>
              )}

              {/* Payment Method Switcher */}
              <div className="rounded-2xl border border-[#e0e0e2] bg-white p-3.5 space-y-2.5 text-xs">
                <p className="font-bold text-[#0c0c0c] flex items-center gap-1.5">
                  <Wallet className="h-4 w-4 text-[#ef394e]" />
                  انتخاب روش پرداخت:
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {paymentSettings.bitpayEnabled && (
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("bitpay")}
                      className={`rounded-xl border px-2 py-2 font-bold transition cursor-pointer ${
                        paymentMethod === "bitpay"
                          ? "border-sky-500 bg-sky-50 text-sky-800"
                          : "border-[#e0e0e2] text-[#62666d]"
                      }`}
                    >
                      بیت‌پی (آنلاین)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("card_to_card")}
                    className={`rounded-xl border px-2 py-2 font-bold transition cursor-pointer ${
                      paymentMethod === "card_to_card"
                        ? "border-[#ef394e] bg-[#ef394e]/10 text-[#ef394e]"
                        : "border-[#e0e0e2] text-[#62666d]"
                    }`}
                  >
                    کارت‌به‌کارت
                  </button>
                  {paymentSettings.snappPayEnabled && (
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("snapp_pay")}
                      className={`rounded-xl border px-2 py-2 font-bold transition cursor-pointer ${
                        paymentMethod === "snapp_pay"
                          ? "border-blue-600 bg-blue-50 text-blue-700"
                          : "border-[#e0e0e2] text-[#62666d]"
                      }`}
                    >
                      اسنپ‌پی (۴ قسط)
                    </button>
                  )}
                  {paymentSettings.digipayEnabled && (
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("digipay")}
                      className={`rounded-xl border px-2 py-2 font-bold transition cursor-pointer ${
                        paymentMethod === "digipay"
                          ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                          : "border-[#e0e0e2] text-[#62666d]"
                      }`}
                    >
                      دیجی‌پی اعتباری
                    </button>
                  )}
                </div>
              </div>

              {paymentMethod === "card_to_card" ? (
                <div className="rounded-2xl border border-[#e0e0e2] bg-white p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#0c0c0c] flex items-center gap-1.5">
                      <CreditCard className="h-4 w-4 text-[#ef394e]" />
                      اطلاعات واریز کارت‌به‌کارت
                    </span>
                    <span className="text-[#62666d]">{paymentSettings.bankName}</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-[#f5f5f7] px-3 py-2.5 border border-[#e0e0e2]">
                    <span dir="ltr" className="font-[family-name:var(--font-mono)] text-sm font-black text-[#0c0c0c] tracking-wider">
                      {paymentSettings.cardNumber}
                    </span>
                    <button
                      type="button"
                      onClick={copyCardNumber}
                      className="inline-flex items-center gap-1 rounded-lg bg-white border border-[#e0e0e2] px-2.5 py-1 text-[11px] font-bold text-[#ef394e] cursor-pointer"
                    >
                      {copiedCard ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedCard ? "کپی شد" : "کپی"}
                    </button>
                  </div>
                  <p className="text-[#424750]">
                    به نام: <strong className="text-[#0c0c0c]">{paymentSettings.cardHolder}</strong>
                  </p>
                </div>
              ) : paymentMethod === "zarinpal" || paymentMethod === "bitpay" ? (
                <div className="rounded-2xl border border-amber-300 bg-amber-50/80 p-4 space-y-2 text-xs text-amber-950">
                  <p className="font-bold">
                    {paymentMethod === "bitpay"
                      ? "پرداخت آنلاین امن با درگاه بیت‌پی (شاپرک)"
                      : "پرداخت آنلاین امن با زرین‌پال (شاپرک)"}
                  </p>
                  <p className="text-[11px] text-amber-900/80 leading-6">
                    پس از کلیک روی دکمه پرداخت، به صفحه امن درگاه منتقل می‌شوید و بلافاصله پس از پرداخت موفق، لینک دانلود فایل‌ها در پنل کاربری به صورت خودکار فعال می‌شود.
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 space-y-2 text-xs text-blue-950">
                  <p className="font-bold">
                    {paymentMethod === "snapp_pay"
                      ? "پرداخت اقساطی اسنپ‌پی (۴ قسط بدون کارمزد)"
                      : "پرداخت اعتباری و اقساطی دیجی‌پی"}
                  </p>
                  <p>
                    هر قسط حدود:{" "}
                    <strong className="text-blue-700 tabular-nums">
                      {formatToman(Math.round(total / 4))}
                    </strong>
                  </p>
                  <p className="text-[11px] text-blue-800/80 leading-5">
                    {(paymentMethod === "snapp_pay"
                      ? paymentSettings.snappPayMerchantId
                      : paymentSettings.digipayMerchantId)
                      ? "درگاه اعتباری متصل است؛ پس از ثبت سفارش به درگاه هدایت می‌شوید."
                      : "سفارش اعتباری شما ثبت می‌شود تا پس از اتصال کد پذیرنده (Merchant ID) در پنل مدیریت یا هماهنگی پرداخت شود."}
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {cart.length > 0 && !completedOrderId && (
          <form
            onSubmit={handleCheckout}
            className="border-t border-[#e0e0e2] bg-white p-5 space-y-2.5"
          >
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="نام / نام کارگاه *"
                className="w-full rounded-xl border border-[#e0e0e2] bg-[#f5f5f7] px-3 py-2 text-xs text-[#0c0c0c] focus:bg-white focus:border-[#ef394e] focus:outline-none"
              />
              <input
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                dir="ltr"
                required
                pattern="09[0-9]{9}"
                title="شماره موبایل ۱۱ رقمی با شروع 09"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(sanitizeMobile(e.target.value))}
                placeholder="شماره موبایل *"
                className="w-full rounded-xl border border-[#e0e0e2] bg-[#f5f5f7] px-3 py-2 text-xs text-[#0c0c0c] text-left placeholder:text-right focus:bg-white focus:border-[#ef394e] focus:outline-none"
              />
            </div>

            {paymentMethod === "card_to_card" && (
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={trackingCode}
                  onChange={(e) => setTrackingCode(e.target.value)}
                  placeholder="شماره پیگیری / ارجاع *"
                  className="w-full rounded-xl border border-[#e0e0e2] bg-[#f5f5f7] px-3 py-2 text-xs text-[#0c0c0c] focus:bg-white focus:border-[#ef394e] focus:outline-none"
                />
                <input
                  type="text"
                  required
                  maxLength={4}
                  value={cardLast4}
                  onChange={(e) => setCardLast4(e.target.value)}
                  placeholder="۴ رقم آخر کارت شما *"
                  className="w-full rounded-xl border border-[#e0e0e2] bg-[#f5f5f7] px-3 py-2 text-xs text-[#0c0c0c] focus:bg-white focus:border-[#ef394e] focus:outline-none"
                />
              </div>
            )}

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="absolute right-3 top-2.5 h-3.5 w-3.5 text-[#81858b]" />
                <input
                  type="text"
                  value={coupon}
                  onChange={(e) => setCoupon(e.target.value)}
                  placeholder="کد تخفیف (مثلاً TARH10)"
                  className="w-full rounded-xl border border-[#e0e0e2] bg-[#f5f5f7] pr-8 pl-3 py-2 text-xs text-[#0c0c0c] focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={applyCoupon}
                className="rounded-xl border border-[#e0e0e2] bg-[#f5f5f7] px-3.5 text-xs font-bold text-[#0c0c0c] hover:bg-[#e0e0e2] transition cursor-pointer"
              >
                اعمال
              </button>
            </div>

            {appliedPercent > 0 && (
              <p className="text-xs font-semibold text-emerald-600">
                تخفیف {appliedPercent.toLocaleString("fa-IR")}٪ با موفقیت اعمال شد!
              </p>
            )}
            {couponError && <p className="text-xs text-[#ef394e]">{couponError}</p>}
            {formError && <p className="text-xs text-[#ef394e]">{formError}</p>}

            <div className="flex items-center justify-between pt-1 text-base font-black">
              <span className="text-[#424750]">مبلغ قابل واریز:</span>
              <span className="text-[#ef394e] tabular-nums">{formatToman(total)}</span>
            </div>

            <button
              type="submit"
              disabled={isRedirecting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#ef394e] py-3 text-sm font-bold text-white hover:bg-[#d91e36] disabled:opacity-60 transition cursor-pointer"
            >
              <CreditCard className="h-4 w-4" />
              {isRedirecting
                ? "در حال انتقال به درگاه پرداخت..."
                : paymentMethod === "zarinpal"
                  ? "پرداخت آنلاین با زرین‌پال"
                  : paymentMethod === "bitpay"
                    ? "پرداخت آنلاین با بیت‌پی"
                    : "ثبت فیش و ارسال برای تایید مدیر"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore, formatToman } from "@/lib/store";
import {
  X,
  Trash2,
  ShoppingBag,
  CreditCard,
  Clock,
  Tag,
  Copy,
  Check,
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
  } = useStore();

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [trackingCode, setTrackingCode] = useState("");
  const [cardLast4, setCardLast4] = useState("");
  const [receiptNote, setReceiptNote] = useState("");
  const [coupon, setCoupon] = useState("");
  const [appliedPercent, setAppliedPercent] = useState(0);
  const [couponError, setCouponError] = useState("");
  const [formError, setFormError] = useState("");
  const [copiedCard, setCopiedCard] = useState(false);
  const [completedOrderId, setCompletedOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser) {
      setCustomerName((prev) => prev || currentUser.name);
      setCustomerPhone((prev) => prev || currentUser.phone);
    }
  }, [currentUser]);

  useEffect(() => {
    if (!isCartOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCompletedOrderId(null);
        setIsCartOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isCartOpen, setIsCartOpen]);

  if (!isCartOpen) return null;

  const subtotal = cart.reduce((sum, item) => {
    const mult = item.license === "commercial" ? 1.8 : 1;
    return sum + Math.round(item.product.price * mult);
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
      setCouponError("");
    } else {
      setAppliedPercent(0);
      setCouponError("کد تخفیف معتبر یا فعال نیست.");
    }
  };

  const copyCardNumber = () => {
    navigator.clipboard.writeText(paymentSettings.cardNumber.replace(/[^\d]/g, ""));
    setCopiedCard(true);
    setTimeout(() => setCopiedCard(false), 2000);
  };

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (!customerName.trim() || !customerPhone.trim()) {
      setFormError("لطفاً نام و شماره موبایل خود را وارد کنید.");
      return;
    }
    if (trackingCode.trim().length < 4 || cardLast4.trim().length < 4) {
      setFormError("کد پیگیری و ۴ رقم آخر کارت مبدا را دقیق وارد کنید.");
      return;
    }
    setFormError("");
    const order = checkoutCardToCard({
      customerName,
      customerPhone,
      trackingCode,
      cardLast4,
      receiptNote,
      discountPercent: appliedPercent,
    });
    setCompletedOrderId(order.id);
    setAppliedPercent(0);
    setCoupon("");
    setTrackingCode("");
    setCardLast4("");
    setReceiptNote("");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
      onClick={() => {
        setCompletedOrderId(null);
        setIsCartOpen(false);
      }}
    >
      <div
        className="relative flex h-full w-full max-w-md flex-col border-r border-white/10 bg-[#090c12] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-amber-400" />
            <h2 className="text-base font-bold text-white">سبد خرید و پرداخت کارت‌به‌کارت</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setCompletedOrderId(null);
              setIsCartOpen(false);
            }}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-white/10 hover:text-white transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {completedOrderId ? (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-6 text-center space-y-4">
              <Clock className="mx-auto h-12 w-12 text-amber-400" />
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-white">
                  فیش کارت‌به‌کارت ثبت شد!
                </h3>
                <p className="text-xs text-gray-300">
                  کد سفارش:{" "}
                  <span className="font-[family-name:var(--font-mono)] text-amber-300">
                    {completedOrderId}
                  </span>
                </p>
              </div>
              <p className="text-sm text-gray-300 leading-7">
                سفارش شما در وضعیت <strong className="text-amber-300">در انتظار تایید مدیر</strong> است. بلافاصله پس از تایید واریز توسط مدیر، دکمه دانلود فایل‌های DXF در پنل مشتری برایتان باز می‌شود.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCompletedOrderId(null);
                  setIsCartOpen(false);
                  router.push("/panel");
                }}
                className="w-full rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-black hover:bg-amber-400 transition cursor-pointer"
              >
                پیگیری وضعیت و دانلود در پنل مشتری
              </button>
            </div>
          ) : cart.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <ShoppingBag className="mx-auto h-12 w-12 text-gray-600" />
              <p className="text-sm text-gray-400">سبد خرید شما فعلاً خالی است.</p>
              <p className="text-xs text-gray-500">
                از کاتالوگ طرح‌ها، فایل مورد نظر خود را انتخاب کنید.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {cart.map((item) => {
                  const itemPrice = Math.round(
                    item.product.price * (item.license === "commercial" ? 1.8 : 1)
                  );
                  return (
                    <div
                      key={item.product.id}
                      className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h4 className="text-sm font-bold text-white">
                            {item.product.title}
                          </h4>
                          <p className="text-xs text-gray-400 mt-0.5">
                            {item.product.formats.join(" • ")}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.product.id)}
                          className="rounded-lg p-1.5 text-gray-400 hover:bg-rose-500/15 hover:text-rose-400 transition"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => updateLicense(item.product.id, "personal")}
                          className={`rounded-lg border px-2.5 py-1.5 transition cursor-pointer ${
                            item.license === "personal"
                              ? "border-amber-500/50 bg-amber-500/15 text-amber-300"
                              : "border-white/10 text-gray-400 hover:text-white"
                          }`}
                        >
                          لایسنس شخصی
                        </button>
                        <button
                          type="button"
                          onClick={() => updateLicense(item.product.id, "commercial")}
                          className={`rounded-lg border px-2.5 py-1.5 transition cursor-pointer ${
                            item.license === "commercial"
                              ? "border-cyan-500/50 bg-cyan-500/15 text-cyan-300"
                              : "border-white/10 text-gray-400 hover:text-white"
                          }`}
                        >
                          تجاری کارگاهی (۱.۸x)
                        </button>
                      </div>

                      <div className="flex items-center justify-between pt-1 text-sm">
                        <span className="text-gray-400">مبلغ:</span>
                        <span className="font-bold text-amber-300 tabular-nums">
                          {formatToman(itemPrice)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Card-to-Card Destination Box */}
              <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/[0.07] p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-cyan-300 flex items-center gap-1.5">
                    <CreditCard className="h-4 w-4" />
                    اطلاعات واریز کارت‌به‌کارت
                  </span>
                  <span className="text-gray-400">{paymentSettings.bankName}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-black/40 px-3 py-2.5 border border-white/10">
                  <span dir="ltr" className="font-[family-name:var(--font-mono)] text-sm font-bold text-white tracking-wider">
                    {paymentSettings.cardNumber}
                  </span>
                  <button
                    type="button"
                    onClick={copyCardNumber}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] text-cyan-300 hover:bg-white/20 cursor-pointer"
                  >
                    {copiedCard ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedCard ? "کپی شد" : "کپی"}
                  </button>
                </div>
                <p className="text-gray-300">
                  به نام: <strong className="text-white">{paymentSettings.cardHolder}</strong>
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer Checkout Form */}
        {cart.length > 0 && !completedOrderId && (
          <form
            onSubmit={handleCheckout}
            className="border-t border-white/10 bg-[#07090e] p-5 space-y-2.5"
          >
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="نام / نام کارگاه *"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-gray-500 focus:border-amber-500/50 focus:outline-none"
              />
              <input
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="شماره موبایل *"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-gray-500 focus:border-amber-500/50 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={trackingCode}
                onChange={(e) => setTrackingCode(e.target.value)}
                placeholder="شماره پیگیری / ارجاع *"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-gray-500 focus:border-cyan-500/50 focus:outline-none"
              />
              <input
                type="text"
                required
                maxLength={4}
                value={cardLast4}
                onChange={(e) => setCardLast4(e.target.value)}
                placeholder="۴ رقم آخر کارت شما *"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-gray-500 focus:border-cyan-500/50 focus:outline-none"
              />
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="absolute right-3 top-2.5 h-3.5 w-3.5 text-gray-500" />
                <input
                  type="text"
                  value={coupon}
                  onChange={(e) => setCoupon(e.target.value)}
                  placeholder="کد تخفیف (مثلاً TARH10)"
                  className="w-full rounded-xl border border-white/10 bg-white/5 pr-8 pl-3 py-2 text-xs text-white placeholder:text-gray-500 focus:border-cyan-500/50 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={applyCoupon}
                className="rounded-xl border border-white/10 bg-white/10 px-3.5 text-xs font-semibold text-white hover:bg-white/20 transition cursor-pointer"
              >
                اعمال
              </button>
            </div>

            {appliedPercent > 0 && (
              <p className="text-xs text-emerald-400">
                تخفیف {appliedPercent.toLocaleString("fa-IR")}٪ با موفقیت اعمال شد!
              </p>
            )}
            {couponError && (
              <p className="text-xs text-rose-400">{couponError}</p>
            )}
            {formError && (
              <p className="text-xs text-rose-400">{formError}</p>
            )}

            <div className="flex items-center justify-between pt-1 text-base font-bold">
              <span className="text-gray-300">مبلغ قابل واریز:</span>
              <span className="text-amber-400 tabular-nums">{formatToman(total)}</span>
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 py-3 text-sm font-bold text-black shadow-lg shadow-amber-500/20 hover:brightness-110 transition cursor-pointer"
            >
              <CreditCard className="h-4 w-4" />
              ثبت فیش و ارسال برای تایید مدیر
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

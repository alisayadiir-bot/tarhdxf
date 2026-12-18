"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useStore, formatToman } from "@/lib/store";
import {
  X,
  Trash2,
  ShoppingBag,
  Sparkles,
  CheckCircle2,
  Tag,
} from "lucide-react";

export default function CartDrawer() {
  const router = useRouter();
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    removeFromCart,
    updateLicense,
    checkout,
  } = useStore();
  const [customerName, setCustomerName] = useState("");
  const [coupon, setCoupon] = useState("");
  const [discountApplied, setDiscountApplied] = useState(false);
  const [couponError, setCouponError] = useState("");
  const [completedOrderId, setCompletedOrderId] = useState<string | null>(null);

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

  const total = discountApplied ? Math.round(subtotal * 0.9) : subtotal;

  const applyCoupon = () => {
    if (coupon.trim().toUpperCase() === "TARH10") {
      setDiscountApplied(true);
      setCouponError("");
    } else {
      setDiscountApplied(false);
      setCouponError("کد تخفیف معتبر نیست (کد نمونه: TARH10)");
    }
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;
    const order = checkout(customerName, discountApplied);
    setCompletedOrderId(order.id);
    setDiscountApplied(false);
    setCoupon("");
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
            <h2 className="text-base font-bold text-white">سبد خرید طرح‌ها</h2>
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
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center space-y-4">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-white">
                  سفارش شما با موفقیت ثبت شد!
                </h3>
                <p className="text-xs text-gray-300">
                  کد پیگیری:{" "}
                  <span className="font-[family-name:var(--font-mono)] text-emerald-300">
                    {completedOrderId}
                  </span>
                </p>
              </div>
              <p className="text-sm text-gray-300 leading-6">
                فایل‌های DXF شما هم‌اکنون در پنل مشتری آماده دانلود آنی هستند.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCompletedOrderId(null);
                  setIsCartOpen(false);
                  router.push("/panel");
                }}
                className="w-full rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-black hover:bg-emerald-400 transition cursor-pointer"
              >
                ورود به پنل مشتری و دانلود فایل‌ها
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
            cart.map((item) => {
              const itemPrice = Math.round(
                item.product.price * (item.license === "commercial" ? 1.8 : 1)
              );
              return (
                <div
                  key={item.product.id}
                  className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-semibold text-white">
                        {item.product.title}
                      </h4>
                      <span className="font-[family-name:var(--font-mono)] text-[11px] text-cyan-400">
                        {item.product.formats.join(" / ")}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.product.id)}
                      className="text-gray-500 hover:text-rose-400 transition"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {/* License Switcher */}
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
                      onClick={() =>
                        updateLicense(item.product.id, "commercial")
                      }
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
                    <span className="font-bold text-amber-300">
                      {formatToman(itemPrice)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && !completedOrderId && (
          <div className="border-t border-white/10 bg-[#07090e] p-5 space-y-3">
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="نام یا نام کارگاه شما (اختیاری)"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-gray-500 focus:border-amber-500/50 focus:outline-none"
            />

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="absolute right-3 top-3 h-4 w-4 text-gray-500" />
                <input
                  type="text"
                  value={coupon}
                  onChange={(e) => setCoupon(e.target.value)}
                  placeholder="کد تخفیف (مثلاً TARH10)"
                  className="w-full rounded-xl border border-white/10 bg-white/5 pr-9 pl-3 py-2 text-xs text-white placeholder:text-gray-500 focus:border-cyan-500/50 focus:outline-none"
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

            {discountApplied && (
              <p className="text-xs text-emerald-400">
                تخفیف ۱۰٪ ویژه کد TARH10 اعمال شد!
              </p>
            )}
            {couponError && !discountApplied && (
              <p className="text-xs text-rose-400">{couponError}</p>
            )}

            <div className="flex items-center justify-between pt-2 text-base font-bold">
              <span className="text-gray-300">جمع قابل پرداخت:</span>
              <span className="text-amber-400">{formatToman(total)}</span>
            </div>

            <button
              type="button"
              onClick={handleCheckout}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 py-3 text-sm font-bold text-black shadow-[0_0_25px_rgba(245,158,11,0.35)] hover:brightness-110 transition cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              تکمیل خرید و دریافت آنی فایل DXF
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

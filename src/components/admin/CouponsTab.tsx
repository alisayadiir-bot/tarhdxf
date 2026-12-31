"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Coupon } from "@/types";

export default function CouponsTab({
  coupons,
  onAdd,
  onToggle,
  onDelete,
  onNotify,
}: {
  coupons: Coupon[];
  onAdd: (code: string, percent: number) => void;
  onToggle: (code: string) => void;
  onDelete: (code: string) => void;
  onNotify: (msg: string) => void;
}) {
  const [couponCode, setCouponCode] = useState("");
  const [couponPercent, setCouponPercent] = useState("15");

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const cleaned = couponCode.trim();
          if (!cleaned) return;
          onAdd(cleaned, Math.min(90, Math.max(1, Number(couponPercent) || 10)));
          setCouponCode("");
          onNotify("کد تخفیف اضافه شد.");
        }}
        className="md:col-span-4 rounded-2xl border border-white/10 bg-[#0b0e15] p-5 space-y-3 h-fit"
      >
        <h2 className="text-base font-bold text-white">ساخت کد تخفیف</h2>
        <input
          type="text"
          required
          value={couponCode}
          onChange={(e) => setCouponCode(e.target.value)}
          placeholder="کد (مثلاً EID20)"
          className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
          dir="ltr"
        />
        <input
          type="number"
          min={1}
          max={90}
          value={couponPercent}
          onChange={(e) => setCouponPercent(e.target.value)}
          placeholder="درصد تخفیف"
          className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
        />
        <button
          type="submit"
          className="w-full rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-black cursor-pointer hover:bg-amber-400"
        >
          ذخیره کد تخفیف
        </button>
      </form>

      <div className="md:col-span-8 space-y-2.5">
        {coupons.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.03] p-8 text-center text-xs text-gray-400">
            هنوز کد تخفیفی ثبت نشده است.
          </div>
        ) : (
          coupons.map((c) => (
            <div
              key={c.code}
              className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#0b0e15] p-4"
            >
              <div>
                <span className="font-[family-name:var(--font-mono)] text-sm font-bold text-cyan-300">
                  {c.code}
                </span>
                <span className="mr-3 text-xs text-gray-400">
                  {c.percent.toLocaleString("fa-IR")}٪ تخفیف
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggle(c.code)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer ${
                    c.active
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-white/5 text-gray-400"
                  }`}
                >
                  {c.active ? "فعال" : "غیرفعال"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDelete(c.code);
                    onNotify(`کد تخفیف ${c.code} حذف شد.`);
                  }}
                  aria-label={`حذف کد ${c.code}`}
                  className="rounded-lg p-1.5 text-gray-400 hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import { getAdminClient } from "@/lib/adminAuth";
import { getSupabaseConfig } from "@/lib/db";
import { normalizeDigits } from "@/lib/smsParser";
import { formatToman } from "@/lib/store";
import type { PaymentSettings } from "@/types";

export default function MembershipPriceSettings({ paymentSettings, planPrice }: {
  paymentSettings: PaymentSettings;
  planPrice?: number;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [savedPrice, setSavedPrice] = useState<number>();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const currentPrice = savedPrice ?? planPrice;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || currentPrice === undefined) return;
    const digits = normalizeDigits((draft ?? String(currentPrice)).trim()).replace(/,/g, "");
    const price = Number(digits);
    if (!/^\d+$/.test(digits) || !Number.isSafeInteger(price) || price < 500 || price > 1_000_000_000) {
      setMessage("قیمت اشتراک را به‌صورت عدد صحیح بین ۵۰۰ و ۱٬۰۰۰٬۰۰۰٬۰۰۰ تومان وارد کنید.");
      return;
    }

    const config = getSupabaseConfig(paymentSettings);
    if (!config) {
      setMessage("اتصال فروشگاه برقرار نیست.");
      return;
    }
    setSaving(true);
    setMessage("");
    try {
      const { data, error } = await getAdminClient(config).rpc("set_membership_plan_price", { p_price: price });
      if (error || data !== price) {
        setMessage(error?.code === "42501"
          ? "برای ذخیرهٔ قیمت دوباره وارد حساب مدیریت شوید."
          : "قیمت اشتراک ذخیره نشد. دوباره تلاش کنید.");
        return;
      }
      setSavedPrice(data);
      setDraft(null);
      setMessage(`قیمت اشتراک روی ${formatToman(data)} ذخیره شد.`);
      window.dispatchEvent(new Event("membership-pricing-changed"));
    } catch {
      setMessage("قیمت اشتراک ذخیره نشد. دوباره تلاش کنید.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-4 rounded-2xl border border-white/10 bg-[#0b0e15] p-6">
      <h2 className="text-base font-bold text-white">تنظیمات اشتراک ویژه</h2>
      <div>
        <label htmlFor="membership-plan-price" className="mb-1 block text-xs text-gray-400">
          قیمت اشتراک (تومان)
        </label>
        <input
          id="membership-plan-price"
          type="text"
          inputMode="numeric"
          dir="ltr"
          required
          disabled={saving || currentPrice === undefined}
          value={draft ?? currentPrice?.toLocaleString("fa-IR") ?? ""}
          onChange={(event) => setDraft(event.target.value)}
          className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white disabled:opacity-60"
        />
      </div>
      <button
        type="submit"
        disabled={saving || currentPrice === undefined}
        className="rounded-xl bg-amber-500 px-6 py-2.5 text-xs font-bold text-black hover:bg-amber-400 disabled:opacity-60"
      >
        {saving ? "در حال ذخیره…" : "ذخیره قیمت اشتراک"}
      </button>
      <p role="status" className="text-xs leading-6 text-gray-300">
        {message || (currentPrice === undefined ? "قیمت فعلی هنوز از سرور دریافت نشده است." : "")}
      </p>
    </form>
  );
}

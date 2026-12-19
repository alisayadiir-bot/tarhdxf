"use client";

import React, { useState } from "react";
import { useStore } from "@/lib/store";
import { normalizeDigits } from "@/lib/smsParser";
import { PhoneCall, CheckCircle2, AlertCircle } from "lucide-react";

function normalizeIranMobile(raw: string): string {
  const digits = normalizeDigits(raw || "").replace(/\D/g, "");
  if (digits.startsWith("0098") && digits.length >= 14) {
    return `0${digits.slice(4)}`;
  }
  if (digits.startsWith("98") && digits.length >= 12) {
    return `0${digits.slice(2)}`;
  }
  return digits;
}

export default function QuickCallbackForm() {
  const { submitCustomRequest, siteConfig } = useStore();
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [submittedPhone, setSubmittedPhone] = useState<string | null>(null);

  const normalizedSupport = normalizeIranMobile(siteConfig.supportPhone || "09395775806");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const cleaned = normalizeIranMobile(phone);

    if (!/^09\d{9}$/.test(cleaned)) {
      setError("لطفاً شماره موبایل معتبر ۱۱ رقمی با شروع 09 وارد کنید.");
      return;
    }

    submitCustomRequest({
      customerName: "درخواست تماس سریع",
      customerPhone: cleaned,
      title: `درخواست تماس تلفنی (${cleaned})`,
      machine: "لیزر فایبر",
      material: "نیاز به مشاوره",
      thickness: "نامشخص",
      dimensions: "نامشخص",
      budget: 0,
      description:
        "ثبت‌شده از فرم درخواست تماس سریع در صفحه تماس با ما. لطفاً با مشتری تماس گرفته شود.",
    });

    setSubmittedPhone(cleaned);
    setPhone("");
  };

  if (submittedPhone) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 space-y-3">
        <div className="flex items-start gap-2.5">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-sm font-black text-emerald-900">
              درخواست تماس شما ثبت شد
            </h3>
            <p className="text-xs leading-6 text-emerald-800">
              شماره{" "}
              <span dir="ltr" className="font-[family-name:var(--font-mono)] font-bold">
                {submittedPhone}
              </span>{" "}
              در صف پشتیبانی ثبت شد. کارشناسان ما در ساعات کاری با شما تماس می‌گیرند.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <a
            href={`tel:${normalizedSupport || "09395775806"}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition"
          >
            <PhoneCall className="h-3.5 w-3.5" />
            تماس فوری با پشتیبانی
          </a>
          <button
            type="button"
            onClick={() => setSubmittedPhone(null)}
            className="rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
          >
            ثبت شماره دیگر
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3" noValidate>
      <div className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="tel"
          dir="ltr"
          inputMode="numeric"
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            if (error) setError("");
          }}
          placeholder="09123456789"
          aria-label="شماره موبایل برای تماس سریع"
          className="flex-1 rounded-xl border border-[#e0e0e2] bg-[#f9f9fa] px-4 py-3 text-sm font-[family-name:var(--font-mono)] text-left text-[#0c0c0c] placeholder:text-[#9ca3af] focus:border-[#ef394e] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#ef394e]/20 transition"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#ef394e] px-6 py-3 text-xs font-bold text-white hover:bg-[#d91e36] transition cursor-pointer shrink-0"
        >
          <PhoneCall className="h-4 w-4" />
          ثبت درخواست تماس
        </button>
      </div>

      {error && (
        <p className="flex items-center gap-1.5 text-xs font-medium text-[#ef394e]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      )}
    </form>
  );
}

"use client";

import React, { useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { Download, FileJson, CheckCircle2, AlertTriangle, ShieldCheck } from "lucide-react";

interface BackupSummary {
  fileName: string;
  exportedAt: string;
  version: number | string;
  counts: Record<string, number>;
}

const COUNT_LABELS: Record<string, string> = {
  products: "محصولات",
  orders: "سفارش‌ها",
  blogPosts: "مقالات",
  customPages: "برگه‌ها",
  customRequests: "طراحی اختصاصی",
  coupons: "کدهای تخفیف",
  ads: "کمپین‌های تبلیغاتی",
  accountingEntries: "اسناد حسابداری",
  smsLogs: "لاگ پیامک‌ها",
  users: "مشتریان",
  productReviews: "نظرات محصولات",
};

export default function DatabaseBackupCard() {
  const {
    products,
    orders,
    customRequests,
    coupons,
    paymentSettings,
    siteConfig,
    customPages,
    users,
    ads,
    accountingEntries,
    smsLogs,
    productReviews,
    blogPosts,
  } = useStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [includeSecrets, setIncludeSecrets] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [preview, setPreview] = useState<BackupSummary | null>(null);

  const buildCounts = () => ({
    products: products.length,
    orders: orders.length,
    blogPosts: blogPosts.length,
    customPages: customPages.length,
    customRequests: customRequests.length,
    coupons: coupons.length,
    ads: ads.length,
    accountingEntries: accountingEntries.length,
    smsLogs: smsLogs.length,
    users: users.length,
    productReviews: productReviews.length,
  });

  const handleDownloadBackup = () => {
    setErrorMsg(null);
    const now = new Date();
    const dateStamp = now.toISOString().slice(0, 10);
    const safePaymentSettings = includeSecrets
      ? paymentSettings
      : {
          cardNumber: paymentSettings.cardNumber,
          cardHolder: paymentSettings.cardHolder,
          bankName: paymentSettings.bankName,
          snappPayEnabled: paymentSettings.snappPayEnabled,
          digipayEnabled: paymentSettings.digipayEnabled,
          zarinpalEnabled: paymentSettings.zarinpalEnabled,
          bitpayEnabled: paymentSettings.bitpayEnabled,
          zibalEnabled: paymentSettings.zibalEnabled,
          paypingEnabled: paymentSettings.paypingEnabled,
          gatewaySandbox: paymentSettings.gatewaySandbox,
        };

    const payload = {
      version: 1,
      source: "tarhdxf-admin",
      exportedAt: now.toISOString(),
      includesSecrets: includeSecrets,
      counts: buildCounts(),
      data: {
        products,
        orders,
        customRequests,
        coupons,
        ads,
        accountingEntries,
        smsLogs,
        users,
        blogPosts,
        customPages,
        productReviews,
        siteConfig,
        paymentSettings: safePaymentSettings,
      },
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tarhdxf-backup-${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);

    setStatusMsg(
      `فایل بکاپ کامل (${products.length} محصول، ${orders.length} سفارش، ${blogPosts.length} مقاله و تنظیمات سایت) دانلود شد.`
    );
  };

  const handleInspectFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    setStatusMsg(null);
    setPreview(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        version?: number | string;
        exportedAt?: string;
        data?: Record<string, unknown>;
      };
      if (!parsed || typeof parsed !== "object" || !parsed.data || typeof parsed.data !== "object") {
        setErrorMsg("ساختار فایل بکاپ معتبر نیست (بخش data یافت نشد).");
        return;
      }
      const counts: Record<string, number> = {};
      for (const key of Object.keys(COUNT_LABELS)) {
        const val = parsed.data[key];
        if (Array.isArray(val)) counts[key] = val.length;
      }
      setPreview({
        fileName: file.name,
        exportedAt: parsed.exportedAt || "نامشخص",
        version: parsed.version ?? 1,
        counts,
      });
    } catch {
      setErrorMsg("فایل انتخاب‌شده JSON معتبر نیست.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const counts = buildCounts();

  return (
    <div className="rounded-2xl border border-emerald-500/30 bg-[#0b0e15] p-6 space-y-4 h-fit">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-emerald-300 flex items-center gap-2">
          <FileJson className="h-4 w-4" />
          بکاپ کامل سایت (JSON)
        </h2>
        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
          نسخه ۱
        </span>
      </div>

      <p className="text-xs leading-6 text-gray-300">
        یک نسخه کامل از کاتالوگ، سفارش‌ها، مقالات، برگه‌ها، مشتریان، حسابداری، تخفیف‌ها و تنظیمات سایت را روی سیستم خودت ذخیره کن.
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
        {[
          { label: "محصولات", val: counts.products },
          { label: "سفارش‌ها", val: counts.orders },
          { label: "مقالات", val: counts.blogPosts },
          { label: "برگه‌ها", val: counts.customPages },
          { label: "مشتریان", val: counts.users },
          { label: "حسابداری", val: counts.accountingEntries },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 flex items-center justify-between"
          >
            <span className="text-gray-400">{item.label}</span>
            <span className="font-bold text-white tabular-nums">
              {item.val.toLocaleString("fa-IR")}
            </span>
          </div>
        ))}
      </div>

      <label className="flex items-center gap-2 text-[11px] text-gray-300 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={includeSecrets}
          onChange={(e) => setIncludeSecrets(e.target.checked)}
          className="h-3.5 w-3.5 accent-emerald-500"
        />
        <ShieldCheck className="h-3.5 w-3.5 text-amber-400 shrink-0" />
        <span>شامل کلیدهای تنظیمات درگاه پرداخت هم باشد (فقط در جای امن نگهداری شود)</span>
      </label>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleDownloadBackup}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-black hover:bg-emerald-400 transition cursor-pointer"
        >
          <Download className="h-4 w-4" />
          دانلود بکاپ کامل JSON
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs font-semibold text-gray-200 hover:bg-white/10 transition cursor-pointer"
        >
          بررسی فایل بکاپ
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleInspectFile}
          className="hidden"
        />
      </div>

      {statusMsg && (
        <p className="flex items-start gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200 leading-6">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-400" />
          <span>{statusMsg}</span>
        </p>
      )}

      {errorMsg && (
        <p className="flex items-start gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-200 leading-6">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
          <span>{errorMsg}</span>
        </p>
      )}

      {preview && (
        <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-3 space-y-2 text-[11px]">
          <p className="font-bold text-cyan-200">
            فایل سالم و معتبر است: <span dir="ltr" className="font-[family-name:var(--font-mono)]">{preview.fileName}</span>
          </p>
          <p className="text-gray-400">
            تاریخ بکاپ: <span dir="ltr">{preview.exportedAt}</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(preview.counts).map(([k, v]) => (
              <span
                key={k}
                className="rounded-md border border-white/10 bg-black/40 px-2 py-0.5 text-gray-200"
              >
                {COUNT_LABELS[k] || k}: {v.toLocaleString("fa-IR")}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

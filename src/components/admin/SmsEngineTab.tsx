"use client";

import { useState } from "react";
import { MessageSquareCode } from "lucide-react";
import { SmsLogEntry } from "@/types";
import { SmsMatchResult } from "@/lib/smsParser";

export default function SmsEngineTab({
  smsLogs,
  supabaseUrl,
  smsWebhookSecret,
  onProcessSms,
  onNotify,
}: {
  smsLogs: SmsLogEntry[];
  supabaseUrl: string;
  smsWebhookSecret: string;
  onProcessSms: (rawText: string) => SmsMatchResult;
  onNotify: (msg: string) => void;
}) {
  const [smsTestText, setSmsTestText] = useState(
    "بانک پاسارگاد\nواریز به حساب 5022****5012\nمبلغ: 2,100,000 ریال\nشماره پیگیری: 592041"
  );
  const [smsTestResult, setSmsTestResult] = useState<string | null>(null);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#0b0e15] p-6 space-y-4">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <MessageSquareCode className="h-5 w-5 text-emerald-400" />
          تست زنده موتور آزادسازی خودکار با پیامک بانکی
        </h2>
        <p className="text-xs text-gray-400 leading-6">
          متن پیامک واریز بانک (پاسارگاد، ملت، ملی، صادرات و...) را وارد کنید تا سیستم به صورت خودکار مبلغ و کد پیگیری را استخراج کرده و سفارش در انتظار تایید منطبق را به وضعیت{" "}
          <strong className="text-emerald-300">تایید شده (آزادسازی دانلود)</strong>{" "}
          تغییر دهد.
        </p>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              setSmsTestText(
                "بانک پاسارگاد\nواریز به حساب 5022****5012\nمبلغ: 2,100,000 ریال\nشماره پیگیری: 592041"
              )
            }
            className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-amber-300 cursor-pointer"
          >
            نمونه پیامک پاسارگاد (سفارش ORD-8894)
          </button>
          <button
            type="button"
            onClick={() =>
              setSmsTestText(
                "بانک ملت\nواریز مبلغ 210,000 تومان از کارت ****6319\nمانده: 14,500,000 تومان"
              )
            }
            className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-cyan-300 cursor-pointer"
          >
            نمونه پیامک ملت (تومان + ۴ رقم کارت)
          </button>
          <button
            type="button"
            onClick={() =>
              setSmsTestText("بانک ملی\nبرداشت: 500,000 ریال\nبابت خرید")
            }
            className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-rose-300 cursor-pointer"
          >
            نمونه برداشت (باید نادیده گرفته شود)
          </button>
        </div>

        <textarea
          rows={4}
          value={smsTestText}
          onChange={(e) => setSmsTestText(e.target.value)}
          className="w-full rounded-xl border border-white/10 bg-black/40 p-3 text-xs text-white leading-6"
          placeholder="متن پیامک بانکی را اینجا وارد کنید..."
        />

        <button
          type="button"
          onClick={() => {
            const res = onProcessSms(smsTestText);
            setSmsTestResult(res.reason);
            onNotify(
              res.matched
                ? `فایل سفارش ${res.order?.id} برای مشتری آزاد شد!`
                : res.reason
            );
          }}
          className="w-full rounded-xl bg-emerald-500 py-3 text-xs font-extrabold text-black hover:bg-emerald-400 cursor-pointer"
        >
          پردازش پیامک و آزادسازی خودکار فایل مشتری
        </button>

        {smsTestResult && (
          <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-3 text-xs text-cyan-200">
            {smsTestResult}
          </div>
        )}
      </div>

      <div className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#0b0e15] p-6 space-y-4">
        <h2 className="text-base font-bold text-amber-300">
          اتصال گوشی اندروید به وب‌هوک Supabase (۲۴ ساعته خودکار)
        </h2>
        <ol className="list-decimal list-inside space-y-2 text-xs text-gray-300 leading-6">
          <li>
            فایل <code className="text-cyan-300">supabase/schema.sql</code> و Edge Function{" "}
            <code className="text-cyan-300">supabase/functions/bank-sms-webhook/index.ts</code>{" "}
            را در پروژه Supabase خود دیپلوی کنید.
          </li>
          <li>
            اپلیکیشن رایگان <strong>SMS Forwarder</strong> (یا MacroDroid) را روی گوشی اندروید خود نصب کنید و فیلتر فرستنده را روی سرشماره بانک (مثلاً <span dir="ltr">Pasargad</span>) بگذارید.
          </li>
          <li>
            یک Webhook با متد <strong>POST</strong> به آدرس زیر بسازید:
          </li>
        </ol>

        <div
          dir="ltr"
          className="rounded-xl border border-white/10 bg-black/50 p-3 font-[family-name:var(--font-mono)] text-[11px] text-emerald-300 break-all"
        >
          {supabaseUrl
            ? `${supabaseUrl.replace(/\/+$/, "")}/functions/v1/bank-sms-webhook`
            : "https://<YOUR-PROJECT-REF>.supabase.co/functions/v1/bank-sms-webhook"}
        </div>

        <div
          dir="ltr"
          className="rounded-xl border border-white/10 bg-black/50 p-3 font-[family-name:var(--font-mono)] text-[11px] text-amber-200 whitespace-pre-wrap"
        >{`{
  "text": "%msg%",
  "secret": "${smsWebhookSecret || "<YOUR_SMS_WEBHOOK_SECRET>"}"
}`}</div>

        {smsLogs.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-white/10">
            <p className="text-xs font-bold text-white">
              آخرین پیامک‌های پردازش‌شده ({smsLogs.length})
            </p>
            <div className="max-h-48 overflow-y-auto space-y-2">
              {smsLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-white/10 bg-black/30 p-2.5 text-[11px] space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-cyan-300">{log.bankName}</span>
                    <span
                      className={
                        log.status === "matched_unlocked"
                          ? "text-emerald-400 font-bold"
                          : "text-amber-300"
                      }
                    >
                      {log.status === "matched_unlocked"
                        ? `آزادشد: ${log.matchedOrderId}`
                        : log.status === "ambiguous"
                          ? "مبهم (نیازمند بررسی دستی)"
                          : log.status === "ignored_withdrawal"
                            ? "نادیده گرفته شد (برداشت)"
                            : log.status === "unmatched"
                              ? "عدم تطابق"
                              : "نامعتبر"}
                    </span>
                  </div>
                  <p className="text-gray-400">{log.message}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

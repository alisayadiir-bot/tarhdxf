"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageSquare,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { normalizeDigits } from "@/lib/smsParser";
import { formatToman, ORDER_STATUS_LABELS } from "@/lib/store";
import { OrderStatus, StoreOrder } from "@/types";
import { formatPaymentMethod } from "./orderUtils";

const STATUS_FILTERS: { id: "all" | OrderStatus; label: string }[] = [
  { id: "all", label: "همه سفارش‌ها" },
  { id: "pending_verification", label: "در انتظار تایید" },
  { id: "paid", label: "تاییدشده" },
  { id: "rejected", label: "ردشده" },
];

export default function OrdersManagerTab({
  activeOrders,
  archivedOrders,
  testOrders,
  showTestOrders,
  showArchivedOrders,
  orderFilter,
  isSupabaseConnected,
  changingArchive,
  changingTestOrder,
  onToggleTestView,
  onToggleArchivedView,
  onOrderFilterChange,
  onChangeArchive,
  onChangeTestFlag,
  onUpdateStatus,
  onUpdateNote,
  onRefresh,
  onNotify,
}: {
  activeOrders: StoreOrder[];
  archivedOrders: StoreOrder[];
  testOrders: StoreOrder[];
  showTestOrders: boolean;
  showArchivedOrders: boolean;
  orderFilter: "all" | OrderStatus;
  isSupabaseConnected: boolean;
  changingArchive: string | null;
  changingTestOrder: string | null;
  onToggleTestView: () => void;
  onToggleArchivedView: () => void;
  onOrderFilterChange: (next: "all" | OrderStatus) => void;
  onChangeArchive: (id: string, archived: boolean) => Promise<void>;
  onChangeTestFlag: (id: string, isTest: boolean) => Promise<void>;
  onUpdateStatus: (orderId: string, status: OrderStatus, adminNote?: string) => Promise<boolean>;
  onUpdateNote: (orderId: string, adminNote: string) => Promise<boolean>;
  onRefresh: () => Promise<{ ok: boolean; count: number; error?: string }>;
  onNotify: (msg: string) => void;
}) {
  const [orderSearch, setOrderSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingNoteId, setSavingNoteId] = useState<string | null>(null);

  const sourceOrders = showTestOrders
    ? testOrders
    : showArchivedOrders
      ? archivedOrders
      : activeOrders;

  const q = normalizeDigits(orderSearch.trim()).toLowerCase();
  const filteredOrders = sourceOrders.filter((o) => {
    const matchStatus = orderFilter === "all" || o.status === orderFilter;
    const matchQ =
      !q ||
      [o.id, o.customerName, o.customerPhone, o.trackingCode, o.adminNote]
        .some((val) => val && normalizeDigits(val).toLowerCase().includes(q));
    return matchStatus && matchQ;
  });

  const copyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1600);
    } catch {
      onNotify("کپی کد سفارش انجام نشد.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0b0e15] p-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleTestView}
            className="rounded-xl border border-cyan-400/30 px-3 py-2 text-xs font-bold text-cyan-200 cursor-pointer hover:bg-cyan-400/10"
          >
            {showTestOrders
              ? "بازگشت به سفارش‌های اصلی"
              : `آرشیو آزمایشی (${testOrders.length.toLocaleString("fa-IR")})`}
          </button>
          <button
            type="button"
            onClick={onToggleArchivedView}
            className="rounded-xl border border-amber-400/30 px-3 py-2 text-xs font-bold text-amber-200 cursor-pointer hover:bg-amber-400/10"
          >
            {showArchivedOrders
              ? "بازگشت به سفارش‌های فعال"
              : `آرشیو سفارش و پرداخت (${archivedOrders.length.toLocaleString("fa-IR")})`}
          </button>
          <span className="text-xs text-gray-400">
            آرشیو عادی سابقه مالی و دانلود را حفظ می‌کند. سفارش آزمایشی از آمار مالی جداست.
          </span>
        </div>

        <Link
          href="/panel/?tab=downloads"
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold text-amber-300 hover:bg-white/10"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          نمای پنل مشتری
        </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTERS.map((f) => {
            const count =
              f.id === "all"
                ? sourceOrders.length
                : sourceOrders.filter((o) => o.status === f.id).length;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onOrderFilterChange(f.id)}
                className={`rounded-lg px-3 py-1.5 font-semibold cursor-pointer ${
                  orderFilter === f.id
                    ? "bg-cyan-400 text-black"
                    : "border border-white/10 bg-white/5 text-gray-300 hover:bg-white/10"
                }`}
              >
                {f.label} ({count.toLocaleString("fa-IR")})
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={orderSearch}
            onChange={(e) => setOrderSearch(e.target.value)}
            placeholder="جستجوی کد سفارش، نام، موبایل یا پیگیری..."
            className="w-full sm:w-64 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-gray-500 focus:border-cyan-400 focus:outline-none"
          />
          <button
            type="button"
            disabled={refreshing || !isSupabaseConnected}
            onClick={async () => {
              setRefreshing(true);
              try {
                const result = await onRefresh();
                onNotify(
                  result.ok
                    ? `${result.count.toLocaleString("fa-IR")} سفارش از سرور دریافت شد.`
                    : `بروزرسانی ناموفق بود: ${result.error || "خطای ناشناخته"}`
                );
              } finally {
                setRefreshing(false);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-3 py-2 font-bold text-cyan-200 hover:bg-cyan-400/20 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            بروزرسانی سفارش‌ها
          </button>
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.03] p-10 text-center text-sm text-gray-400">
          {isSupabaseConnected
            ? "سفارشی با این فیلتر پیدا نشد. فهرست را از سرور بروزرسانی کنید."
            : "اتصال سرور برقرار نیست؛ سفارش‌های ذخیره‌شده فقط در همین مرورگر دیده می‌شوند."}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const st = ORDER_STATUS_LABELS[order.status];
            const draft = noteDrafts[order.id] ?? order.adminNote ?? "";
            const isDirty = draft.trim() !== (order.adminNote ?? "").trim();

            return (
              <div
                key={order.id}
                className="rounded-2xl border border-white/10 bg-[#0b0e15] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-[family-name:var(--font-mono)] text-sm font-bold text-amber-300">
                        {order.id}
                      </span>
                      <button
                        type="button"
                        onClick={() => void copyId(order.id)}
                        aria-label={`کپی کد سفارش ${order.id}`}
                        className="rounded-md border border-white/15 bg-white/5 p-1 text-gray-300 hover:text-white cursor-pointer"
                      >
                        {copiedId === order.id ? (
                          <Check className="h-3 w-3 text-emerald-400" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                      <span className="text-sm font-bold text-white">
                        {order.customerName}
                      </span>
                      <span className="text-xs text-gray-400">
                        ({order.customerPhone})
                      </span>
                    </div>
                    <p className="text-xs text-gray-400">
                      پرداخت:{" "}
                      <strong className="text-cyan-200">
                        {formatPaymentMethod(order.paymentMethod)}
                      </strong>
                      {order.trackingCode && (
                        <>
                          {" • کد پیگیری: "}
                          <strong className="font-[family-name:var(--font-mono)] text-cyan-300">
                            {order.trackingCode}
                          </strong>
                        </>
                      )}
                      {order.paymentMethod === "card_to_card" && order.cardLast4 && (
                        <>
                          {" • کارت *"}
                          <strong className="font-[family-name:var(--font-mono)] text-white">
                            {order.cardLast4}
                          </strong>
                        </>
                      )}
                      {" • تاریخ: "}
                      {order.createdAt}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="text-base font-black text-amber-400 tabular-nums">
                      {formatToman(order.total)}
                    </span>
                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-semibold ${st.badge}`}
                    >
                      {st.label}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-gray-300">
                    اقلام:{" "}
                    {order.items.length > 0
                      ? order.items.map((i) => i.title).join("، ")
                      : "عضویت ۳۰روزه"}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!showTestOrders && (
                      <button
                        type="button"
                        disabled={changingArchive !== null}
                        onClick={() => void onChangeArchive(order.id, !showArchivedOrders)}
                        className="rounded-xl border border-amber-400/30 px-3 py-2 text-xs font-bold text-amber-200 disabled:opacity-50 cursor-pointer"
                      >
                        {showArchivedOrders ? "بازگردانی از آرشیو" : "آرشیو سفارش / درخواست پرداخت"}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={changingTestOrder !== null}
                      onClick={() => void onChangeTestFlag(order.id, !showTestOrders)}
                      className="rounded-xl border border-white/20 px-3 py-2 text-xs font-bold text-gray-200 disabled:opacity-50 cursor-pointer"
                    >
                      {showTestOrders ? "بازگردانی به سفارش‌ها" : "آرشیو به‌عنوان آزمایشی"}
                    </button>
                    {!showTestOrders && !showArchivedOrders && order.status !== "paid" && (
                      <button
                        type="button"
                        onClick={async () => {
                          const saved = await onUpdateStatus(order.id, "paid");
                          onNotify(
                            saved
                              ? `پرداخت سفارش ${order.id} تایید شد و دانلود برای مشتری باز شد.`
                              : "ذخیرهٔ وضعیت انجام نشد. اتصال دیتابیس و دسترسی سفارش را بررسی کنید."
                          );
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-black hover:bg-emerald-400 cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        تایید پرداخت و آزادسازی دانلود
                      </button>
                    )}
                    {!showTestOrders && !showArchivedOrders && order.status === "pending_verification" && (
                      <button
                        type="button"
                        onClick={async () => {
                          const saved = await onUpdateStatus(
                            order.id,
                            "rejected",
                            draft.trim() || "فیش واریزی در حساب یافت نشد."
                          );
                          onNotify(
                            saved
                              ? `سفارش ${order.id} رد شد.`
                              : "رد پرداخت ذخیره نشد. وضعیت سفارش را به‌روز کنید."
                          );
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                      >
                        <XCircle className="h-4 w-4" />
                        رد پرداخت
                      </button>
                    )}
                  </div>
                </div>

                {!showTestOrders && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (savingNoteId) return;
                      setSavingNoteId(order.id);
                      try {
                        const saved = await onUpdateNote(order.id, draft.trim());
                        if (saved) {
                          setNoteDrafts((prev) => {
                            const next = { ...prev };
                            delete next[order.id];
                            return next;
                          });
                          onNotify(`پیام پشتیبانی سفارش ${order.id} ثبت شد و در پنل مشتری نمایش داده می‌شود.`);
                        } else {
                          onNotify("ذخیرهٔ پیام انجام نشد. اتصال مدیریت را بررسی کنید.");
                        }
                      } finally {
                        setSavingNoteId(null);
                      }
                    }}
                    className="flex flex-col gap-2 border-t border-white/10 pt-3 sm:flex-row sm:items-end"
                  >
                    <label className="grid flex-1 gap-1 text-[11px] text-gray-400">
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="h-3 w-3 text-sky-300" />
                        پیام پشتیبانی برای مشتری (نمایش در پنل مشتری)
                      </span>
                      <input
                        type="text"
                        value={draft}
                        onChange={(e) =>
                          setNoteDrafts((prev) => ({ ...prev, [order.id]: e.target.value }))
                        }
                        placeholder="مثلاً: رسید بررسی شد، یا لطفاً چهار رقم آخر کارت واریزی را ارسال کنید."
                        className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-gray-500 focus:border-sky-400 focus:outline-none"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={!isDirty || savingNoteId === order.id}
                      className="rounded-xl border border-sky-400/40 bg-sky-400/15 px-4 py-2 text-xs font-bold text-sky-200 hover:bg-sky-400/25 disabled:opacity-40 cursor-pointer"
                    >
                      {savingNoteId === order.id ? "در حال ثبت..." : "ثبت پیام"}
                    </button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

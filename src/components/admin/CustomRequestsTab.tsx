"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink, MessageSquare } from "lucide-react";
import { CustomDesignRequest, CustomOrderStatus } from "@/types";
import { formatToman, STATUS_LABELS } from "@/lib/store";

const FILTER_OPTIONS: { id: "all" | CustomOrderStatus; label: string }[] = [
  { id: "all", label: "همه درخواست‌ها" },
  { id: "pending", label: "در انتظار بررسی" },
  { id: "designing", label: "در حال طراحی" },
  { id: "review", label: "آماده تایید مشتری" },
  { id: "completed", label: "تکمیل‌شده" },
];

export default function CustomRequestsTab({
  requests,
  onUpdate,
  onNotify,
}: {
  requests: CustomDesignRequest[];
  onUpdate: (
    id: string,
    patch: Partial<Pick<CustomDesignRequest, "status" | "quotedPrice" | "designerNote" | "readyFileName">>
  ) => void;
  onNotify: (msg: string) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<"all" | CustomOrderStatus>("all");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const visible = requests.filter(
    (req) => statusFilter === "all" || req.status === statusFilter
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0b0e15] p-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {FILTER_OPTIONS.map((option) => {
            const count =
              option.id === "all"
                ? requests.length
                : requests.filter((r) => r.status === option.id).length;
            const active = statusFilter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setStatusFilter(option.id)}
                className={`rounded-lg px-3 py-1.5 font-semibold cursor-pointer ${
                  active
                    ? "bg-cyan-400 text-black"
                    : "border border-white/10 bg-white/5 text-gray-300 hover:bg-white/10"
                }`}
              >
                {option.label} ({count.toLocaleString("fa-IR")})
              </button>
            );
          })}
        </div>
        <Link
          href="/panel/?tab=requests"
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 font-bold text-amber-300 hover:bg-white/10"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          نمای پیگیری مشتری
        </Link>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.03] p-10 text-center text-sm text-gray-400">
          درخواست طراحی اختصاصی با این وضعیت پیدا نشد.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((req) => {
            const st = STATUS_LABELS[req.status];
            const draft = noteDrafts[req.id] ?? req.designerNote ?? "";
            const isDirty = draft.trim() !== (req.designerNote ?? "").trim();

            return (
              <div
                key={req.id}
                className="rounded-2xl border border-white/10 bg-[#0b0e15] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-[family-name:var(--font-mono)] text-xs font-bold text-cyan-300">
                        {req.id}
                      </span>
                      <span className="text-[11px] text-gray-500">{req.createdAt}</span>
                    </div>
                    <h3 className="text-sm font-bold text-white">{req.title}</h3>
                    <p className="text-xs text-gray-400">
                      {req.customerName} ({req.customerPhone}) • {req.machine} • {req.dimensions}
                      {req.material ? ` • ${req.material}` : ""}
                      {req.budget > 0 ? ` • بودجه: ${formatToman(req.budget)}` : ""}
                    </p>
                    {req.description && (
                      <p className="text-xs leading-6 text-gray-300">{req.description}</p>
                    )}
                  </div>
                  <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${st.badge}`}>
                    {st.label}
                  </span>
                </div>

                <div className="flex flex-col gap-3 border-t border-white/10 pt-3 lg:flex-row lg:items-end">
                  <label className="grid gap-1 text-[11px] text-gray-400">
                    وضعیت درخواست
                    <select
                      value={req.status}
                      onChange={(e) => {
                        onUpdate(req.id, { status: e.target.value as CustomOrderStatus });
                        onNotify(`وضعیت درخواست ${req.id} بروزرسانی شد.`);
                      }}
                      className="rounded-xl border border-white/10 bg-[#0d1118] px-3 py-2 text-xs text-white"
                    >
                      <option value="pending">در انتظار بررسی</option>
                      <option value="designing">در حال طراحی</option>
                      <option value="review">آماده تایید مشتری</option>
                      <option value="completed">تکمیل‌شده</option>
                    </select>
                  </label>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      onUpdate(req.id, { designerNote: draft.trim() || undefined });
                      setNoteDrafts((prev) => {
                        const next = { ...prev };
                        delete next[req.id];
                        return next;
                      });
                      onNotify(`پیام طراح برای ${req.id} ذخیره شد و در پنل مشتری نمایش داده می‌شود.`);
                    }}
                    className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-end"
                  >
                    <label className="grid flex-1 gap-1 text-[11px] text-gray-400">
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="h-3 w-3 text-cyan-300" />
                        پیام طراح (نمایش مستقیم در پنل مشتری)
                      </span>
                      <input
                        type="text"
                        value={draft}
                        onChange={(e) =>
                          setNoteDrafts((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        placeholder="مثلاً: فایل اولیه آماده بررسی است، ضخامت ۲ میل لحاظ شد."
                        className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-gray-500 focus:border-cyan-400 focus:outline-none"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={!isDirty}
                      className="rounded-xl border border-cyan-400/40 bg-cyan-400/15 px-4 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-400/25 disabled:opacity-40 cursor-pointer"
                    >
                      ذخیره پیام
                    </button>
                  </form>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

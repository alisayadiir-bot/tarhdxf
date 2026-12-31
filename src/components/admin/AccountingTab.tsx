"use client";

import { useState } from "react";
import { Download, Plus, Trash2 } from "lucide-react";
import { normalizeDigits } from "@/lib/smsParser";
import { formatToman } from "@/lib/store";
import { AccountingEntry, AccountingEntryType, StoreOrder } from "@/types";

export default function AccountingTab({
  orders,
  accountingEntries,
  onAddEntry,
  onDeleteEntry,
  onSetTestFlag,
  onNotify,
}: {
  orders: StoreOrder[];
  accountingEntries: AccountingEntry[];
  onAddEntry: (entry: Omit<AccountingEntry, "id">) => void;
  onDeleteEntry: (id: string) => void;
  onSetTestFlag: (id: string, isTest: boolean) => Promise<{ ok: boolean; error?: string }>;
  onNotify: (msg: string) => void;
}) {
  const [showTestAccounting, setShowTestAccounting] = useState(false);
  const [changingAccounting, setChangingAccounting] = useState<string | null>(null);
  const [accType, setAccType] = useState<AccountingEntryType>("expense");
  const [accCategory, setAccCategory] = useState("هزینه طراحی و تولید");
  const [accTitle, setAccTitle] = useState("");
  const [accAmount, setAccAmount] = useState("");
  const [accNote, setAccNote] = useState("");

  const orderIncomeEntries = orders
    .filter((o) => o.status === "paid")
    .map((o) => ({
      id: `ORD-${o.id}`,
      type: "income" as const,
      category: "فروش فایل DXF",
      title: `سفارش ${o.id} — ${o.customerName}`,
      amount: o.total,
      date: o.createdAt,
      paymentMethod: o.paymentMethod,
      orderId: o.id,
      isAuto: true,
    }));

  const testAccountingCount = accountingEntries.filter((e) => e.isTest).length;
  const changeAccountingTest = async (id: string, isTest: boolean) => {
    setChangingAccounting(id);
    try {
      const result = await onSetTestFlag(id, isTest);
      onNotify(result.ok ? "وضعیت سند ذخیره شد." : "ذخیره انجام نشد. اتصال مدیریت را بررسی کنید.");
    } finally {
      setChangingAccounting(null);
    }
  };

  const manualRows = accountingEntries
    .filter((e) => !e.isTest)
    .map((e) => ({ ...e, isAuto: false }));
  const allRows = [...orderIncomeEntries, ...manualRows];

  const totalIncome = allRows
    .filter((r) => r.type === "income")
    .reduce((s, r) => s + r.amount, 0);
  const totalExpense = allRows
    .filter((r) => r.type === "expense")
    .reduce((s, r) => s + r.amount, 0);
  const netProfit = totalIncome - totalExpense;
  const pendingReceivables = orders
    .filter((o) => o.status === "pending_verification")
    .reduce((s, o) => s + o.total, 0);

  const methodTotals = orders
    .filter((o) => o.status === "paid")
    .reduce<Record<string, number>>((acc, o) => {
      acc[o.paymentMethod] = (acc[o.paymentMethod] || 0) + o.total;
      return acc;
    }, {});

  const csvCell = (val: string) => {
    const safe = /^[=+\-@\t\r]/.test(val) ? `'${val}` : val;
    return `"${safe.replace(/"/g, '""')}"`;
  };

  const exportCsv = () => {
    const header = ["شناسه", "نوع", "دسته‌بندی", "شرح", "مبلغ (تومان)", "تاریخ", "روش پرداخت"];
    const rows = allRows.map((r) => [
      csvCell(r.id),
      csvCell(r.type === "income" ? "درآمد" : "هزینه"),
      csvCell(r.category),
      csvCell(r.title),
      csvCell(String(r.amount)),
      csvCell(r.date),
      csvCell(r.paymentMethod || "-"),
    ]);
    const csvContent =
      "\uFEFF" +
      [header.map(csvCell).join(","), ...rows.map((row) => row.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tarhdxf-accounting-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("فایل اکسل حسابداری (CSV UTF-8) دانلود شد.");
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-white/10 bg-[#0b0e15] p-4">
        <button
          type="button"
          onClick={() => setShowTestAccounting(!showTestAccounting)}
          className="rounded-xl border border-cyan-400/30 px-3 py-2 text-xs font-bold text-cyan-200 cursor-pointer"
        >
          {showTestAccounting
            ? "بستن آرشیو آزمایشی"
            : `آرشیو اسناد آزمایشی (${testAccountingCount.toLocaleString("fa-IR")})`}
        </button>
        <p className="mt-2 text-xs text-gray-400">
          اسناد آرشیوشده در درآمد، هزینه و خروجی حسابداری محاسبه نمی‌شوند.
        </p>
        {showTestAccounting && (
          <div className="mt-3 space-y-2">
            {accountingEntries
              .filter((e) => e.isTest)
              .map((e) => (
                <div
                  key={e.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/5 p-3 text-xs"
                >
                  <span>
                    {e.title} · {formatToman(e.amount)}
                  </span>
                  <button
                    type="button"
                    disabled={changingAccounting !== null}
                    onClick={() => void changeAccountingTest(e.id, false)}
                    className="text-cyan-300 cursor-pointer"
                  >
                    بازگردانی
                  </button>
                </div>
              ))}
            {!testAccountingCount && (
              <p className="text-xs text-gray-400">سند آزمایشی آرشیوشده‌ای وجود ندارد.</p>
            )}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5">
          <p className="text-xs text-emerald-200">کل درآمدهای ثبت‌شده</p>
          <p className="mt-2 text-xl font-black text-emerald-400 tabular-nums">
            {formatToman(totalIncome)}
          </p>
        </div>
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5">
          <p className="text-xs text-rose-200">کل هزینه‌های ثبت‌شده</p>
          <p className="mt-2 text-xl font-black text-rose-400 tabular-nums">
            {formatToman(totalExpense)}
          </p>
        </div>
        <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-5">
          <p className="text-xs text-cyan-200">مانده پس از هزینه‌های ثبت‌شده</p>
          <p className="mt-2 text-xl font-black text-cyan-300 tabular-nums">
            {formatToman(netProfit)}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5">
          <p className="text-xs text-amber-200">مطالبات در انتظار تایید</p>
          <p className="mt-2 text-xl font-black text-amber-300 tabular-nums">
            {formatToman(pendingReceivables)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const amt = Number(normalizeDigits(accAmount).replace(/[^\d]/g, ""));
            if (!accTitle.trim() || !amt || amt <= 0) return;
            onAddEntry({
              type: accType,
              category: accCategory,
              title: accTitle.trim(),
              amount: amt,
              date: "امروز",
              paymentMethod: "bank_transfer",
              note: accNote.trim() || undefined,
            });
            setAccTitle("");
            setAccAmount("");
            setAccNote("");
            onNotify("سند حسابداری جدید ثبت شد.");
          }}
          className="lg:col-span-4 rounded-2xl border border-white/10 bg-[#0b0e15] p-5 space-y-3 h-fit"
        >
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Plus className="h-4 w-4 text-amber-400" />
            ثبت سند درآمد یا هزینه دستی
          </h2>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setAccType("income")}
              className={`rounded-xl py-2 text-xs font-bold cursor-pointer ${
                accType === "income"
                  ? "bg-emerald-500 text-black"
                  : "bg-white/5 text-gray-300"
              }`}
            >
              درآمد (+)
            </button>
            <button
              type="button"
              onClick={() => setAccType("expense")}
              className={`rounded-xl py-2 text-xs font-bold cursor-pointer ${
                accType === "expense"
                  ? "bg-rose-500 text-white"
                  : "bg-white/5 text-gray-300"
              }`}
            >
              هزینه (-)
            </button>
          </div>

          <select
            value={accCategory}
            onChange={(e) => setAccCategory(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#0d1118] px-3 py-2 text-xs text-white"
          >
            <option value="تبلیغات و اسپانسرینگ">تبلیغات و اسپانسرینگ</option>
            <option value="طراحی اختصاصی">طراحی اختصاصی</option>
            <option value="هزینه طراحی و تولید">هزینه طراحی و تولید</option>
            <option value="سرور و زیرساخت">سرور و زیرساخت</option>
            <option value="بازاریابی و سئو">بازاریابی و سئو</option>
          </select>

          <input
            type="text"
            required
            value={accTitle}
            onChange={(e) => setAccTitle(e.target.value)}
            placeholder="شرح سند (مثلاً: درآمد بنر تبلیغاتی)"
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
          />

          <input
            type="text"
            inputMode="numeric"
            required
            value={accAmount}
            onChange={(e) => setAccAmount(e.target.value)}
            placeholder="مبلغ به تومان"
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
          />

          <input
            type="text"
            value={accNote}
            onChange={(e) => setAccNote(e.target.value)}
            placeholder="توضیحات اختیاری"
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
          />

          <button
            type="submit"
            className="w-full rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-black hover:bg-amber-400 cursor-pointer"
          >
            ثبت در دفتر کل حسابداری
          </button>

          <div className="border-t border-white/10 pt-3 space-y-1.5 text-[11px] text-gray-400">
            <p className="font-bold text-gray-300">تفکیک فروش تاییدشده بر اساس روش پرداخت:</p>
            {(
              [
                ["کارت‌به‌کارت", "card_to_card"],
                ["بیت‌پی", "bitpay"],
                ["زرین‌پال", "zarinpal"],
                ["اسنپ‌پی", "snapp_pay"],
                ["دیجی‌پی", "digipay"],
              ] as const
            ).map(([label, method]) => (
              <div key={method} className="flex justify-between gap-2">
                <span>{label}:</span>
                <span className="text-white tabular-nums">
                  {formatToman(methodTotals[method] || 0)}
                </span>
              </div>
            ))}
          </div>
        </form>

        <div className="lg:col-span-8 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-white">
              دفتر کل تراکنش‌ها ({allRows.length.toLocaleString("fa-IR")})
            </h2>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-black hover:bg-emerald-400 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              خروجی اکسل (CSV)
            </button>
          </div>

          <div className="space-y-2">
            {allRows.map((row) => (
              <div
                key={row.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0b0e15] p-3.5"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        row.type === "income"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-rose-500/20 text-rose-300"
                      }`}
                    >
                      {row.type === "income" ? "درآمد" : "هزینه"}
                    </span>
                    <span className="text-[11px] text-cyan-300">{row.category}</span>
                    <span className="text-[10px] text-gray-500">{row.date}</span>
                  </div>
                  <p className="text-xs font-bold text-white">{row.title}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`text-sm font-black tabular-nums ${
                      row.type === "income" ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {row.type === "income" ? "+" : "-"}
                    {formatToman(row.amount)}
                  </span>
                  {!row.isAuto && (
                    <button
                      type="button"
                      disabled={changingAccounting !== null}
                      onClick={() => void changeAccountingTest(row.id, true)}
                      className="rounded-lg border border-white/15 px-2 py-1 text-[11px] text-gray-300 cursor-pointer"
                    >
                      آرشیو آزمایشی
                    </button>
                  )}
                  {!row.isAuto && (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteEntry(row.id);
                        onNotify("سند دستی حذف شد.");
                      }}
                      className="rounded-lg p-1.5 text-gray-400 hover:text-rose-400 cursor-pointer"
                      title="حذف سند"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

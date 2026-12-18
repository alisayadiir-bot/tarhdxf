"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { formatToman, STATUS_LABELS, useStore } from "@/lib/store";
import { downloadSampleDxf } from "@/lib/dxfGenerator";
import { MachineType } from "@/types";
import {
  Download,
  PenTool,
  Clock,
  CheckCircle2,
  FileCode2,
  Sparkles,
  Upload,
  User,
} from "lucide-react";

type PanelTab = "downloads" | "new-request" | "requests";

function CustomerPanelInner() {
  const searchParams = useSearchParams();
  const { orders, customRequests, submitCustomRequest } = useStore();
  const [activeTab, setActiveTab] = useState<PanelTab>("downloads");
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  // Form state for custom design request
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [title, setTitle] = useState("");
  const [machine, setMachine] = useState<MachineType>("لیزر فایبر");
  const [material, setMaterial] = useState("ورق آهن / فولاد");
  const [thickness, setThickness] = useState("2 میلی‌متر");
  const [dimensions, setDimensions] = useState("1000 × 2000 mm");
  const [budget, setBudget] = useState("500000");
  const [description, setDescription] = useState("");
  const [attachmentName, setAttachmentName] = useState("");

  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab === "new-request" || tab === "requests" || tab === "downloads") {
      setActiveTab(tab);
    }
  }, [searchParams]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !customerName.trim()) return;
    const created = submitCustomRequest({
      customerName,
      customerPhone: customerPhone || "ثبت نشده",
      title,
      machine,
      material,
      thickness,
      dimensions,
      budget: Number(budget) || 0,
      description,
      attachmentName: attachmentName || undefined,
    });
    setSubmittedId(created.id);
    setTitle("");
    setDescription("");
    setAttachmentName("");
    setActiveTab("requests");
  };

  const stepsOrder = ["pending", "designing", "review", "completed"] as const;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-3xl border border-white/10 bg-[#0b0e15] p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-500/30 bg-cyan-500/10">
            <User className="h-6 w-6 text-cyan-400" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white">
              پنل کاربری مشتری
            </h1>
            <p className="text-xs sm:text-sm text-gray-400">
              دانلود آنی طرح‌های خریداری‌شده و ثبت و پیگیری سفارش طراحی اختصاصی
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("downloads")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
              activeTab === "downloads"
                ? "bg-amber-500 text-black"
                : "border border-white/10 bg-white/5 text-gray-300 hover:bg-white/10"
            }`}
          >
            <Download className="h-4 w-4" />
            طرح‌های من ({orders.reduce((s, o) => s + o.items.length, 0)})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("new-request")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
              activeTab === "new-request"
                ? "bg-cyan-400 text-black"
                : "border border-white/10 bg-white/5 text-gray-300 hover:bg-white/10"
            }`}
          >
            <PenTool className="h-4 w-4" />
            ثبت طراحی اختصاصی
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("requests")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
              activeTab === "requests"
                ? "bg-white text-black"
                : "border border-white/10 bg-white/5 text-gray-300 hover:bg-white/10"
            }`}
          >
            <Clock className="h-4 w-4" />
            پیگیری سفارش اختصاصی ({customRequests.length})
          </button>
        </div>
      </div>

      {/* TAB 1: DOWNLOADS */}
      {activeTab === "downloads" && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-12 text-center text-gray-400">
              هنوز طرحی خریداری نکرده‌اید.
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl border border-white/10 bg-[#0b0e15] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3 text-xs">
                  <div className="flex items-center gap-3">
                    <span className="font-[family-name:var(--font-mono)] font-bold text-amber-400">
                      {order.id}
                    </span>
                    <span className="text-gray-400">تاریخ: {order.createdAt}</span>
                  </div>
                  <span className="font-bold text-emerald-400">
                    پرداخت‌شده • {formatToman(order.total)}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {order.items.map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4"
                    >
                      <div className="space-y-1">
                        <h3 className="text-sm font-bold text-white">
                          {item.title}
                        </h3>
                        <span className="inline-block rounded-md bg-white/5 px-2 py-0.5 text-[11px] text-cyan-300">
                          {item.license === "commercial"
                            ? "لایسنس تجاری کارگاهی"
                            : "لایسنس شخصی"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          downloadSampleDxf(
                            `tarhdxf-${item.productId}`,
                            item.pattern
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-black hover:bg-emerald-400 transition cursor-pointer shrink-0"
                      >
                        <Download className="h-4 w-4" />
                        دانلود DXF
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 2: NEW CUSTOM DESIGN REQUEST */}
      {activeTab === "new-request" && (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-white/10 bg-[#0b0e15] p-6 sm:p-8 space-y-6"
        >
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-cyan-400" />
              فرم ثبت سفارش طراحی اختصاصی DXF
            </h2>
            <p className="text-xs text-gray-400">
              مشخصات کار خود را وارد کنید؛ درخواست شما بلافاصله در پنل مدیریت نمایش داده می‌شود.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs text-gray-300">نام شما یا نام کارگاه *</label>
              <input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="مثلاً: صنایع فلزی پارس"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-gray-300">شماره تماس / واتساپ</label>
              <input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="0912..."
                dir="ltr"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white text-right focus:border-cyan-400/60 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs text-gray-300">عنوان طرح درخواستی *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثلاً: طراحی نرده تراس با طرح اسلیمی و لوگوی اختصاصی"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-gray-300">نوع دستگاه برش</label>
              <select
                value={machine}
                onChange={(e) => setMachine(e.target.value as MachineType)}
                className="w-full rounded-xl border border-white/10 bg-[#101521] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
              >
                <option value="لیزر فایبر">لیزر فایبر (فلزات)</option>
                <option value="لیزر CO2">لیزر CO2 (چوب / پلکسی)</option>
                <option value="CNC روتر">CNC روتر</option>
                <option value="پلاسما">پلاسما</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-gray-300">جنس متریال</label>
              <input
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-gray-300">ضخامت ورق</label>
              <input
                value={thickness}
                onChange={(e) => setThickness(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-gray-300">ابعاد دقیق (میلی‌متر)</label>
              <input
                value={dimensions}
                onChange={(e) => setDimensions(e.target.value)}
                dir="ltr"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white text-right font-[family-name:var(--font-mono)] focus:border-cyan-400/60 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-gray-300">بودجه پیشنهادی (تومان)</label>
              <input
                type="number"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-gray-300">
                فایل نمونه یا اسکیس اولیه (اختیاری)
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-white/20 bg-white/[0.02] px-3.5 py-2.5 text-xs text-gray-300 hover:border-cyan-400/50">
                <Upload className="h-4 w-4 text-cyan-400" />
                <span>
                  {attachmentName || "انتخاب تصویر یا فایل نمونه..."}
                </span>
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) =>
                    setAttachmentName(e.target.files?.[0]?.name || "")
                  }
                />
              </label>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs text-gray-300">توضیحات فنی و جزئیات</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="محل پیچ و جوش، فاصله استاندارد خطوط، شعاع فرز و هر نکته مهم دیگر..."
                className="w-full rounded-xl border border-white/10 bg-white/5 p-3.5 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 px-6 py-3.5 text-sm font-bold text-black shadow-[0_0_25px_rgba(34,211,238,0.25)] hover:brightness-110 transition cursor-pointer"
          >
            <PenTool className="h-4 w-4" />
            ارسال سفارش طراحی اختصاصی
          </button>
        </form>
      )}

      {/* TAB 3: TRACK CUSTOM REQUESTS */}
      {activeTab === "requests" && (
        <div className="space-y-4">
          {submittedId && (
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>
                سفارش طراحی اختصاصی شما با کد{" "}
                <strong className="font-[family-name:var(--font-mono)]">
                  {submittedId}
                </strong>{" "}
                ثبت شد و به پنل مدیریت ارسال گردید.
              </span>
            </div>
          )}

          {customRequests.map((req) => {
            const st = STATUS_LABELS[req.status];
            const currentIdx = stepsOrder.indexOf(req.status);
            return (
              <div
                key={req.id}
                className="rounded-2xl border border-white/10 bg-[#0b0e15] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-[family-name:var(--font-mono)] text-xs font-bold text-cyan-400">
                        {req.id}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${st.color}`}
                      >
                        {st.label}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-white">{req.title}</h3>
                    <p className="text-xs text-gray-400">
                      {req.machine} • {req.material} ({req.thickness}) • ابعاد:{" "}
                      <span dir="ltr" className="font-[family-name:var(--font-mono)]">
                        {req.dimensions}
                      </span>
                    </p>
                  </div>

                  <div className="text-left text-xs space-y-1">
                    <div className="text-gray-400">
                      بودجه پیشنهادی: {formatToman(req.budget)}
                    </div>
                    {req.quotedPrice && (
                      <div className="font-bold text-amber-400">
                        قیمت نهایی طراح: {formatToman(req.quotedPrice)}
                      </div>
                    )}
                  </div>
                </div>

                {/* Progress Steps */}
                <div className="grid grid-cols-4 gap-2 pt-1">
                  {stepsOrder.map((step, idx) => (
                    <div key={step} className="space-y-1.5">
                      <div
                        className={`h-1.5 rounded-full ${
                          idx <= currentIdx ? "bg-cyan-400" : "bg-white/10"
                        }`}
                      />
                      <span
                        className={`block text-[10px] ${
                          idx <= currentIdx ? "text-cyan-300" : "text-gray-500"
                        }`}
                      >
                        {STATUS_LABELS[step].label}
                      </span>
                    </div>
                  ))}
                </div>

                {req.designerNote && (
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs text-gray-300">
                    <strong className="text-amber-300">پیام طراح: </strong>
                    {req.designerNote}
                  </div>
                )}

                {req.readyFileName && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                    <div className="flex items-center gap-2 text-xs text-emerald-300">
                      <FileCode2 className="h-4 w-4" />
                      <span>فایل آماده برش: {req.readyFileName}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        downloadSampleDxf(req.readyFileName!, "islamic")
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-black hover:bg-emerald-400 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      دانلود فایل اختصاصی
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function CustomerPanelPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-gray-400">
          در حال بارگذاری پنل مشتری...
        </div>
      }
    >
      <CustomerPanelInner />
    </Suspense>
  );
}

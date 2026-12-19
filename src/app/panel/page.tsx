"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  formatToman,
  ORDER_STATUS_LABELS,
  STATUS_LABELS,
  useStore,
} from "@/lib/store";
import { downloadSampleDxf } from "@/lib/dxfGenerator";
import { MachineType } from "@/types";
import {
  Download,
  PenTool,
  Clock,
  CheckCircle2,
  FileCode2,
  Lock,
  LogIn,
  LogOut,
  UserPlus,
  User,
  XCircle,
  RefreshCw,
} from "lucide-react";

type PanelTab = "downloads" | "new-request" | "requests";

function CustomerPanelInner() {
  const searchParams = useSearchParams();
  const {
    products,
    orders,
    customRequests,
    submitCustomRequest,
    currentUser,
    registerUser,
    loginUser,
    logoutUser,
    isSupabaseConnected,
    refreshOrdersFromSupabase,
  } = useStore();

  const [activeTab, setActiveTab] = useState<PanelTab>("downloads");
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  // Auth form state
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authName, setAuthName] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState("");

  // Custom design form state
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

  useEffect(() => {
    if (currentUser) {
      setCustomerName((prev) => prev || currentUser.name);
      setCustomerPhone((prev) => prev || currentUser.phone);
    }
  }, [currentUser]);

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    const res =
      authMode === "register"
        ? registerUser(authName, authPhone, authPassword)
        : loginUser(authPhone, authPassword);
    if (!res.ok && res.error) {
      setAuthError(res.error);
    } else {
      setAuthPassword("");
    }
  };

  const handleSubmitRequest = (e: React.FormEvent) => {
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

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 my-6">
      <div className="rounded-3xl bg-[#090c12] text-gray-100 p-5 sm:p-8 shadow-xl space-y-8">
      {/* Header + Auth Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-white/10 pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            پنل کاربری و <span className="text-amber-400">سفارش‌های من</span>
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            پیگیری تایید پرداخت کارت‌به‌کارت، دانلود فایل‌های DXF تاییدشده و ثبت سفارش اختصاصی
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "downloads", label: "سفارش‌ها و دانلودها", icon: Download },
              { id: "new-request", label: "سفارش طراحی اختصاصی", icon: PenTool },
              { id: "requests", label: "پیگیری طراحی اختصاصی", icon: Clock },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as PanelTab)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                  activeTab === t.id
                    ? "bg-amber-500 text-black"
                    : "border border-white/10 bg-white/5 text-gray-300 hover:text-white"
                }`}
              >
                <t.icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* User Login / Account Card */}
      {currentUser ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
              <User className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">
                خوش آمدید، {currentUser.name}
              </p>
              <p className="text-xs text-gray-400">
                شماره موبایل: {currentUser.phone} • عضویت: {currentUser.createdAt}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={logoutUser}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-gray-300 hover:text-white cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            خروج از حساب
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-cyan-500/25 bg-[#0b0e15] p-5">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <LogIn className="h-4 w-4 text-cyan-400" />
                ورود یا ثبت‌نام سریع کارگاهی
              </div>
              <p className="text-xs text-gray-400">
                برای ذخیره دائمی سوابق خرید و دسترسی سریع به فایل‌ها، وارد حساب کاربری خود شوید.
              </p>
            </div>

            <form
              onSubmit={handleAuthSubmit}
              className="flex flex-wrap items-center gap-2"
            >
              <div className="flex rounded-xl border border-white/10 bg-white/5 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("login");
                    setAuthError("");
                  }}
                  className={`rounded-lg px-3 py-1.5 font-semibold cursor-pointer ${
                    authMode === "login" ? "bg-cyan-400 text-black" : "text-gray-400"
                  }`}
                >
                  ورود
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("register");
                    setAuthError("");
                  }}
                  className={`rounded-lg px-3 py-1.5 font-semibold cursor-pointer ${
                    authMode === "register" ? "bg-cyan-400 text-black" : "text-gray-400"
                  }`}
                >
                  ثبت‌نام
                </button>
              </div>

              {authMode === "register" && (
                <input
                  type="text"
                  required
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  placeholder="نام و نام خانوادگی"
                  className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-gray-500 focus:border-cyan-400 focus:outline-none"
                />
              )}
              <input
                type="tel"
                required
                value={authPhone}
                onChange={(e) => setAuthPhone(e.target.value)}
                placeholder="شماره موبایل"
                className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-gray-500 focus:border-cyan-400 focus:outline-none"
              />
              <input
                type="password"
                required
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="رمز عبور"
                className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-gray-500 focus:border-cyan-400 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-400 px-4 py-2 text-xs font-bold text-black hover:bg-cyan-300 cursor-pointer"
              >
                {authMode === "register" ? (
                  <>
                    <UserPlus className="h-3.5 w-3.5" />
                    ثبت‌نام
                  </>
                ) : (
                  <>
                    <LogIn className="h-3.5 w-3.5" />
                    ورود
                  </>
                )}
              </button>
            </form>
          </div>
          {authError && (
            <p className="mt-2 text-xs text-rose-400">{authError}</p>
          )}
        </div>
      )}

      {/* TAB 1: ORDERS & DOWNLOADS */}
      {activeTab === "downloads" && (
        <div className="space-y-4">
          {isSupabaseConnected && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => void refreshOrdersFromSupabase()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-2 text-xs font-bold text-cyan-300 hover:bg-cyan-500/20 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                بروزرسانی وضعیت پرداخت از سرور
              </button>
            </div>
          )}
          {orders.length === 0 ? (
            <div className="rounded-3xl border border-white/10 bg-[#0b0e15] p-12 text-center text-sm text-gray-400">
              هنوز سفارشی ثبت نکرده‌اید.
            </div>
          ) : (
            orders.map((order) => {
              const st = ORDER_STATUS_LABELS[order.status];
              return (
                <div
                  key={order.id}
                  className="rounded-2xl border border-white/10 bg-[#0b0e15] p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <span className="font-[family-name:var(--font-mono)] font-bold text-amber-300">
                        {order.id}
                      </span>
                      <span className="text-gray-400">تاریخ: {order.createdAt}</span>
                      <span className="text-gray-400">
                        کد پیگیری کارت‌به‌کارت:{" "}
                        <strong className="text-white font-[family-name:var(--font-mono)]">
                          {order.trackingCode}
                        </strong>{" "}
                        (کارت *{order.cardLast4})
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-amber-400 tabular-nums">
                        {formatToman(order.total)}
                      </span>
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-semibold ${st.badge}`}
                      >
                        {st.label}
                      </span>
                    </div>
                  </div>

                  {order.status === "pending_verification" && (
                    <div className="flex items-center gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
                      <Lock className="h-4 w-4 shrink-0 text-amber-400" />
                      <span>
                        فیش واریزی شما ثبت شده است. به محض تایید پرداخت توسط مدیر در پنل مدیریت، دکمه‌های دانلود زیر فعال می‌شوند.
                      </span>
                    </div>
                  )}

                  {order.status === "rejected" && (
                    <div className="flex items-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
                      <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                      <span>
                        پرداخت این سفارش تایید نشد.{" "}
                        {order.adminNote ? `توضیح مدیر: ${order.adminNote}` : "لطفاً با پشتیبانی تماس بگیرید."}
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {order.items.map((item) => (
                      <div
                        key={item.productId}
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3.5"
                      >
                        <div className="flex items-center gap-3">
                          <div className="rounded-lg bg-cyan-500/15 p-2 text-cyan-300">
                            <FileCode2 className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-white">{item.title}</p>
                            <p className="text-xs text-gray-400">
                              لایسنس: {item.license === "commercial" ? "تجاری کارگاهی" : "شخصی"}
                            </p>
                          </div>
                        </div>

                        {order.status === "paid" ? (() => {
                          const realUrl = products.find((p) => p.id === item.productId)?.dxfFileUrl;
                          return realUrl ? (
                            <a
                              href={realUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              download
                              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-black hover:bg-emerald-400 transition shrink-0"
                            >
                              <Download className="h-3.5 w-3.5" />
                              دانلود فایل اصلی
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                downloadSampleDxf(`${item.productId}.dxf`, item.pattern)
                              }
                              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-black hover:bg-emerald-400 transition cursor-pointer shrink-0"
                            >
                              <Download className="h-3.5 w-3.5" />
                              دانلود DXF
                            </button>
                          );
                        })() : (
                          <span className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-gray-400 shrink-0">
                            <Lock className="h-3.5 w-3.5" />
                            قفل (در انتظار تایید)
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: NEW CUSTOM DESIGN REQUEST */}
      {activeTab === "new-request" && (
        <form
          onSubmit={handleSubmitRequest}
          className="rounded-3xl border border-white/10 bg-[#0b0e15] p-6 sm:p-8 space-y-5"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">نام / نام کارگاه *</label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="مثلاً کارگاه فلزکاری آرمان"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white focus:border-amber-500/50 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">شماره تماس / تلگرام *</label>
              <input
                type="text"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="0912..."
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white focus:border-amber-500/50 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-gray-400 mb-1.5">عنوان طرح درخواستی *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثلاً درب حیاطی دو لت با طرح هندسی مدرن"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white focus:border-amber-500/50 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">نوع دستگاه</label>
              <select
                value={machine}
                onChange={(e) => setMachine(e.target.value as MachineType)}
                className="w-full rounded-xl border border-white/10 bg-[#0d1118] px-4 py-2.5 text-sm text-white focus:border-amber-500/50 focus:outline-none"
              >
                <option value="لیزر فایبر">لیزر فایبر</option>
                <option value="لیزر CO2">لیزر CO2</option>
                <option value="CNC روتر">CNC روتر</option>
                <option value="پلاسما">پلاسما</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">جنس و ضخامت ورق</label>
              <input
                type="text"
                value={`${material} - ${thickness}`}
                onChange={(e) => {
                  setMaterial(e.target.value);
                  setThickness("");
                }}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white focus:border-amber-500/50 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">ابعاد دقیق (میلی‌متر)</label>
              <input
                type="text"
                value={dimensions}
                onChange={(e) => setDimensions(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white focus:border-amber-500/50 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">بودجه پیشنهادی (تومان)</label>
              <input
                type="number"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white focus:border-amber-500/50 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-gray-400 mb-1.5">توضیحات فنی</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="جزئیات طرح، محل قفل، فاصله پل‌ها و..."
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white focus:border-amber-500/50 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-3 text-sm font-bold text-black hover:brightness-110 transition cursor-pointer"
          >
            ثبت درخواست طراحی اختصاصی
          </button>
        </form>
      )}

      {/* TAB 3: CUSTOM REQUESTS TRACKING */}
      {activeTab === "requests" && (
        <div className="space-y-4">
          {submittedId && (
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-300">
              <CheckCircle2 className="h-5 w-5" />
              درخواست شما با کد <strong>{submittedId}</strong> ثبت شد.
            </div>
          )}

          {customRequests.map((req) => {
            const st = STATUS_LABELS[req.status];
            return (
              <div
                key={req.id}
                className="rounded-2xl border border-white/10 bg-[#0b0e15] p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-[family-name:var(--font-mono)] text-xs text-cyan-300">
                      {req.id}
                    </span>
                    <h3 className="text-base font-bold text-white mt-0.5">{req.title}</h3>
                  </div>
                  <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${st.badge}`}>
                    {st.label}
                  </span>
                </div>
                <p className="text-xs text-gray-400">
                  دستگاه: {req.machine} • ابعاد: {req.dimensions} • تاریخ: {req.createdAt}
                </p>
                {req.designerNote && (
                  <p className="rounded-xl bg-white/[0.03] border border-white/10 p-3 text-xs text-gray-300">
                    پیام طراح: {req.designerNote}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
      </div>
    </div>
  );
}

export default function CustomerPanelPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-[#424750]">
          در حال بارگذاری پنل کاربری...
        </div>
      }
    >
      <CustomerPanelInner />
    </Suspense>
  );
}

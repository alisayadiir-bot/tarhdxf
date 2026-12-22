"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { formatToman, useStore } from "@/lib/store";
import { getSignedDxfDownloadUrl, getSupabaseConfig, verifyBitpayPayment, verifyZarinpalPayment } from "@/lib/db";
import { normalizeDigits } from "@/lib/smsParser";
import { CustomOrderStatus, MachineType, OrderStatus } from "@/types";
import DxfSvgThumb from "@/components/DxfSvgThumb";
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
  Heart,
  ShoppingCart,
  Trash2,
} from "lucide-react";

type PanelTab = "downloads" | "wishlist" | "new-request" | "requests";

function normalizePhone(input?: string): string {
  if (!input) return "";
  let digits = normalizeDigits(input).replace(/[^\d]/g, "");
  if (digits.startsWith("0098")) digits = "0" + digits.slice(4);
  else if (digits.startsWith("98") && digits.length >= 12) digits = "0" + digits.slice(2);
  else if (digits.length === 10 && digits.startsWith("9")) digits = "0" + digits;
  return digits;
}

const LIGHT_ORDER_STATUS_LABELS: Record<
  OrderStatus,
  { label: string; badge: string }
> = {
  pending_verification: {
    label: "در انتظار تایید پرداخت مدیر",
    badge: "border-amber-300 bg-amber-50 text-amber-800",
  },
  paid: {
    label: "تایید شده • آماده دانلود",
    badge: "border-emerald-300 bg-emerald-50 text-emerald-800",
  },
  rejected: {
    label: "رد شده • نیاز به بررسی",
    badge: "border-rose-300 bg-rose-50 text-rose-800",
  },
};

const LIGHT_REQUEST_STATUS_LABELS: Record<
  CustomOrderStatus,
  { label: string; badge: string }
> = {
  pending: {
    label: "در انتظار بررسی مهندس",
    badge: "border-amber-300 bg-amber-50 text-amber-800",
  },
  designing: {
    label: "در حال طراحی DXF",
    badge: "border-cyan-300 bg-cyan-50 text-cyan-800",
  },
  review: {
    label: "آماده تایید مشتری",
    badge: "border-purple-300 bg-purple-50 text-purple-800",
  },
  completed: {
    label: "تکمیل‌شده • آماده دانلود",
    badge: "border-emerald-300 bg-emerald-50 text-emerald-800",
  },
};

function CustomerPanelInner() {
  const searchParams = useSearchParams();
  const {
    products,
    orders,
    paymentSettings,
    applyVerifiedPayment,
    customRequests,
    submitCustomRequest,
    currentUser,
    registerUser,
    loginUser,
    logoutUser,
    isSupabaseConnected,
    refreshOrdersFromSupabase,
    wishlistIds,
    toggleWishlist,
    addToCart,
    setIsCartOpen,
  } = useStore();

  const [activeTab, setActiveTab] = useState<PanelTab>("downloads");
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [gatewayBanner, setGatewayBanner] = useState<{
    type: "verifying" | "success" | "error";
    message: string;
    refId?: string | number | null;
    orderId?: string;
  } | null>(null);
  const [verifiedAuthority, setVerifiedAuthority] = useState<string | null>(null);
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<{ orderId: string; message: string } | null>(null);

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
    if (
      tab === "new-request" ||
      tab === "requests" ||
      tab === "downloads" ||
      tab === "wishlist"
    ) {
      setActiveTab(tab);
    }
  }, [searchParams]);

  useEffect(() => {
    const gateway = searchParams.get("gateway");
    if (gateway !== "zarinpal" && gateway !== "bitpay") return;

    const orderId = searchParams.get("orderId") || "";
    const cfg = getSupabaseConfig(paymentSettings);

    if (gateway === "bitpay") {
      const transId = searchParams.get("trans_id") || "";
      const idGet = searchParams.get("id_get") || "";
      const key = `bitpay:${orderId}:${transId}:${idGet}`;
      if (verifiedAuthority === key) return;

      if (!cfg || !orderId || !transId || !idGet) {
        setGatewayBanner({
          type: "error",
          orderId,
          message: "اطلاعات بازگشت از درگاه بیت‌پی کامل نیست یا پرداخت لغو شده است.",
        });
        return;
      }

      setVerifiedAuthority(key);

      setGatewayBanner({
        type: "verifying",
        orderId,
        message: "در حال تایید پرداخت از طریق بیت‌پی...",
      });

      void verifyBitpayPayment(cfg, { orderId, transId, idGet }).then(async (res) => {
        if (res.ok && res.paid) {
          applyVerifiedPayment(orderId, res.refId);
          await refreshOrdersFromSupabase();
          setGatewayBanner({
            type: "success",
            orderId,
            refId: res.refId,
            message: "پرداخت شما با موفقیت در بیت‌پی تایید شد و لینک دانلود فایل‌ها فعال است.",
          });
        } else {
          setGatewayBanner({
            type: "error",
            orderId,
            message: res.error || "تایید پرداخت بیت‌پی ناموفق بود.",
          });
        }
      });
      return;
    }

    const authority = searchParams.get("Authority") || "";
    const status = searchParams.get("Status") || "";
    const key = `zarinpal:${orderId}:${authority}:${status}`;
    if (verifiedAuthority === key) return;

    if (status !== "OK") {
      setVerifiedAuthority(key);
      setGatewayBanner({
        type: "error",
        orderId,
        message: "پرداخت در درگاه زرین‌پال لغو شد یا ناموفق بود.",
      });
      return;
    }

    if (!cfg || !orderId || !authority) {
      setGatewayBanner({
        type: "error",
        orderId,
        message: "اطلاعات بازگشت از درگاه کامل نیست یا اتصال Supabase فعال نیست.",
      });
      return;
    }

    setVerifiedAuthority(key);

    setGatewayBanner({
      type: "verifying",
      orderId,
      message: "در حال تایید پرداخت از طریق زرین‌پال...",
    });

    void verifyZarinpalPayment(cfg, { orderId, authority }).then(async (res) => {
      if (res.ok && res.paid) {
        applyVerifiedPayment(orderId, res.refId);
        await refreshOrdersFromSupabase();
        setGatewayBanner({
          type: "success",
          orderId,
          refId: res.refId,
          message: "پرداخت شما با موفقیت تایید شد و لینک دانلود فایل‌ها فعال است.",
        });
      } else {
        setGatewayBanner({
          type: "error",
          orderId,
          message: res.error || "تایید پرداخت ناموفق بود.",
        });
      }
    });
  }, [searchParams, paymentSettings, verifiedAuthority, refreshOrdersFromSupabase, applyVerifiedPayment]);

  useEffect(() => {
    if (currentUser) {
      setCustomerName((prev) => prev || currentUser.name);
      setCustomerPhone((prev) => prev || currentUser.phone);
    }
  }, [currentUser]);

  // Privacy: strictly show only the logged-in customer's orders
  const userOrders = useMemo(() => {
    if (!currentUser) return [];
    const userPhoneNorm = normalizePhone(currentUser.phone);
    return orders.filter(
      (o) =>
        o.userId === currentUser.id ||
        (userPhoneNorm !== "" &&
          normalizePhone(o.customerPhone) === userPhoneNorm)
    );
  }, [orders, currentUser]);

  const userRequests = useMemo(() => {
    if (!currentUser) return [];
    const userPhoneNorm = normalizePhone(currentUser.phone);
    return customRequests.filter(
      (r) =>
        userPhoneNorm !== "" &&
        normalizePhone(r.customerPhone) === userPhoneNorm
    );
  }, [customRequests, currentUser]);

  const downloadPurchasedFile = async (orderId: string, productId: string) => {
    const key = `${orderId}:${productId}`;
    const product = products.find((p) => p.id === productId);
    if (!product) {
      setDownloadError({ orderId, message: "اطلاعات این طرح پیدا نشد. صفحه را تازه‌سازی کنید." });
      return;
    }

    setDownloadError(null);
    if (product.privateFilePath) {
      const cfg = getSupabaseConfig(paymentSettings);
      const order = orders.find((item) => item.id === orderId);
      if (!cfg || !order) {
        setDownloadError({ orderId, message: "برای دریافت امن فایل، اتصال سفارش به سرور کامل نیست." });
        return;
      }
      setDownloadingKey(key);
      try {
        const result = await getSignedDxfDownloadUrl(cfg, {
          orderId,
          productId,
          customerPhone: order.customerPhone,
        });
        if (!result.ok || !result.signedUrl) {
          setDownloadError({ orderId, message: result.error || "لینک امن دانلود ساخته نشد." });
          return;
        }
        window.location.assign(result.signedUrl);
      } finally {
        setDownloadingKey(null);
      }
      return;
    }

    if (product.dxfFileUrl) {
      window.open(product.dxfFileUrl, "_blank", "noopener,noreferrer");
      return;
    }

    setDownloadError({
      orderId,
      message: `فایل اصلی طرح «${product.title}» هنوز در پنل مدیریت بارگذاری نشده است. سفارش پرداخت‌شده است؛ لطفاً فایل محصول را در پنل مدیریت اضافه کنید.`,
    });
  };

  const wishlistProducts = useMemo(
    () => products.filter((p) => wishlistIds.includes(p.id)),
    [products, wishlistIds]
  );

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
      <div className="rounded-3xl border border-[#e0e0e2] bg-white text-[#0c0c0c] p-5 sm:p-8 shadow-sm space-y-6">
        {gatewayBanner && (
          <div
            className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-2xl border p-4 text-xs sm:text-sm font-semibold ${
              gatewayBanner.type === "success"
                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                : gatewayBanner.type === "error"
                  ? "border-rose-300 bg-rose-50 text-rose-900"
                  : "border-amber-300 bg-amber-50 text-amber-900"
            }`}
          >
            <div className="flex items-center gap-2">
              {gatewayBanner.type === "success" ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
              ) : gatewayBanner.type === "error" ? (
                <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
              ) : (
                <RefreshCw className="h-5 w-5 shrink-0 animate-spin text-amber-600" />
              )}
              <span>{gatewayBanner.message}</span>
            </div>
            <div className="flex items-center gap-3 text-xs font-bold shrink-0">
              {gatewayBanner.orderId && (
                <span className="font-[family-name:var(--font-mono)]">
                  سفارش: {gatewayBanner.orderId}
                </span>
              )}
              {gatewayBanner.refId && (
                <span className="font-[family-name:var(--font-mono)]">
                  کد پیگیری: {String(gatewayBanner.refId)}
                </span>
              )}
            </div>
          </div>
        )}
        {/* Header + Navigation Tabs */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-[#f0f0f1] pb-5">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-[#0c0c0c]">
              پنل کاربری و{" "}
              <span style={{ color: "var(--dk-red, #ef394e)" }}>
                سفارش‌های من
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-[#62666d] mt-1">
              پیگیری تایید پرداخت، دانلود فایل‌های DXF تاییدشده، مدیریت علاقه‌مندی‌ها و سفارش طراحی اختصاصی
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              {
                id: "downloads",
                label: "سفارش‌ها و دانلودها",
                icon: Download,
              },
              {
                id: "wishlist",
                label: `علاقه‌مندی‌ها (${wishlistProducts.length.toLocaleString("fa-IR")})`,
                icon: Heart,
              },
              {
                id: "new-request",
                label: "سفارش طراحی اختصاصی",
                icon: PenTool,
              },
              {
                id: "requests",
                label: "پیگیری طراحی اختصاصی",
                icon: Clock,
              },
            ].map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id as PanelTab)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                    active
                      ? "text-white shadow-xs"
                      : "border border-[#e0e0e2] bg-[#f5f5f7] text-[#424750] hover:border-[#ef394e]/40 hover:text-[#ef394e]"
                  }`}
                  style={
                    active
                      ? { backgroundColor: "var(--dk-red, #ef394e)" }
                      : undefined
                  }
                >
                  <t.icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* User Login / Account Card */}
        {currentUser ? (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-5 py-3.5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <User className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-[#0c0c0c]">
                  خوش آمدید، {currentUser.name}
                </p>
                <p className="text-xs text-[#62666d]">
                  شماره موبایل:{" "}
                  <span dir="ltr" className="font-[family-name:var(--font-mono)]">
                    {currentUser.phone}
                  </span>{" "}
                  • عضویت: {currentUser.createdAt}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={logoutUser}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#e0e0e2] bg-white px-3.5 py-2 text-xs font-bold text-[#424750] hover:text-[#ef394e] hover:border-[#ef394e]/40 transition cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              خروج از حساب
            </button>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#e0e0e2] bg-[#f5f5f7] p-5">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#0c0c0c]">
                  <LogIn
                    className="h-4 w-4"
                    style={{ color: "var(--dk-red, #ef394e)" }}
                  />
                  ورود یا ثبت‌نام سریع کارگاهی
                </div>
                <p className="text-xs text-[#62666d]">
                  برای حفظ حریم خصوصی، مشاهده سفارش‌ها و دانلود فایل‌های خریداری‌شده، وارد حساب کاربری خود شوید.
                </p>
              </div>

              <form
                onSubmit={handleAuthSubmit}
                className="flex flex-wrap items-center gap-2"
              >
                <div className="flex rounded-xl border border-[#e0e0e2] bg-white p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("login");
                      setAuthError("");
                    }}
                    className={`rounded-lg px-3 py-1.5 font-bold cursor-pointer transition ${
                      authMode === "login"
                        ? "text-white"
                        : "text-[#62666d]"
                    }`}
                    style={
                      authMode === "login"
                        ? { backgroundColor: "var(--dk-red, #ef394e)" }
                        : undefined
                    }
                  >
                    ورود
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("register");
                      setAuthError("");
                    }}
                    className={`rounded-lg px-3 py-1.5 font-bold cursor-pointer transition ${
                      authMode === "register"
                        ? "text-white"
                        : "text-[#62666d]"
                    }`}
                    style={
                      authMode === "register"
                        ? { backgroundColor: "var(--dk-red, #ef394e)" }
                        : undefined
                    }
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
                    className="rounded-xl border border-[#e0e0e2] bg-white px-3 py-2 text-xs text-[#0c0c0c] placeholder:text-[#81858b] focus:border-[#ef394e] focus:outline-none"
                  />
                )}
                <input
                  type="tel"
                  required
                  value={authPhone}
                  onChange={(e) => setAuthPhone(e.target.value)}
                  placeholder="شماره موبایل"
                  className="rounded-xl border border-[#e0e0e2] bg-white px-3 py-2 text-xs text-[#0c0c0c] placeholder:text-[#81858b] focus:border-[#ef394e] focus:outline-none"
                />
                <input
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="رمز عبور"
                  className="rounded-xl border border-[#e0e0e2] bg-white px-3 py-2 text-xs text-[#0c0c0c] placeholder:text-[#81858b] focus:border-[#ef394e] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white hover:opacity-90 transition cursor-pointer"
                  style={{ backgroundColor: "var(--dk-red, #ef394e)" }}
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
              <p className="mt-2 text-xs font-semibold text-[#ef394e]">
                {authError}
              </p>
            )}
          </div>
        )}

        {/* TAB 1: ORDERS & DOWNLOADS */}
        {activeTab === "downloads" && (
          <div className="space-y-4">
            {currentUser && isSupabaseConnected && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => void refreshOrdersFromSupabase()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#e0e0e2] bg-[#f5f5f7] px-3.5 py-2 text-xs font-bold text-[#424750] hover:border-[#ef394e]/40 hover:text-[#ef394e] transition cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  بروزرسانی وضعیت پرداخت از سرور
                </button>
              </div>
            )}

            {!currentUser ? (
              <div className="rounded-2xl border border-dashed border-[#d0d0d5] bg-[#f5f5f7] p-12 text-center space-y-2">
                <Lock className="mx-auto h-8 w-8 text-[#81858b]" />
                <p className="text-sm font-bold text-[#0c0c0c]">
                  برای مشاهده سفارش‌های خود وارد حساب کاربری شوید.
                </p>
                <p className="text-xs text-[#62666d]">
                  اطلاعات خرید و لینک دانلود هر مشتری فقط در حساب کاربری خودش نمایش داده می‌شود.
                </p>
              </div>
            ) : userOrders.length === 0 ? (
              <div className="rounded-2xl border border-[#e0e0e2] bg-[#f5f5f7] p-12 text-center space-y-3">
                <p className="text-sm font-bold text-[#424750]">
                  هنوز سفارشی با حساب کاربری شما ثبت نشده است.
                </p>
                <Link
                  href="/#catalog"
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white hover:opacity-90 transition"
                  style={{ backgroundColor: "var(--dk-red, #ef394e)" }}
                >
                  مشاهده طرح‌های آماده DXF
                </Link>
              </div>
            ) : (
              userOrders.map((order) => {
                const st = LIGHT_ORDER_STATUS_LABELS[order.status];
                return (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-[#e0e0e2] bg-[#f5f5f7] p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e0e0e2] pb-3">
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <span
                          className="font-[family-name:var(--font-mono)] font-bold"
                          style={{ color: "var(--dk-red, #ef394e)" }}
                        >
                          {order.id}
                        </span>
                        <span className="text-[#62666d]">
                          تاریخ: {order.createdAt}
                        </span>
                        <span className="text-[#62666d]">
                          روش پرداخت: {order.paymentMethod === "bitpay"
                            ? "بیت‌پی"
                            : order.paymentMethod === "zarinpal"
                              ? "زرین‌پال"
                              : order.paymentMethod === "card_to_card"
                                ? "کارت‌به‌کارت"
                                : order.paymentMethod}{" "}
                          {order.trackingCode && <>• کد پیگیری: {" "}
                          <strong className="text-[#0c0c0c] font-[family-name:var(--font-mono)]">
                            {order.trackingCode}
                          </strong>{" "}
                          {order.paymentMethod === "card_to_card" && order.cardLast4 && `(کارت *${order.cardLast4})`}</>}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-[#0c0c0c] tabular-nums">
                          {formatToman(order.total)}
                        </span>
                        <span
                          className={`rounded-full border px-3 py-1 text-xs font-bold ${st.badge}`}
                        >
                          {st.label}
                        </span>
                      </div>
                    </div>

                    {order.status === "pending_verification" && (
                      <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
                        <Lock className="h-4 w-4 shrink-0 text-amber-600" />
                        <span>
                          {order.paymentMethod === "card_to_card"
                            ? "فیش واریزی شما ثبت شده است. پس از تایید مدیر، دانلود فایل‌ها فعال می‌شود."
                            : "وضعیت پرداخت هنوز از درگاه تایید نشده است. دکمه بروزرسانی را بزنید؛ اگر همچنان منتظر ماند با پشتیبانی تماس بگیرید."}
                        </span>
                      </div>
                    )}

                    {order.status === "rejected" && (
                      <div className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs text-rose-900">
                        <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                        <span>
                          پرداخت این سفارش تایید نشد.{" "}
                          {order.adminNote
                            ? `توضیح مدیر: ${order.adminNote}`
                            : "لطفاً با پشتیبانی تماس بگیرید."}
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {order.items.map((item) => (
                        <div
                          key={item.productId}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[#e0e0e2] bg-white p-3.5"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="rounded-lg bg-[#ef394e]/10 p-2 text-[#ef394e] shrink-0">
                              <FileCode2 className="h-5 w-5" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[#0c0c0c] truncate">
                                {item.title}
                              </p>
                              <p className="text-xs text-[#62666d]">
                                لایسنس:{" "}
                                {item.license === "commercial"
                                  ? "تجاری کارگاهی"
                                  : "شخصی"}
                              </p>
                            </div>
                          </div>

                          {order.status === "paid" ? (
                            <button
                              type="button"
                              disabled={downloadingKey === `${order.id}:${item.productId}`}
                              onClick={() => void downloadPurchasedFile(order.id, item.productId)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition cursor-pointer disabled:opacity-60 shrink-0"
                            >
                              <Download className="h-3.5 w-3.5" />
                              {downloadingKey === `${order.id}:${item.productId}` ? "آماده‌سازی دانلود..." : "دانلود فایل خریداری‌شده"}
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-xl border border-[#e0e0e2] bg-[#f5f5f7] px-3 py-2 text-xs font-semibold text-[#62666d] shrink-0">
                              <Lock className="h-3.5 w-3.5" />
                              قفل (در انتظار تایید)
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                    {downloadError?.orderId === order.id && order.status === "paid" && (
                      <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold leading-6 text-rose-700">
                        {downloadError.message}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: WISHLIST / FAVORITES */}
        {activeTab === "wishlist" && (
          <div className="space-y-4">
            {wishlistProducts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#d0d0d5] bg-[#f5f5f7] p-12 text-center space-y-3">
                <Heart className="mx-auto h-9 w-9 text-[#c0c2c5]" />
                <p className="text-sm font-bold text-[#424750]">
                  هنوز طرحی به لیست علاقه‌مندی‌ها اضافه نکرده‌اید.
                </p>
                <p className="text-xs text-[#81858b]">
                  روی آیکون قلب در صفحه طرح یا کارت محصول کلیک کنید تا اینجا ذخیره شود.
                </p>
                <Link
                  href="/#catalog"
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white hover:opacity-90 transition"
                  style={{ backgroundColor: "var(--dk-red, #ef394e)" }}
                >
                  مرور فروشگاه
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {wishlistProducts.map((product) => (
                  <div
                    key={product.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#e0e0e2] bg-white p-4 shadow-xs space-y-3"
                  >
                    <div className="space-y-2.5">
                      <Link
                        href={`/product/${product.slug}`}
                        className="block aspect-[4/3] overflow-hidden rounded-xl bg-[#f5f5f7] border border-[#f0f0f1]"
                      >
                        {product.previewImage ? (
                          <img
                            src={product.previewImage}
                            alt={product.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <DxfSvgThumb pattern={product.pattern} />
                        )}
                      </Link>
                      <span className="inline-block rounded-full bg-[#f5f5f7] px-2.5 py-0.5 text-[10px] font-bold text-[#62666d]">
                        {product.category}
                      </span>
                      <Link
                        href={`/product/${product.slug}`}
                        className="block text-sm font-extrabold text-[#0c0c0c] hover:text-[#ef394e] line-clamp-2 leading-6"
                      >
                        {product.title}
                      </Link>
                    </div>

                    <div className="space-y-2 border-t border-[#f0f0f1] pt-3">
                      <p className="text-sm font-black text-[#0c0c0c] tabular-nums">
                        {formatToman(product.price)}
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            addToCart(product, "personal");
                            setIsCartOpen(true);
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold text-white hover:opacity-90 transition cursor-pointer"
                          style={{ backgroundColor: "var(--dk-red, #ef394e)" }}
                        >
                          <ShoppingCart className="h-3.5 w-3.5" />
                          افزودن به سبد
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleWishlist(product.id)}
                          aria-label="حذف از علاقه‌مندی‌ها"
                          className="rounded-xl border border-[#e0e0e2] bg-[#f5f5f7] p-2 text-[#62666d] hover:border-rose-300 hover:bg-rose-50 hover:text-[#ef394e] transition cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: NEW CUSTOM DESIGN REQUEST */}
        {activeTab === "new-request" && (
          <form
            onSubmit={handleSubmitRequest}
            className="rounded-2xl border border-[#e0e0e2] bg-[#f5f5f7] p-5 sm:p-7 space-y-5"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-[#424750] mb-1.5">
                  نام / نام کارگاه *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="مثلاً کارگاه فلزکاری آرمان"
                  className="w-full rounded-xl border border-[#e0e0e2] bg-white px-4 py-2.5 text-sm text-[#0c0c0c] focus:border-[#ef394e] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#424750] mb-1.5">
                  شماره تماس / تلگرام *
                </label>
                <input
                  type="text"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="0912..."
                  className="w-full rounded-xl border border-[#e0e0e2] bg-white px-4 py-2.5 text-sm text-[#0c0c0c] focus:border-[#ef394e] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#424750] mb-1.5">
                  عنوان طرح درخواستی *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثلاً درب حیاطی دو لت با طرح هندسی مدرن"
                  className="w-full rounded-xl border border-[#e0e0e2] bg-white px-4 py-2.5 text-sm text-[#0c0c0c] focus:border-[#ef394e] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#424750] mb-1.5">
                  نوع دستگاه
                </label>
                <select
                  value={machine}
                  onChange={(e) => setMachine(e.target.value as MachineType)}
                  className="w-full rounded-xl border border-[#e0e0e2] bg-white px-4 py-2.5 text-sm text-[#0c0c0c] focus:border-[#ef394e] focus:outline-none"
                >
                  <option value="لیزر فایبر">لیزر فایبر</option>
                  <option value="لیزر CO2">لیزر CO2</option>
                  <option value="CNC روتر">CNC روتر</option>
                  <option value="پلاسما">پلاسما</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#424750] mb-1.5">
                  جنس و ضخامت ورق
                </label>
                <input
                  type="text"
                  value={thickness ? `${material} - ${thickness}` : material}
                  onChange={(e) => {
                    setMaterial(e.target.value);
                    setThickness("");
                  }}
                  className="w-full rounded-xl border border-[#e0e0e2] bg-white px-4 py-2.5 text-sm text-[#0c0c0c] focus:border-[#ef394e] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#424750] mb-1.5">
                  ابعاد دقیق (میلی‌متر)
                </label>
                <input
                  type="text"
                  value={dimensions}
                  onChange={(e) => setDimensions(e.target.value)}
                  className="w-full rounded-xl border border-[#e0e0e2] bg-white px-4 py-2.5 text-sm text-[#0c0c0c] focus:border-[#ef394e] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#424750] mb-1.5">
                  بودجه پیشنهادی (تومان)
                </label>
                <input
                  type="number"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="w-full rounded-xl border border-[#e0e0e2] bg-white px-4 py-2.5 text-sm text-[#0c0c0c] focus:border-[#ef394e] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#424750] mb-1.5">
                  توضیحات فنی
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="جزئیات طرح، محل قفل، فاصله پل‌ها و..."
                  className="w-full rounded-xl border border-[#e0e0e2] bg-white px-4 py-2.5 text-sm text-[#0c0c0c] focus:border-[#ef394e] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="rounded-xl px-6 py-3 text-sm font-extrabold text-white hover:opacity-90 transition cursor-pointer"
              style={{ backgroundColor: "var(--dk-red, #ef394e)" }}
            >
              ثبت درخواست طراحی اختصاصی
            </button>
          </form>
        )}

        {/* TAB 4: CUSTOM REQUESTS TRACKING */}
        {activeTab === "requests" && (
          <div className="space-y-4">
            {submittedId && (
              <div className="flex items-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-800">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                درخواست شما با کد <strong>{submittedId}</strong> ثبت شد.
              </div>
            )}

            {!currentUser && !submittedId ? (
              <div className="rounded-2xl border border-dashed border-[#d0d0d5] bg-[#f5f5f7] p-12 text-center space-y-2">
                <Lock className="mx-auto h-8 w-8 text-[#81858b]" />
                <p className="text-sm font-bold text-[#0c0c0c]">
                  برای پیگیری درخواست‌های طراحی اختصاصی خود وارد حساب کاربری شوید.
                </p>
              </div>
            ) : (currentUser ? userRequests : customRequests.filter((r) => r.id === submittedId)).length === 0 ? (
              <div className="rounded-2xl border border-[#e0e0e2] bg-[#f5f5f7] p-12 text-center text-sm text-[#62666d]">
                هنوز درخواست طراحی اختصاصی ثبت نکرده‌اید.
              </div>
            ) : (
              (currentUser
                ? userRequests
                : customRequests.filter((r) => r.id === submittedId)
              ).map((req) => {
                const st = LIGHT_REQUEST_STATUS_LABELS[req.status];
                return (
                  <div
                    key={req.id}
                    className="rounded-2xl border border-[#e0e0e2] bg-[#f5f5f7] p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span
                          className="font-[family-name:var(--font-mono)] text-xs font-bold"
                          style={{ color: "var(--dk-red, #ef394e)" }}
                        >
                          {req.id}
                        </span>
                        <h3 className="text-base font-extrabold text-[#0c0c0c] mt-0.5">
                          {req.title}
                        </h3>
                      </div>
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-bold ${st.badge}`}
                      >
                        {st.label}
                      </span>
                    </div>
                    <p className="text-xs text-[#62666d]">
                      دستگاه: {req.machine} • ابعاد: {req.dimensions} • تاریخ:{" "}
                      {req.createdAt}
                    </p>
                    {req.designerNote && (
                      <p className="rounded-xl bg-white border border-[#e0e0e2] p-3 text-xs text-[#424750]">
                        پیام طراح: {req.designerNote}
                      </p>
                    )}
                  </div>
                );
              })
            )}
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

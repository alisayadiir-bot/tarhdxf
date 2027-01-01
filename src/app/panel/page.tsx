"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import CustomerMembership from "@/components/CustomerMembership";
import FreeDownloadAuthCard from "@/components/FreeDownloadAuthCard";
import { readPendingFreeDownload } from "@/lib/freeDownloadFlow";
import { formatToman, useStore } from "@/lib/store";
import { useMembership, checkoutPrice } from "@/lib/membership";
import { isFreeProduct } from "@/lib/freeProducts";
import FreeDownload from "@/components/FreeDownload";
import { getCustomerClient } from "@/lib/customerAuth";
import { getCheckoutToken, saveCheckoutToken, readServerCheckout, requestBitpayPayment, getSignedDxfDownloadUrl, getSupabaseConfig, verifyBitpayPayment } from "@/lib/db";
import { normalizeDigits } from "@/lib/smsParser";
import { getLoyaltyStatus, LOYALTY_TIERS } from "@/lib/loyalty";
import { CustomOrderStatus, MachineType, OrderStatus, StoreOrder } from "@/types";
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
  Award,
  Sparkles,
  ArrowLeft,
  Search,
  Copy,
  Check,
  FolderDown,
  ReceiptText,
} from "lucide-react";

type PanelTab = "overview" | "downloads" | "loyalty" | "wishlist" | "new-request" | "requests";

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
    cart,
    removeFromCart,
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
    isAdminAuthenticated,
    refreshOrdersFromSupabase,
    wishlistIds,
    toggleWishlist,
    addToCart,
    setIsCartOpen,
  } = useStore();

  const [activeTab, setActiveTab] = useState<PanelTab>("overview");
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
  const [ordersView, setOrdersView] = useState<"orders" | "library">("orders");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderFilter, setOrderFilter] = useState<"all" | OrderStatus | "membership">("all");
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);
  const plan = useMembership(paymentSettings);
  const accountId = plan?.accountId;
  const intentParam = searchParams.get("intent");
  const freeProductParam = searchParams.get("product");
  const isFreeDownloadIntent = intentParam === "free-download";
  const [freeAuthDismissed, setFreeAuthDismissed] = useState(false);
  const [hasPendingFree, setHasPendingFree] = useState(false);
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);
  const emailAccount = sessionEmail || plan?.email || null;
  const showFreeDownloadAuth =
    !freeAuthDismissed && (isFreeDownloadIntent || Boolean(freeProductParam) || hasPendingFree);

  useEffect(() => {
    setFreeAuthDismissed(false);
    setHasPendingFree(Boolean(readPendingFreeDownload()));
  }, [intentParam, freeProductParam]);

  useEffect(() => {
    const cfg = getSupabaseConfig(paymentSettings);
    if (!cfg) {
      setSessionEmail(null);
      return;
    }
    const client = getCustomerClient(cfg);
    let active = true;
    void client.auth.getSession().then(({ data: { session } }) => {
      if (active) setSessionEmail(session?.user?.email ?? null);
    });
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      if (active) setSessionEmail(session?.user?.email ?? null);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [paymentSettings]);

  useEffect(() => {
    if (!isFreeDownloadIntent || typeof window === "undefined") return;
    const el = document.getElementById("login");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [isFreeDownloadIntent, freeProductParam]);
  type RemoteOrder = StoreOrder & { accessToken: string; orderKind: string };
  const [history, setHistory] = useState<{ owner: string; orders: RemoteOrder[] }>();
  const [historyVersion, setHistoryVersion] = useState(0);
  const [historyError, setHistoryError] = useState(false);
  const [retrying, setRetrying] = useState("");
  const [retryError, setRetryError] = useState("");
  const remoteOrders = history?.owner === accountId ? history?.orders : undefined;
  const cartRef = useRef(cart);
  cartRef.current = cart;
  useEffect(() => {
    let current = true;
    const cfg = getSupabaseConfig(paymentSettings);
    if (!accountId || !cfg) {
      setHistory(undefined);
      setHistoryError(false);
      return;
    }
    const client = getCustomerClient(cfg);
    void client.rpc("customer_order_history").then(({ data, error }) => {
      if (!current) return;
      setHistoryError(Boolean(error) || !Array.isArray(data));
      if (!error && Array.isArray(data)) setHistory({ owner: accountId, orders: data });
    });
    return () => { current = false; };
  }, [accountId, paymentSettings, historyVersion]);

  async function retryPayment(order: StoreOrder) {
    const cfg = getSupabaseConfig(paymentSettings);
    if (!cfg || retrying || order.status !== "pending_verification" || order.paymentMethod !== "bitpay") return;
    setRetrying(order.id);
    setRetryError("");
    try {
      const remote = remoteOrders?.find(row => row.id === order.id);
      if (remote) saveCheckoutToken(order.id, remote.accessToken);
      const callbackUrl = new URL("/panel/", window.location.origin);
      callbackUrl.searchParams.set("gateway", "bitpay");
      callbackUrl.searchParams.set("orderId", order.id);
      const result = await requestBitpayPayment(cfg, { orderId: order.id, callbackUrl: callbackUrl.href });
      if (!result.ok || !result.paymentUrl) {
        setRetryError(result.error || "اتصال به بیت‌پی انجام نشد.");
        setHistoryVersion(value => value + 1);
        return;
      }
      window.location.assign(result.paymentUrl);
    } catch {
      setRetryError("اتصال به درگاه یا ذخیره دسترسی سفارش انجام نشد.");
    } finally {
      setRetrying("");
    }
  }

  const ordersRef = useRef(orders);
  ordersRef.current = [...(remoteOrders ?? []), ...orders];
  const productsRef = useRef(products);
  productsRef.current = products;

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
      tab === "overview" ||
      tab === "loyalty" ||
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
    if (gateway !== "bitpay") return;

    const orderId = searchParams.get("orderId") || "";
    const cfg = getSupabaseConfig(paymentSettings);

    {
      const transId = searchParams.get("trans_id") || "";
      const idGet = searchParams.get("id_get") || "";
      const key = `bitpay:${orderId}:${transId}:${idGet}`;
      if (verifiedAuthority === key) return;

      if (!cfg || !orderId || !transId || !idGet) {
        setVerifiedAuthority(key);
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
          window.dispatchEvent(new Event('membership-paid'));
          let paidOrder: StoreOrder | undefined = ordersRef.current.find((order) => order.id === orderId);
          const alreadyPaidLocally = paidOrder?.status === "paid";
          if (!paidOrder) {
            const token = getCheckoutToken(orderId);
            if (token) {
              const checked = await readServerCheckout(cfg, orderId, token);
              if (checked.ok && checked.data?.order) {
                const remote = checked.data.order;
                paidOrder = {
                  id: remote.id,
                  customerName: "",
                  customerPhone: "",
                  items: remote.items,
                  total: remote.total,
                  paymentMethod: remote.paymentMethod,
                  trackingCode: remote.trackingCode ?? "",
                  cardLast4: "",
                  createdAt: remote.createdAt,
                  status: remote.status,
                };
              }
            }
          }
          if (!paidOrder) {
            const { data: { session } } = await getCustomerClient(cfg).auth.getSession();
            if (session) {
              const { data } = await getCustomerClient(cfg).rpc("customer_order_history");
              if (Array.isArray(data)) {
                paidOrder = (data as RemoteOrder[]).find((row) => row.id === orderId);
              }
            }
          }
          if (paidOrder && !alreadyPaidLocally && !res.alreadyPaid) {
            for (const item of cartRef.current) {
              if (paidOrder.items.some(line => line.productId === item.product.id)) {
                removeFromCart(item.product.id);
              }
            }
          }
          applyVerifiedPayment(orderId, res.refId);
          setHistoryVersion(value => value + 1);
          await refreshOrdersFromSupabase();
          setGatewayBanner({
            type: "success",
            orderId,
            refId: res.refId,
            message: paidOrder?.items.length === 0 ? "پرداخت عضویت تأیید شد." : "پرداخت شما با موفقیت در بیت‌پی تایید شد و لینک دانلود فایل‌ها فعال است.",
          });
          if (paidOrder?.items.length === 1) {
            await downloadPurchasedFile(orderId, paidOrder.items[0].productId, paidOrder);
          }
        } else {
          setGatewayBanner({
            type: "error",
            orderId,
            message: res.error || "تایید پرداخت بیت‌پی ناموفق بود.",
          });
        }
      });
    }
  }, [searchParams, paymentSettings, verifiedAuthority, refreshOrdersFromSupabase, applyVerifiedPayment]);

  useEffect(() => {
    if (currentUser) {
      setCustomerName((prev) => prev || currentUser.name);
      setCustomerPhone((prev) => prev || currentUser.phone);
    }
  }, [currentUser]);

  // Privacy: strictly show only the logged-in customer's orders and token-tracked local orders
  const userOrders = useMemo(() => {
    const userPhoneNorm = currentUser ? normalizePhone(currentUser.phone) : "";
    const localOrders = orders.filter((o) => {
      if (
        currentUser &&
        (o.userId === currentUser.id ||
          (userPhoneNorm !== "" &&
            normalizePhone(o.customerPhone) === userPhoneNorm))
      ) {
        return true;
      }
      return Boolean(getCheckoutToken(o.id));
    });
    if (!accountId) return localOrders;
    const merged = new Map<string, StoreOrder>();
    for (const order of remoteOrders ?? []) merged.set(order.id, order);
    for (const order of localOrders) {
      if (!merged.has(order.id)) merged.set(order.id, order);
    }
    return [...merged.values()];
  }, [orders, currentUser, accountId, remoteOrders]);

  const userRequests = useMemo(() => {
    if (!currentUser) return [];
    const userPhoneNorm = normalizePhone(currentUser.phone);
    return customRequests.filter(
      (r) =>
        userPhoneNorm !== "" &&
        normalizePhone(r.customerPhone) === userPhoneNorm
    );
  }, [customRequests, currentUser]);

  const paidOrders = useMemo(
    () => userOrders.filter((order) => order.status === "paid"),
    [userOrders]
  );
  const pendingOrders = useMemo(
    () => userOrders.filter((order) => order.status === "pending_verification"),
    [userOrders]
  );
  const rejectedOrders = useMemo(
    () => userOrders.filter((order) => order.status === "rejected"),
    [userOrders]
  );
  const membershipOrders = useMemo(
    () => userOrders.filter((order) => order.items.length === 0),
    [userOrders]
  );
  const hasPanelAccess = Boolean(currentUser || accountId || userOrders.length);
  const totalPaidToman = paidOrders.reduce((sum, order) => sum + order.total, 0);
  const customerTier = getLoyaltyStatus(totalPaidToman);
  const loyaltyPoints = customerTier.points;

  const ownedFiles = useMemo(() => {
    const map = new Map<
      string,
      {
        orderId: string;
        productId: string;
        title: string;
        license: "personal" | "commercial";
        createdAt: string;
        slug?: string;
        previewImage?: string;
        pattern?: StoreOrder["items"][number]["pattern"];
        formats: string[];
        category?: string;
      }
    >();
    for (const order of paidOrders) {
      for (const item of order.items) {
        const existing = map.get(item.productId);
        if (existing && existing.license === "commercial") continue;
        const catalogProduct = products.find((p) => p.id === item.productId);
        map.set(item.productId, {
          orderId: order.id,
          productId: item.productId,
          title: catalogProduct?.title || item.title,
          license: item.license,
          createdAt: order.createdAt,
          slug: catalogProduct?.slug,
          previewImage: catalogProduct?.previewImage,
          pattern: catalogProduct?.pattern || item.pattern,
          formats: catalogProduct?.formats || [],
          category: catalogProduct?.category,
        });
      }
    }
    return [...map.values()];
  }, [paidOrders, products]);

  const filteredOrders = useMemo(() => {
    const q = normalizeDigits(orderSearch).trim().toLowerCase();
    return userOrders.filter((order) => {
      if (orderFilter === "membership") {
        if (order.items.length !== 0) return false;
      } else if (orderFilter !== "all" && order.status !== orderFilter) {
        return false;
      }
      if (!q) return true;
      return (
        order.id.toLowerCase().includes(q) ||
        normalizeDigits(order.trackingCode || "").toLowerCase().includes(q) ||
        order.items.some((item) => item.title.toLowerCase().includes(q))
      );
    });
  }, [userOrders, orderFilter, orderSearch]);

  const filteredOwnedFiles = useMemo(() => {
    const q = normalizeDigits(orderSearch).trim().toLowerCase();
    if (!q) return ownedFiles;
    return ownedFiles.filter(
      (f) =>
        f.title.toLowerCase().includes(q) ||
        f.productId.toLowerCase().includes(q) ||
        f.orderId.toLowerCase().includes(q) ||
        f.formats.some((fmt) => fmt.toLowerCase().includes(q)) ||
        (f.category || "").toLowerCase().includes(q)
    );
  }, [ownedFiles, orderSearch]);

  const copyOrderId = (orderId: string) => {
    void navigator.clipboard?.writeText(orderId).catch(() => {});
    setCopiedOrderId(orderId);
    window.setTimeout(() => {
      setCopiedOrderId((prev) => (prev === orderId ? null : prev));
    }, 1800);
  };

  const sanitizePanelPhone = (value: string) => {
    let digits = normalizeDigits(value).replace(/\D/g, "");
    if (digits.startsWith("0098")) digits = "0" + digits.slice(4);
    else if (digits.startsWith("98") && digits.length >= 12) digits = "0" + digits.slice(2);
    return digits.slice(0, 11);
  };

  const downloadPurchasedFile = async (
    orderId: string,
    productId: string,
    verifiedOrder?: StoreOrder
  ) => {
    const key = `${orderId}:${productId}`;
    const product = productsRef.current.find((p) => p.id === productId);
    if (!product) {
      setDownloadError({ orderId, message: "اطلاعات این طرح پیدا نشد. صفحه را تازه‌سازی کنید." });
      return;
    }

    setDownloadError(null);
    const cfg = getSupabaseConfig(paymentSettings);
    const order = verifiedOrder || ordersRef.current.find((item) => item.id === orderId);
    if (!cfg || !order) {
      setDownloadError({ orderId, message: "برای دریافت امن فایل، اتصال سفارش به سرور کامل نیست." });
      return;
    }
    setDownloadingKey(key);
    try {
      const result = await getSignedDxfDownloadUrl(cfg, {
        orderId,
        productId,
        customerPhone: order.customerPhone || "",
        accessToken: remoteOrders?.find(row => row.id === orderId)?.accessToken,
      });
      if (!result.ok || !result.signedUrl) {
        setDownloadError({ orderId, message: result.error || "لینک امن دانلود ساخته نشد." });
        return;
      }
      window.location.assign(result.signedUrl);
    } finally {
      setDownloadingKey(null);
    }
  };

  const wishlistProducts = useMemo(
    () => products.filter((p) => wishlistIds.includes(p.id)),
    [products, wishlistIds]
  );

  const gatewayOrder = gatewayBanner?.orderId
    ? userOrders.find((order) => order.id === gatewayBanner.orderId)
    : undefined;

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    const cleanPhone = sanitizePanelPhone(authPhone);
    if (!/^09\d{9}$/.test(cleanPhone)) {
      setAuthError("شماره موبایل معتبر ۱۱ رقمی با شروع 09 وارد کنید.");
      return;
    }
    const res =
      authMode === "register"
        ? registerUser(authName, cleanPhone, authPassword)
        : loginUser(cleanPhone, authPassword);
    if (!res.ok && res.error) {
      setAuthError(res.error);
    } else {
      setAuthPassword("");
    }
  };

  const handleSubmitRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !customerName.trim()) return;
    const cleanPhone = sanitizePanelPhone(customerPhone);
    if (!/^09\d{9}$/.test(cleanPhone)) {
      return;
    }
    const created = submitCustomRequest({
      customerName,
      customerPhone: cleanPhone,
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
        <FreeDownloadAuthCard
          emailAccount={emailAccount}
          productIdParam={freeProductParam}
          isFreeDownloadIntent={isFreeDownloadIntent && !freeAuthDismissed}
          onDismiss={() => {
            setFreeAuthDismissed(true);
            setHasPendingFree(false);
          }}
        />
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
            {gatewayBanner.type === "success" && gatewayOrder && (
              <div className="flex flex-wrap gap-2">
                {gatewayOrder.items.map((item) => (
                  <button
                    key={`${gatewayOrder.id}:${item.productId}`}
                    type="button"
                    disabled={downloadingKey === `${gatewayOrder.id}:${item.productId}`}
                    onClick={() => void downloadPurchasedFile(gatewayOrder.id, item.productId)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-black text-white hover:bg-emerald-800 disabled:opacity-60"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {downloadingKey === `${gatewayOrder.id}:${item.productId}` ? "در حال آماده‌سازی" : `دانلود ${item.title}`}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        {/* Header + Navigation Tabs */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-[#f0f0f1] pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-black text-[#0c0c0c]">
                پنل کاربری و{" "}
                <span style={{ color: "var(--dk-red, #ef394e)" }}>
                  سفارش‌های من
                </span>
              </h1>
              {isAdminAuthenticated && (
                <Link
                  href="/admin/"
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-900 px-3 py-1 text-[11px] font-bold text-amber-300 hover:bg-slate-800 transition"
                >
                  بازگشت به پنل مدیریت
                  <ArrowLeft className="h-3 w-3" />
                </Link>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[#62666d] mt-1">
              پیگیری تایید پرداخت، دانلود فایل‌های DXF تاییدشده، مدیریت علاقه‌مندی‌ها و سفارش طراحی اختصاصی
            </p>
          </div>

          <div className="flex flex-nowrap overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible gap-2">
            {[
              {
                id: "overview",
                label: "نمای کلی",
                icon: Sparkles,
              },
              {
                id: "downloads",
                label: userOrders.length
                  ? `سفارش‌ها و دانلودها (${userOrders.length.toLocaleString("fa-IR")})`
                  : "سفارش‌ها و دانلودها",
                icon: Download,
              },
              {
                id: "loyalty",
                label: "باشگاه مشتریان",
                icon: Award,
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
                label: (currentUser ? userRequests.length : submittedId ? 1 : 0)
                  ? `پیگیری طراحی اختصاصی (${(currentUser ? userRequests.length : 1).toLocaleString("fa-IR")})`
                  : "پیگیری طراحی اختصاصی",
                icon: Clock,
              },
            ].map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveTab(t.id as PanelTab)}
                  className={`inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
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
        <div id={showFreeDownloadAuth ? undefined : "login"} className="scroll-mt-24">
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
                  inputMode="numeric"
                  autoComplete="tel"
                  dir="ltr"
                  pattern="09[0-9]{9}"
                  title="شماره موبایل ۱۱ رقمی با شروع 09"
                  required
                  value={authPhone}
                  onChange={(e) => setAuthPhone(sanitizePanelPhone(e.target.value))}
                  placeholder="شماره موبایل"
                  className="rounded-xl border border-[#e0e0e2] bg-white px-3 py-2 text-xs text-[#0c0c0c] text-left placeholder:text-right placeholder:text-[#81858b] focus:border-[#ef394e] focus:outline-none"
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
        </div>

        {!(isFreeDownloadIntent && !freeAuthDismissed && !emailAccount) && (
          <CustomerMembership paidOrders={paidOrders} />
        )}

        {activeTab === "overview" && (
          <section className="space-y-5" aria-label="نمای کلی حساب مشتری">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-[#171b2d] via-[#252b42] to-[#101522] p-6 text-white shadow-lg sm:p-8">
              <div className="pointer-events-none absolute -left-10 -top-16 h-52 w-52 rounded-full bg-rose-500/20 blur-3xl" />
              <div className="relative flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold text-rose-200">داشبورد کارگاه</p>
                  <h2 className="mt-2 text-2xl font-black">{currentUser ? `خوش آمدی، ${currentUser.name}` : plan?.email ? `خوش آمدی` : "به پنل مشتری tarhdxf خوش آمدید"}</h2>
                  <p className="mt-2 text-xs leading-6 text-slate-300">{plan?.email && !currentUser ? <bdi>{plan.email}</bdi> : "سفارش‌ها، فایل‌های خریداری‌شده، علاقه‌مندی‌ها و درخواست‌های طراحی را یکجا ببین."}</p>
                </div>
                <Link href="/#catalog" className="inline-flex items-center gap-2 rounded-xl bg-[#ef394e] px-4 py-2.5 text-xs font-black text-white shadow-lg shadow-rose-950/30 hover:bg-[#db2640]">
                  دیدن طرح‌های جدید <ShoppingCart className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {pendingOrders.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
                <div className="flex items-center gap-2 font-bold">
                  <Clock className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    {pendingOrders.length.toLocaleString("fa-IR")} سفارش در انتظار پرداخت یا تأیید دارید.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOrderFilter("pending_verification");
                    setOrdersView("orders");
                    setActiveTab("downloads");
                  }}
                  className="rounded-xl bg-amber-600 px-3.5 py-2 font-bold text-white hover:bg-amber-700 transition cursor-pointer"
                >
                  مشاهده و تکمیل پرداخت
                </button>
              </div>
            )}

            {hasPanelAccess ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    { label: "سفارش‌های پرداخت‌شده", value: paidOrders.length.toLocaleString("fa-IR"), icon: ShoppingCart, color: "text-rose-600 bg-rose-50" },
                    { label: "مجموع خرید", value: formatToman(totalPaidToman), icon: Award, color: "text-amber-700 bg-amber-50" },
                    { label: "فایل آماده دانلود", value: ownedFiles.length.toLocaleString("fa-IR"), icon: Download, color: "text-emerald-700 bg-emerald-50" },
                    { label: "امتیاز باشگاه", value: loyaltyPoints.toLocaleString("fa-IR"), icon: Sparkles, color: "text-violet-700 bg-violet-50" },
                  ].map((metric) => (
                    <article key={metric.label} className="rounded-2xl border border-[#e0e0e2] bg-white p-4 shadow-sm">
                      <div className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${metric.color}`}><metric.icon className="h-4 w-4" /></div>
                      <p className="mt-3 text-[11px] font-semibold text-[#62666d]">{metric.label}</p>
                      <p className="mt-1 text-lg font-black text-[#111827]">{metric.value}</p>
                    </article>
                  ))}
                </div>

                <div className="grid gap-4 lg:grid-cols-5">
                  <article className="rounded-2xl border border-[#e0e0e2] bg-white p-5 shadow-sm lg:col-span-3">
                    <div className="flex items-center justify-between gap-3">
                      <div><h3 className="font-black">آخرین سفارش‌ها</h3><p className="mt-1 text-[11px] text-[#81858b]">وضعیت پرداخت و دسترسی دانلود</p></div>
                      <button type="button" onClick={() => setActiveTab("downloads")} className="text-xs font-bold text-[#ef394e] hover:underline">همه سفارش‌ها</button>
                    </div>
                    {userOrders.length ? (
                      <div className="mt-4 space-y-2">
                        {userOrders.slice(0, 4).map((order) => (
                          <div key={order.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f7f8fa] px-3 py-2.5 text-xs">
                            <div><strong className="font-[family-name:var(--font-mono)]">{order.id}</strong><span className="mx-2 text-[#9ca3af]">·</span><span>{order.items.length.toLocaleString("fa-IR")} محصول</span></div>
                            <div className="flex items-center gap-3"><strong>{formatToman(order.total)}</strong><span className={`rounded-full px-2.5 py-1 font-bold ${LIGHT_ORDER_STATUS_LABELS[order.status].badge}`}>{LIGHT_ORDER_STATUS_LABELS[order.status].label}</span></div>
                          </div>
                        ))}
                      </div>
                    ) : <p className="mt-5 rounded-xl bg-[#f7f8fa] p-4 text-xs text-[#62666d]">هنوز سفارشی ثبت نشده است.</p>}
                  </article>
                  <article className="rounded-2xl border border-rose-100 bg-gradient-to-br from-rose-50 to-white p-5 shadow-sm lg:col-span-2">
                    <div className="flex items-center gap-2"><span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white text-rose-600 shadow-sm"><Award className="h-5 w-5" /></span><div><p className="text-[11px] text-[#62666d]">سطح عضویت شما</p><h3 className="font-black">{customerTier.name}</h3></div></div>
                    <p className="mt-4 text-xs leading-6 text-[#62666d]">با خریدهای تاییدشده امتیاز باشگاه می‌گیری. جزئیات امتیاز و سطح بعدی را ببین.</p>
                    <button type="button" onClick={() => setActiveTab("loyalty")} className="mt-4 inline-flex items-center gap-1 text-xs font-black text-[#ef394e]">رفتن به باشگاه مشتریان <ArrowLeft className="h-3.5 w-3.5" /></button>
                  </article>
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#d0d0d5] bg-[#f7f8fa] p-6 text-center text-sm text-[#62666d]">برای دیدن سفارش‌ها و امتیاز باشگاه، وارد حساب کاربری شو.</div>
            )}
          </section>
        )}

        {activeTab === "loyalty" && (
          <section className="space-y-4" aria-label="باشگاه مشتریان">
            {!hasPanelAccess ? (
              <div className="rounded-2xl border border-dashed border-[#d0d0d5] bg-[#f7f8fa] p-8 text-center text-sm text-[#62666d]">برای مشاهده امتیازها وارد حساب کاربری یا حساب عضویت ایمیل شوید.</div>
            ) : (
              <>
                <div className={`relative overflow-hidden rounded-3xl bg-gradient-to-l ${customerTier.color} p-6 text-white shadow-lg sm:p-8`}>
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div><p className="text-xs font-bold text-white/80">باشگاه مشتریان tarhdxf</p><h2 className="mt-2 text-3xl font-black">سطح {customerTier.name}</h2><p className="mt-2 text-sm">{loyaltyPoints.toLocaleString("fa-IR")} امتیاز کسب‌شده</p></div>
                    <Award className="h-14 w-14 text-white/80" />
                  </div>
                  {customerTier.next ? (
                    <div className="mt-6">
                      <div className="mb-2 flex flex-wrap justify-between gap-2 text-xs">
                        <span>پیشرفت تا سطح {customerTier.nextName}</span>
                        <span>{formatToman(customerTier.next - totalPaidToman)} باقی مانده</span>
                      </div>
                      <div role="progressbar" aria-label="پیشرفت تا سطح بعد" aria-valuenow={Math.floor(customerTier.progress)} className="h-2 overflow-hidden rounded-full bg-black/25">
                        <div className="h-full rounded-full bg-white" style={{ width: `${customerTier.progress}%` }} />
                      </div>
                    </div>
                  ) : <p className="mt-5 text-xs font-bold">به بالاترین سطح فعلی باشگاه رسیده‌ای.</p>}
                </div>
                <section className="rounded-2xl border border-[#e0e0e2] bg-white p-5">
                  <h3 className="text-sm font-black">سطح‌های عضویت</h3>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-4">
                    {LOYALTY_TIERS.map((tier) => (
                      <li key={tier.name} aria-current={tier.name === customerTier.name ? "true" : undefined}
                        className={`rounded-xl border p-3 text-xs ${tier.name === customerTier.name ? "border-rose-300 bg-rose-50" : "border-gray-200"}`}>
                        <strong>{tier.name}</strong>
                        <p className="mt-1 text-gray-600">{tier.minimum === 0 ? "از زمان عضویت" : formatToman(tier.minimum)}</p>
                      </li>
                    ))}
                  </ul>
                </section>
                <section className="rounded-2xl border border-[#e0e0e2] bg-white p-5">
                  <h3 className="text-sm font-black">خریدهای محاسبه‌شده در باشگاه</h3>
                  <p className="mt-2 text-xs text-gray-600">جمع خرید تأییدشده: {formatToman(totalPaidToman)}</p>
                  {paidOrders.length === 0 ? (
                    <p className="mt-4 text-xs text-gray-600">هنوز خرید تأییدشده‌ای در باشگاه ثبت نشده است.</p>
                  ) : (
                    <ul className="mt-3 divide-y divide-gray-100">
                      {paidOrders.slice(0, 5).map((order) => (
                        <li key={order.id} className="flex flex-wrap justify-between gap-2 py-2 text-xs">
                          <span dir="ltr">{order.id}</span><span>{formatToman(order.total)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {paidOrders.length > 5 && <button type="button" className="mt-3 text-xs font-bold text-rose-700" onClick={() => setActiveTab("downloads")}>مشاهدهٔ همهٔ سفارش‌ها</button>}
                </section>
                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    { title: "کسب امتیاز", text: "به‌ازای هر ۱۰٬۰۰۰ تومان خرید تاییدشده، ۱ امتیاز ثبت می‌شود." },
                    { title: "ارتقای سطح", text: "سطح عضویت با مجموع خریدهای پرداخت‌شده محاسبه می‌شود." },
                    { title: "وضعیت فعلی", text: "امتیازها فعلاً برای نمایش سابقه و سطح عضویت‌اند؛ تبدیل به تخفیف بعداً تعیین می‌شود." },
                  ].map((item) => <article key={item.title} className="rounded-2xl border border-[#e0e0e2] bg-white p-4"><h3 className="text-sm font-black">{item.title}</h3><p className="mt-2 text-xs leading-6 text-[#62666d]">{item.text}</p></article>)}
                </div>
              </>
            )}
          </section>
        )}

        {/* TAB: ORDERS & DOWNLOADS */}
        {activeTab === "downloads" && (
          <div className="space-y-4">
            {historyError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">خواندن سابقه خرید انجام نشد. دوباره به‌روزرسانی کنید.</p>}
            {retryError && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{retryError}</p>}

            {hasPanelAccess && (
              <div className="flex flex-col gap-3 rounded-2xl border border-[#e0e0e2] bg-[#f7f8fa] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded-xl border border-[#e0e0e2] bg-white p-1 text-xs">
                    <button
                      type="button"
                      aria-pressed={ordersView === "orders"}
                      onClick={() => setOrdersView("orders")}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold transition cursor-pointer ${
                        ordersView === "orders" ? "bg-[#0c0c0c] text-white" : "text-[#62666d] hover:text-[#0c0c0c]"
                      }`}
                    >
                      <ReceiptText className="h-3.5 w-3.5" />
                      سفارش‌ها ({userOrders.length.toLocaleString("fa-IR")})
                    </button>
                    <button
                      type="button"
                      aria-pressed={ordersView === "library"}
                      onClick={() => setOrdersView("library")}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold transition cursor-pointer ${
                        ordersView === "library" ? "bg-emerald-700 text-white" : "text-[#62666d] hover:text-[#0c0c0c]"
                      }`}
                    >
                      <FolderDown className="h-3.5 w-3.5" />
                      فایل‌های من ({ownedFiles.length.toLocaleString("fa-IR")})
                    </button>
                  </div>

                  {(accountId || (currentUser && isSupabaseConnected)) && (
                    <button
                      type="button"
                      onClick={() => { setHistoryVersion(value => value + 1); void refreshOrdersFromSupabase(); }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#e0e0e2] bg-white px-3.5 py-2 text-xs font-bold text-[#424750] hover:border-[#ef394e]/40 hover:text-[#ef394e] transition cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      بروزرسانی از سرور
                    </button>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute right-3 top-2.5 h-3.5 w-3.5 text-[#81858b]" />
                    <input
                      type="search"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder={ordersView === "library" ? "جستجو در نام طرح، کد یا فرمت..." : "جستجو با شماره سفارش، کد پیگیری یا نام طرح..."}
                      className="w-full rounded-xl border border-[#e0e0e2] bg-white pr-9 pl-3 py-2 text-xs text-[#0c0c0c] focus:border-[#ef394e] focus:outline-none"
                    />
                  </div>
                  {ordersView === "orders" && (
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      {[
                        { id: "all" as const, label: `همه (${userOrders.length.toLocaleString("fa-IR")})` },
                        { id: "paid" as const, label: `پرداخت‌شده (${paidOrders.length.toLocaleString("fa-IR")})` },
                        { id: "pending_verification" as const, label: `در انتظار (${pendingOrders.length.toLocaleString("fa-IR")})` },
                        ...(rejectedOrders.length ? [{ id: "rejected" as const, label: `رد شده (${rejectedOrders.length.toLocaleString("fa-IR")})` }] : []),
                        ...(membershipOrders.length ? [{ id: "membership" as const, label: `اشتراک (${membershipOrders.length.toLocaleString("fa-IR")})` }] : []),
                      ].map((chip) => (
                        <button
                          key={chip.id}
                          type="button"
                          aria-pressed={orderFilter === chip.id}
                          onClick={() => setOrderFilter(chip.id)}
                          className={`rounded-lg border px-2.5 py-1.5 font-bold transition cursor-pointer ${
                            orderFilter === chip.id
                              ? "border-[#ef394e] bg-[#ef394e]/10 text-[#ef394e]"
                              : "border-[#e0e0e2] bg-white text-[#62666d] hover:text-[#0c0c0c]"
                          }`}
                        >
                          {chip.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {!hasPanelAccess ? (
              <div className="rounded-2xl border border-dashed border-[#d0d0d5] bg-[#f5f5f7] p-12 text-center space-y-2">
                <Lock className="mx-auto h-8 w-8 text-[#81858b]" />
                <p className="text-sm font-bold text-[#0c0c0c]">
                  برای مشاهده سفارش‌های خود وارد حساب کاربری شوید.
                </p>
                <p className="text-xs text-[#62666d]">
                  اطلاعات خرید و لینک دانلود هر مشتری فقط در حساب کاربری خودش نمایش داده می‌شود.
                </p>
              </div>
            ) : ordersView === "library" ? (
              filteredOwnedFiles.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#d0d0d5] bg-[#f5f5f7] p-10 text-center space-y-2">
                  <FolderDown className="mx-auto h-8 w-8 text-[#81858b]" />
                  <p className="text-sm font-bold text-[#424750]">
                    {ownedFiles.length === 0 ? "هنوز فایل پرداخت‌شده‌ای برای دانلود ندارید." : "فایلی با این جستجو پیدا نشد."}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredOwnedFiles.map((file) => (
                    <article
                      key={`${file.orderId}:${file.productId}`}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-[#e0e0e2] bg-white p-4 shadow-xs"
                    >
                      <div className="space-y-2.5">
                        <div className="aspect-[4/3] overflow-hidden rounded-xl border border-[#f0f0f1] bg-[#f5f5f7]">
                          {file.previewImage ? (
                            <img src={file.previewImage} alt={file.title} className="h-full w-full object-contain bg-white" loading="lazy" />
                          ) : (
                            <DxfSvgThumb pattern={file.pattern || "geometric"} />
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                          {file.category && (
                            <span className="rounded-full bg-[#f5f5f7] px-2 py-0.5 font-bold text-[#62666d]">
                              {file.category}
                            </span>
                          )}
                          {file.formats.map((fmt) => (
                            <span key={fmt} className="rounded bg-emerald-50 px-1.5 py-0.5 font-[family-name:var(--font-mono)] font-bold text-emerald-700">
                              {fmt}
                            </span>
                          ))}
                        </div>
                        {file.slug ? (
                          <Link href={`/product/${file.slug}/`} className="block text-sm font-extrabold text-[#0c0c0c] hover:text-[#ef394e] line-clamp-2 leading-6">
                            {file.title}
                          </Link>
                        ) : (
                          <p className="text-sm font-extrabold text-[#0c0c0c] line-clamp-2 leading-6">{file.title}</p>
                        )}
                        <p className="text-[11px] text-[#62666d]">
                          خرید: {file.createdAt}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={downloadingKey === `${file.orderId}:${file.productId}`}
                        onClick={() => void downloadPurchasedFile(file.orderId, file.productId)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 transition cursor-pointer disabled:opacity-60"
                      >
                        <Download className="h-3.5 w-3.5" />
                        {downloadingKey === `${file.orderId}:${file.productId}` ? "آماده‌سازی دانلود..." : "دانلود فایل"}
                      </button>
                      {downloadError?.orderId === file.orderId && (
                        <p className="text-[11px] font-semibold text-rose-700">{downloadError.message}</p>
                      )}
                    </article>
                  ))}
                </div>
              )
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
            ) : filteredOrders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#d0d0d5] bg-[#f5f5f7] p-10 text-center text-xs font-bold text-[#62666d]">
                سفارشی مطابق فیلتر یا جستجوی فعلی پیدا نشد.
              </div>
            ) : (
              filteredOrders.map((order) => {
                const st = LIGHT_ORDER_STATUS_LABELS[order.status];
                return (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-[#e0e0e2] bg-[#f5f5f7] p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e0e0e2] pb-3">
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="font-[family-name:var(--font-mono)] font-bold"
                            style={{ color: "var(--dk-red, #ef394e)" }}
                          >
                            {order.id}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyOrderId(order.id)}
                            aria-label={`کپی کد سفارش ${order.id}`}
                            className="rounded-md border border-[#e0e0e2] bg-white p-1 text-[#62666d] hover:text-[#0c0c0c] transition cursor-pointer"
                          >
                            {copiedOrderId === order.id ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                          </button>
                        </span>
                        <span className="text-[#62666d]">
                          تاریخ: {order.createdAt}
                        </span>
                        <span className="text-[#62666d]">
                          روش پرداخت: {order.paymentMethod === "bitpay"
                            ? "بیت‌پی"
                            : order.paymentMethod === "card_to_card"
                              ? "کارت‌به‌کارت"
                              : String(order.paymentMethod) === "zarinpal"
                                ? "درگاه آنلاین قدیمی (آرشیو)"
                                : String(order.paymentMethod)}{" "}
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
                          {order.paymentMethod === "bitpay" && order.status === "pending_verification" ? "در انتظار پرداخت" : order.items.length === 0 && order.status === "paid" ? "عضویت پرداخت شد" : st.label}
                        </span>
                      </div>
                    </div>

                    {order.items.length === 0 && <p className="text-sm font-bold">عضویت ۳۰روزه</p>}
                    {order.status === "pending_verification" && order.paymentMethod === "bitpay" && (
                      <button type="button" disabled={Boolean(retrying) || gatewayBanner?.type === "verifying"}
                        className="rounded-xl bg-rose-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
                        onClick={() => void retryPayment(order)}>
                        {retrying === order.id ? "در حال اتصال…" : "ادامه پرداخت با بیت‌پی"}
                      </button>
                    )}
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

                    {order.status !== "rejected" && order.adminNote && (
                      <div className="flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs leading-6 text-sky-900">
                        <ReceiptText className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                        <span>
                          <strong className="font-bold">پیام پشتیبانی برای این سفارش:</strong>{" "}
                          {order.adminNote}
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
                        {isFreeProduct(product) ? "رایگان" : formatToman(checkoutPrice(product, plan))}
                      </p>
                      <div className="flex items-center gap-2">
                        {isFreeProduct(product) ? <FreeDownload id={product.id} /> : <button
                          type="button"
                          onClick={() => {
                            addToCart(product);
                            setIsCartOpen(true);
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold text-white hover:opacity-90 transition cursor-pointer"
                          style={{ backgroundColor: "var(--dk-red, #ef394e)" }}
                        >
                          <ShoppingCart className="h-3.5 w-3.5" />
                          افزودن به سبد
                        </button>}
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
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  dir="ltr"
                  pattern="09[0-9]{9}"
                  title="شماره موبایل ۱۱ رقمی با شروع 09"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(sanitizePanelPhone(e.target.value))}
                  placeholder="0912..."
                  className="w-full rounded-xl border border-[#e0e0e2] bg-white px-4 py-2.5 text-sm text-[#0c0c0c] text-left placeholder:text-right focus:border-[#ef394e] focus:outline-none"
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

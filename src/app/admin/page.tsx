"use client";

import "@/components/admin/admin-design.css";
import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { isFreeProduct } from "@/lib/freeProducts";
import { useMembership } from "@/lib/membership";
import { normalizeDigits } from "@/lib/smsParser";
import { getLoyaltyStatus, LOYALTY_TIERS } from "@/lib/loyalty";
import {
  formatToman,
  ORDER_STATUS_LABELS,
  STATUS_LABELS,
  useStore,
} from "@/lib/store";
import {
  AccountingEntryType,
  CustomOrderStatus,
  CustomPage,
  DxfProduct,
  MachineType,
  MaterialPreset,
  OrderStatus,
  ShapePattern,
} from "@/types";
import BlogManagerTab from "@/components/admin/BlogManagerTab";
import SeoManagerTab from "@/components/admin/SeoManagerTab";
import SiteNavigationManager from "@/components/admin/SiteNavigationManager";
import CatalogFileAudit from "@/components/admin/CatalogFileAudit";
import AdminNavigation, { sections, groups, isAdminTab, type AdminTab } from "@/components/admin/AdminNavigation";
import ModulesCenter from "@/components/admin/ModulesCenter";
import VisualBuilderManager from "@/components/admin/VisualBuilderManager";
import AdRequestManager from "@/components/admin/AdRequestManager";
import AdCampaignManager from "@/components/admin/AdCampaignManager";
import CustomerCrm from "@/components/admin/CustomerCrm";
import DatabaseBackupCard from "@/components/admin/DatabaseBackupCard";
import StlPreviewField from "@/components/admin/StlPreviewField";
import ZahedanManager from "@/components/admin/ZahedanManager";
import CorelCourseManager from "@/components/admin/CorelCourseManager";
import { getAdminClient } from "@/lib/adminAuth";
import { getCatalogNavigation } from "@/lib/siteNavigation";
import {
  getSupabaseConfig,
  testSupabaseConnection,
  uploadFileToSupabaseStorage,
  uploadPrivateProductFile,
} from "@/lib/db";
import { compressImageForUpload, formatFileSize } from "@/lib/imageCompression";
import {
  TrendingUp,
  Package,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  CreditCard,
  Lock,
  LogOut,
  Users,
  MessageSquareCode,
  Download,
  Database,
  RefreshCw,
  Palette,
  Upload,
  Pencil,
  RotateCcw,
  X,
  FileText,
  Search,
} from "lucide-react";

const PRODUCT_PAGE_SIZE = 20;

type SaleMode = "free" | "manual" | "standard";
const saleLabels: Record<SaleMode, string> = {
  free: "دانلود رایگان",
  manual: "فروش تکی با قیمت دستی",
  standard: "فروش تکی و تخفیف اشتراک",
};
function saleMode(product: DxfProduct): SaleMode {
  return isFreeProduct(product) ? "free" : product.pricingTier ?? "standard";
}

function SaleModeField({ value, onChange, plan, course }: {
  value: SaleMode;
  onChange: (value: SaleMode) => void;
  plan: ReturnType<typeof useMembership>;
  course: boolean;
}) {
  return <div className="space-y-1 text-xs text-gray-300">
    <label>روش عرضه
      <select className="mt-1 w-full rounded-xl border border-white/10 bg-[#151a24] px-3 py-2 text-white"
        value={value} onChange={event => onChange(event.target.value as SaleMode)}>
        <option value="manual">{saleLabels.manual}</option>
        <option value="free">{saleLabels.free}</option>
        {(!course || value === "standard") && <option value="standard" disabled={!plan}>{saleLabels.standard}</option>}
      </select>
    </label>
    <p aria-live="polite" className="leading-5 text-cyan-200">
      {value === "free" ? "فایل اصلی بدون پرداخت و ثبت‌نام قابل دانلود می‌شود."
        : value === "manual" ? "همهٔ مشتریان با قیمت انتخابی شما خرید می‌کنند."
        : plan ? `تکی ${formatToman(plan.singlePrice)}، با اشتراک فعال ${formatToman(plan.memberPrice)}`
        : "تعرفهٔ اشتراک از سرور دریافت نشد."}
    </p>
  </div>;
}

function ProductEditorDialog({ children, onClose, busy }: {
  children: React.ReactNode;
  onClose: () => void;
  busy: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      dir="rtl"
      aria-labelledby="product-editor-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-3xl overflow-hidden rounded-2xl border border-white/15 bg-[#0b0e15] p-0 text-gray-100 shadow-2xl backdrop:bg-black/75"
    >
      <div className="flex max-h-[calc(100dvh-2rem)] flex-col">{children}</div>
    </dialog>
  );
}

export default function AdminPanelPage() {
  const {
    products,
    orders: allOrders,
    customRequests,
    coupons,
    paymentSettings,
    siteConfig,
    customPages,
    users,
    accountingEntries,
    smsLogs,
    blogPosts,
    isSupabaseConnected,
    syncStatus,
    lastSyncError,
    isAdminAuthenticated,
    loginAdmin,
    logoutAdmin,
    updateOrderStatus,
    addProduct,
    updateProduct,
    deleteProduct,
    addCoupon,
    toggleCoupon,
    deleteCoupon,
    updatePaymentSettings,
    updateSiteConfig,
    resetSiteConfig,
    addCustomPage,
    updateCustomPage,
    deleteCustomPage,
    updateCustomRequest,
    addAccountingEntry,
    deleteAccountingEntry,
    setAccountingTestFlag,
    processIncomingBankSms,
    syncWithSupabase,
    refreshOrdersFromSupabase,
  } = useStore();
  const plan = useMembership(paymentSettings);

  const [adminPass, setAdminPass] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authErr, setAuthErr] = useState("");
  const [activeTab, changeSection] = useState<AdminTab>("dashboard");
  const ActiveIcon = sections[activeTab].icon;
  const activeGroup = groups.find(group => group.ids.some(id => id === activeTab));
  function focusSection() {
    requestAnimationFrame(() => {
      document.getElementById("admin-title")?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    });
  }
  function setActiveTab(id: AdminTab) {
    if (activeTab !== id) {
      const url = new URL(window.location.href);
      url.hash = "";
      if (id === "dashboard") url.searchParams.delete("section");
      else url.searchParams.set("section", id);
      window.history.pushState(null, "", url.href);
      changeSection(id);
    }
    focusSection();
  }
  useEffect(() => {
    function readSection() {
      const section = new URLSearchParams(window.location.search).get("section");
      changeSection(isAdminTab(section) ? section : "dashboard");
    }
    function restore() { readSection(); focusSection(); }
    readSection();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  const [orderFilter, setOrderFilter] = useState<"all" | OrderStatus>("all");
  const [orderSearch, setOrderSearch] = useState("");
  const [showTestOrders, setShowTestOrders] = useState(false);
  const [showArchivedOrders, setShowArchivedOrders] = useState(false);
  const [archiveOverrides, setArchiveOverrides] = useState<Record<string, boolean>>({});
  const [changingArchive, setChangingArchive] = useState<string | null>(null);
  const [showTestAccounting, setShowTestAccounting] = useState(false);
  const [changingAccounting, setChangingAccounting] = useState<string | null>(null);
  const [testOverrides, setTestOverrides] = useState<Record<string, boolean>>({});
  const [changingTestOrder, setChangingTestOrder] = useState<string | null>(null);
  const [productSearch, setProductSearch] = useState("");
  const [productPage, setProductPage] = useState(1);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [bulkCategory, setBulkCategory] = useState("");
  const [movingProducts, setMovingProducts] = useState(false);
  const [bulkResult, setBulkResult] = useState("");
  const [showNewProduct, setShowNewProduct] = useState(false);
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerTierFilter, setCustomerTierFilter] = useState("");
  const [missingProductFileOnly, setMissingProductFileOnly] = useState(false);
  const [productCatFilter, setProductCatFilter] = useState("همه طرح‌ها");
  const [newDxfFileUrl, setNewDxfFileUrl] = useState("");
  const [newPrivateFilePath, setNewPrivateFilePath] = useState("");
  const [newFormats, setNewFormats] = useState<string[]>(["DXF"]);
  const [newOriginalPrice, setNewOriginalPrice] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newFeatured, setNewFeatured] = useState(false);
  const [newMode, setNewMode] = useState<SaleMode>("manual");
  const [modeFilter, setModeFilter] = useState("");
  const [uploadingNewImg, setUploadingNewImg] = useState(false);
  const [uploadingNewDxf, setUploadingNewDxf] = useState(false);
  const [uploadingNewPrivate, setUploadingNewPrivate] = useState(false);
  const [editingProduct, setEditingProduct] = useState<DxfProduct | null>(null);
  const [uploadingEditImg, setUploadingEditImg] = useState(false);
  const [uploadingEditDxf, setUploadingEditDxf] = useState(false);
  const [uploadingEditPrivate, setUploadingEditPrivate] = useState(false);
  const [editPrivateError, setEditPrivateError] = useState("");
  const [editSaveError, setEditSaveError] = useState("");
  const [savingProduct, setSavingProduct] = useState(false);
  const [savingNewProduct, setSavingNewProduct] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [refreshingOrders, setRefreshingOrders] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // New Product State
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newDimensions, setNewDimensions] = useState("");
  const [newThickness, setNewThickness] = useState("");
  const [newCatalogName, setNewCatalogName] = useState("");
  const [newPreviewImage, setNewPreviewImage] = useState("");
  const [newPreviewStlUrl, setNewPreviewStlUrl] = useState("");
  const [newPattern, setNewPattern] = useState<ShapePattern>("islamic");
  const [newMachine, setNewMachine] = useState<MachineType>("لیزر فایبر");

  // New Coupon State
  const [couponCode, setCouponCode] = useState("");
  const [couponPercent, setCouponPercent] = useState("15");

  // Payment Settings State
  const [cardNumber, setCardNumber] = useState(paymentSettings.cardNumber);
  const [cardHolder, setCardHolder] = useState(paymentSettings.cardHolder);
  const [bankName, setBankName] = useState(paymentSettings.bankName);
  const [snappPayEnabled, setSnappPayEnabled] = useState(paymentSettings.snappPayEnabled);
  const [snappPayMerchantId, setSnappPayMerchantId] = useState(
    paymentSettings.snappPayMerchantId || ""
  );
  const [digipayEnabled, setDigipayEnabled] = useState(paymentSettings.digipayEnabled);
  const [digipayMerchantId, setDigipayMerchantId] = useState(
    paymentSettings.digipayMerchantId || ""
  );
  const [zarinpalEnabled, setZarinpalEnabled] = useState(
    Boolean(paymentSettings.zarinpalEnabled)
  );
  const [zarinpalMerchantId, setZarinpalMerchantId] = useState(
    paymentSettings.zarinpalMerchantId || ""
  );
  const [bitpayEnabled, setBitpayEnabled] = useState(
    Boolean(paymentSettings.bitpayEnabled)
  );
  const [bitpayApiKey, setBitpayApiKey] = useState(
    paymentSettings.bitpayApiKey || ""
  );
  const [zibalEnabled, setZibalEnabled] = useState(Boolean(paymentSettings.zibalEnabled));
  const [zibalMerchant, setZibalMerchant] = useState(paymentSettings.zibalMerchant || "");
  const [paypingEnabled, setPaypingEnabled] = useState(
    Boolean(paymentSettings.paypingEnabled)
  );
  const [paypingToken, setPaypingToken] = useState(paymentSettings.paypingToken || "");
  const [gatewaySandbox, setGatewaySandbox] = useState(
    paymentSettings.gatewaySandbox !== false
  );
  // Custom Pages CMS State
  const [pageTitle, setPageTitle] = useState("");
  const [pageSlug, setPageSlug] = useState("");
  const [pageContent, setPageContent] = useState("");
  const [pageSeoTitle, setPageSeoTitle] = useState("");
  const [pageSeoDescription, setPageSeoDescription] = useState("");
  const [pageShowHeader, setPageShowHeader] = useState(true);
  const [pageShowFooter, setPageShowFooter] = useState(true);
  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [supabaseUrl, setSupabaseUrl] = useState(paymentSettings.supabaseUrl || "");
  const [supabaseAnonKey, setSupabaseAnonKey] = useState(
    paymentSettings.supabaseAnonKey || ""
  );
  const [smsWebhookSecret, setSmsWebhookSecret] = useState(
    paymentSettings.smsWebhookSecret || "tarh-sms-2026-secret"
  );
  const [dbTestMsg, setDbTestMsg] = useState<string | null>(null);

  useEffect(() => {
    setCardNumber(paymentSettings.cardNumber);
    setCardHolder(paymentSettings.cardHolder);
    setBankName(paymentSettings.bankName);
    setSnappPayEnabled(paymentSettings.snappPayEnabled);
    setSnappPayMerchantId(paymentSettings.snappPayMerchantId || "");
    setDigipayEnabled(paymentSettings.digipayEnabled);
    setDigipayMerchantId(paymentSettings.digipayMerchantId || "");
    setZarinpalEnabled(Boolean(paymentSettings.zarinpalEnabled));
    setZarinpalMerchantId(paymentSettings.zarinpalMerchantId || "");
    setBitpayEnabled(Boolean(paymentSettings.bitpayEnabled));
    setBitpayApiKey(paymentSettings.bitpayApiKey || "");
    setZibalEnabled(Boolean(paymentSettings.zibalEnabled));
    setZibalMerchant(paymentSettings.zibalMerchant || "");
    setPaypingEnabled(Boolean(paymentSettings.paypingEnabled));
    setPaypingToken(paymentSettings.paypingToken || "");
    setGatewaySandbox(paymentSettings.gatewaySandbox !== false);
    setSupabaseUrl(paymentSettings.supabaseUrl || "");
    setSupabaseAnonKey(paymentSettings.supabaseAnonKey || "");
    setSmsWebhookSecret(paymentSettings.smsWebhookSecret || "tarh-sms-2026-secret");
  }, [paymentSettings]);

  // Accounting Form State
  const [accType, setAccType] = useState<AccountingEntryType>("expense");
  const [accCategory, setAccCategory] = useState("هزینه طراحی و تولید");
  const [accTitle, setAccTitle] = useState("");
  const [accAmount, setAccAmount] = useState("");
  const [accNote, setAccNote] = useState("");

  // SMS Tester State
  const [smsTestText, setSmsTestText] = useState(
    "بانک پاسارگاد\nواریز به حساب 5022****5012\nمبلغ: 2,100,000 ریال\nشماره پیگیری: 592041"
  );
  const [smsTestResult, setSmsTestResult] = useState<string | null>(null);

  const notify = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3000);
  };

  const productQuery = normalizeDigits(productSearch.trim()).toLowerCase();
  const filteredProducts = useMemo(() => products.filter((p) => {
    const matchCat = productCatFilter === "همه طرح‌ها" || p.category === productCatFilter;
    const matchQ = !productQuery || [
      p.title, p.id, p.slug, p.category, p.catalogName,
      "sku" in p && typeof p.sku === "string" ? p.sku : undefined, ...(p.tags ?? []),
    ].some((value) => value && normalizeDigits(value).toLowerCase().includes(productQuery));
    return matchCat && matchQ && (!modeFilter || saleMode(p) === modeFilter)
      && (!missingProductFileOnly || (!p.privateFilePath && !p.dxfFileUrl));
  }), [products, productCatFilter, productQuery, missingProductFileOnly, modeFilter]);
  const selectedProducts = useMemo(() => {
    const ids = new Set(selectedProductIds);
    return products.filter((product) => ids.has(product.id));
  }, [products, selectedProductIds]);

  if (!isAdminAuthenticated) {
    return (
      <div className="admin-login mx-auto flex min-h-[58vh] items-center justify-center px-4 py-10">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (authBusy) return;
            setAuthBusy(true);
            setAuthErr("");
            try {
              const result = await loginAdmin(adminEmail, adminPass);
              if (!result.ok) setAuthErr(result.error || "ورود ناموفق بود.");
              else setAdminPass("");
            } finally { setAuthBusy(false); }
          }}
          className="w-full max-w-md rounded-3xl border border-white/15 bg-[#0b0e15] p-7 shadow-2xl space-y-5"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-black text-white">ورود به پنل مدیریت</h1>
              <p className="text-xs text-gray-400">بخش اختصاصی مدیر فروشگاه tarhdxf</p>
            </div>
          </div>

          <div>
            <label htmlFor="admin-email" className="block text-xs text-gray-400 mb-1.5">ایمیل مدیر</label>
            <input id="admin-email" type="email" autoComplete="username" required dir="ltr"
              value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white" />
          </div>
          <div>
            <label htmlFor="admin-password" className="block text-xs text-gray-400 mb-1.5">رمز عبور مدیر</label>
            <input
              id="admin-password"
              autoComplete="current-password"
              type="password"
              required
              value={adminPass}
              onChange={(e) => setAdminPass(e.target.value)}
              placeholder="رمز عبور را وارد کنید..."
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white focus:border-amber-500/50 focus:outline-none"
            />
          </div>

          {authErr && <p role="alert" className="text-xs text-rose-400">{authErr}</p>}

          <button
            type="submit"
            disabled={authBusy}
            className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 py-3 text-sm font-bold text-black hover:brightness-110 transition cursor-pointer"
          >
            {authBusy ? "در حال بررسی حساب…" : "ورود به پیشخوان مدیریت"}
          </button>
        </form>
      </div>
    );
  }

  const isTestOrder = (order: (typeof allOrders)[number]) =>
    testOverrides[order.id] ?? (order as typeof order & { isTest?: boolean }).isTest === true;
  const orders = allOrders.filter((order) => !isTestOrder(order));
  const testOrders = allOrders.filter(isTestOrder);
  const isArchivedOrder = (order: (typeof allOrders)[number]) => archiveOverrides[order.id] ?? order.isArchived === true;
  const activeOrders = orders.filter((order) => !isArchivedOrder(order));
  const archivedOrders = orders.filter(isArchivedOrder);
  const changeOrderArchive = async (id: string, archived: boolean) => {
    const cfg = getSupabaseConfig(paymentSettings);
    if (!cfg || changingArchive) return;
    setChangingArchive(id);
    try {
      const { data, error } = await getAdminClient(cfg).rpc("set_order_archive_flag", {
        p_order_id: id, p_archived: archived,
      });
      if (error || data !== true) throw new Error("ذخیره انجام نشد.");
      setArchiveOverrides((prev) => ({ ...prev, [id]: archived }));
      notify(archived ? "سفارش از فهرست فعال به آرشیو منتقل شد." : "سفارش به فهرست فعال بازگشت.");
    } catch {
      notify("آرشیو ذخیره نشد. اتصال مدیریت و نصب ابزار آرشیو را بررسی کنید.");
    } finally { setChangingArchive(null); }
  };
  const changeTestFlag = async (id: string, isTest: boolean) => {
    const cfg = getSupabaseConfig(paymentSettings);
    if (!cfg || changingTestOrder) return;
    setChangingTestOrder(id);
    try {
      const { data, error } = await getAdminClient(cfg).rpc("set_order_test_flag", {
        p_order_id: id, p_is_test: isTest,
      });
      if (error || data !== true) throw new Error("ذخیره انجام نشد.");
      setTestOverrides((prev) => ({ ...prev, [id]: isTest }));
      notify(isTest ? "سفارش از آمار مالی جدا شد." : "سفارش به آمار بازگردانده شد.");
    } catch {
      notify("تغییر ذخیره نشد. اتصال و نشست مدیریت را بررسی کنید.");
    } finally { setChangingTestOrder(null); }
  };
  const paidOrders = orders.filter((order) => order.status === "paid");
  const paidRevenue = paidOrders
    .reduce((sum, o) => sum + o.total, 0);
  const productOrderCounts = new Map<string, number>();
  for (const order of paidOrders) {
    for (const item of order.items) {
      productOrderCounts.set(item.productId, (productOrderCounts.get(item.productId) || 0) + 1);
    }
  }
  const topProducts = [...productOrderCounts.entries()]
    .map(([productId, count]) => ({ product: products.find((item) => item.id === productId), count }))
    .filter((row): row is { product: DxfProduct; count: number } => Boolean(row.product))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  const pendingOrdersCount = activeOrders.filter(
    (o) => o.status === "pending_verification"
  ).length;
  const pendingCardOrdersCount = activeOrders.filter(
    (o) => o.status === "pending_verification" && o.paymentMethod === "card_to_card"
  ).length;
  const pendingOnlineOrdersCount = pendingOrdersCount - pendingCardOrdersCount;
  const productsMissingDownload = products.filter(
    (product) => !product.privateFilePath && !product.dxfFileUrl
  ).length;
  const filteredOrders = (showTestOrders ? testOrders : showArchivedOrders ? archivedOrders : activeOrders).filter((o) => {
    const matchStatus = orderFilter === "all" || o.status === orderFilter;
    const q = orderSearch.trim().toLowerCase();
    const matchQ =
      !q ||
      o.id.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerPhone.toLowerCase().includes(q) ||
      (o.trackingCode && o.trackingCode.toLowerCase().includes(q));
    return matchStatus && matchQ;
  });

  const managedCategories = getCatalogNavigation(siteConfig.categoryNavigation);
  const categoryLabels = new Map(managedCategories.map(({ id, label }) => [id, label]));
  const productCategories = [...new Set(["همه طرح‌ها", ...categoryLabels.keys(), ...products.map((p) => p.category)])];
  const productPageCount = Math.max(1, Math.ceil(filteredProducts.length / PRODUCT_PAGE_SIZE));
  const currentProductPage = Math.min(productPage, productPageCount);
  const productOffset = (currentProductPage - 1) * PRODUCT_PAGE_SIZE;
  const visibleProducts = filteredProducts.slice(productOffset, productOffset + PRODUCT_PAGE_SIZE);
  const allVisibleSelected = visibleProducts.length > 0 &&
    visibleProducts.every((product) => selectedProductIds.includes(product.id));
  const productUploadInProgress = uploadingEditImg || uploadingEditDxf || uploadingEditPrivate || savingProduct;

  const moveSelectedProducts = async () => {
    if (movingProducts || !bulkCategory || !categoryLabels.has(bulkCategory) || !selectedProducts.length) return;
    setMovingProducts(true);
    setBulkResult("");
    const failed: string[] = [];
    let moved = 0;
    let unchanged = 0;
    try {
      for (const product of selectedProducts) {
        if (product.category === bulkCategory) {
          unchanged++;
          continue;
        }
        try {
          const result = await updateProduct(product.id, {
            category: bulkCategory,
            ...(product.catalogName === product.category ? { catalogName: bulkCategory } : {}),
          });
          if (result.ok) moved++;
          else failed.push(product.id);
        } catch {
          failed.push(product.id);
        }
      }
      setSelectedProductIds(failed);
      setBulkResult(`${moved.toLocaleString("fa-IR")} منتقل شد، ${unchanged.toLocaleString("fa-IR")} از قبل در همین دسته بود، ${failed.length.toLocaleString("fa-IR")} ناموفق${failed.length ? ` (${failed.join("، ")})` : ""}.`);
    } finally {
      setMovingProducts(false);
    }
  };

  const customerMap = new Map<
    string,
    { name: string; phone: string; registered: boolean; ordersCount: number; totalSpent: number }
  >();
  for (const u of users) {
    customerMap.set(u.phone, {
      name: u.name,
      phone: u.phone,
      registered: true,
      ordersCount: 0,
      totalSpent: 0,
    });
  }
  for (const o of orders) {
    const key = o.customerPhone || o.customerName;
    const existing = customerMap.get(key) || {
      name: o.customerName,
      phone: o.customerPhone,
      registered: false,
      ordersCount: 0,
      totalSpent: 0,
    };
    existing.ordersCount += 1;
    if (o.status === "paid") existing.totalSpent += o.total;
    customerMap.set(key, existing);
  }
  const customerList = Array.from(customerMap.values()).sort(
    (a, b) => b.totalSpent - a.totalSpent
  );
  const customerQuery = normalizeDigits(customerSearch.trim()).toLowerCase();
  const visibleCustomers = customerList.filter((customer) =>
    (!customerTierFilter || getLoyaltyStatus(customer.totalSpent).name === customerTierFilter) &&
    (!customerQuery || customer.name.toLowerCase().includes(customerQuery) ||
      normalizeDigits(customer.phone).includes(customerQuery))
  );

  const handleUploadAsset = async (
    file: File,
    prefix: string,
    setBusy: (b: boolean) => void,
    onSuccess: (url: string) => void
  ) => {
    const cfg = getSupabaseConfig(paymentSettings);
    if (!cfg) {
      notify("ابتدا در تب تنظیمات، Supabase URL و Anon Key را وارد کنید.");
      return;
    }
    setBusy(true);
    try {
      const isImage = prefix === "img";
      const prepared = isImage ? await compressImageForUpload(file) : null;
      const uploadFile = prepared?.file || file;
      const res = await uploadFileToSupabaseStorage(cfg, uploadFile, prefix);
      if (res.ok && res.url) {
        onSuccess(res.url);
        notify(
          prepared
            ? `عکس فشرده و آپلود شد: ${formatFileSize(prepared.originalBytes)} ← ${formatFileSize(prepared.uploadedBytes)}`
            : "فایل با موفقیت روی سرور ابری آپلود شد."
        );
      } else {
        notify(`خطا در آپلود: ${res.error || "نامشخص"}`);
      }
    } catch (error) {
      notify(error instanceof Error ? error.message : "آماده‌سازی تصویر ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingNewProduct || uploadingNewImg || uploadingNewDxf || uploadingNewPrivate) return;
    if (!newTitle.trim()) { notify("عنوان محصول را وارد کنید."); return; }
    if (!newCategory || !productCategories.includes(newCategory)) { notify("دستهٔ محصول را انتخاب کنید."); return; }
    const price = newMode === "free" ? 0 : newMode === "standard" ? plan?.singlePrice : Number(newPrice);
    if (price == null || !Number.isSafeInteger(price) || (newMode !== "free" && price <= 0)) {
      notify("قیمت فروش باید به تومان، صحیح و بیشتر از صفر باشد.");
      return;
    }
    if (!newPrivateFilePath.trim()) {
      notify("برای انتشار، فایل اصلی را در بخش فایل خصوصی بارگذاری کنید.");
      return;
    }
    setSavingNewProduct(true);
    const result = await addProduct({
      title: newTitle.trim(),
      slug: `custom-${Date.now()}`,
      category: newCategory,
      catalogName: newCatalogName.trim() || newCategory,
      previewImage: newPreviewImage.trim() || undefined,
      previewStlUrl: newPreviewStlUrl.trim() || undefined,
      dxfFileUrl: newDxfFileUrl.trim() || undefined,
      price,
      originalPrice: newMode === "manual" && newOriginalPrice ? Number(newOriginalPrice) : undefined,
      dimensions: newDimensions,
      recommendedThickness: newThickness,
      formats: newFormats.length ? newFormats : ["DXF"],
      machines: [newMachine],
      pattern: newPattern,
      defaultMaterial: "brass",
      featured: newFeatured,
      isFree: newMode === "free",
      pricingTier: newMode === "standard" ? "standard" : "manual",
      cutReady: false,
      privateFilePath: newPrivateFilePath.trim() || undefined,
      description:
        newDescription.trim() ||
        `فایل برداری ${newTitle.trim()} برای استفاده در کارگاه. پیش از برش، ابعاد و مسیرهای فایل را بررسی کنید.`,
    });
    setSavingNewProduct(false);
    if (!result.ok) { notify(result.error || "ثبت محصول ناموفق بود."); return; }
    setNewTitle("");
    setNewPrice("");
    setNewDimensions("");
    setNewThickness("");
    setNewCatalogName("");
    setNewDescription("");
    setNewPreviewImage("");
    setNewPreviewStlUrl("");
    setNewDxfFileUrl("");
    setNewPrivateFilePath("");
    setNewFormats(["DXF"]);
    setNewOriginalPrice("");
    setNewFeatured(false);
    setNewMode("manual");
    setShowNewProduct(false);
    notify("محصول جدید در دیتابیس ثبت شد.");
  };

  return (
    <div dir="rtl" className="admin-workspace mx-auto my-6 max-w-[1700px] px-3 sm:px-6">
      <div className="admin-layout grid items-start gap-4 lg:grid-cols-[270px_minmax(0,1fr)]">
      <aside className="min-w-0 lg:sticky lg:top-36">
        <AdminNavigation active={activeTab} onSelect={setActiveTab} counts={{
          products: products.length, orders: pendingOrdersCount, customers: customerList.length,
          blog: blogPosts.length, pages: customPages.length,
        }} />
      </aside>
      <div className="admin-content min-w-0 rounded-3xl bg-[#090c12] text-gray-100 p-4 sm:p-6 shadow-xl space-y-7">
      {/* Top Bar */}
      <div className="admin-topbar flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between border-b border-white/10 pb-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-rose-300/30 bg-rose-400/10 text-rose-200">
            <ActiveIcon className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs">{activeGroup?.label ?? "مدیریت فروشگاه"}</p>
            <h1 id="admin-title" tabIndex={-1} className="font-black text-white outline-none">{sections[activeTab].label}</h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start xl:self-auto">
          <span
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-bold border ${
              syncStatus === "saving"
                ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
                : syncStatus === "saved"
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                  : syncStatus === "error"
                    ? "border-rose-500/40 bg-rose-500/10 text-rose-300"
                    : isSupabaseConnected
                      ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-300"
                      : "border-white/10 bg-white/5 text-gray-400"
            }`}
            title={lastSyncError || undefined}
          >
            <Database className="h-3.5 w-3.5" />
            {syncStatus === "saving"
              ? "در حال ذخیره…"
              : syncStatus === "saved"
                ? "ذخیره شد"
                : syncStatus === "error"
                  ? "خطا در ذخیره ابری"
                  : isSupabaseConnected
                    ? "اتصال ابری فعال"
                    : "حالت آفلاین"}
          </span>
          <button
            type="button"
            disabled={syncing}
            onClick={async () => {
              setSyncing(true);
              const res = await syncWithSupabase();
              setSyncing(false);
              notify(res.message);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "در حال همگام‌سازی..." : "همگام‌سازی"}
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-amber-300 hover:bg-white/10"
          >
            مشاهده فروشگاه
          </Link>
          <button
            type="button"
            onClick={logoutAdmin}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-gray-300 hover:text-white cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            خروج مدیر
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      {activeTab === "dashboard" && (
      <div className="admin-metrics grid grid-cols-2 gap-3 xl:grid-cols-4 [&>div]:flex [&>div]:min-w-0 [&>div]:flex-col [&>div]:[overflow-wrap:anywhere] [&_button]:mt-auto [&_button]:min-h-10 [&_button]:text-right [&_button]:text-xs [&_button]:font-bold [&_button]:text-white hover:[&_button]:underline">
        <div data-tone="green" className="rounded-2xl border border-white/10 bg-[#0b0e15] p-5">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>درآمد تاییدشده</span>
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-black text-emerald-400 tabular-nums">
            {formatToman(paidRevenue)}
          </p>
          <button type="button" onClick={() => setActiveTab("accounting")}>مشاهده حسابداری ←</button>
        </div>

        <div data-tone="amber" className="rounded-2xl border border-amber-500/30 bg-amber-500/[0.06] p-5">
          <div className="flex items-center justify-between text-xs text-amber-200">
            <span>در انتظار بررسی پرداخت</span>
            <CreditCard className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-black text-amber-400 tabular-nums">
            {pendingOrdersCount.toLocaleString("fa-IR")} سفارش
          </p>
          <p className="mt-1 text-[11px] text-amber-100/70">
            کارت‌به‌کارت: {pendingCardOrdersCount.toLocaleString("fa-IR")} • آنلاین: {pendingOnlineOrdersCount.toLocaleString("fa-IR")}
          </p>
          <button type="button" onClick={() => {
            setShowTestOrders(false); setShowArchivedOrders(false); setOrderSearch("");
            setOrderFilter(pendingOrdersCount ? "pending_verification" : "all"); setActiveTab("orders");
          }}>{pendingOrdersCount ? "بررسی پرداخت‌ها" : "همه سفارش‌ها"} ←</button>
        </div>

        <div data-tone="cyan" className="rounded-2xl border border-white/10 bg-[#0b0e15] p-5">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>محصولات کاتالوگ</span>
            <Package className="h-4 w-4 text-cyan-400" />
          </div>
          <p className="mt-2 text-2xl font-black text-white tabular-nums">
            {products.length.toLocaleString("fa-IR")} طرح
          </p>
          <p className={`mt-1 text-[11px] ${productsMissingDownload ? "text-amber-300" : "text-emerald-300"}`}>
            {productsMissingDownload
              ? `${productsMissingDownload.toLocaleString("fa-IR")} طرح بدون مسیر دانلود`
              : "مسیر دانلود همه طرح‌ها ثبت شده"}
          </p>
          <button type="button" onClick={() => {
            setProductSearch(""); setProductCatFilter("همه طرح‌ها"); setModeFilter(""); setProductPage(1);
            setMissingProductFileOnly(Boolean(productsMissingDownload)); setShowNewProduct(false); setActiveTab("products");
          }}>{productsMissingDownload ? "بررسی موارد ناقص" : "مدیریت محصولات"} ←</button>
        </div>

        <div data-tone="purple" className="rounded-2xl border border-white/10 bg-[#0b0e15] p-5">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>کاربران ثبت‌نام‌شده</span>
            <Users className="h-4 w-4 text-purple-400" />
          </div>
          <p className="mt-2 text-2xl font-black text-white tabular-nums">
            {users.length.toLocaleString("fa-IR")} کاربر
          </p>
          <button type="button" onClick={() => setActiveTab("customers")}>مشاهده مشتریان ←</button>
        </div>
      </div>

      )}

      {notice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-bold text-emerald-300">
          {notice}
        </div>
      )}

      {activeTab === "modules" && <ModulesCenter onSelect={(id) => { if (isAdminTab(id)) setActiveTab(id); }} />}

      {activeTab === "dashboard" && (
        <section className="admin-dashboard space-y-5" aria-label="نمای کلی مدیریت فروشگاه">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-black text-white">دسترسی سریع</h2>
            <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-bold text-white hover:bg-rose-700"
              onClick={() => { setShowNewProduct(true); setActiveTab("products"); requestAnimationFrame(() => document.getElementById("new-product-title")?.focus()); }}>
              <Plus size={18} aria-hidden="true" />افزودن محصول
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {(["corel-courses", "zahedancnc", "pages", "blog"] as const).map(id => {
              const { label, icon: Icon } = sections[id];
              return <button key={id} type="button" onClick={() => setActiveTab(id)}
                className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-white/5 p-3 text-right text-xs font-bold text-white hover:border-rose-300/50 hover:bg-rose-400/10">
                <Icon className="h-5 w-5 shrink-0 text-rose-200" aria-hidden="true" />{label}
              </button>;
            })}
          </div>

          <div className="grid gap-4 xl:grid-cols-5">
            <article className="rounded-2xl border border-white/10 bg-[#0b0e15] p-5 xl:col-span-3">
              <div className="flex items-center justify-between gap-3"><div><h2 className="font-black text-white">آخرین سفارش‌ها</h2><p className="mt-1 text-[11px] text-gray-500">وضعیت ثبت و پرداخت</p></div><button type="button" onClick={() => setActiveTab("orders")} className="text-xs font-bold text-cyan-300 hover:underline">رفتن به سفارش‌ها</button></div>
              <div className="mt-4 space-y-2">
                {activeOrders.slice(0, 5).map((order) => (
                  <div key={order.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/5 bg-white/[0.025] px-3 py-2.5 text-xs">
                    <div><strong className="font-[family-name:var(--font-mono)] text-white">{order.id}</strong><span className="mx-2 text-gray-600">·</span><span className="text-gray-300">{order.customerName}</span></div>
                    <div className="flex items-center gap-3"><span className="font-bold tabular-nums text-white">{formatToman(order.total)}</span><span className={`rounded-full px-2.5 py-1 font-bold ${ORDER_STATUS_LABELS[order.status].badge}`}>{ORDER_STATUS_LABELS[order.status].label}</span></div>
                  </div>
                ))}
                {activeOrders.length === 0 && <p className="rounded-xl bg-white/[0.03] p-4 text-xs text-gray-400">سفارش فعالی وجود ندارد.</p>}
              </div>
            </article>

            <article className="rounded-2xl border border-white/10 bg-[#0b0e15] p-5 xl:col-span-2">
              <div className="flex items-center justify-between gap-3"><div><h2 className="font-black text-white">محصول‌های پرفروش</h2><p className="mt-1 text-[11px] text-gray-500">بر اساس سفارش‌های پرداخت‌شده</p></div><button type="button" onClick={() => setActiveTab("products")} className="text-xs font-bold text-cyan-300 hover:underline">مدیریت محصولات</button></div>
              <div className="mt-4 space-y-3">
                {topProducts.map(({ product, count }, index) => (
                  <div key={product.id} className="flex items-center gap-3">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-cyan-400/10 text-[11px] font-black text-cyan-300">{(index + 1).toLocaleString("fa-IR")}</span>
                    <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-white">{product.title}</p><div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-cyan-400" style={{ width: `${Math.max(8, (count / Math.max(1, topProducts[0]?.count || 1)) * 100)}%` }} /></div></div>
                    <span className="text-[11px] text-gray-400">{count.toLocaleString("fa-IR")} فروش</span>
                  </div>
                ))}
                {topProducts.length === 0 && <p className="rounded-xl bg-white/[0.03] p-4 text-xs text-gray-400">پس از ثبت پرداخت‌های تاییدشده، گزارش فروش محصول اینجا نمایش داده می‌شود.</p>}
              </div>
            </article>
          </div>

        </section>
      )}

      {/* TAB: ORDERS & CARD-TO-CARD VERIFICATION */}
      {activeTab === "orders" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-[#0b0e15] p-3">
            <button type="button" onClick={() => { setShowTestOrders(!showTestOrders); setShowArchivedOrders(false); }}
              className="rounded-xl border border-cyan-400/30 px-3 py-2 text-xs font-bold text-cyan-200">
              {showTestOrders ? "بازگشت به سفارش‌های اصلی" : `آرشیو آزمایشی (${testOrders.length.toLocaleString("fa-IR")})`}
            </button>
            <button type="button" onClick={() => { setShowArchivedOrders(!showArchivedOrders); setShowTestOrders(false); }}
              className="rounded-xl border border-amber-400/30 px-3 py-2 text-xs font-bold text-amber-200">
              {showArchivedOrders ? "بازگشت به سفارش‌های فعال" : `آرشیو سفارش و پرداخت (${archivedOrders.length.toLocaleString("fa-IR")})`}
            </button>
            <span className="text-xs text-gray-400">آرشیو عادی سابقه مالی و دانلود را حفظ می‌کند. سفارش آزمایشی از آمار مالی جداست.</span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "all", label: "همه سفارش‌ها" },
                { id: "pending_verification", label: "در انتظار تایید" },
                { id: "paid", label: "تاییدشده" },
                { id: "rejected", label: "ردشده" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setOrderFilter(f.id as "all" | OrderStatus)}
                  className={`rounded-lg px-3 py-1.5 font-semibold cursor-pointer ${
                    orderFilter === f.id
                      ? "bg-cyan-400 text-black"
                      : "border border-white/10 bg-white/5 text-gray-300"
                  }`}
                >
                  {f.label}
                </button>
              ))}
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
                disabled={refreshingOrders || !isSupabaseConnected}
                onClick={async () => {
                  setRefreshingOrders(true);
                  try {
                    const result = await refreshOrdersFromSupabase();
                    notify(result.ok
                      ? `${result.count.toLocaleString("fa-IR")} سفارش از سرور دریافت شد.`
                      : `بروزرسانی ناموفق بود: ${result.error || "خطای ناشناخته"}`);
                  } finally {
                    setRefreshingOrders(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-3 py-2 font-bold text-cyan-200 hover:bg-cyan-400/20 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshingOrders ? "animate-spin" : ""}`} />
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
              return (
                <div
                  key={order.id}
                  className="rounded-2xl border border-white/10 bg-[#0b0e15] p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-[family-name:var(--font-mono)] text-sm font-bold text-amber-300">
                          {order.id}
                        </span>
                        <span className="text-sm font-bold text-white">
                          {order.customerName}
                        </span>
                        <span className="text-xs text-gray-400">
                          ({order.customerPhone})
                        </span>
                      </div>
                      <p className="text-xs text-gray-400">
                        پرداخت: <strong className="text-cyan-200">
                          {order.paymentMethod === "bitpay" ? "بیت‌پی آنلاین" : order.paymentMethod === "zarinpal" ? "زرین‌پال آنلاین" : order.paymentMethod === "card_to_card" ? "کارت‌به‌کارت" : order.paymentMethod}
                        </strong>
                        {order.trackingCode && <> • کد پیگیری: <strong className="font-[family-name:var(--font-mono)] text-cyan-300">{order.trackingCode}</strong></>}
                        {order.paymentMethod === "card_to_card" && order.cardLast4 && <> • کارت *<strong className="font-[family-name:var(--font-mono)] text-white">{order.cardLast4}</strong></>}
                        {order.adminNote && <> • {order.adminNote}</>}
                        {" • تاریخ: "}{order.createdAt}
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
                      اقلام: {order.items.map((i) => i.title).join("، ")}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!showTestOrders && <button type="button" disabled={changingArchive !== null}
                        onClick={() => void changeOrderArchive(order.id, !showArchivedOrders)}
                        className="rounded-xl border border-amber-400/30 px-3 py-2 text-xs font-bold text-amber-200 disabled:opacity-50">
                        {showArchivedOrders ? "بازگردانی از آرشیو" : "آرشیو سفارش / درخواست پرداخت"}
                      </button>}
                      <button type="button" disabled={changingTestOrder !== null}
                        onClick={() => void changeTestFlag(order.id, !showTestOrders)}
                        className="rounded-xl border border-white/20 px-3 py-2 text-xs font-bold text-gray-200 disabled:opacity-50">
                        {showTestOrders ? "بازگردانی به سفارش‌ها" : "آرشیو به‌عنوان آزمایشی"}
                      </button>
                      {!showTestOrders && !showArchivedOrders && order.status !== "paid" && (
                        <button
                          type="button"
                          onClick={async () => {
                            const saved = await updateOrderStatus(order.id, "paid");
                            notify(saved
                              ? `پرداخت سفارش ${order.id} تایید شد و دانلود برای مشتری باز شد.`
                              : "ذخیرهٔ وضعیت انجام نشد. اتصال دیتابیس و دسترسی سفارش را بررسی کنید.");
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
                            const saved = await updateOrderStatus(
                              order.id,
                              "rejected",
                              "فیش واریزی در حساب یافت نشد."
                            );
                            notify(saved
                              ? `سفارش ${order.id} رد شد.`
                              : "رد پرداخت ذخیره نشد. وضعیت سفارش را به‌روز کنید.");
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                        >
                          <XCircle className="h-4 w-4" />
                          رد پرداخت
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </div>
      )}

      {/* TAB 2: PRODUCTS (WOOCOMMERCE STYLE) */}
      {activeTab === "products" && (
        <section className="space-y-5" aria-labelledby="products-heading">
          <div className="admin-product-toolbar flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="products-heading" className="text-lg font-black text-white">مدیریت محصولات</h2>
              <p className="mt-1 text-xs text-gray-400">جست‌وجو، ویرایش و دسته‌بندی طرح‌ها</p>
            </div>
            <button
              type="button"
              aria-expanded={showNewProduct}
              aria-controls="new-product-form"
              onClick={() => {
                setShowNewProduct(!showNewProduct);
                if (!showNewProduct) requestAnimationFrame(() => {
                  const title = document.getElementById("new-product-title");
                  title?.scrollIntoView({ block: "center", behavior: "smooth" });
                  title?.focus({ preventScroll: true });
                });
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-black hover:bg-amber-400"
            >
              <Plus className="h-4 w-4" />
              {showNewProduct ? "بستن فرم افزودن" : "افزودن محصول"}
            </button>
          </div>
          <form
            id="new-product-form"
            onSubmit={handleAddProduct}
            className={`${showNewProduct ? "" : "hidden"} rounded-2xl border border-white/10 bg-[#0b0e15] p-5 space-y-3`}
          >
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Plus className="h-4 w-4 text-amber-400" />
              افزودن محصول جدید
            </h2>
            <label className="block space-y-1 text-xs font-bold text-gray-300">
              <span>عنوان محصول</span>
            <input
              id="new-product-title"
              type="text"
              required
              aria-label="عنوان محصول جدید"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="عنوان طرح DXF *"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            </label>
            <label className="block space-y-1 text-xs font-bold text-gray-300">
              <span>دسته‌بندی</span>
            <select
              aria-label="دسته‌بندی محصول جدید"
              required
              value={productCategories.includes(newCategory) ? newCategory : ""}
              onChange={(e) => {
                setNewCategory(e.target.value);
                if (e.target.value === "دوره آموزشی" && newMode === "standard") setNewMode("manual");
              }}
              className="w-full rounded-xl border border-white/10 bg-[#0d1118] px-3 py-2 text-xs text-white"
            >
              <option value="" disabled>انتخاب دستهٔ محصول</option>
              {productCategories.filter((c) => c !== "همه طرح‌ها").map((c) => (
                <option key={c} value={c}>
                  {categoryLabels.get(c) ?? c}
                </option>
              ))}
            </select>
            </label>
            <SaleModeField value={newMode} onChange={setNewMode} plan={plan} course={newCategory === "دوره آموزشی"} />
            {newMode === "manual" && <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="space-y-1 text-xs text-gray-300"><span>قیمت فروش (تومان)</span>
              <input
                type="number"
                required min={1} step={1}
                aria-label="قیمت فروش به تومان"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                placeholder="قیمت فروش (تومان)"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
              </label>
              <label className="space-y-1 text-xs text-gray-300"><span>قیمت قبل از تخفیف</span>
              <input
                type="number"
                min={0} step={1}
                aria-label="قیمت قبل از تخفیف به تومان"
                value={newOriginalPrice}
                onChange={(e) => setNewOriginalPrice(e.target.value)}
                placeholder="قیمت قبل تخفیف (اختیاری)"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
              </label>
            </div>}
            <details className="admin-product-details">
              <summary>توضیحات و مشخصات تکمیلی</summary>
              <div className="space-y-2">
            <input
              type="text"
              value={newCatalogName}
              onChange={(e) => setNewCatalogName(e.target.value)}
              placeholder="نام کاتالوگ"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <textarea
              rows={2}
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="توضیحات کامل محصول برای نمایش در صفحه طرح و سئو..."
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white leading-6"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={newDimensions}
                onChange={(e) => setNewDimensions(e.target.value)}
                placeholder="ابعاد"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                value={newThickness}
                onChange={(e) => setNewThickness(e.target.value)}
                placeholder="ضخامت"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
            </div>
              </div>
            </details>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] text-gray-400">عکس پیش‌نمایش محصول</label>
                <label className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/15 px-2.5 py-1 text-[10px] font-bold text-cyan-300 hover:bg-cyan-500/25 cursor-pointer">
                  <Upload className="h-3 w-3" />
                  {uploadingNewImg ? "در حال آپلود..." : "آپلود عکس"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingNewImg}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        void handleUploadAsset(f, "img", setUploadingNewImg, setNewPreviewImage);
                      }
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
              <input
                type="text"
                value={newPreviewImage}
                onChange={(e) => setNewPreviewImage(e.target.value)}
                placeholder="آدرس عکس پیش‌نمایش (JPG/PNG)"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
                dir="ltr"
              />
            </div>
            <details className="admin-product-details">
              <summary>نمونه عمومی اختیاری</summary>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] text-gray-400">لینک فایل عمومی (فقط نمونهٔ رایگان)</label>
                <label className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer">
                  <Upload className="h-3 w-3" />
                  {uploadingNewDxf ? "در حال آپلود..." : "آپلود فایل عمومی"}
                  <input
                    type="file"
                    accept=".dxf,.zip,.cdr,.dwg,.svg,.stl"
                    className="hidden"
                    disabled={uploadingNewDxf}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        void handleUploadAsset(f, "dxf", setUploadingNewDxf, setNewDxfFileUrl);
                      }
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
              <input
                type="text"
                value={newDxfFileUrl}
                onChange={(e) => setNewDxfFileUrl(e.target.value)}
                placeholder="لینک فایل رایگان / نمونه (اختیاری)"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
                dir="ltr"
              />
            </div>
            </details>
            <div className="space-y-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="block text-[11px] font-bold text-amber-200">فایل اصلی محصول (خصوصی و ضروری)</span>
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-amber-500/15 px-2.5 py-1 text-[10px] font-bold text-amber-200 hover:bg-amber-500/25">
                  <Upload className="h-3 w-3" />
                  {uploadingNewPrivate ? "در حال بارگذاری..." : "انتخاب فایل اصلی"}
                  <input
                    type="file"
                    accept=".zip,.dxf,.cdr,.dwg,.svg,.stl,.mp4,.webm"
                    className="hidden"
                    disabled={uploadingNewPrivate}
                    onChange={async (event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (!file) return;
                      const cfg = getSupabaseConfig(paymentSettings);
                      if (!cfg) {
                        notify("اتصال ابری پنل تنظیم نشده است.");
                        return;
                      }
                      setUploadingNewPrivate(true);
                      try {
                        const result = await uploadPrivateProductFile(cfg, file);
                        if (result.ok && result.path) {
                          setNewPrivateFilePath(result.path);
                          notify("فایل اصلی به‌صورت خصوصی بارگذاری شد.");
                        } else {
                          notify(`بارگذاری فایل ناموفق بود: ${result.error || "خطای نامشخص"}`);
                        }
                      } finally {
                        setUploadingNewPrivate(false);
                      }
                    }}
                  />
                </label>
              </div>
              <input
                type="text"
                value={newPrivateFilePath}
                onChange={(e) => setNewPrivateFilePath(e.target.value)}
                placeholder="بعد از انتخاب فایل، مسیر خودکار ثبت می‌شود"
                className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs text-white font-[family-name:var(--font-mono)]"
                dir="ltr"
              />
              <p className="text-[10px] leading-5 text-amber-100/75">فایل پولی مستقیم در فضای خصوصی بارگذاری می‌شود؛ دیگر لازم نیست مسیر را دستی از Supabase کپی کنید.</p>
            </div>
            {newFormats.includes("STL") && <StlPreviewField value={newPreviewStlUrl} onChange={setNewPreviewStlUrl} />}
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
              <p className="mb-2 text-[11px] text-gray-400">فرمت‌های واقعاً موجود در بسته</p>
              <div className="flex flex-wrap gap-3">
                {["DXF", "DWG", "CDR", "SVG", "STL", "MP4", "ZIP", "WEBM"].map((format) => (
                  <label key={format} className="flex items-center gap-1.5 text-xs text-gray-200">
                    <input
                      type="checkbox"
                      checked={newFormats.includes(format)}
                      onChange={(event) => setNewFormats((prev) => event.target.checked ? [...prev, format] : prev.filter((item) => item !== format))}
                      className="accent-amber-500"
                    />
                    {format}
                  </label>
                ))}
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={newFeatured}
                onChange={(e) => setNewFeatured(e.target.checked)}
                className="accent-amber-500"
              />
              نمایش در اسلایدر ویژه صفحه اصلی
            </label>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newMachine}
                onChange={(e) => setNewMachine(e.target.value as MachineType)}
                className="w-full rounded-xl border border-white/10 bg-[#0d1118] px-3 py-2 text-xs text-white"
              >
                <option value="لیزر فایبر">لیزر فایبر</option>
                <option value="لیزر CO2">لیزر CO2</option>
                <option value="CNC روتر">CNC روتر</option>
                <option value="پلاسما">پلاسما</option>
              </select>
              <select
                value={newPattern}
                onChange={(e) => setNewPattern(e.target.value as ShapePattern)}
                className="w-full rounded-xl border border-white/10 bg-[#0d1118] px-3 py-2 text-xs text-white"
              >
                <option value="islamic">اسلیمی</option>
                <option value="mandala">ماندالا</option>
                <option value="gate">درب</option>
                <option value="geometric">هندسی</option>
                <option value="mountain">تابلو</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={savingNewProduct || uploadingNewImg || uploadingNewDxf || uploadingNewPrivate}
              className="w-full rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-black hover:bg-amber-400 cursor-pointer disabled:opacity-60"
            >
              {savingNewProduct ? "در حال ثبت محصول..." : "انتشار محصول"}
            </button>
          </form>

          <div className="space-y-3">
            <CatalogFileAudit onEdit={(id) => {
              const product = products.find((entry) => entry.id === id);
              if (!product || movingProducts) return;
              setEditPrivateError("");
              setEditSaveError("");
              setEditingProduct(product);
            }} />
            <label className="flex items-center gap-2 text-xs text-gray-300">
              <input type="checkbox" checked={missingProductFileOnly} onChange={(event) => {
                setMissingProductFileOnly(event.target.checked);
                setProductPage(1);
              }} />
              فقط محصول‌های بدون فایل دانلود
            </label>
            {/* Search & Category Filter for Products */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
              <input
                type="text"
                value={productSearch}
                onChange={(e) => {
                  setProductSearch(e.target.value);
                  setProductPage(1);
                }}
                aria-label="جست‌وجوی محصولات"
                placeholder="جست‌وجو با عنوان، کد یا دسته‌بندی"
                className="flex-1 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs text-white placeholder:text-gray-500 focus:border-amber-500/50 focus:outline-none"
              />
              <select
                value={productCatFilter}
                onChange={(e) => {
                  setProductCatFilter(e.target.value);
                  setProductPage(1);
                }}
                aria-label="دسته‌بندی محصولات"
                className="rounded-xl border border-white/10 bg-[#0d1118] px-3 py-2 text-xs text-white"
              >
                {productCategories.map((c) => (
                  <option key={c} value={c}>
                    {categoryLabels.get(c) ?? c}
                  </option>
                ))}
              </select>
              <select value={modeFilter} aria-label="فیلتر روش عرضه" onChange={event => {
                setModeFilter(event.target.value);
                setProductPage(1);
              }} className="rounded-xl border border-white/10 bg-[#0d1118] px-3 py-2 text-xs text-white">
                <option value="">همهٔ روش‌های عرضه</option>
                {Object.entries(saleLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-300">
              <p aria-live="polite">{filteredProducts.length.toLocaleString("fa-IR")} نتیجه از {products.length.toLocaleString("fa-IR")} محصول</p>
              {(productSearch || productCatFilter !== "همه طرح‌ها" || missingProductFileOnly || modeFilter) && (
                <button type="button" className="text-cyan-300 underline" onClick={() => {
                  setProductSearch("");
                  setProductCatFilter("همه طرح‌ها");
                  setModeFilter("");
                  setMissingProductFileOnly(false);
                  setProductPage(1);
                }}>پاک کردن فیلترها</button>
              )}
            </div>
            {!visibleProducts.length && (
              <p className="rounded-xl border border-white/10 p-6 text-center text-sm text-gray-300">
                محصولی مطابق جست‌وجو و فیلترها پیدا نشد.
              </p>
            )}

            {(visibleProducts.length > 0 || selectedProducts.length > 0) && (
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-[#0b0e15] p-3 text-xs text-gray-200">
                <label className="flex items-center gap-2">
                  <input type="checkbox" disabled={movingProducts || !visibleProducts.length} checked={allVisibleSelected} onChange={(event) => {
                    const checked = event.target.checked;
                    const visibleIds = visibleProducts.map(({ id }) => id);
                    setSelectedProductIds((ids) => checked
                      ? [...new Set([...ids, ...visibleIds])]
                      : ids.filter((id) => !visibleIds.includes(id)));
                  }} />
                  انتخاب محصولات این صفحه
                </label>
                {selectedProducts.length > 0 && <>
                  <span>{selectedProducts.length.toLocaleString("fa-IR")} انتخاب در همهٔ صفحات</span>
                  <select aria-label="دستهٔ مقصد" value={bulkCategory} disabled={movingProducts} onChange={(event) => setBulkCategory(event.target.value)} className="min-h-9 rounded-lg border border-white/10 bg-[#151a24] px-2">
                    <option value="">دستهٔ مقصد</option>
                    {managedCategories.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
                  </select>
                  <button type="button" disabled={!bulkCategory || movingProducts} onClick={moveSelectedProducts} className="rounded-lg bg-cyan-500/15 px-3 py-2 font-bold text-cyan-200 disabled:opacity-50">
                    {movingProducts ? "در حال جابه‌جایی…" : "انتقال به دسته"}
                  </button>
                  <button type="button" disabled={movingProducts} onClick={() => setSelectedProductIds([])} className="underline disabled:opacity-50">پاک کردن انتخاب‌ها</button>
                </>}
              </div>
            )}
            {bulkResult && <p role="status" className="rounded-lg bg-white/5 p-2 text-xs text-gray-200">{bulkResult}</p>}

            {visibleProducts.map((p) => (
              <div
                key={p.id}
                className="admin-product-row rounded-2xl border border-white/10 bg-[#0b0e15] p-3.5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <input type="checkbox" aria-label={`انتخاب ${p.title}`} disabled={movingProducts} checked={selectedProductIds.includes(p.id)} onChange={(event) => {
                      const checked = event.target.checked;
                      setSelectedProductIds((ids) => checked ? [...ids, p.id] : ids.filter((id) => id !== p.id));
                    }} />
                    {p.previewImage && (
                      <img
                        src={p.previewImage}
                        alt={p.title}
                        loading="lazy"
                        className="h-12 w-14 rounded-lg object-cover border border-white/10 shrink-0"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <input
                        key={p.title}
                        type="text"
                        aria-label="عنوان محصول"
                        disabled={movingProducts}
                        defaultValue={p.title}
                        onBlur={async (event) => {
                          const input = event.currentTarget;
                          const title = event.target.value.trim();
                          event.target.value = title || p.title;
                          if (title && title !== p.title) {
                            const result = await updateProduct(p.id, { title });
                            if (!result.ok) {
                              input.value = p.title;
                              notify(result.error || "ذخیرهٔ عنوان ناموفق بود.");
                            } else notify("عنوان محصول ذخیره شد.");
                          }
                        }}
                        className="w-full bg-transparent text-sm font-bold text-white focus:outline-none focus:underline"
                      />
                      <p className="text-[11px] text-gray-400">
                        {p.category} • کد: {p.id} • {p.downloads} دانلود
                      </p>
                      <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${p.privateFilePath || p.dxfFileUrl ? "bg-emerald-400/10 text-emerald-300" : "bg-amber-400/10 text-amber-300"}`}>
                        {p.privateFilePath ? "مسیر فایل خصوصی ثبت شده" : p.dxfFileUrl ? "لینک دانلود ثبت شده" : "فایل اصلی ثبت نشده"}
                      </span>
                    </div>
                  </div>

                  <div className="admin-product-actions flex flex-wrap items-center gap-2">
                    {saleMode(p) === "manual" ? <label className="admin-price-field">
                      <span>قیمت (تومان)</span>
                      <input
                      key={p.price}
                      type="number"
                      min={1}
                      aria-label="قیمت محصول به تومان"
                      disabled={movingProducts}
                      defaultValue={p.price}
                      onBlur={async (event) => {
                        const input = event.currentTarget;
                        const price = input.valueAsNumber;
                        if (!Number.isSafeInteger(price) || price <= 0) {
                          event.target.value = String(p.price);
                          notify("قیمت را بیشتر از صفر بگذارید یا از «ویرایش کامل» دانلود رایگان را انتخاب کنید.");
                        } else if (price !== p.price) {
                          const result = await updateProduct(p.id, { price });
                          if (!result.ok) {
                            input.value = String(p.price);
                            notify(result.error || "ذخیرهٔ قیمت ناموفق بود.");
                          } else notify("قیمت محصول ذخیره شد.");
                        }
                      }}
                        className="w-28 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-amber-300 tabular-nums"
                      />
                    </label> : <span className="text-xs font-semibold text-emerald-200">{saleLabels[saleMode(p)]}</span>}
                    <button
                      type="button"
                      onClick={() => {
                        setEditPrivateError("");
                        setEditSaveError("");
                        setEditingProduct(p);
                      }}
                      disabled={movingProducts}
                      className="admin-edit-button inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/15 px-3 py-2 text-xs font-bold text-cyan-300 hover:bg-cyan-500/25 cursor-pointer"
                      title="ویرایش کامل محصول"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      ویرایش کامل
                    </button>
                    <Link href={`/product/${p.slug}`} target="_blank" rel="noopener noreferrer"
                      className="rounded-lg border border-white/10 px-2.5 py-2 text-xs text-gray-300 hover:bg-white/10">
                      مشاهده
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`آیا از حذف «${p.title}» مطمئن هستید؟`)) {
                          deleteProduct(p.id);
                          notify("محصول حذف شد.");
                        }
                      }}
                      className="rounded-lg p-2 text-gray-400 hover:bg-rose-500/15 hover:text-rose-400 cursor-pointer"
                      title="حذف محصول"
                      disabled={movingProducts}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <details className="admin-product-details">
                  <summary>لینک عمومی فایل</summary>
                  <input
                  key={p.dxfFileUrl ?? ""}
                  type="text"
                  dir="ltr"
                  aria-label="لینک دانلود عمومی"
                  disabled={movingProducts}
                  defaultValue={p.dxfFileUrl || ""}
                  onBlur={(event) => {
                    const dxfFileUrl = event.target.value.trim();
                    event.target.value = dxfFileUrl;
                    if (dxfFileUrl !== (p.dxfFileUrl || "")) updateProduct(p.id, { dxfFileUrl });
                  }}
                  placeholder="لینک دانلود فایل اصلی DXF (مثلاً از Supabase Storage)..."
                  className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-1.5 text-[11px] text-cyan-200 placeholder:text-gray-600 focus:border-cyan-400 focus:outline-none"
                  />
                </details>
              </div>
            ))}
            {productPageCount > 1 && (
              <nav aria-label="صفحه‌بندی محصولات" className="flex items-center justify-between gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs">
                <button type="button" disabled={currentProductPage === 1} onClick={() => setProductPage(currentProductPage - 1)} className="rounded-lg bg-white/10 px-3 py-2 disabled:opacity-40">قبلی</button>
                <label className="flex items-center gap-2">
                  صفحه
                  <select value={currentProductPage} onChange={(event) => setProductPage(Number(event.target.value))} className="rounded-lg bg-[#0d1118] px-2 py-1">
                    {Array.from({ length: productPageCount }, (_, index) => (
                      <option key={index + 1} value={index + 1}>{(index + 1).toLocaleString("fa-IR")}</option>
                    ))}
                  </select>
                  از {productPageCount.toLocaleString("fa-IR")}
                </label>
                <button type="button" disabled={currentProductPage === productPageCount} onClick={() => setProductPage(currentProductPage + 1)} className="rounded-lg bg-white/10 px-3 py-2 disabled:opacity-40">بعدی</button>
              </nav>
            )}
          </div>
        </section>
      )}

      {/* FULL PRODUCT EDIT MODAL */}
      {editingProduct && (
        <ProductEditorDialog onClose={() => setEditingProduct(null)} busy={productUploadInProgress}>
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-5 py-3">
              <h3 id="product-editor-title" className="min-w-0 text-sm font-black text-white">
                <span className="block truncate">{editingProduct.title || "ویرایش محصول"}</span>
                <span className="block text-xs font-normal text-gray-400">{editingProduct.id}</span>
              </h3>
              <button
                type="button"
                aria-label="بستن ویرایش محصول"
                disabled={productUploadInProgress}
                onClick={() => setEditingProduct(null)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid min-h-0 grid-cols-1 gap-3 overflow-y-auto overscroll-contain p-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-gray-400 mb-1">عنوان محصول</label>
                <input
                  type="text"
                  value={editingProduct.title}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, title: e.target.value })
                  }
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">اسلاگ (آدرس صفحه محصول)</label>
                <input
                  type="text"
                  dir="ltr"
                  value={editingProduct.slug}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, slug: e.target.value })
                  }
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white font-[family-name:var(--font-mono)]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">کلمات کلیدی / برچسب‌ها (با کاما جدا کنید)</label>
                <input
                  type="text"
                  value={(editingProduct.tags || []).join("، ")}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      tags: e.target.value
                        .split(/[,،]+/)
                        .map((t) => t.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder="طرح DXF، برش لیزر، ماندالا"
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>
              <SaleModeField value={saleMode(editingProduct)} plan={plan} course={editingProduct.category === "دوره آموزشی"}
                onChange={mode => {
                  setEditSaveError("");
                  setEditingProduct({ ...editingProduct, isFree: mode === "free",
                    pricingTier: mode === "free" ? editingProduct.pricingTier : mode });
                }} />
              {saleMode(editingProduct) === "manual" && <>
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">قیمت فروش (تومان)</label>
                <input
                  type="number" min={1} step={1} aria-label="قیمت فروش به تومان"
                  value={editingProduct.price}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      price: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-amber-300"
                />
              </div>
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">قیمت قبل تخفیف (اختیاری)</label>
                <input
                  type="number"
                  value={editingProduct.originalPrice ?? ""}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      originalPrice: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>
              </>}
              <div>
                <label htmlFor="edit-product-category" className="block text-[11px] text-gray-400 mb-1">دسته‌بندی</label>
                <select
                  id="edit-product-category"
                  value={isFreeProduct(editingProduct) ? "__free__" : editingProduct.category}
                  onChange={(e) => {
                    const category = e.target.value;
                    setEditSaveError("");
                    if (category === "__free__") {
                      setEditingProduct({ ...editingProduct, isFree: true });
                      return;
                    }
                    setEditingProduct({ ...editingProduct, category, isFree: false,
                      pricingTier: category === "دوره آموزشی" ? "manual" : editingProduct.pricingTier });
                  }}
                  className="w-full rounded-xl border border-white/10 bg-[#0d1118] px-3 py-2 text-xs text-white"
                >
                  {(editingProduct.category !== "دوره آموزشی" || isFreeProduct(editingProduct)) &&
                    <option value="__free__">طرح رایگان</option>}
                  <optgroup label={isFreeProduct(editingProduct) ? "بازگشت به فروش در دستهٔ انتخابی" : "دسته‌های طرح"}>
                    {productCategories.filter((c) => c !== "همه طرح‌ها").map((c) => (
                      <option key={c} value={c}>{categoryLabels.get(c) ?? c}</option>
                    ))}
                  </optgroup>
                </select>
                {isFreeProduct(editingProduct) && <p className="mt-1 text-xs leading-6 text-emerald-200">
                  پس از ذخیره، این طرح در <a href="/free/" target="_blank" rel="noopener noreferrer" className="underline">طرح رایگان</a> و
                  دستهٔ «{categoryLabels.get(editingProduct.category) ?? editingProduct.category}» با دانلود رایگان نمایش داده می‌شود.
                </p>}
              </div>
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">نام کاتالوگ</label>
                <input
                  type="text"
                  value={editingProduct.catalogName || ""}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, catalogName: e.target.value })
                  }
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">ابعاد</label>
                <input
                  type="text"
                  value={editingProduct.dimensions}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, dimensions: e.target.value })
                  }
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">ضخامت پیشنهادی</label>
                <input
                  type="text"
                  value={editingProduct.recommendedThickness}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      recommendedThickness: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] text-gray-400 mb-1">توضیحات کامل محصول</label>
                <textarea
                  rows={3}
                  value={editingProduct.description}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, description: e.target.value })
                  }
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white leading-6"
                />
              </div>
              <div className="sm:col-span-2 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] text-gray-400">تصویر پیش‌نمایش محصول</label>
                  <label className="inline-flex items-center gap-1 rounded-lg bg-cyan-500/15 px-2.5 py-1 text-[10px] font-bold text-cyan-300 hover:bg-cyan-500/25 cursor-pointer">
                    <Upload className="h-3 w-3" />
                    {uploadingEditImg ? "در حال آپلود..." : "آپلود عکس جدید"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingEditImg}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          void handleUploadAsset(
                            f,
                            `img-${editingProduct.id}`,
                            setUploadingEditImg,
                            (url) =>
                              setEditingProduct((prev) =>
                                prev ? { ...prev, previewImage: url } : null
                              )
                          );
                        }
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
                <input
                  type="text"
                  dir="ltr"
                  value={editingProduct.previewImage || ""}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, previewImage: e.target.value })
                  }
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="sm:col-span-2 space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] text-gray-400">لینک فایل عمومی (فقط نمونهٔ رایگان)</label>
                  <label className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer">
                    <Upload className="h-3 w-3" />
                    {uploadingEditDxf ? "در حال آپلود..." : "آپلود فایل عمومی"}
                    <input
                      type="file"
                      accept=".dxf,.zip,.cdr,.dwg,.svg,.stl"
                      className="hidden"
                      disabled={uploadingEditDxf}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          void handleUploadAsset(
                            f,
                            `dxf-${editingProduct.id}`,
                            setUploadingEditDxf,
                            (url) =>
                              setEditingProduct((prev) =>
                                prev ? { ...prev, dxfFileUrl: url } : null
                              )
                          );
                        }
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
                <input
                  type="text"
                  dir="ltr"
                  value={editingProduct.dxfFileUrl || ""}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, dxfFileUrl: e.target.value })
                  }
                  className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-cyan-200"
                />
              </div>
              {editingProduct.formats.includes("STL") && <div className="sm:col-span-2"><StlPreviewField value={editingProduct.previewStlUrl} onChange={(url) => setEditingProduct((prev) => prev ? { ...prev, previewStlUrl: url } : prev)} /></div>}
              <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3">
                <div>
                  <label className="block text-[11px] text-gray-400 mb-1.5">فرمت‌های موجود</label>
                  <div className="flex flex-wrap gap-2">
                    {["DXF", "DWG", "CDR", "SVG", "STL", "MP4", "ZIP", "WEBM"].map((fmt) => {
                      const checked = editingProduct.formats.includes(fmt);
                      return (
                        <label
                          key={fmt}
                          className="inline-flex items-center gap-1.5 text-xs text-gray-200 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              const next = e.target.checked
                                ? [...editingProduct.formats, fmt]
                                : editingProduct.formats.filter((f) => f !== fmt);
                              setEditingProduct({ ...editingProduct, formats: next });
                            }}
                            className="accent-amber-500"
                          />
                          {fmt}
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-gray-400 mb-1.5">دستگاه‌های سازگار</label>
                  <div className="flex flex-wrap gap-2">
                    {(["لیزر فایبر", "لیزر CO2", "CNC روتر", "پلاسما"] as MachineType[]).map(
                      (m) => {
                        const checked = editingProduct.machines.includes(m);
                        return (
                          <label
                            key={m}
                            className="inline-flex items-center gap-1.5 text-xs text-gray-200 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                const next = e.target.checked
                                  ? [...editingProduct.machines, m]
                                  : editingProduct.machines.filter((item) => item !== m);
                                setEditingProduct({ ...editingProduct, machines: next });
                              }}
                              className="accent-amber-500"
                            />
                            {m}
                          </label>
                        );
                      }
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">الگوی پیش‌نمایش برداری (Pattern)</label>
                  <select
                    value={editingProduct.pattern}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        pattern: e.target.value as ShapePattern,
                      })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#0d1118] px-3 py-2 text-xs text-white"
                  >
                    <option value="mandala">mandala (ماندالا)</option>
                    <option value="islamic">islamic (اسلیمی)</option>
                    <option value="geometric">geometric (هندسی)</option>
                    <option value="mountain">mountain (مدرن / منظره)</option>
                    <option value="gate">gate (درب و حفاظ)</option>
                    <option value="clock">clock (ساعت دیواری)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">متریال پیش‌فرض</label>
                  <select
                    value={editingProduct.defaultMaterial}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        defaultMaterial: e.target.value as MaterialPreset,
                      })
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#0d1118] px-3 py-2 text-xs text-white"
                  >
                    <option value="steel">steel (استیل)</option>
                    <option value="blackIron">blackIron (آهن سیاه)</option>
                    <option value="brass">brass (برنج / طلایی)</option>
                    <option value="walnut">walnut (چوب گردو / MDF)</option>
                    <option value="neonAcrylic">neonAcrylic (پلکسی / نئون)</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor="product-private-path" className="text-xs text-gray-300">مسیر فایل خصوصی فروش</label>
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-200 focus-within:ring-2 focus-within:ring-amber-400">
                      <Upload className="h-3.5 w-3.5" />
                      {uploadingEditPrivate ? "در حال بارگذاری…" : "بارگذاری فایل خصوصی"}
                      <input
                        type="file"
                        accept=".zip,.dxf,.cdr,.dwg,.svg,.stl,.mp4,.webm"
                        className="sr-only"
                        disabled={productUploadInProgress}
                        onChange={async (event) => {
                          const file = event.target.files?.[0];
                          event.target.value = "";
                          const cfg = getSupabaseConfig(paymentSettings);
                          if (!file) return;
                          setEditPrivateError("");
                          if (!cfg) {
                            setEditPrivateError("اتصال ابری پنل تنظیم نشده است.");
                            return;
                          }
                          setUploadingEditPrivate(true);
                          try {
                            const result = await uploadPrivateProductFile(cfg, file);
                            const privateFilePath = result.path;
                            if (result.ok && privateFilePath) {
                              setEditingProduct((current) => current && { ...current, privateFilePath });
                            } else {
                              setEditPrivateError(result.error || "بارگذاری فایل خصوصی ناموفق بود.");
                            }
                          } catch {
                            setEditPrivateError("بارگذاری فایل خصوصی ناموفق بود.");
                          } finally {
                            setUploadingEditPrivate(false);
                          }
                        }}
                      />
                    </label>
                  </div>
                  <input
                    id="product-private-path"
                    type="text"
                    dir="ltr"
                    value={editingProduct.privateFilePath || ""}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        privateFilePath: e.target.value,
                      })
                    }
                    placeholder="مثلاً mandala-2418.zip"
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white font-[family-name:var(--font-mono)]"
                  />
                  {editPrivateError && <p role="alert" className="mt-2 text-xs text-rose-300">{editPrivateError}</p>}
                </div>

                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">عنوان سئو اختصاصی (اختیاری)</label>
                  <input
                    type="text"
                    value={editingProduct.seoTitle || ""}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, seoTitle: e.target.value })
                    }
                    placeholder="پیش‌فرض: عنوان محصول"
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">توضیحات متا سئو (اختیاری)</label>
                  <input
                    type="text"
                    value={editingProduct.seoDescription || ""}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        seoDescription: e.target.value,
                      })
                    }
                    placeholder="توضیح مختصر برای گوگل"
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 flex flex-wrap gap-5">
                <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingProduct.featured)}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, featured: e.target.checked })
                    }
                    className="accent-amber-500"
                  />
                  نمایش در اسلایدر ویژه صفحه اصلی
                </label>
                <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingProduct.cutReady)}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, cutReady: e.target.checked })
                    }
                    className="accent-emerald-500"
                  />
                  خطوط بسته آماده برش (Cut-Ready)
                </label>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-white/10 px-5 py-3">
              <button
                type="button"
                disabled={productUploadInProgress}
                onClick={() => setEditingProduct(null)}
                className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-gray-300 hover:text-white cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                disabled={productUploadInProgress || !editingProduct.title.trim()}
                onClick={async () => {
                  const mode = saleMode(editingProduct);
                  const previous = products.find(p => p.id === editingProduct.id);
                  const changed = previous && saleMode(previous) !== mode;
                  if (changed && !editingProduct.privateFilePath?.trim()) {
                    setEditSaveError("برای تغییر روش عرضه، فایل اصلی را در بخش فایل خصوصی بارگذاری کنید.");
                    return;
                  }
                  if (changed && mode === "standard" && !plan) {
                    setEditSaveError("تعرفه هنوز دریافت نشده است. دوباره تلاش کنید.");
                    return;
                  }
                  const price = mode === "standard" && plan ? plan.singlePrice : editingProduct.price;
                  if (!Number.isSafeInteger(price) || price < 0 || (mode !== "free" && price === 0)) {
                    setEditSaveError("برای فروش، قیمت صحیح و بیشتر از صفر به تومان وارد کنید.");
                    return;
                  }
                  setSavingProduct(true);
                  setEditSaveError("");
                  const result = await updateProduct(editingProduct.id, {
                    title: editingProduct.title,
                    slug: editingProduct.slug,
                    tags: editingProduct.tags,
                    price,
                    pricingTier: editingProduct.pricingTier ?? "standard",
                    originalPrice: changed && mode === "standard" ? undefined : editingProduct.originalPrice,
                    category: editingProduct.category,
                    catalogName: editingProduct.catalogName,
                    dimensions: editingProduct.dimensions,
                    recommendedThickness: editingProduct.recommendedThickness,
                    description: editingProduct.description,
                    previewImage: editingProduct.previewImage,
                    previewStlUrl: editingProduct.previewStlUrl,
                    dxfFileUrl: editingProduct.dxfFileUrl,
                    privateFilePath: editingProduct.privateFilePath,
                    formats: editingProduct.formats,
                    machines: editingProduct.machines,
                    pattern: editingProduct.pattern,
                    defaultMaterial: editingProduct.defaultMaterial,
                    cutReady: editingProduct.cutReady,
                    featured: editingProduct.featured,
                    isFree: editingProduct.isFree,
                    seoTitle: editingProduct.seoTitle,
                    seoDescription: editingProduct.seoDescription,
                  });
                  setSavingProduct(false);
                  if (!result.ok) {
                    setEditSaveError(result.error || "ذخیرهٔ تغییرات ناموفق بود.");
                    return;
                  }
                  setEditingProduct(null);
                  notify("تغییرات محصول در دیتابیس ذخیره شد.");
                }}
                className="rounded-xl bg-amber-500 px-5 py-2 text-xs font-bold text-black hover:bg-amber-400 cursor-pointer"
              >
                {savingProduct ? "در حال ذخیره…" : "ذخیره تغییرات محصول"}
              </button>
              {editSaveError && <p role="alert" className="w-full text-xs text-rose-300">{editSaveError}</p>}
            </div>
        </ProductEditorDialog>
      )}

      {/* TAB: BLOG MANAGER */}
      {activeTab === "zahedancnc" && <ZahedanManager />}
      {activeTab === "corel-courses" && <CorelCourseManager />}
      {activeTab === "blog" && <BlogManagerTab onNotify={notify} />}

      {/* TAB: SEO, TOROB & DIGIKALA MANAGER */}
      {activeTab === "seo" && <SeoManagerTab onNotify={notify} />}

      {/* TAB: APPEARANCE, HEADER, FOOTER & COPY CMS */}
      {activeTab === "visual-builder" && <VisualBuilderManager />}

      {activeTab === "appearance" && (
        <div className="rounded-2xl border border-white/10 bg-[#0b0e15] p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <h2 className="text-lg font-black text-white flex items-center gap-2">
                <Palette className="h-5 w-5 text-amber-400" />
                ویرایشگر زنده قالب، هدر، فوتر و متون سایت
              </h2>
              <p className="text-xs text-gray-400 mt-1">
                تغییرها در پنل پیش‌نمایش می‌شوند و برای ذخیره در سایت ارسال می‌شوند. پس از پایان، ذخیره قالب را بزنید و وضعیت ذخیره را بالای پنل ببینید.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (window.confirm("آیا ظاهر و متون سایت به حالت پیش‌فرض برگردد؟")) {
                  resetSiteConfig();
                  notify("تنظیمات قالب به حالت پیش‌فرض بازنشانی شد.");
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-gray-300 hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              بازنشانی پیش‌فرض
            </button>
          </div>

          {/* Primary Color Picker */}
          <div className="space-y-3">
            <label className="block text-xs font-bold text-amber-300">
              رنگ اصلی قالب (هدر، دکمه‌ها و بنر شگفت‌انگیز)
            </label>
            <div className="flex flex-wrap items-center gap-3">
              {[
                { name: "قرمز دیجی‌کالایی", color: "#ef394e" },
                { name: "آبی صنعتی", color: "#1e3a8a" },
                { name: "سبز زمردی", color: "#059669" },
                { name: "نارنجی لیزری", color: "#ea580c" },
                { name: "بنفش مدرن", color: "#7c3aed" },
              ].map((preset) => (
                <button
                  key={preset.color}
                  type="button"
                  onClick={() => updateSiteConfig({ primaryColor: preset.color })}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer transition ${
                    siteConfig.primaryColor === preset.color
                      ? "border-white bg-white/15 text-white"
                      : "border-white/10 bg-white/5 text-gray-300 hover:bg-white/10"
                  }`}
                >
                  <span
                    className="h-4 w-4 rounded-full border border-white/30"
                    style={{ backgroundColor: preset.color }}
                  />
                  {preset.name}
                </button>
              ))}
              <label className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-gray-200 cursor-pointer">
                <span>رنگ دلخواه:</span>
                <input
                  type="color"
                  value={siteConfig.primaryColor}
                  onChange={(e) => updateSiteConfig({ primaryColor: e.target.value })}
                  className="h-6 w-8 cursor-pointer rounded bg-transparent border-0"
                />
                <span className="font-[family-name:var(--font-mono)] text-[11px]" dir="ltr">
                  {siteConfig.primaryColor}
                </span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Header & Brand */}
            <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
              <h3 className="text-sm font-bold text-cyan-300">هدر و برند</h3>
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">نام برند (کنار لوگو)</label>
                <input
                  type="text"
                  value={siteConfig.brandName}
                  onChange={(e) => updateSiteConfig({ brandName: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">شعار کوتاه زیر لوگو</label>
                <input
                  type="text"
                  value={siteConfig.brandSubtitle}
                  onChange={(e) => updateSiteConfig({ brandSubtitle: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">متن نوار تبلیغاتی بالای هدر</label>
                <input
                  type="text"
                  value={siteConfig.promoText}
                  onChange={(e) => updateSiteConfig({ promoText: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            {/* Hero & Amazing Offers */}
            <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
              <h3 className="text-sm font-bold text-emerald-300">بنر اصلی و پیشنهاد شگفت‌انگیز</h3>
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">نشان کوچک بالای تیتر (Badge)</label>
                <input
                  type="text"
                  value={siteConfig.heroBadge}
                  onChange={(e) => updateSiteConfig({ heroBadge: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">تیتر اصلی (Hero Title)</label>
                <input
                  type="text"
                  value={siteConfig.heroTitle}
                  onChange={(e) => updateSiteConfig({ heroTitle: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">توضیحات زیر تیتر اصلی</label>
                <textarea
                  rows={2}
                  value={siteConfig.heroDescription}
                  onChange={(e) => updateSiteConfig({ heroDescription: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white leading-6"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">متن دکمه اصلی</label>
                  <input
                    type="text"
                    value={siteConfig.heroCtaText}
                    onChange={(e) => updateSiteConfig({ heroCtaText: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">تیتر بخش شگفت‌انگیز</label>
                  <input
                    type="text"
                    value={siteConfig.amazingTitle}
                    onChange={(e) => updateSiteConfig({ amazingTitle: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
            </div>

            {/* Footer & Support */}
            <div className="lg:col-span-2 space-y-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
              <h3 className="text-sm font-bold text-purple-300">فوتر و اطلاعات تماس</h3>
              <div>
                <label className="block text-[11px] text-gray-400 mb-1">متن معرفی فروشگاه در فوتر</label>
                <textarea
                  rows={2}
                  value={siteConfig.footerAbout}
                  onChange={(e) => updateSiteConfig({ footerAbout: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white leading-6"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">شماره تماس پشتیبانی</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={siteConfig.supportPhone}
                    onChange={(e) => updateSiteConfig({ supportPhone: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">ایمیل پشتیبانی</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={siteConfig.supportEmail}
                    onChange={(e) => updateSiteConfig({ supportEmail: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">متن کپی‌رایت</label>
                  <input
                    type="text"
                    value={siteConfig.copyrightText}
                    onChange={(e) => updateSiteConfig({ copyrightText: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">شعار انتهای فوتر</label>
                  <input
                    type="text"
                    value={siteConfig.footerTagline}
                    onChange={(e) => updateSiteConfig({ footerTagline: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-white/10">
                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">لینک تلگرام (اختیاری)</label>
                  <input
                    type="url"
                    dir="ltr"
                    value={siteConfig.telegramUrl || ""}
                    onChange={(e) => updateSiteConfig({ telegramUrl: e.target.value })}
                    placeholder="https://t.me/tarhdxf"
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">لینک ایتا (اختیاری)</label>
                  <input
                    type="url"
                    dir="ltr"
                    value={siteConfig.eitaaUrl || ""}
                    onChange={(e) => updateSiteConfig({ eitaaUrl: e.target.value })}
                    placeholder="https://eitaa.com/tarhdxf"
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-gray-400 mb-1">لینک اینستاگرام (اختیاری)</label>
                  <input
                    type="url"
                    dir="ltr"
                    value={siteConfig.instagramUrl || ""}
                    onChange={(e) => updateSiteConfig({ instagramUrl: e.target.value })}
                    placeholder="https://instagram.com/tarhdxf"
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <Link
              href="/"
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-gray-200 hover:bg-white/10"
            >
              پیش‌نمایش زنده سایت
            </Link>
            <button
              type="button"
              onClick={async () => {
                setSyncing(true);
                updateSiteConfig({});
                setSyncing(false);
                notify("درخواست ذخیره قالب ارسال شد. وضعیت ذخیره را بالای پنل بررسی کنید.");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-black hover:bg-amber-400 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
              ذخیره تنظیمات قالب
            </button>
          </div>
        </div>
      )}

      {activeTab === "navigation" && <SiteNavigationManager />}

      {/* TAB: CUSTOM PAGES MANAGER */}
      {activeTab === "pages" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!pageTitle.trim() || !pageContent.trim()) return;
              const slugVal = pageSlug.trim() || pageTitle.trim().toLowerCase().replace(/\s+/g, "-");
              if (editingPageId) {
                updateCustomPage(editingPageId, {
                  title: pageTitle.trim(),
                  seoTitle: pageSeoTitle.trim() || undefined,
                  seoDescription: pageSeoDescription.trim() || undefined,
                  slug: slugVal,
                  content: pageContent.trim(),
                  showInHeader: pageShowHeader,
                  showInFooter: pageShowFooter,
                });
                notify("برگه ویرایش شد. برای ذخیره ابری دکمه همگام‌سازی را بزنید.");
              } else {
                addCustomPage({
                  title: pageTitle.trim(),
                  seoTitle: pageSeoTitle.trim() || undefined,
                  seoDescription: pageSeoDescription.trim() || undefined,
                  slug: slugVal,
                  content: pageContent.trim(),
                  showInHeader: pageShowHeader,
                  showInFooter: pageShowFooter,
                  enabled: true,
                });
                notify("برگه جدید ساخته شد و بلافاصله قابل مشاهده است.");
              }
              setEditingPageId(null);
              setPageTitle("");
              setPageSlug("");
              setPageContent("");
              setPageSeoTitle(""); setPageSeoDescription("");
              setPageShowHeader(true);
              setPageShowFooter(true);
            }}
            className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#0b0e15] p-5 space-y-3 h-fit"
          >
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <FileText className="h-4 w-4 text-amber-400" />
              {editingPageId ? "ویرایش برگه" : "ساخت برگه / صفحه جدید"}
            </h2>
            <input
              type="text"
              required
              value={pageTitle}
              onChange={(e) => setPageTitle(e.target.value)}
              placeholder="عنوان برگه (مثلاً همکاری با ما، تعرفه خدمات...)"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              dir="ltr"
              value={pageSlug}
              onChange={(e) => setPageSlug(e.target.value)}
              placeholder="slug (مثلاً cooperation)"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white font-[family-name:var(--font-mono)]"
            />
            <textarea
              rows={7}
              required
              value={pageContent}
              onChange={(e) => setPageContent(e.target.value)}
              placeholder="متن کامل برگه را اینجا بنویسید..."
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white leading-6"
            />
            <label className="block text-xs text-gray-300">عنوان سئو
              <input value={pageSeoTitle} onChange={(e) => setPageSeoTitle(e.target.value)} className="mt-1 w-full rounded-xl bg-white/5 p-2 text-white" />
            </label>
            <label className="block text-xs text-gray-300">توضیح متا
              <textarea rows={2} value={pageSeoDescription} onChange={(e) => setPageSeoDescription(e.target.value)} className="mt-1 w-full rounded-xl bg-white/5 p-2 text-white" />
            </label>
            <div className="flex flex-wrap gap-4 text-xs text-gray-300">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pageShowHeader}
                  onChange={(e) => setPageShowHeader(e.target.checked)}
                  className="accent-amber-500"
                />
                نمایش در هدر سایت
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={pageShowFooter}
                  onChange={(e) => setPageShowFooter(e.target.checked)}
                  className="accent-amber-500"
                />
                نمایش در فوتر سایت
              </label>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-black hover:bg-amber-400 cursor-pointer"
              >
                {editingPageId ? "ذخیره تغییرات برگه" : "انتشار برگه جدید"}
              </button>
              {editingPageId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingPageId(null);
                    setPageTitle("");
                    setPageSlug("");
                    setPageContent("");
                  }}
                  className="rounded-xl border border-white/15 px-4 py-2 text-xs text-gray-300 cursor-pointer"
                >
                  لغو
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 space-y-3">
            <div className="rounded-2xl border border-cyan-500/20 bg-cyan-500/[0.04] p-4 text-xs text-cyan-200 leading-6">
              برگه‌های فعال پس از انتشار خودکار در آدرس <code className="font-[family-name:var(--font-mono)]" dir="ltr">/pages/slug/</code> و نقشه سایت قرار می‌گیرند.
            </div>
            {customPages.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#0b0e15] p-8 text-center text-xs text-gray-400">
                هنوز برگه اختصاصی نساخته‌اید. از فرم سمت راست اولین برگه را اضافه کنید.
              </div>
            ) : (
              customPages.map((pg) => (
                <div
                  key={pg.id}
                  className="rounded-2xl border border-white/10 bg-[#0b0e15] p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">{pg.title}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          pg.enabled
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-white/10 text-gray-400"
                        }`}
                      >
                        {pg.enabled ? "فعال" : "پیش‌نویس"}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-400 font-[family-name:var(--font-mono)]" dir="ltr">
                      /pages/{pg.slug}/
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/pages/${encodeURIComponent(pg.slug)}/`}
                      className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] text-cyan-300 hover:bg-white/10"
                    >
                      مشاهده
                    </Link>
                    <button
                      type="button"
                      onClick={() => updateCustomPage(pg.id, { enabled: !pg.enabled })}
                      className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] text-gray-200 hover:bg-white/10 cursor-pointer"
                    >
                      {pg.enabled ? "مخفی" : "فعال"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPageId(pg.id);
                        setPageTitle(pg.title);
                        setPageSlug(pg.slug);
                        setPageContent(pg.content);
                        setPageSeoTitle(pg.seoTitle || ""); setPageSeoDescription(pg.seoDescription || "");
                        setPageShowHeader(pg.showInHeader);
                        setPageShowFooter(pg.showInFooter);
                      }}
                      className="rounded-lg bg-cyan-500/15 px-2.5 py-1.5 text-[11px] font-bold text-cyan-300 hover:bg-cyan-500/25 cursor-pointer"
                    >
                      ویرایش
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`حذف برگه «${pg.title}»؟`)) {
                          deleteCustomPage(pg.id);
                          notify("برگه حذف شد.");
                        }
                      }}
                      className="rounded-lg p-1.5 text-gray-400 hover:bg-rose-500/15 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB: CUSTOMERS */}
      {activeTab === "customers" && (
        <div className="space-y-4">
          <CustomerCrm customers={customerList} />
          <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-white/10 bg-[#0b0e15] p-4">
            <label className="grid gap-1 text-xs text-gray-300">
              جست‌وجوی مشتری
              <input value={customerSearch} onChange={(event) => setCustomerSearch(event.target.value)}
                placeholder="نام یا شماره تماس" className="rounded-lg border border-white/15 bg-white/5 px-3 py-2" />
            </label>
            <label className="grid gap-1 text-xs text-gray-300">
              سطح باشگاه
              <select value={customerTierFilter} onChange={(event) => setCustomerTierFilter(event.target.value)}
                className="rounded-lg border border-white/15 bg-[#141925] px-3 py-2">
                <option value="">همه سطح‌ها</option>
                {LOYALTY_TIERS.map((tier) => <option key={tier.name}>{tier.name}</option>)}
              </select>
            </label>
            <span className="pb-2 text-xs text-gray-400">{visibleCustomers.length.toLocaleString("fa-IR")} مشتری</span>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#0b0e15] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="border-b border-white/10 bg-white/[0.03] text-gray-400">
                  <tr>
                    <th className="px-4 py-3 font-bold">نام مشتری / کارگاه</th>
                    <th className="px-4 py-3 font-bold">شماره تماس</th>
                    <th className="px-4 py-3 font-bold">وضعیت حساب</th>
                    <th className="px-4 py-3 font-bold">تعداد سفارش</th>
                    <th className="px-4 py-3 font-bold">جمع خرید تاییدشده</th>
                    <th className="px-4 py-3 font-bold">سطح و امتیاز باشگاه</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {visibleCustomers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                        مشتری مطابق این فیلترها پیدا نشد.
                      </td>
                    </tr>
                  ) : (
                    visibleCustomers.map((c) => (
                      <tr key={c.phone || c.name} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3 font-bold text-white">{c.name}</td>
                        <td className="px-4 py-3 font-[family-name:var(--font-mono)] text-cyan-300" dir="ltr">
                          {c.phone}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              c.registered
                                ? "bg-emerald-500/20 text-emerald-300"
                                : "bg-white/10 text-gray-300"
                            }`}
                          >
                            {c.registered ? "عضو ثبت‌نام‌شده" : "خریدار مهمان"}
                          </span>
                        </td>
                        <td className="px-4 py-3 tabular-nums text-gray-200">
                          {c.ordersCount.toLocaleString("fa-IR")}
                        </td>
                        <td className="px-4 py-3 font-bold text-amber-300 tabular-nums">
                          {formatToman(c.totalSpent)}
                        </td>
                        <td className="px-4 py-3 text-purple-200">
                          {c.registered ? `${getLoyaltyStatus(c.totalSpent).name} · ${getLoyaltyStatus(c.totalSpent).points.toLocaleString("fa-IR")} امتیاز` : "—"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: COUPONS */}
      {activeTab === "coupons" && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addCoupon(couponCode, Number(couponPercent) || 10);
              setCouponCode("");
              notify("کد تخفیف اضافه شد.");
            }}
            className="md:col-span-4 rounded-2xl border border-white/10 bg-[#0b0e15] p-5 space-y-3 h-fit"
          >
            <h2 className="text-base font-bold text-white">ساخت کد تخفیف</h2>
            <input
              type="text"
              required
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              placeholder="کد (مثلاً EID20)"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              dir="ltr"
            />
            <input
              type="number"
              min={1}
              max={90}
              value={couponPercent}
              onChange={(e) => setCouponPercent(e.target.value)}
              placeholder="درصد تخفیف"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-black cursor-pointer"
            >
              ذخیره کد تخفیف
            </button>
          </form>

          <div className="md:col-span-8 space-y-2.5">
            {coupons.map((c) => (
              <div
                key={c.code}
                className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#0b0e15] p-4"
              >
                <div>
                  <span className="font-[family-name:var(--font-mono)] text-sm font-bold text-cyan-300">
                    {c.code}
                  </span>
                  <span className="mr-3 text-xs text-gray-400">
                    {c.percent}٪ تخفیف
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleCoupon(c.code)}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer ${
                      c.active
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-white/5 text-gray-400"
                    }`}
                  >
                    {c.active ? "فعال" : "غیرفعال"}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCoupon(c.code)}
                    className="rounded-lg p-1.5 text-gray-400 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: CUSTOM DESIGN REQUESTS */}
      {activeTab === "custom-orders" && (
        <div className="space-y-3">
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
                    <h3 className="text-sm font-bold text-white">{req.title}</h3>
                    <p className="text-xs text-gray-400">
                      {req.customerName} ({req.customerPhone}) • {req.machine} • {req.dimensions}
                    </p>
                  </div>
                  <span className={`rounded-full border px-3 py-1 text-xs ${st.badge}`}>
                    {st.label}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={req.status}
                    onChange={(e) => {
                      updateCustomRequest(req.id, {
                        status: e.target.value as CustomOrderStatus,
                      });
                      notify("وضعیت سفارش اختصاصی بروزرسانی شد.");
                    }}
                    className="rounded-xl border border-white/10 bg-[#0d1118] px-3 py-1.5 text-xs text-white"
                  >
                    <option value="pending">در انتظار بررسی</option>
                    <option value="designing">در حال طراحی</option>
                    <option value="review">آماده تایید مشتری</option>
                    <option value="completed">تکمیل‌شده</option>
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB: ACCOUNTING (دفتر مالی و گردش درآمد/هزینه) */}
      {activeTab === "accounting" && (() => {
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
            const result = await setAccountingTestFlag(id, isTest);
            notify(result.ok ? "وضعیت سند ذخیره شد." : "ذخیره انجام نشد. اتصال مدیریت را بررسی کنید.");
          } finally { setChangingAccounting(null); }
        };
        const manualRows = accountingEntries.filter((e) => !e.isTest).map((e) => ({ ...e, isAuto: false }));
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

        const csvCell = (val: string) => `"${val.replace(/"/g, '""')}"`;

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
          notify("فایل اکسل حسابداری (CSV UTF-8) دانلود شد.");
        };

        return (
          <div className="space-y-6">
            <section className="rounded-2xl border border-white/10 bg-[#0b0e15] p-4">
              <button type="button" onClick={() => setShowTestAccounting(!showTestAccounting)}
                className="rounded-xl border border-cyan-400/30 px-3 py-2 text-xs font-bold text-cyan-200">
                {showTestAccounting ? "بستن آرشیو آزمایشی" : `آرشیو اسناد آزمایشی (${testAccountingCount.toLocaleString("fa-IR")})`}
              </button>
              <p className="mt-2 text-xs text-gray-400">اسناد آرشیوشده در درآمد، هزینه و خروجی حسابداری محاسبه نمی‌شوند.</p>
              {showTestAccounting && <div className="mt-3 space-y-2">
                {accountingEntries.filter((e) => e.isTest).map((e) => <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/5 p-3 text-xs">
                  <span>{e.title} · {formatToman(e.amount)}</span>
                  <button type="button" disabled={changingAccounting !== null} onClick={() => void changeAccountingTest(e.id, false)}
                    className="text-cyan-300">بازگردانی</button>
                </div>)}
                {!testAccountingCount && <p className="text-xs text-gray-400">سند آزمایشی آرشیوشده‌ای وجود ندارد.</p>}
              </div>}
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
                  addAccountingEntry({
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
                  notify("سند حسابداری جدید ثبت شد.");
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
                  {([
                    ["کارت‌به‌کارت", "card_to_card"],
                    ["بیت‌پی", "bitpay"],
                    ["زرین‌پال", "zarinpal"],
                    ["اسنپ‌پی", "snapp_pay"],
                    ["دیجی‌پی", "digipay"],
                  ] as const).map(([label, method]) => (
                    <div key={method} className="flex justify-between gap-2">
                      <span>{label}:</span>
                      <span className="text-white tabular-nums">{formatToman(methodTotals[method] || 0)}</span>
                    </div>
                  ))}
                </div>
              </form>

              <div className="lg:col-span-8 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-white">دفتر کل تراکنش‌ها ({allRows.length})</h2>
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
                          <button type="button" disabled={changingAccounting !== null}
                            onClick={() => void changeAccountingTest(row.id, true)}
                            className="rounded-lg border border-white/15 px-2 py-1 text-[11px] text-gray-300">
                            آرشیو آزمایشی
                          </button>
                        )}
                        {!row.isAuto && (
                          <button
                            type="button"
                            onClick={() => {
                              deleteAccountingEntry(row.id);
                              notify("سند دستی حذف شد.");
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
      })()}

      {activeTab === "ad-requests" && <AdRequestManager />}
      {activeTab === "ads" && <AdCampaignManager />}

      {/* TAB: BANK SMS AUTO-UNLOCK ENGINE */}
      {activeTab === "sms" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#0b0e15] p-6 space-y-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <MessageSquareCode className="h-5 w-5 text-emerald-400" />
              تست زنده موتور آزادسازی خودکار با پیامک بانکی
            </h2>
            <p className="text-xs text-gray-400 leading-6">
              متن پیامک واریز بانک (پاسارگاد، ملت، ملی، صادرات و...) را وارد کنید تا سیستم به صورت خودکار مبلغ و کد پیگیری را استخراج کرده و سفارش در انتظار تایید منطبق را به وضعیت <strong className="text-emerald-300">تایید شده (آزادسازی دانلود)</strong> تغییر دهد.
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
                const res = processIncomingBankSms(smsTestText);
                setSmsTestResult(res.reason);
                notify(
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

          {/* Android SMS Forwarder Setup Guide */}
          <div className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#0b0e15] p-6 space-y-4">
            <h2 className="text-base font-bold text-amber-300">
              اتصال گوشی اندروید به وب‌هوک Supabase (۲۴ ساعته خودکار)
            </h2>
            <ol className="list-decimal list-inside space-y-2 text-xs text-gray-300 leading-6">
              <li>
                فایل <code className="text-cyan-300">supabase/schema.sql</code> و Edge Function{" "}
                <code className="text-cyan-300">supabase/functions/bank-sms-webhook/index.ts</code> را در پروژه Supabase خود دیپلوی کنید.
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
  "secret": "${smsWebhookSecret}"
}`}</div>

            {smsLogs.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-white/10">
                <p className="text-xs font-bold text-white">آخرین پیامک‌های پردازش‌شده ({smsLogs.length})</p>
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
      )}

      {/* TAB 5: PAYMENT, BNPL, SUPABASE & TOROB SETTINGS */}
      {activeTab === "settings" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updatePaymentSettings({
                cardNumber,
                cardHolder,
                bankName,
                snappPayEnabled,
                snappPayMerchantId,
                digipayEnabled,
                digipayMerchantId,
                zarinpalEnabled,
                zarinpalMerchantId,
                bitpayEnabled,
                bitpayApiKey,
                zibalEnabled,
                zibalMerchant,
                paypingEnabled,
                paypingToken,
                gatewaySandbox,
                supabaseUrl,
                supabaseAnonKey,
                smsWebhookSecret,
              });
              notify("تنظیمات پرداخت، دیتابیس ابری و وب‌هوک پیامک ذخیره شد.");
            }}
            className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#0b0e15] p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-white">
              تنظیمات درگاه‌های پرداخت (کارت‌به‌کارت، اسنپ‌پی و دیجی‌پی)
            </h2>
            <div>
              <label className="block text-xs text-gray-400 mb-1">شماره کارت / حساب جهت واریز</label>
              <input
                type="text"
                required
                dir="ltr"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white font-[family-name:var(--font-mono)]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-400 mb-1">نام صاحب حساب</label>
                <input
                  type="text"
                  required
                  value={cardHolder}
                  onChange={(e) => setCardHolder(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">نام بانک</label>
                <input
                  type="text"
                  required
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white"
                />
              </div>
            </div>

            <div className="border-t border-white/10 pt-4 space-y-3">
              <label className="flex items-center justify-between text-xs font-bold text-white cursor-pointer">
                <span>فعال‌سازی پرداخت اقساطی اسنپ‌پی (SnappPay)</span>
                <input
                  type="checkbox"
                  checked={snappPayEnabled}
                  onChange={(e) => setSnappPayEnabled(e.target.checked)}
                  className="h-4 w-4 accent-amber-500"
                />
              </label>
              <input
                type="text"
                dir="ltr"
                value={snappPayMerchantId}
                onChange={(e) => setSnappPayMerchantId(e.target.value)}
                placeholder="SnappPay Merchant ID / Client ID (پس از دریافت از پنل پذیرندگان)"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs text-white"
              />
            </div>

            <div className="border-t border-white/10 pt-4 space-y-3">
              <label className="flex items-center justify-between text-xs font-bold text-white cursor-pointer">
                <span>فعال‌سازی پرداخت اعتباری دیجی‌پی (DigiPay)</span>
                <input
                  type="checkbox"
                  checked={digipayEnabled}
                  onChange={(e) => setDigipayEnabled(e.target.checked)}
                  className="h-4 w-4 accent-amber-500"
                />
              </label>
              <input
                type="text"
                dir="ltr"
                value={digipayMerchantId}
                onChange={(e) => setDigipayMerchantId(e.target.value)}
                placeholder="DigiPay Merchant / API Key (پس از دریافت از دیجی‌پی)"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs text-white"
              />
            </div>

            <div className="border-t border-white/10 pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-emerald-300">
                  درگاه‌های پرداخت اینترنتی شتابی (معادل افزونه ووکامرس)
                </h3>
                <label className="flex items-center gap-1.5 text-[11px] text-gray-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={gatewaySandbox}
                    onChange={(e) => setGatewaySandbox(e.target.checked)}
                    className="accent-amber-500"
                  />
                  حالت تست (Sandbox)
                </label>
              </div>
              <p className="text-[11px] text-gray-400 leading-6">
                به‌دلیل اینکه سایت با Next.js است (نه وردپرس)، افزونه زیپ وردپرس نصب نمی‌شود؛ اما همین تنظیمات دقیقاً جایگزین افزونه‌های درگاه پرداخت است. هرگاه اینماد و مرچنت‌کد را گرفتید، فقط کد را اینجا وارد و ذخیره کنید.
              </p>

              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3 space-y-2">
                <label className="flex items-center justify-between text-xs font-bold text-white cursor-pointer">
                  <span>درگاه بیت‌پی (BitPay)</span>
                  <input
                    type="checkbox"
                    checked={bitpayEnabled}
                    onChange={(e) => setBitpayEnabled(e.target.checked)}
                    className="h-4 w-4 accent-sky-500"
                  />
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={bitpayApiKey}
                  onChange={(e) => setBitpayApiKey(e.target.value)}
                  placeholder="BitPay API Key (52-char)"
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white font-[family-name:var(--font-mono)]"
                />
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3 space-y-2">
                <label className="flex items-center justify-between text-xs font-bold text-white cursor-pointer">
                  <span>درگاه زیبال (Zibal)</span>
                  <input
                    type="checkbox"
                    checked={zibalEnabled}
                    onChange={(e) => setZibalEnabled(e.target.checked)}
                    className="h-4 w-4 accent-amber-500"
                  />
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={zibalMerchant}
                  onChange={(e) => setZibalMerchant(e.target.value)}
                  placeholder="Zibal Merchant Code"
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white font-[family-name:var(--font-mono)]"
                />
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3 space-y-2">
                <label className="flex items-center justify-between text-xs font-bold text-white cursor-pointer">
                  <span>درگاه پی‌پینگ (PayPing)</span>
                  <input
                    type="checkbox"
                    checked={paypingEnabled}
                    onChange={(e) => setPaypingEnabled(e.target.checked)}
                    className="h-4 w-4 accent-amber-500"
                  />
                </label>
                <input
                  type="password"
                  dir="ltr"
                  value={paypingToken}
                  onChange={(e) => setPaypingToken(e.target.value)}
                  placeholder="PayPing Bearer API Token"
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white font-[family-name:var(--font-mono)]"
                />
              </div>
            </div>

            <div className="border-t border-white/10 pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                  <Database className="h-4 w-4" />
                  اتصال به دیتابیس ابری Supabase (PostgreSQL)
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    isSupabaseConnected
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-white/10 text-gray-400"
                  }`}
                >
                  {isSupabaseConnected ? "متصل به کلود" : "حالت آفلاین (LocalStorage)"}
                </span>
              </div>
              <input
                type="url"
                dir="ltr"
                value={supabaseUrl}
                onChange={(e) => setSupabaseUrl(e.target.value)}
                placeholder="Supabase Project URL (مثلاً https://xyz.supabase.co)"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs text-white font-[family-name:var(--font-mono)]"
              />
              <input
                type="password"
                dir="ltr"
                value={supabaseAnonKey}
                onChange={(e) => setSupabaseAnonKey(e.target.value)}
                placeholder="Supabase Anon Public Key"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs text-white font-[family-name:var(--font-mono)]"
              />
              <input
                type="text"
                dir="ltr"
                value={smsWebhookSecret}
                onChange={(e) => setSmsWebhookSecret(e.target.value)}
                placeholder="SMS Webhook Secret (رمز امنیتی پیامک بانکی)"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs text-white font-[family-name:var(--font-mono)]"
              />

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    if (!supabaseUrl.trim() || !supabaseAnonKey.trim()) {
                      setDbTestMsg("لطفاً ابتدا URL و Anon Key را وارد کنید.");
                      return;
                    }
                    const res = await testSupabaseConnection({
                      url: supabaseUrl.trim(),
                      anonKey: supabaseAnonKey.trim(),
                    });
                    setDbTestMsg(res.message);
                  }}
                  className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3.5 py-2 text-xs font-bold text-cyan-300 hover:bg-cyan-500/20 cursor-pointer"
                >
                  تست اتصال دیتابیس
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await syncWithSupabase();
                    setDbTestMsg(res.message);
                    notify(res.message);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  همگام‌سازی کامل با دیتابیس
                </button>
              </div>
              {dbTestMsg && (
                <p className="text-[11px] text-amber-300 leading-6">{dbTestMsg}</p>
              )}
            </div>

            <button
              type="submit"
              className="rounded-xl bg-amber-500 px-6 py-2.5 text-xs font-bold text-black hover:bg-amber-400 cursor-pointer"
            >
              ذخیره همه تنظیمات
            </button>
          </form>

          {/* Backup & Torob Integration Boxes */}
          <div className="lg:col-span-5 space-y-5 h-fit">
            <DatabaseBackupCard />

            <div className="rounded-2xl border border-cyan-500/30 bg-[#0b0e15] p-6 space-y-4">
              <h2 className="text-base font-bold text-cyan-300">
                اتصال مستقیم به ترب (Torob Product Feed)
              </h2>
              <p className="text-xs leading-6 text-gray-300">
                فید استاندارد محصولات شما به فرمت JSON برای ربات ترب آماده شده است. پس از ثبت فروشگاه در پنل پذیرندگان ترب (`panel.torob.com`)، آدرس زیر را در بخش فید محصولات وارد کنید:
              </p>
              <div
                dir="ltr"
                className="rounded-xl border border-white/10 bg-black/50 p-3 font-[family-name:var(--font-mono)] text-[11px] text-amber-300 break-all"
              >
                https://tarhdxf.ir/torob-products.json
              </div>
              <p className="text-[11px] text-gray-400 leading-6">
                شامل تمام {products.length} طرح کاتالوگ با قیمت، تخفیف، وضعیت موجودی (instock) و لینک تصویر پیش‌نمایش JPEG.
              </p>
            </div>
          </div>
        </div>
      )}
      </div>
      </div>
    </div>
  );
}

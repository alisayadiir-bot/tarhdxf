"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { isFreeProduct } from "./freeProducts";
import { getAdminClient, checkAdminAccess } from "@/lib/adminAuth";
import {
  AccountingEntry,
  AdBanner,
  BlogPost,
  CartItem,
  Coupon,
  CustomDesignRequest,
  CustomOrderStatus,
  CustomPage,
  DxfProduct,
  OrderStatus,
  PaymentMethodType,
  PaymentSettings,
  ProductReview,
  SiteConfig,
  SmsLogEntry,
  StoreOrder,
  UserAccount,
} from "@/types";
import {
  DEFAULT_PAYMENT_SETTINGS,
  DEFAULT_SITE_CONFIG,
  INITIAL_ACCOUNTING_ENTRIES,
  INITIAL_ADS,
  INITIAL_COUPONS,
  INITIAL_CUSTOM_REQUESTS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
} from "@/data/mockData";
import { BLOG_POSTS } from "@/data/blogPosts";
import { mergeLearningPosts, LEARNING_POSTS } from "@/data/learningPosts";
import { matchSmsToOrder, normalizeDigits, SmsMatchResult } from "@/lib/smsParser";
import {
  deleteRowFromSupabase,
  getSupabaseConfig,
  createCustomRequestInSupabase,
  getCheckoutToken,
  readServerCheckout,
  serverCheckoutEnabled,
  pullOrdersFromSupabase,
  pullStoreSnapshotFromSupabase,
  pushStateToSupabase,
  SupabaseConfig,
  upsertBlogPostToSupabase,
  upsertOrderToSupabase,
  upsertProductToSupabase,
  createProductInSupabase,
  saveExistingProductToSupabase,
  saveAdminOrderStatus,
  saveAdminOrderNote,
  saveAccountingEntryToSupabase,
  upsertSettingToSupabase,
} from "@/lib/db";

export interface CardCheckoutPayload {
  customerName: string;
  customerPhone: string;
  paymentMethod?: PaymentMethodType;
  trackingCode: string;
  cardLast4: string;
  receiptNote?: string;
  discountPercent?: number;
}

interface StoreContextValue {
  catalogLoaded: boolean;
  products: DxfProduct[];
  cart: CartItem[];
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  orders: StoreOrder[];
  customRequests: CustomDesignRequest[];
  coupons: Coupon[];
  paymentSettings: PaymentSettings;
  siteConfig: SiteConfig;
  customPages: CustomPage[];
  users: UserAccount[];
  currentUser: UserAccount | null;
  isAdminAuthenticated: boolean;
  ads: AdBanner[];
  accountingEntries: AccountingEntry[];
  smsLogs: SmsLogEntry[];
  wishlistIds: string[];
  productReviews: ProductReview[];
  blogPosts: BlogPost[];
  isSupabaseConnected: boolean;
  syncStatus: "idle" | "saving" | "saved" | "error";
  lastSyncError: string | null;
  toggleWishlist: (productId: string) => void;
  addProductReview: (
    review: Omit<ProductReview, "id" | "createdAt">
  ) => ProductReview;
  addAd: (ad: Omit<AdBanner, "id" | "clicks" | "createdAt">) => void;
  toggleAd: (adId: string) => void;
  deleteAd: (adId: string) => void;
  recordAdClick: (adId: string) => void;
  addAccountingEntry: (entry: Omit<AccountingEntry, "id">) => void;
  deleteAccountingEntry: (entryId: string) => void;
  setAccountingTestFlag: (entryId: string, isTest: boolean) => Promise<{ ok: boolean; error?: string }>;
  processIncomingBankSms: (smsText: string) => SmsMatchResult;
  syncWithSupabase: () => Promise<{ ok: boolean; message: string }>;
  refreshOrdersFromSupabase: () => Promise<{ ok: boolean; count: number; error?: string }>;
  registerUser: (name: string, phone: string, password: string) => { ok: boolean; error?: string };
  loginUser: (phone: string, password: string) => { ok: boolean; error?: string };
  logoutUser: () => void;
  loginAdmin: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logoutAdmin: () => void;
  addToCart: (product: DxfProduct, license?: "personal" | "commercial") => void;
  removeFromCart: (productId: string) => void;
  updateLicense: (productId: string, license: "personal" | "commercial") => void;
  checkoutCardToCard: (payload: CardCheckoutPayload, options?: { preserveCart?: boolean }) => StoreOrder;
  rememberCheckoutOrder: (order: StoreOrder) => void;
  clearCart: () => void;
  updateOrderStatus: (orderId: string, status: OrderStatus, adminNote?: string) => Promise<boolean>;
  updateOrderNote: (orderId: string, adminNote: string) => Promise<boolean>;
  applyVerifiedPayment: (orderId: string, trackingCode?: string | number | null) => void;
  addProduct: (
    product: Omit<DxfProduct, "id" | "downloads" | "rating" | "createdAt">
  ) => Promise<{ ok: boolean; error?: string }>;
  updateProduct: (
    productId: string,
    patch: Partial<Omit<DxfProduct, "id" | "createdAt">>
  ) => Promise<{ ok: boolean; error?: string }>;
  deleteProduct: (productId: string) => void;
  updateProductPrice: (productId: string, price: number) => void;
  addBlogPost: (post: BlogPost) => void;
  updateBlogPost: (slug: string, patch: Partial<BlogPost>) => void;
  saveManagedBlogPost: (post: BlogPost) => Promise<{ ok: boolean; error?: string }>;
  deleteBlogPost: (slug: string) => void;
  addCoupon: (code: string, percent: number) => void;
  toggleCoupon: (code: string) => void;
  deleteCoupon: (code: string) => void;
  updatePaymentSettings: (settings: PaymentSettings) => void;
  updateSiteConfig: (patch: Partial<SiteConfig>) => void;
  saveAdPlacements: (placements: import("@/types").AdSlotPosition[]) => Promise<{ ok: boolean; error?: string }>;
  resetSiteConfig: () => void;
  addCustomPage: (page: Omit<CustomPage, "id" | "updatedAt">) => CustomPage;
  updateCustomPage: (id: string, patch: Partial<Omit<CustomPage, "id">>) => void;
  deleteCustomPage: (id: string) => void;
  submitCustomRequest: (
    req: Omit<CustomDesignRequest, "id" | "status" | "createdAt">
  ) => CustomDesignRequest;
  saveCustomRequest: (req: Omit<CustomDesignRequest, "id" | "status" | "createdAt">) => Promise<{ ok: boolean; id?: string; error?: string }>;
  updateCustomRequest: (
    id: string,
    patch: Partial<
      Pick<
        CustomDesignRequest,
        "status" | "quotedPrice" | "designerNote" | "readyFileName"
      >
    >
  ) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const STORAGE_KEY = "tarhdxf_state_v16";
const NEW_SITE_PRODUCT_IDS = new Set([
  "laser-ghab-001",
  "laser-panel-001",
  "laser-gol-001",
  "laser-gol-002",
  "laser-panel-002",
  "tdxf-0008",
  "tdxf-0312",
  "tdxf-0425",
  "tdxf-0577",
  "tdxf-0718",
]);

function addMissingSiteProducts(products: DxfProduct[]): DxfProduct[] {
  // Keep curated catalog products, products created in the admin panel, and
  // explicitly imported TDXF catalog products. Do not revive the old mock list.
  // Previously this fixed allowlist silently hid every newly added product.
  const keptProducts = products.filter(
    (product) =>
      NEW_SITE_PRODUCT_IDS.has(product.id) ||
      /^dxf-\d+$/.test(product.id) ||
      /^tdxf-\d{4,5}$/.test(product.id)
  );
  const existingIds = new Set(keptProducts.map((product) => product.id));
  return [
    ...keptProducts,
    ...INITIAL_PRODUCTS.filter(
      (product) => NEW_SITE_PRODUCT_IDS.has(product.id) && !existingIds.has(product.id)
    ),
  ];
}

function normalizeSiteConfig(input: Partial<SiteConfig>): SiteConfig {
  const config = { ...DEFAULT_SITE_CONFIG, ...input };
  if (config.promoText === "تخفیف ویژه کارگاه‌ها با کد TARH10 • تضمین ۱۰۰٪ خطوط بسته (Cut-Ready)") {
    config.promoText = DEFAULT_SITE_CONFIG.promoText;
  }
  if (config.heroBadge === "تست‌شده در AutoCAD و LightBurn • تحویل آنی") {
    config.heroBadge = DEFAULT_SITE_CONFIG.heroBadge;
  }
  if (config.heroDescription.includes("خطوط بسته (Cut-Ready) و پشتیبانی کارگاهی")) {
    config.heroDescription = DEFAULT_SITE_CONFIG.heroDescription;
  }
  if (config.footerAbout.startsWith("فروشگاه تخصصی فایل‌های آماده برش لیزر، CNC و پلاسما. تمامی نقشه‌ها")) {
    config.footerAbout = DEFAULT_SITE_CONFIG.footerAbout;
  }
  if (config.seoDescription?.includes("(خطوط بسته Cut-Ready)")) {
    config.seoDescription = DEFAULT_SITE_CONFIG.seoDescription;
  }
  return config;
}

export function StoreProvider({ children, initialSiteConfig }: {
  children: React.ReactNode;
  initialSiteConfig?: SiteConfig;
}) {
  const pathname = usePathname();
  const [products, setProducts] = useState<DxfProduct[]>(
    INITIAL_PRODUCTS.filter((product) => NEW_SITE_PRODUCT_IDS.has(product.id))
  );
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  // Reconcile saved carts with current offers. Paid order snapshots stay intact.
  useEffect(() => {
    if (!catalogLoaded) return;
    const catalog = new Map(products.map(p => [p.id, p]));
    setCart(items => items.flatMap(item => {
      const product = catalog.get(item.product.id);
      if (!product) return [item];
      return isFreeProduct(product) ? [] : [{ ...item, product }];
    }));
  }, [products, catalogLoaded]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [orders, setOrders] = useState<StoreOrder[]>(INITIAL_ORDERS);
  const ordersRefForRefresh = useRef(orders);
  ordersRefForRefresh.current = orders;
  const [customRequests, setCustomRequests] = useState<CustomDesignRequest[]>(
    INITIAL_CUSTOM_REQUESTS
  );
  const [coupons, setCoupons] = useState<Coupon[]>(INITIAL_COUPONS);
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>(
    DEFAULT_PAYMENT_SETTINGS
  );
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(initialSiteConfig ?? DEFAULT_SITE_CONFIG);
  const [customPages, setCustomPages] = useState<CustomPage[]>([]);
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>(() => mergeLearningPosts(BLOG_POSTS));
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [ads, setAds] = useState<AdBanner[]>(INITIAL_ADS);
  const [accountingEntries, setAccountingEntries] = useState<AccountingEntry[]>(
    INITIAL_ACCOUNTING_ENTRIES
  );
  const [smsLogs, setSmsLogs] = useState<SmsLogEntry[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [productReviews, setProductReviews] = useState<ProductReview[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [syncStatus, setSyncStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [lastSyncError, setLastSyncError] = useState<string | null>(null);

  const isSupabaseConnected = Boolean(getSupabaseConfig(paymentSettings));

  const runCloudSave = (
    task: (cfg: SupabaseConfig) => Promise<{ ok: boolean; error?: string }>,
    overrideSettings?: PaymentSettings
  ) => {
    const cfg = getSupabaseConfig(overrideSettings ?? paymentSettings);
    if (!cfg) return;
    setSyncStatus("saving");
    setLastSyncError(null);
    void task(cfg).then((res) => {
      if (res.ok) {
        setSyncStatus("saved");
      } else {
        setSyncStatus("error");
        setLastSyncError(res.error || "خطا در ذخیره خودکار ابری");
      }
    });
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.products)) setProducts(addMissingSiteProducts(parsed.products));
        if (Array.isArray(parsed.cart)) setCart(parsed.cart);
        if (Array.isArray(parsed.orders)) setOrders(parsed.orders);
        if (Array.isArray(parsed.customRequests))
          setCustomRequests(parsed.customRequests);
        if (Array.isArray(parsed.coupons)) setCoupons(parsed.coupons);
        if (parsed.paymentSettings)
          setPaymentSettings({ ...DEFAULT_PAYMENT_SETTINGS, ...parsed.paymentSettings });
        if (parsed.siteConfig)
          setSiteConfig(normalizeSiteConfig(parsed.siteConfig));
        if (Array.isArray(parsed.customPages))
          setCustomPages(parsed.customPages);
        if (Array.isArray(parsed.blogPosts) && parsed.blogPosts.length > 0)
          setBlogPosts(mergeLearningPosts(parsed.blogPosts));
        if (Array.isArray(parsed.users)) setUsers(parsed.users);
        if (parsed.currentUser) setCurrentUser(parsed.currentUser);
        if (Array.isArray(parsed.ads)) setAds(parsed.ads);
        if (Array.isArray(parsed.accountingEntries))
          setAccountingEntries(parsed.accountingEntries);
        if (Array.isArray(parsed.smsLogs)) setSmsLogs(parsed.smsLogs);
        if (Array.isArray(parsed.wishlistIds)) setWishlistIds(parsed.wishlistIds);
        if (Array.isArray(parsed.productReviews))
          setProductReviews(parsed.productReviews);
      }
    } catch {
      // ignore storage errors
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined" && siteConfig?.primaryColor) {
      document.documentElement.style.setProperty("--dk-red", siteConfig.primaryColor);
    }
  }, [siteConfig?.primaryColor]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          products,
          cart,
          orders,
          customRequests,
          coupons,
          paymentSettings,
          siteConfig,
          customPages,
          blogPosts,
          users,
          currentUser,
          ads,
          accountingEntries,
          smsLogs,
          wishlistIds,
          productReviews,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [
    hydrated,
    products,
    cart,
    orders,
    customRequests,
    coupons,
    paymentSettings,
    siteConfig,
    customPages,
    blogPosts,
    users,
    currentUser,
    isAdminAuthenticated,
    ads,
    accountingEntries,
    smsLogs,
    wishlistIds,
    productReviews,
  ]);

  const registerUser = (name: string, phone: string, password: string) => {
    const cleanPhone = phone.trim();
    if (!cleanPhone || !name.trim() || password.length < 4) {
      return { ok: false, error: "لطفاً نام، شماره موبایل و رمز عبور (حداقل ۴ کاراکتر) را کامل وارد کنید." };
    }
    if (users.some((u) => u.phone === cleanPhone)) {
      return { ok: false, error: "این شماره موبایل قبلاً ثبت‌نام شده است. از بخش ورود استفاده کنید." };
    }
    const newUser: UserAccount = {
      id: `USR-${Math.floor(1000 + Math.random() * 9000)}`,
      name: name.trim(),
      phone: cleanPhone,
      password,
      createdAt: "۱۴۰۵/۰۹/۲۸",
    };
    setUsers((prev) => [...prev, newUser]);
    setCurrentUser(newUser);
    return { ok: true };
  };

  const loginUser = (phone: string, password: string) => {
    const cleanPhone = phone.trim();
    const found = users.find((u) => u.phone === cleanPhone && u.password === password);
    if (!found) {
      return { ok: false, error: "شماره موبایل یا رمز عبور اشتباه است." };
    }
    setCurrentUser(found);
    return { ok: true };
  };

  const logoutUser = () => setCurrentUser(null);

  const loginAdmin = async (email: string, password: string) => {
    const cfg = getSupabaseConfig(paymentSettings);
    if (!cfg) return { ok: false, error: "اتصال Supabase تنظیم نشده است." };
    try {
      const client = getAdminClient(cfg);
      const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
      if (error) return { ok: false, error: "ورود ناموفق بود. ایمیل، رمز و تأیید ایمیل حساب را بررسی کنید." };
      if (!await checkAdminAccess(cfg)) {
        await client.auth.signOut({ scope: "local" });
        setIsAdminAuthenticated(false);
        return { ok: false, error: "حساب دسترسی مدیر ندارد یا بررسی دسترسی سرور ناموفق بود." };
      }
      setIsAdminAuthenticated(true);
      return { ok: true };
    } catch { return { ok: false, error: "ارتباط با سرویس ورود برقرار نشد؛ دوباره تلاش کنید." }; }
  };

  const logoutAdmin = () => {
    setIsAdminAuthenticated(false);
    const cfg = getSupabaseConfig(paymentSettings);
    if (cfg) void getAdminClient(cfg).auth.signOut({ scope: "local" });
  };

  useEffect(() => {
    if (!hydrated) return;
    const cfg = getSupabaseConfig(paymentSettings);
    setIsAdminAuthenticated(false);
    if (!cfg) return;
    let active = true;
    let revision = 0;
    const refresh = async () => {
      const current = ++revision;
      const allowed = await checkAdminAccess(cfg);
      if (active && current === revision) setIsAdminAuthenticated(allowed);
    };
    const { data: { subscription } } = getAdminClient(cfg).auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (!session) { ++revision; setIsAdminAuthenticated(false); }
      else setTimeout(() => { if (active) void refresh(); }, 0);
    });
    void refresh();
    const interval = setInterval(() => void refresh(), 60000);
    return () => { active = false; subscription.unsubscribe(); clearInterval(interval); };
  }, [hydrated, paymentSettings.supabaseUrl, paymentSettings.supabaseAnonKey]);

  const addToCart = (
    product: DxfProduct,
    license: "personal" | "commercial" = "personal"
  ) => {
    if (isFreeProduct(product)) return;
    setCart((prev) => {
      const exists = prev.find((i) => i.product.id === product.id);
      if (exists) return prev;
      return [...prev, { product, license }];
    });
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const updateLicense = (
    productId: string,
    license: "personal" | "commercial"
  ) => {
    setCart((prev) =>
      prev.map((i) => (i.product.id === productId ? { ...i, license } : i))
    );
  };

  const checkoutCardToCard = (
    payload: CardCheckoutPayload,
    options: { preserveCart?: boolean } = {}
  ): StoreOrder => {
    const subtotal = cart.reduce((sum, item) => {
      const mult = item.license === "commercial" ? 1.8 : 1;
      return sum + Math.round(item.product.price * mult);
    }, 0);
    const pct = payload.discountPercent || 0;
    const total = pct > 0 ? Math.round(subtotal * (1 - pct / 100)) : subtotal;

    const normalizedPhone = normalizeDigits(
      payload.customerPhone.trim() || currentUser?.phone || ""
    );
    const normalizedTracking = normalizeDigits(payload.trackingCode.trim());
    const normalizedCardLast4 = normalizeDigits(payload.cardLast4.trim());

    const newOrder: StoreOrder = {
      id: `ORD-${Date.now().toString(36).slice(-4).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
      userId: currentUser?.id,
      customerName: payload.customerName.trim() || currentUser?.name || "مشتری کارگاهی",
      customerPhone: normalizedPhone || "ثبت نشده",
      items: cart.map((c) => ({
        productId: c.product.id,
        title: c.product.title,
        price: Math.round(
          c.product.price * (c.license === "commercial" ? 1.8 : 1)
        ),
        license: c.license,
        pattern: c.product.pattern,
      })),
      total,
      paymentMethod: payload.paymentMethod || "card_to_card",
      trackingCode: normalizedTracking,
      cardLast4: normalizedCardLast4,
      receiptNote: payload.receiptNote?.trim() || undefined,
      createdAt: "امروز",
      status: "pending_verification",
    };

    setOrders((prev) => [newOrder, ...prev]);
    if (!options.preserveCart) setCart([]);

    const cfg = getSupabaseConfig(paymentSettings);
    if (cfg) {
      void upsertOrderToSupabase(cfg, newOrder);
    }

    return newOrder;
  };

  const clearCart = () => setCart([]);

  const rememberCheckoutOrder = (order: StoreOrder) => {
    setOrders((prev) => [order, ...prev.filter((entry) => entry.id !== order.id)]);
  };

  // The payment Edge Function has already verified and persisted this order.
  // Mirror that trusted result locally so the customer gets access immediately,
  // even when database read policies prevent the browser from refreshing orders.
  const applyVerifiedPayment = useCallback((
    orderId: string,
    trackingCode?: string | number | null
  ) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? {
              ...order,
              status: "paid",
              trackingCode:
                trackingCode !== undefined && trackingCode !== null
                  ? String(trackingCode)
                  : order.trackingCode,
              adminNote: order.adminNote || "پرداخت آنلاین توسط درگاه تایید شد.",
            }
          : order
      )
    );
  }, []);

  const updateOrderStatus = async (
    orderId: string,
    status: OrderStatus,
    adminNote?: string
  ): Promise<boolean> => {
    const target = orders.find((o) => o.id === orderId);
    const cfg = getSupabaseConfig(paymentSettings);
    if (!cfg || !target || target.status === "paid" || target.status === status) return false;
    if (!await saveAdminOrderStatus(cfg, orderId, status, adminNote)) return false;

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? { ...o, status, adminNote: adminNote ?? o.adminNote }
          : o
      )
    );

    if (status === "paid") {
      setProducts((pPrev) =>
        pPrev.map((p) => {
          const hit = target.items.some((i) => i.productId === p.id);
          return hit ? { ...p, downloads: p.downloads + 1 } : p;
        })
      );
    }

    return true;
  };

  const updateOrderNote = async (orderId: string, adminNote: string): Promise<boolean> => {
    const cfg = getSupabaseConfig(paymentSettings);
    if (!cfg || !isAdminAuthenticated) return false;
    const clean = adminNote.trim().slice(0, 600);
    if (!await saveAdminOrderNote(cfg, orderId, clean)) return false;
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, adminNote: clean } : o))
    );
    return true;
  };

  const addProduct = async (
    product: Omit<DxfProduct, "id" | "downloads" | "rating" | "createdAt">
  ) => {
    const cfg = getSupabaseConfig(paymentSettings);
    if (!cfg) return { ok: false, error: "اتصال دیتابیس تنظیم نشده است." };
    const newProd: DxfProduct = {
      ...product,
      id: `dxf-${Date.now()}`,
      downloads: 0,
      rating: 0,
      createdAt: "امروز",
    };
    setSyncStatus("saving");
    const result = await createProductInSupabase(cfg, newProd);
    if (!result.ok) {
      setSyncStatus("error");
      setLastSyncError(result.error);
      return result;
    }
    setProducts((prev) => [result.product, ...prev]);
    setSyncStatus("saved");
    setLastSyncError(null);
    return { ok: true };
  };

  const productWrites = useRef(new Map<string, ReturnType<typeof saveExistingProductToSupabase>>());
  const updateProduct = async (
    productId: string,
    patch: Partial<Omit<DxfProduct, "id" | "createdAt">>
  ) => {
    const existing = products.find((p) => p.id === productId);
    const cfg = getSupabaseConfig(paymentSettings);
    if (!existing || !cfg) return { ok: false, error: "محصول یا اتصال دیتابیس در دسترس نیست." };
    setSyncStatus("saving");
    setLastSyncError(null);
    const writes = productWrites.current;
    const pending = writes.get(productId);
    const save = () => saveExistingProductToSupabase(cfg, productId, patch);
    const write = pending ? pending.then(save) : save();
    writes.set(productId, write);
    const result = await write;
    if (writes.get(productId) === write) writes.delete(productId);
    if (!result.ok) {
      setSyncStatus("error");
      setLastSyncError(result.error);
      return result;
    }
    setProducts((prev) => prev.map((p) => p.id === productId ? result.product : p));
    setSyncStatus("saved");
    return { ok: true };
  };

  const deleteProduct = (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    runCloudSave(async (cfg) => {
      const ok = await deleteRowFromSupabase(cfg, "products", "id", productId);
      return { ok, error: ok ? undefined : "خطا در حذف محصول از کلاد" };
    });
  };

  const updateProductPrice = (productId: string, price: number) => {
    const existing = products.find((p) => p.id === productId);
    const updated = existing ? { ...existing, price } : null;
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, price } : p))
    );
    if (updated) {
      runCloudSave((cfg) => upsertProductToSupabase(cfg, updated));
    }
  };

  const addBlogPost = (post: BlogPost) => {
    const cleanSlug =
      post.slug
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9\u0600-\u06FF_-]/g, "") || `post-${Date.now()}`;
    const created: BlogPost = { ...post, slug: cleanSlug };
    setBlogPosts((prev) => [created, ...prev.filter((b) => b.slug !== cleanSlug)]);
    runCloudSave((cfg) => upsertBlogPostToSupabase(cfg, created));
  };

  const updateBlogPost = (slug: string, patch: Partial<BlogPost>) => {
    const existing = blogPosts.find((b) => b.slug === slug);
    const updated = existing ? { ...existing, ...patch } : null;
    setBlogPosts((prev) =>
      prev.map((b) => (b.slug === slug ? { ...b, ...patch } : b))
    );
    if (updated) {
      runCloudSave((cfg) => upsertBlogPostToSupabase(cfg, updated));
    }
  };

  const saveManagedBlogPost = async (post: BlogPost) => {
    const cfg = getSupabaseConfig(paymentSettings);
    if (!cfg) return { ok: false, error: "اتصال پایگاه داده تنظیم نشده است." };
    setSyncStatus("saving");
    const result = await upsertBlogPostToSupabase(cfg, post);
    if (!result.ok) {
      setSyncStatus("error");
      setLastSyncError(result.error || "ذخیره محتوا ناموفق بود.");
      return result;
    }
    setBlogPosts((prev) => [post, ...prev.filter((item) => item.slug !== post.slug)]);
    setSyncStatus("saved");
    setLastSyncError(null);
    return result;
  };

  const deleteBlogPost = (slug: string) => {
    const seeded = LEARNING_POSTS.some((post) => post.slug === slug);
    if (seeded) {
      const existing = blogPosts.find((post) => post.slug === slug);
      if (existing) {
        const hidden = { ...existing, hidden: true };
        setBlogPosts((prev) => prev.map((post) => post.slug === slug ? hidden : post));
        runCloudSave((cfg) => upsertBlogPostToSupabase(cfg, hidden));
      }
      return;
    }
    setBlogPosts((prev) => prev.filter((b) => b.slug !== slug));
    runCloudSave(async (cfg) => {
      const ok = await deleteRowFromSupabase(cfg, "blog_posts", "slug", slug);
      return { ok, error: ok ? undefined : "خطا در حذف مقاله از کلاد" };
    });
  };

  const addCoupon = (code: string, percent: number) => {
    const clean = code.trim().toUpperCase();
    if (!clean || percent <= 0 || percent > 90) return;
    setCoupons((prev) => [
      ...prev.filter((c) => c.code !== clean),
      { code: clean, percent, active: true },
    ]);
  };

  const toggleCoupon = (code: string) => {
    setCoupons((prev) =>
      prev.map((c) => (c.code === code ? { ...c, active: !c.active } : c))
    );
  };

  const deleteCoupon = (code: string) => {
    setCoupons((prev) => prev.filter((c) => c.code !== code));
    const cfg = getSupabaseConfig(paymentSettings);
    if (cfg) {
      void deleteRowFromSupabase(cfg, "coupons", "code", code);
    }
  };

  const updatePaymentSettings = (settings: PaymentSettings) => {
    setPaymentSettings(settings);
    runCloudSave((cfg) => upsertSettingToSupabase(cfg, "global", settings), settings);
  };

  const updateSiteConfig = (patch: Partial<SiteConfig>) => {
    const nextConfig = normalizeSiteConfig({ ...siteConfig, ...patch });
    setSiteConfig(nextConfig);
    runCloudSave((cfg) => upsertSettingToSupabase(cfg, "site_config", nextConfig));
  };

  const saveAdPlacements: StoreContextValue["saveAdPlacements"] = async (placements) => {
    const cfg = getSupabaseConfig(paymentSettings);
    if (!isAdminAuthenticated || !cfg) return { ok: false, error: "برای ذخیره وارد حساب مدیریت شوید." };
    const nextConfig = normalizeSiteConfig({ ...siteConfig, adPlacements: placements });
    const result = await upsertSettingToSupabase(cfg, "site_config", nextConfig);
    if (!result.ok) return result;
    setSiteConfig(nextConfig);
    return { ok: true };
  };

  const resetSiteConfig = () => {
    setSiteConfig(DEFAULT_SITE_CONFIG);
    runCloudSave((cfg) =>
      upsertSettingToSupabase(cfg, "site_config", DEFAULT_SITE_CONFIG)
    );
  };

  const addCustomPage = (page: Omit<CustomPage, "id" | "updatedAt">): CustomPage => {
    const cleanSlug =
      page.slug
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9\u0600-\u06FF_-]/g, "") || `page-${Date.now()}`;
    const created: CustomPage = {
      ...page,
      id: `PG-${Date.now().toString(36)}`,
      slug: cleanSlug,
      updatedAt: new Date().toLocaleDateString("fa-IR"),
    };
    const nextPages = [created, ...customPages];
    setCustomPages(nextPages);
    runCloudSave((cfg) =>
      upsertSettingToSupabase(cfg, "custom_pages", { pages: nextPages })
    );
    return created;
  };

  const updateCustomPage = (id: string, patch: Partial<Omit<CustomPage, "id">>) => {
    const nextPages = customPages.map((p) =>
      p.id === id
        ? {
            ...p,
            ...patch,
            updatedAt: new Date().toLocaleDateString("fa-IR"),
          }
        : p
    );
    setCustomPages(nextPages);
    runCloudSave((cfg) =>
      upsertSettingToSupabase(cfg, "custom_pages", { pages: nextPages })
    );
  };

  const deleteCustomPage = (id: string) => {
    const nextPages = customPages.filter((p) => p.id !== id);
    setCustomPages(nextPages);
    runCloudSave((cfg) =>
      upsertSettingToSupabase(cfg, "custom_pages", { pages: nextPages })
    );
  };

  const submitCustomRequest = (
    req: Omit<CustomDesignRequest, "id" | "status" | "createdAt">
  ): CustomDesignRequest => {
    const created: CustomDesignRequest = {
      ...req,
      id: `REQ-${Math.floor(4100 + Math.random() * 899)}`,
      status: "pending",
      createdAt: "امروز",
    };
    setCustomRequests((prev) => [created, ...prev]);
    return created;
  };

  const saveCustomRequest = async (req: Omit<CustomDesignRequest, "id" | "status" | "createdAt">) => {
    const cfg = getSupabaseConfig(paymentSettings);
    if (!cfg) return { ok: false, error: "اتصال ثبت سفارش در دسترس نیست." };
    const created: CustomDesignRequest = {
      ...req, id: `REQ-${crypto.randomUUID()}`, status: "pending", createdAt: new Date().toISOString(),
    };
    const result = await createCustomRequestInSupabase(cfg, created);
    if (result.ok) setCustomRequests((prev) => [created, ...prev]);
    return { ...result, id: result.ok ? created.id : undefined };
  };

  const updateCustomRequest = (
    id: string,
    patch: Partial<
      Pick<
        CustomDesignRequest,
        "status" | "quotedPrice" | "designerNote" | "readyFileName"
      >
    >
  ) => {
    setCustomRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...patch } : r))
    );
  };

  const addAd = (ad: Omit<AdBanner, "id" | "clicks" | "createdAt">) => {
    const newAd: AdBanner = {
      ...ad,
      id: `ad-${Date.now().toString().slice(-5)}`,
      clicks: 0,
      createdAt: "امروز",
    };
    setAds((prev) => [newAd, ...prev]);
  };

  const toggleAd = (adId: string) => {
    setAds((prev) =>
      prev.map((a) => (a.id === adId ? { ...a, enabled: !a.enabled } : a))
    );
  };

  const deleteAd = (adId: string) => {
    setAds((prev) => prev.filter((a) => a.id !== adId));
    const cfg = getSupabaseConfig(paymentSettings);
    if (cfg) {
      void deleteRowFromSupabase(cfg, "ads", "id", adId);
    }
  };

  const recordAdClick = (adId: string) => {
    setAds((prev) =>
      prev.map((a) => (a.id === adId ? { ...a, clicks: a.clicks + 1 } : a))
    );
  };

  const addAccountingEntry = (entry: Omit<AccountingEntry, "id">) => {
    const created: AccountingEntry = {
      ...entry,
      id: `ACC-${Math.floor(100 + Math.random() * 900)}`,
    };
    setAccountingEntries((prev) => [created, ...prev]);
  };

  const deleteAccountingEntry = (entryId: string) => {
    setAccountingEntries((prev) => prev.filter((e) => e.id !== entryId));
    const cfg = getSupabaseConfig(paymentSettings);
    if (cfg) {
      void deleteRowFromSupabase(cfg, "accounting_entries", "id", entryId);
    }
  };

  const setAccountingTestFlag: StoreContextValue["setAccountingTestFlag"] = async (entryId, isTest) => {
    const entry = accountingEntries.find((item) => item.id === entryId);
    const cfg = getSupabaseConfig(paymentSettings);
    if (!entry || !cfg || !isAdminAuthenticated) return { ok: false, error: "اتصال مدیریت برقرار نیست." };
    const updated = { ...entry, isTest };
    const result = await saveAccountingEntryToSupabase(cfg, updated);
    if (result.ok) setAccountingEntries((prev) => prev.map((item) => item.id === entryId ? updated : item));
    return result;
  };

  const toggleWishlist = (productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const addProductReview = (
    review: Omit<ProductReview, "id" | "createdAt">
  ): ProductReview => {
    const safeRating = Math.min(5, Math.max(1, Math.round(review.rating)));
    const created: ProductReview = {
      ...review,
      rating: safeRating,
      authorName: review.authorName.trim(),
      comment: review.comment.trim(),
      id: `REV-${Date.now().toString(36).slice(-4).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
      createdAt: new Date().toLocaleDateString("fa-IR"),
    };
    setProductReviews((prev) => [created, ...prev]);
    return created;
  };

  const processIncomingBankSms = (smsText: string): SmsMatchResult => {
    const result = matchSmsToOrder(smsText, orders);
    const nowLabel = new Date().toLocaleTimeString("fa-IR", {
      hour: "2-digit",
      minute: "2-digit",
    });

    if (result.matched && result.order) {
      updateOrderStatus(
        result.order.id,
        "paid",
        `آزادسازی خودکار با پیامک ${result.parsed.bankName} (${result.parsed.amountToman?.toLocaleString("fa-IR") ?? result.order.total.toLocaleString("fa-IR")} تومان)`
      );
    }

    const logEntry: SmsLogEntry = {
      id: `SMS-${Date.now().toString().slice(-5)}`,
      rawText: smsText,
      bankName: result.parsed.bankName,
      amountToman: result.parsed.amountToman,
      trackingCode: result.parsed.trackingCode,
      cardLast4: result.parsed.cardLast4,
      isDeposit: result.parsed.isDeposit,
      matchedOrderId: result.order?.id ?? null,
      status: result.matched
        ? "matched_unlocked"
        : result.ambiguous
          ? "ambiguous"
          : !result.parsed.isDeposit
            ? "ignored_withdrawal"
            : result.parsed.amountToman || result.parsed.trackingCode
              ? "unmatched"
              : "invalid",
      message: result.reason,
      receivedAt: `امروز ${nowLabel}`,
    };

    setSmsLogs((prev) => [logEntry, ...prev].slice(0, 50));
    return result;
  };

  const mergeOrdersWithRemote = (
    localOrders: StoreOrder[],
    remoteOrders: StoreOrder[]
  ): StoreOrder[] => {
    const merged = new Map<string, StoreOrder>();
    localOrders.forEach((o) => merged.set(o.id, o));
    remoteOrders.forEach((remote) => {
      const local = merged.get(remote.id);
      if (!local) {
        merged.set(remote.id, remote);
      } else {
        // Remote 'paid' status (e.g. unlocked via SMS webhook) always wins over pending_verification
        const status =
          remote.status === "paid" || local.status === "pending_verification"
            ? remote.status
            : local.status;
        merged.set(remote.id, {
          ...local,
          ...remote,
          status,
          adminNote: remote.adminNote ?? local.adminNote,
        });
      }
    });
    return Array.from(merged.values());
  };

  const refreshOrdersFromSupabase = useCallback(async (): Promise<{
    ok: boolean;
    count: number;
    error?: string;
  }> => {
    const cfg = getSupabaseConfig(paymentSettings);
    if (!cfg) return { ok: false, count: 0, error: "اتصال سرور تنظیم نشده است." };
    if (serverCheckoutEnabled && !isAdminAuthenticated) {
      const localOrders = ordersRefForRefresh.current;
      const tracked = localOrders.flatMap((order) => {
        const token = getCheckoutToken(order.id);
        return token ? [{ order, token }] : [];
      });
      const trackedIds = new Set(tracked.map(({ order }) => order.id));
      const legacyIds = localOrders.filter((order) => !trackedIds.has(order.id)).map((order) => order.id);
      const [legacyOrders, results] = await Promise.all([
        pullOrdersFromSupabase(cfg, legacyIds),
        Promise.all(tracked.map(async ({ order, token }) => {
          const result = await readServerCheckout(cfg, order.id, token);
          if (!result.ok || !result.data?.order) return null;
          const updated = result.data.order;
          return { ...order, ...updated, trackingCode: updated.trackingCode ?? "", adminNote: updated.adminNote ?? order.adminNote };
        })),
      ]);
      const updates = new Map(results.flatMap((order) => order ? [[order.id, order] as const] : []));
      setOrders((prev) => mergeOrdersWithRemote(prev, legacyOrders ?? [])
        .map((order) => updates.get(order.id) ?? order));
      return { ok: legacyOrders !== null && updates.size === tracked.length, count: updates.size + (legacyOrders?.length ?? 0) };
    }
    const remoteOrders = await pullOrdersFromSupabase(cfg);
    if (!remoteOrders) {
      return { ok: false, count: 0, error: "دریافت سفارش‌ها از دیتابیس ناموفق بود." };
    }
    if (isAdminAuthenticated) {
      setOrders(remoteOrders);
    } else if (remoteOrders.length > 0) {
      setOrders((prev) => mergeOrdersWithRemote(prev, remoteOrders));
    }
    return { ok: true, count: remoteOrders.length };
  }, [paymentSettings, isAdminAuthenticated]);

  const refreshSnapshotFromSupabase = async () => {
    const cfg = getSupabaseConfig(paymentSettings);
    if (!cfg) return;
    const snapshot = await pullStoreSnapshotFromSupabase(cfg, { includeAdminData: isAdminAuthenticated });
    if (!snapshot) return;
    if (snapshot.products) {
      setProducts(snapshot.products);
      setCatalogLoaded(true);
    }
    if (snapshot.coupons && snapshot.coupons.length > 0) {
      setCoupons(snapshot.coupons);
    }
    if (snapshot.ads && snapshot.ads.length > 0) {
      setAds(snapshot.ads);
    }
    if (isAdminAuthenticated && snapshot.accountingEntries) {
      setAccountingEntries(snapshot.accountingEntries);
    }
    if (snapshot.customRequests && snapshot.customRequests.length > 0) {
      setCustomRequests(snapshot.customRequests);
    }
    if (snapshot.paymentSettings) {
      setPaymentSettings((prev) => ({
        ...DEFAULT_PAYMENT_SETTINGS,
        ...prev,
        ...snapshot.paymentSettings,
      }));
    }
    if (snapshot.siteConfig) {
      setSiteConfig((prev) => ({
        ...normalizeSiteConfig({ ...prev, ...snapshot.siteConfig }),
      }));
    }
    if (snapshot.customPages) {
      setCustomPages(snapshot.customPages);
    }
    if (snapshot.blogPosts && snapshot.blogPosts.length > 0) {
      setBlogPosts(mergeLearningPosts(snapshot.blogPosts));
    }
  };

  useEffect(() => {
    if (!hydrated || !isSupabaseConnected) return;
    void refreshSnapshotFromSupabase();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, isSupabaseConnected, isAdminAuthenticated]);

  useEffect(() => {
    if (!hydrated || !isSupabaseConnected) return;
    const isPrivateArea =
      pathname?.startsWith("/panel") || pathname?.startsWith("/admin");
    if (isPrivateArea) {
      void refreshOrdersFromSupabase();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, isSupabaseConnected, pathname]);

  const syncWithSupabase = async (): Promise<{ ok: boolean; message: string }> => {
    const cfg = getSupabaseConfig(paymentSettings);
    if (!cfg) {
      return {
        ok: false,
        message: "ابتدا آدرس پروژه (Supabase URL) و Anon Key را در تنظیمات وارد و ذخیره کنید.",
      };
    }

    setSyncStatus("saving");
    setLastSyncError(null);

    // Pull remote orders first so webhook-unlocked 'paid' orders are never clobbered
    const remoteOrders = await pullOrdersFromSupabase(cfg);
    const mergedOrders =
      remoteOrders && remoteOrders.length > 0
        ? mergeOrdersWithRemote(orders, remoteOrders)
        : orders;

    if (remoteOrders && remoteOrders.length > 0) {
      setOrders(mergedOrders);
    }

    const res = await pushStateToSupabase(cfg, {
      products,
      orders: mergedOrders,
      customRequests,
      coupons,
      ads,
      accountingEntries,
      smsLogs,
      users,
      paymentSettings,
      siteConfig,
      customPages,
      blogPosts,
    });
    if (res.ok) {
      setSyncStatus("saved");
    } else {
      setSyncStatus("error");
      setLastSyncError(res.message);
    }
    return res;
  };

  return (
    <StoreContext.Provider
      value={{
        products,
        catalogLoaded,
        cart,
        isCartOpen,
        setIsCartOpen,
        orders,
        customRequests,
        coupons,
        paymentSettings,
        siteConfig,
        customPages,
        users,
        currentUser,
        isAdminAuthenticated,
        ads,
        accountingEntries,
        smsLogs,
        wishlistIds,
        productReviews,
        blogPosts,
        isSupabaseConnected,
        syncStatus,
        lastSyncError,
        toggleWishlist,
        addProductReview,
        registerUser,
        loginUser,
        logoutUser,
        loginAdmin,
        logoutAdmin,
        addToCart,
        removeFromCart,
        updateLicense,
        checkoutCardToCard,
        rememberCheckoutOrder,
        clearCart,
        updateOrderStatus,
        updateOrderNote,
        applyVerifiedPayment,
        addProduct,
        updateProduct,
        deleteProduct,
        updateProductPrice,
        addBlogPost,
        updateBlogPost,
        saveManagedBlogPost,
        deleteBlogPost,
        addCoupon,
        toggleCoupon,
        deleteCoupon,
        updatePaymentSettings,
        updateSiteConfig,
        saveAdPlacements,
        resetSiteConfig,
        addCustomPage,
        updateCustomPage,
        deleteCustomPage,
        submitCustomRequest,
        saveCustomRequest,
        updateCustomRequest,
        addAd,
        toggleAd,
        deleteAd,
        recordAdClick,
        addAccountingEntry,
        deleteAccountingEntry,
        setAccountingTestFlag,
        processIncomingBankSms,
        syncWithSupabase,
        refreshOrdersFromSupabase,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

export function formatToman(value: number) {
  return `${value.toLocaleString("fa-IR")} تومان`;
}

export const STATUS_LABELS: Record<
  CustomOrderStatus,
  { label: string; badge: string }
> = {
  pending: {
    label: "در انتظار بررسی مهندس",
    badge: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  },
  designing: {
    label: "در حال طراحی DXF",
    badge: "border-cyan-500/40 bg-cyan-500/15 text-cyan-300",
  },
  review: {
    label: "آماده تایید مشتری",
    badge: "border-purple-500/40 bg-purple-500/15 text-purple-300",
  },
  completed: {
    label: "تکمیل‌شده • آماده دانلود",
    badge: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  },
};

export const ORDER_STATUS_LABELS: Record<
  OrderStatus,
  { label: string; badge: string }
> = {
  pending_verification: {
    label: "در انتظار تایید پرداخت مدیر",
    badge: "border-amber-500/40 bg-amber-500/15 text-amber-300",
  },
  paid: {
    label: "تایید شده • آماده دانلود",
    badge: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  },
  rejected: {
    label: "رد شده • نیاز به بررسی",
    badge: "border-rose-500/40 bg-rose-500/15 text-rose-300",
  },
};

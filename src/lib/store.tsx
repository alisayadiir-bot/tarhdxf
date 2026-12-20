"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  AccountingEntry,
  AdBanner,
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
import { matchSmsToOrder, normalizeDigits, SmsMatchResult } from "@/lib/smsParser";
import {
  deleteRowFromSupabase,
  getSupabaseConfig,
  pullOrdersFromSupabase,
  pullStoreSnapshotFromSupabase,
  pushStateToSupabase,
  upsertOrderToSupabase,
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
  isSupabaseConnected: boolean;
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
  processIncomingBankSms: (smsText: string) => SmsMatchResult;
  syncWithSupabase: () => Promise<{ ok: boolean; message: string }>;
  refreshOrdersFromSupabase: () => Promise<void>;
  registerUser: (name: string, phone: string, password: string) => { ok: boolean; error?: string };
  loginUser: (phone: string, password: string) => { ok: boolean; error?: string };
  logoutUser: () => void;
  loginAdmin: (password: string) => boolean;
  logoutAdmin: () => void;
  addToCart: (product: DxfProduct, license?: "personal" | "commercial") => void;
  removeFromCart: (productId: string) => void;
  updateLicense: (productId: string, license: "personal" | "commercial") => void;
  checkoutCardToCard: (payload: CardCheckoutPayload) => StoreOrder;
  updateOrderStatus: (orderId: string, status: OrderStatus, adminNote?: string) => void;
  addProduct: (
    product: Omit<DxfProduct, "id" | "downloads" | "rating" | "createdAt">
  ) => void;
  updateProduct: (
    productId: string,
    patch: Partial<
      Pick<
        DxfProduct,
        | "title"
        | "price"
        | "originalPrice"
        | "category"
        | "catalogName"
        | "dimensions"
        | "recommendedThickness"
        | "previewImage"
        | "dxfFileUrl"
        | "description"
        | "formats"
        | "machines"
        | "featured"
        | "tags"
      >
    >
  ) => void;
  deleteProduct: (productId: string) => void;
  updateProductPrice: (productId: string, price: number) => void;
  addCoupon: (code: string, percent: number) => void;
  toggleCoupon: (code: string) => void;
  deleteCoupon: (code: string) => void;
  updatePaymentSettings: (settings: PaymentSettings) => void;
  updateSiteConfig: (patch: Partial<SiteConfig>) => void;
  resetSiteConfig: () => void;
  addCustomPage: (page: Omit<CustomPage, "id" | "updatedAt">) => CustomPage;
  updateCustomPage: (id: string, patch: Partial<Omit<CustomPage, "id">>) => void;
  deleteCustomPage: (id: string) => void;
  submitCustomRequest: (
    req: Omit<CustomDesignRequest, "id" | "status" | "createdAt">
  ) => CustomDesignRequest;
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

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<DxfProduct[]>(INITIAL_PRODUCTS);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [orders, setOrders] = useState<StoreOrder[]>(INITIAL_ORDERS);
  const [customRequests, setCustomRequests] = useState<CustomDesignRequest[]>(
    INITIAL_CUSTOM_REQUESTS
  );
  const [coupons, setCoupons] = useState<Coupon[]>(INITIAL_COUPONS);
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>(
    DEFAULT_PAYMENT_SETTINGS
  );
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [customPages, setCustomPages] = useState<CustomPage[]>([]);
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

  const isSupabaseConnected = Boolean(getSupabaseConfig(paymentSettings));

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.products)) setProducts(parsed.products);
        if (Array.isArray(parsed.cart)) setCart(parsed.cart);
        if (Array.isArray(parsed.orders)) setOrders(parsed.orders);
        if (Array.isArray(parsed.customRequests))
          setCustomRequests(parsed.customRequests);
        if (Array.isArray(parsed.coupons)) setCoupons(parsed.coupons);
        if (parsed.paymentSettings)
          setPaymentSettings({ ...DEFAULT_PAYMENT_SETTINGS, ...parsed.paymentSettings });
        if (parsed.siteConfig)
          setSiteConfig({ ...DEFAULT_SITE_CONFIG, ...parsed.siteConfig });
        if (Array.isArray(parsed.customPages))
          setCustomPages(parsed.customPages);
        if (Array.isArray(parsed.users)) setUsers(parsed.users);
        if (parsed.currentUser) setCurrentUser(parsed.currentUser);
        if (typeof parsed.isAdminAuthenticated === "boolean")
          setIsAdminAuthenticated(parsed.isAdminAuthenticated);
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
          users,
          currentUser,
          isAdminAuthenticated,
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

  const loginAdmin = (password: string) => {
    if (password === "tarh1405") {
      setIsAdminAuthenticated(true);
      return true;
    }
    return false;
  };

  const logoutAdmin = () => setIsAdminAuthenticated(false);

  const addToCart = (
    product: DxfProduct,
    license: "personal" | "commercial" = "personal"
  ) => {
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

  const checkoutCardToCard = (payload: CardCheckoutPayload): StoreOrder => {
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
    setCart([]);

    const cfg = getSupabaseConfig(paymentSettings);
    if (cfg) {
      void upsertOrderToSupabase(cfg, newOrder);
    }

    return newOrder;
  };

  const updateOrderStatus = (
    orderId: string,
    status: OrderStatus,
    adminNote?: string
  ) => {
    const target = orders.find((o) => o.id === orderId);
    const shouldIncrementDownloads =
      Boolean(target) && status === "paid" && target?.status !== "paid";

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? { ...o, status, adminNote: adminNote ?? o.adminNote }
          : o
      )
    );

    if (shouldIncrementDownloads && target) {
      setProducts((pPrev) =>
        pPrev.map((p) => {
          const hit = target.items.some((i) => i.productId === p.id);
          return hit ? { ...p, downloads: p.downloads + 1 } : p;
        })
      );
    }

    const cfg = getSupabaseConfig(paymentSettings);
    if (cfg && target) {
      void upsertOrderToSupabase(cfg, {
        ...target,
        status,
        adminNote: adminNote ?? target.adminNote,
      });
    }
  };

  const addProduct = (
    product: Omit<DxfProduct, "id" | "downloads" | "rating" | "createdAt">
  ) => {
    const newProd: DxfProduct = {
      ...product,
      id: `dxf-${Date.now().toString().slice(-4)}`,
      downloads: 0,
      rating: 5.0,
      createdAt: "امروز",
    };
    setProducts((prev) => [newProd, ...prev]);
  };

  const updateProduct = (
    productId: string,
    patch: Partial<
      Pick<
        DxfProduct,
        | "title"
        | "price"
        | "originalPrice"
        | "category"
        | "catalogName"
        | "dimensions"
        | "recommendedThickness"
        | "previewImage"
        | "dxfFileUrl"
        | "description"
        | "formats"
        | "machines"
        | "featured"
        | "tags"
      >
    >
  ) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, ...patch } : p))
    );
  };

  const deleteProduct = (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    const cfg = getSupabaseConfig(paymentSettings);
    if (cfg) {
      void deleteRowFromSupabase(cfg, "products", "id", productId);
    }
  };

  const updateProductPrice = (productId: string, price: number) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, price } : p))
    );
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
  };

  const updateSiteConfig = (patch: Partial<SiteConfig>) => {
    setSiteConfig((prev) => ({ ...prev, ...patch }));
  };

  const resetSiteConfig = () => {
    setSiteConfig(DEFAULT_SITE_CONFIG);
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
    setCustomPages((prev) => [created, ...prev]);
    return created;
  };

  const updateCustomPage = (id: string, patch: Partial<Omit<CustomPage, "id">>) => {
    setCustomPages((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              ...patch,
              updatedAt: new Date().toLocaleDateString("fa-IR"),
            }
          : p
      )
    );
  };

  const deleteCustomPage = (id: string) => {
    setCustomPages((prev) => prev.filter((p) => p.id !== id));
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

  const refreshOrdersFromSupabase = async () => {
    const cfg = getSupabaseConfig(paymentSettings);
    if (!cfg) return;
    const remoteOrders = await pullOrdersFromSupabase(cfg);
    if (remoteOrders && remoteOrders.length > 0) {
      setOrders((prev) => mergeOrdersWithRemote(prev, remoteOrders));
    }
  };

  const refreshSnapshotFromSupabase = async () => {
    const cfg = getSupabaseConfig(paymentSettings);
    if (!cfg) return;
    const snapshot = await pullStoreSnapshotFromSupabase(cfg);
    if (!snapshot) return;
    if (snapshot.products && snapshot.products.length > 0) {
      setProducts(snapshot.products);
    }
    if (snapshot.coupons && snapshot.coupons.length > 0) {
      setCoupons(snapshot.coupons);
    }
    if (snapshot.ads && snapshot.ads.length > 0) {
      setAds(snapshot.ads);
    }
    if (snapshot.accountingEntries && snapshot.accountingEntries.length > 0) {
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
        ...DEFAULT_SITE_CONFIG,
        ...prev,
        ...snapshot.siteConfig,
      }));
    }
    if (snapshot.customPages) {
      setCustomPages(snapshot.customPages);
    }
  };

  useEffect(() => {
    if (!hydrated || !isSupabaseConnected) return;
    void refreshOrdersFromSupabase();
    void refreshSnapshotFromSupabase();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, isSupabaseConnected]);

  const syncWithSupabase = async (): Promise<{ ok: boolean; message: string }> => {
    const cfg = getSupabaseConfig(paymentSettings);
    if (!cfg) {
      return {
        ok: false,
        message: "ابتدا آدرس پروژه (Supabase URL) و Anon Key را در تنظیمات وارد و ذخیره کنید.",
      };
    }

    // Pull remote orders first so webhook-unlocked 'paid' orders are never clobbered
    const remoteOrders = await pullOrdersFromSupabase(cfg);
    const mergedOrders =
      remoteOrders && remoteOrders.length > 0
        ? mergeOrdersWithRemote(orders, remoteOrders)
        : orders;

    if (remoteOrders && remoteOrders.length > 0) {
      setOrders(mergedOrders);
    }

    return pushStateToSupabase(cfg, {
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
    });
  };

  return (
    <StoreContext.Provider
      value={{
        products,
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
        isSupabaseConnected,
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
        updateOrderStatus,
        addProduct,
        updateProduct,
        deleteProduct,
        updateProductPrice,
        addCoupon,
        toggleCoupon,
        deleteCoupon,
        updatePaymentSettings,
        updateSiteConfig,
        resetSiteConfig,
        addCustomPage,
        updateCustomPage,
        deleteCustomPage,
        submitCustomRequest,
        updateCustomRequest,
        addAd,
        toggleAd,
        deleteAd,
        recordAdClick,
        addAccountingEntry,
        deleteAccountingEntry,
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

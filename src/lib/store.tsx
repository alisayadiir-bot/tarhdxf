"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  CartItem,
  Coupon,
  CustomDesignRequest,
  CustomOrderStatus,
  DxfProduct,
  OrderStatus,
  PaymentMethodType,
  PaymentSettings,
  StoreOrder,
  UserAccount,
} from "@/types";
import {
  DEFAULT_PAYMENT_SETTINGS,
  INITIAL_COUPONS,
  INITIAL_CUSTOM_REQUESTS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
} from "@/data/mockData";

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
  users: UserAccount[];
  currentUser: UserAccount | null;
  isAdminAuthenticated: boolean;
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
    patch: Partial<Pick<DxfProduct, "title" | "price" | "category" | "dimensions" | "recommendedThickness">>
  ) => void;
  deleteProduct: (productId: string) => void;
  updateProductPrice: (productId: string, price: number) => void;
  addCoupon: (code: string, percent: number) => void;
  toggleCoupon: (code: string) => void;
  deleteCoupon: (code: string) => void;
  updatePaymentSettings: (settings: PaymentSettings) => void;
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

const STORAGE_KEY = "tarhdxf_state_v5";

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
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [hydrated, setHydrated] = useState(false);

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
        if (parsed.paymentSettings) setPaymentSettings(parsed.paymentSettings);
        if (Array.isArray(parsed.users)) setUsers(parsed.users);
        if (parsed.currentUser) setCurrentUser(parsed.currentUser);
        if (typeof parsed.isAdminAuthenticated === "boolean")
          setIsAdminAuthenticated(parsed.isAdminAuthenticated);
      }
    } catch {
      // ignore storage errors
    }
    setHydrated(true);
  }, []);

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
          users,
          currentUser,
          isAdminAuthenticated,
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
    users,
    currentUser,
    isAdminAuthenticated,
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

    const newOrder: StoreOrder = {
      id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
      userId: currentUser?.id,
      customerName: payload.customerName.trim() || currentUser?.name || "مشتری کارگاهی",
      customerPhone: payload.customerPhone.trim() || currentUser?.phone || "ثبت نشده",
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
      trackingCode: payload.trackingCode.trim(),
      cardLast4: payload.cardLast4.trim(),
      receiptNote: payload.receiptNote?.trim() || undefined,
      createdAt: "امروز",
      status: "pending_verification",
    };

    setOrders((prev) => [newOrder, ...prev]);
    setCart([]);
    return newOrder;
  };

  const updateOrderStatus = (
    orderId: string,
    status: OrderStatus,
    adminNote?: string
  ) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        if (status === "paid" && o.status !== "paid") {
          setProducts((pPrev) =>
            pPrev.map((p) => {
              const hit = o.items.some((i) => i.productId === p.id);
              return hit ? { ...p, downloads: p.downloads + 1 } : p;
            })
          );
        }
        return { ...o, status, adminNote: adminNote ?? o.adminNote };
      })
    );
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
        "title" | "price" | "category" | "dimensions" | "recommendedThickness"
      >
    >
  ) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, ...patch } : p))
    );
  };

  const deleteProduct = (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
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
  };

  const updatePaymentSettings = (settings: PaymentSettings) => {
    setPaymentSettings(settings);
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
        users,
        currentUser,
        isAdminAuthenticated,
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
        submitCustomRequest,
        updateCustomRequest,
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

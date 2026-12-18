"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  CartItem,
  CustomDesignRequest,
  CustomOrderStatus,
  DxfProduct,
  StoreOrder,
} from "@/types";
import {
  INITIAL_CUSTOM_REQUESTS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
} from "@/data/mockData";

interface StoreContextValue {
  products: DxfProduct[];
  cart: CartItem[];
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  orders: StoreOrder[];
  customRequests: CustomDesignRequest[];
  addToCart: (product: DxfProduct, license?: "personal" | "commercial") => void;
  removeFromCart: (productId: string) => void;
  updateLicense: (productId: string, license: "personal" | "commercial") => void;
  checkout: (customerName: string, discountApplied: boolean) => StoreOrder;
  addProduct: (product: Omit<DxfProduct, "id" | "downloads" | "rating" | "createdAt">) => void;
  deleteProduct: (productId: string) => void;
  updateProductPrice: (productId: string, price: number) => void;
  submitCustomRequest: (
    req: Omit<CustomDesignRequest, "id" | "status" | "createdAt">
  ) => CustomDesignRequest;
  updateCustomRequest: (
    id: string,
    patch: Partial<Pick<CustomDesignRequest, "status" | "quotedPrice" | "designerNote" | "readyFileName">>
  ) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const STORAGE_KEY = "tarhdxf_state_v1";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<DxfProduct[]>(INITIAL_PRODUCTS);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [orders, setOrders] = useState<StoreOrder[]>(INITIAL_ORDERS);
  const [customRequests, setCustomRequests] = useState<CustomDesignRequest[]>(
    INITIAL_CUSTOM_REQUESTS
  );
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
      }
    } catch {
      // ignore storage read errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ products, cart, orders, customRequests })
      );
    } catch {
      // ignore storage write errors
    }
  }, [products, cart, orders, customRequests, hydrated]);

  const addToCart = (
    product: DxfProduct,
    license: "personal" | "commercial" = "personal"
  ) => {
    setCart((prev) => {
      const exists = prev.find((item) => item.product.id === product.id);
      if (exists) return prev;
      return [...prev, { product, license }];
    });
    setIsCartOpen(true);
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const updateLicense = (
    productId: string,
    license: "personal" | "commercial"
  ) => {
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, license } : item
      )
    );
  };

  const checkout = (customerName: string, discountApplied: boolean): StoreOrder => {
    const subtotal = cart.reduce((sum, item) => {
      const mult = item.license === "commercial" ? 1.8 : 1;
      return sum + Math.round(item.product.price * mult);
    }, 0);
    const total = discountApplied ? Math.round(subtotal * 0.9) : subtotal;

    const newOrder: StoreOrder = {
      id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
      customerName: customerName.trim() || "مشتری tarhdxf",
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
      createdAt: "امروز",
      status: "paid",
    };

    setOrders((prev) => [newOrder, ...prev]);
    setProducts((prev) =>
      prev.map((p) => {
        const bought = cart.some((c) => c.product.id === p.id);
        return bought ? { ...p, downloads: p.downloads + 1 } : p;
      })
    );
    setCart([]);
    return newOrder;
  };

  const addProduct = (
    product: Omit<DxfProduct, "id" | "downloads" | "rating" | "createdAt">
  ) => {
    const newProduct: DxfProduct = {
      ...product,
      id: `dxf-${Math.floor(200 + Math.random() * 800)}`,
      downloads: 0,
      rating: 5.0,
      createdAt: "امروز",
    };
    setProducts((prev) => [newProduct, ...prev]);
  };

  const deleteProduct = (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
  };

  const updateProductPrice = (productId: string, price: number) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, price } : p))
    );
  };

  const submitCustomRequest = (
    req: Omit<CustomDesignRequest, "id" | "status" | "createdAt">
  ): CustomDesignRequest => {
    const created: CustomDesignRequest = {
      ...req,
      id: `REQ-${Math.floor(5000 + Math.random() * 4999)}`,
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
        addToCart,
        removeFromCart,
        updateLicense,
        checkout,
        addProduct,
        deleteProduct,
        updateProductPrice,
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

export function formatToman(amount: number): string {
  return new Intl.NumberFormat("fa-IR").format(amount) + " تومان";
}

export const STATUS_LABELS: Record<CustomOrderStatus, { label: string; color: string }> = {
  pending: {
    label: "در انتظار بررسی",
    color: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  designing: {
    label: "در حال طراحی",
    color: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
  },
  review: {
    label: "آماده تایید مشتری",
    color: "bg-purple-500/15 text-purple-300 border-purple-500/30",
  },
  completed: {
    label: "تحویل نهایی شده",
    color: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
};

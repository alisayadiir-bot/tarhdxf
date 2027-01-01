"use client";

import { useEffect, useState } from "react";
import type { DxfProduct, PaymentSettings } from "@/types";
import { getCustomerClient, membershipEnabled } from "./customerAuth";
import { getSupabaseConfig } from "./db";
import { isFreeProduct } from "./freeProducts";

export interface Membership {
  accountId: string | null;
  email: string;
  planPrice: number;
  planDays?: number;
  memberDiscountPercent: number;
  expiresAt: string | null;
  eligibleCount: number;
}

export function useMembership(settings: PaymentSettings) {
  const cfg = membershipEnabled ? getSupabaseConfig(settings) : null;
  const client = cfg && typeof window !== "undefined" ? getCustomerClient(cfg) : null;
  const [plan, setPlan] = useState<Membership>();
  useEffect(() => {
    if (!client) return;
    let request = 0;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = async () => {
      if (stopped) return;
      const key = ++request;
      const { data: { session } } = await client.auth.getSession();
      const { data, error } = await client.rpc("customer_membership_status");
      if (stopped || request !== key) return;
      clearTimeout(timer);
      if (error || !data) {
        setPlan(undefined);
        return;
      }
      setPlan({ ...data, accountId: session?.user.id ?? null, email: session?.user.email ?? "" });
      if (data.expiresAt) {
        const remaining = Date.parse(data.expiresAt) - Date.now();
        timer = setTimeout(refresh, Math.max(1000, Math.min(remaining + 500, 86400000)));
      }
    };
    const { data: { subscription } } = client.auth.onAuthStateChange(() => {
      setPlan(undefined);
      setTimeout(refresh, 0);
    });
    window.addEventListener("focus", refresh);
    window.addEventListener("membership-paid", refresh);
    window.addEventListener("membership-pricing-changed", refresh);
    return () => {
      stopped = true;
      clearTimeout(timer);
      subscription.unsubscribe();
      window.removeEventListener("focus", refresh);
      window.removeEventListener("membership-paid", refresh);
      window.removeEventListener("membership-pricing-changed", refresh);
    };
  }, [client]);
  return plan;
}

export function isMembershipActive(plan?: Membership | null): boolean {
  return Boolean(plan?.expiresAt && Date.parse(plan.expiresAt) > Date.now());
}

export function membershipDiscountPercent(plan?: Membership | null): number {
  const pct = Number(plan?.memberDiscountPercent);
  return Number.isFinite(pct) ? Math.min(90, Math.max(0, Math.round(pct))) : 0;
}

/** Price shown for members (preview even when the visitor is not a member yet). */
export function memberPrice(product: DxfProduct, plan?: Membership | null): number {
  if (!plan || product.pricingTier === "manual" || isFreeProduct(product)) return product.price;
  const pct = membershipDiscountPercent(plan);
  if (pct <= 0) return product.price;
  return Math.round(product.price * (100 - pct) / 100);
}

/** Price actually charged in the cart / checkout (discount only while membership is active). */
export function checkoutPrice(product: DxfProduct, plan?: Membership | null): number {
  if (!isMembershipActive(plan)) return isFreeProduct(product) ? 0 : product.price;
  return memberPrice(product, plan);
}

export function licensePrice(price: number, license: "personal" | "commercial"): number {
  return Math.round(price * (license === "commercial" ? 1.8 : 1));
}

"use client";

import { useEffect, useState } from "react";
import type { DxfProduct, PaymentSettings } from "@/types";
import { getCustomerClient, membershipEnabled } from "./customerAuth";
import { getSupabaseConfig } from "./db";
import { isFreeProduct } from "./freeProducts";

interface Membership {
  accountId: string | null;
  email: string;
  planPrice: number;
  singlePrice: number;
  memberPrice: number;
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
    return () => {
      stopped = true;
      clearTimeout(timer);
      subscription.unsubscribe();
      window.removeEventListener("focus", refresh);
      window.removeEventListener("membership-paid", refresh);
    };
  }, [client]);
  return plan;
}

export function memberPrice(product: DxfProduct, plan?: Membership) {
  if (!plan || product.pricingTier !== "standard" || isFreeProduct(product)) return product.price;
  const single = product.competitivePrice ?? plan.singlePrice;
  return plan.expiresAt && Date.parse(plan.expiresAt) > Date.now()
    ? Math.min(plan.memberPrice, Math.max(1, single - 1)) : single;
}

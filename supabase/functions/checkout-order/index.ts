// @ts-ignore: Deno runtime import
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { parseCheckoutToken } from "../_shared/checkout-access.ts";

declare const Deno: {
  env: { get(key: string): string | undefined };
  serve(handler: (req: Request) => Promise<Response>): void;
};

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, authorization, apikey, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};

function respond(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return respond({ error: "Method not allowed" }, 405);
  if (Deno.env.get("SERVER_CHECKOUT_ENABLED") !== "true") {
    return respond({ error: "ثبت سفارش جدید هنوز فعال نشده است." }, 503);
  }
  const raw = await req.text();
  if (raw.length > 20000) return respond({ error: "درخواست بیش از حد بزرگ است." }, 413);
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return respond({ error: "درخواست نامعتبر است." }, 400);
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return respond({ error: "درخواست نامعتبر است." }, 400);
  }

  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return respond({ error: "اتصال سرور تنظیم نشده است." }, 503);
  const db = createClient(url, key, { auth: { persistSession: false } });
  if (body.action === "read") {
    const token = parseCheckoutToken(body.accessToken);
    if (!token || typeof body.orderId !== "string") {
      return respond({ error: "دسترسی سفارش معتبر نیست." }, 403);
    }
    const { data, error } = await db.rpc("read_checkout_order", { p_id: body.orderId, p_token: token });
    if (error) return respond({ error: "خواندن سفارش ناموفق بود." }, 503);
    return data ? respond({ order: data }) : respond({ error: "سفارش پیدا نشد." }, 404);
  }
  if (body.action !== "create" && body.action !== "membership") return respond({ error: "درخواست نامعتبر است." }, 400);

  const membershipEnabled = Deno.env.get("MEMBERSHIP_CHECKOUT_ENABLED") === "true";
  const buyMembership = body.action === "membership";
  if (buyMembership && !membershipEnabled) return respond({ error: "خرید عضویت هنوز فعال نشده است." }, 503);

  let accountId: string | null = null;
  if (membershipEnabled && typeof body.customerAccessToken === "string") {
    const { data: { user }, error } = await db.auth.getUser(body.customerAccessToken);
    if (error || !user) return respond({ error: "نشست حساب مشتری معتبر نیست." }, 401);
    accountId = user.id;
  }
  if (buyMembership && !accountId) return respond({ error: "برای خرید عضویت وارد حساب تأییدشده شوید." }, 401);

  const checkoutArgs = {
    p_items: body.items ?? null,
    p_coupon: typeof body.coupon === "string" ? body.coupon : "",
    p_name: typeof body.customerName === "string" ? body.customerName : "",
    p_phone: typeof body.customerPhone === "string" ? body.customerPhone : "",
    p_method: typeof body.paymentMethod === "string" ? body.paymentMethod : "",
    p_tracking: typeof body.trackingCode === "string" ? body.trackingCode : "",
    p_card_last4: typeof body.cardLast4 === "string" ? body.cardLast4 : "",
  };
  const { data, error } = membershipEnabled && (buyMembership || accountId || checkoutArgs.p_method === "bitpay")
    ? await db.rpc("create_membership_checkout_order", {
        ...checkoutArgs,
        p_items: buyMembership ? [] : checkoutArgs.p_items,
        p_member: accountId,
        p_buy_membership: buyMembership,
      })
    : await db.rpc("create_checkout_order", checkoutArgs);
  if (error?.code === "22023") {
    return respond({ error: "سبد خرید، کد تخفیف یا اطلاعات پرداخت را بررسی کن." }, 400);
  }
  if (error || !data) return respond({ error: "ثبت سفارش ناموفق بود." }, 503);
  return respond(data, 201);
});

// Supabase Edge Function: download-dxf
// Serves short-lived signed URLs for paid DXF/DWG/CDR files stored in the
// PRIVATE Supabase Storage bucket `dxf-private`.
//
// Deploy with: supabase functions deploy download-dxf --no-verify-jwt
// Required bucket: Create a PRIVATE bucket named `dxf-private` in Supabase Storage.
// Store each product's file path inside product.data.privateFilePath (e.g. "mandala-2418.dxf").
//
// Request (POST JSON):
//   { "orderId": "ORD-...", "productId": "...", "customerPhone": "09..." }
// Response:
//   { "ok": true, "signedUrl": "https://...", "expiresIn": 600 }

// @ts-ignore: Deno runtime import
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { parseCheckoutToken } from "../_shared/checkout-access.ts";

declare const Deno: {
  env: { get(key: string): string | undefined };
  serve(handler: (req: Request) => Promise<Response> | Response): void;
};

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, authorization, apikey, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SIGNED_URL_EXPIRES_SECONDS = 600; // 10 minutes
const PRIVATE_BUCKET = "dxf-private";

function normalizePhone(input: string): string {
  const persian = "۰۱۲۳۴۵۶۷۸۹";
  const arabic = "٠١٢٣٤٥٦٧٨٩";
  let digits = input
    .replace(/[۰-۹]/g, (d) => String(persian.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(arabic.indexOf(d)))
    .replace(/[^\d]/g, "");
  if (digits.startsWith("0098")) digits = "0" + digits.slice(4);
  else if (digits.startsWith("98") && digits.length >= 12) digits = "0" + digits.slice(2);
  else if (digits.length === 10 && digits.startsWith("9")) digits = "0" + digits;
  return digits;
}

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }
  if (req.method !== "POST") {
    return jsonResponse({ ok: false, error: "Method not allowed" }, 405);
  }

  try {
    const body = await req.json();
    const orderId = String(body.orderId || "").trim();
    const productId = String(body.productId || "").trim();
    const requestedPhone = normalizePhone(String(body.customerPhone || ""));

    if (!orderId || !productId) {
      return jsonResponse({ ok: false, error: "orderId and productId are required" }, 400);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: checkoutAccess, error: checkoutAccessError } = await supabase.rpc(
      "check_checkout_order_access",
      { p_id: orderId, p_token: parseCheckoutToken(body.accessToken) },
    );
    if (checkoutAccessError) {
      return jsonResponse({ ok: false, error: "Order access could not be verified" }, 503);
    }
    if (checkoutAccess === false) {
      return jsonResponse({ ok: false, error: "Order access denied" }, 403);
    }

    // 1. Verify order exists and is PAID
    const { data: order, error: orderErr } = await supabase
      .from("orders")
      .select("id, status, customer_phone, data")
      .eq("id", orderId)
      .maybeSingle();

    if (orderErr || !order) {
      return jsonResponse({ ok: false, error: "Order not found" }, 404);
    }
    if (order.status !== "paid") {
      return jsonResponse({ ok: false, error: "Order is not paid yet" }, 403);
    }

    // 2. Require the phone saved with the order and verify the caller supplied it.
    // Empty phone values must never skip the ownership check.
    const orderPhone = normalizePhone(String(order.customer_phone || ""));
    if (checkoutAccess !== true && (!orderPhone || !requestedPhone || orderPhone !== requestedPhone)) {
      return jsonResponse({ ok: false, error: "Order phone mismatch" }, 403);
    }

    // 3. Verify requested product is part of this paid order
    const orderData = (order.data || {}) as { items?: Array<{ productId?: string }> };
    const purchased = (orderData.items || []).some((it) => it.productId === productId);
    if (!purchased) {
      return jsonResponse({ ok: false, error: "Product not included in this order" }, 403);
    }

    // 4. Resolve private object path from product row
    const { data: product } = await supabase
      .from("products")
      .select("id, data")
      .eq("id", productId)
      .maybeSingle();

    const pData = (product?.data || {}) as { privateFilePath?: string };
    const filePath = String(pData.privateFilePath || "").trim();
    if (!filePath) {
      return jsonResponse(
        {
          ok: false,
          error: "Private DXF file path is not configured for this product yet",
        },
        404
      );
    }

    // 5. Generate short-lived signed URL
    const { data: signed, error: signErr } = await supabase.storage
      .from(PRIVATE_BUCKET)
      .createSignedUrl(filePath, SIGNED_URL_EXPIRES_SECONDS, {
        download: true,
      });

    if (signErr || !signed?.signedUrl) {
      return jsonResponse(
        { ok: false, error: signErr?.message || "Failed to generate signed URL" },
        500
      );
    }

    return jsonResponse({
      ok: true,
      signedUrl: signed.signedUrl,
      expiresIn: SIGNED_URL_EXPIRES_SECONDS,
    });
  } catch (err) {
    return jsonResponse(
      { ok: false, error: err instanceof Error ? err.message : "Unknown error" },
      500
    );
  }
});

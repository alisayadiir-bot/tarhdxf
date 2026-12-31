// Supabase Edge Function: bitpay-payment (BitPay.ir REST API v2.2)
// Deploy with: supabase functions deploy bitpay-payment --no-verify-jwt
// Required secret:
//   supabase secrets set BITPAY_API_KEY=<your-52-char-api-key>
//
// Endpoints (POST JSON):
//   1) { "action": "request", "orderId": "...", "callbackUrl": "https://tarhdxf.ir/panel?gateway=bitpay&orderId=..." }
//      -> { "ok": true, "idGet": 12345, "paymentUrl": "https://bitpay.ir/payment/gateway-12345-get" }
//   2) { "action": "verify", "orderId": "...", "transId": "...", "idGet": "..." }
//      -> { "ok": true, "paid": true, "refId": "...", "orderId": "..." }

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

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

async function resolveBitpayApiKey(supabase: ReturnType<typeof createClient>) {
  const envApi = Deno.env.get("BITPAY_API_KEY")?.trim();
  if (envApi) return envApi;

  const { data } = await supabase
    .from("settings")
    .select("data")
    .eq("id", "global")
    .maybeSingle();

  const row = (data?.data || {}) as Record<string, unknown>;
  return String(row.bitpayApiKey || "").trim();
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
    const action = String(body.action || "");
    const orderId = String(body.orderId || "").trim();

    if (!orderId) {
      return jsonResponse({ ok: false, error: "orderId is required" }, 400);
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

    const apiKey = await resolveBitpayApiKey(supabase);
    if (!apiKey) {
      return jsonResponse(
        { ok: false, error: "BITPAY_API_KEY is not configured" },
        500
      );
    }

    const { data: order, error: orderErr } = await supabase
      .from("orders")
      .select("id, status, total, customer_phone, data")
      .eq("id", orderId)
      .maybeSingle();

    if (orderErr || !order) {
      return jsonResponse({ ok: false, error: "Order not found" }, 404);
    }

    const orderTotalToman = Number(order.total || 0);
    const amountRial = Math.round(orderTotalToman * 10);
    if (!Number.isFinite(amountRial) || amountRial < 5000) {
      return jsonResponse(
        { ok: false, error: "Order total must be at least 500 Toman (5000 Rials)" },
        400
      );
    }

    const orderData = (order.data || {}) as Record<string, unknown>;

    if (action === "request") {
      if (order.status !== "pending_verification" || orderData.paymentMethod !== "bitpay") {
        return jsonResponse({ ok: false, error: "Order is not pending BitPay payment" }, 409);
      }

      const callbackUrl = String(body.callbackUrl || "").trim();
      if (!callbackUrl || !/^https?:\/\//i.test(callbackUrl)) {
        return jsonResponse({ ok: false, error: "Valid callbackUrl is required" }, 400);
      }
      if (checkoutAccess === true) {
        let callback: URL;
        try {
          callback = new URL(callbackUrl);
        } catch {
          return jsonResponse({ ok: false, error: "Invalid checkout callback" }, 400);
        }
        const storeOrigin = Deno.env.get("CHECKOUT_STORE_ORIGIN") || "https://tarhdxf.ir";
        if (callback.origin !== storeOrigin || !["/panel", "/panel/"].includes(callback.pathname) ||
            callback.searchParams.get("gateway") !== "bitpay" ||
            callback.searchParams.get("orderId") !== orderId) {
          return jsonResponse({ ok: false, error: "Invalid checkout callback" }, 400);
        }
      }

      // Resume a pending session without invalidating its original payment callback.
      const existingId = String(orderData.bitpayIdGet || "");
      if (/^[1-9][0-9]*$/.test(existingId)) {
        return jsonResponse({ ok: true, idGet: Number(existingId),
          paymentUrl: `https://bitpay.ir/payment/gateway-${existingId}-get` });
      }

      const form = new URLSearchParams({
        api: apiKey,
        amount: String(amountRial),
        redirect: callbackUrl,
        name: String(orderData.customerName || "مشتری tarhdxf"),
        description: `خرید از tarhdxf - سفارش ${order.id}`,
      });
      if (order.customer_phone) {
        form.set("mobileNum", String(order.customer_phone));
      }

      const bpResp = await fetch("https://bitpay.ir/payment/gateway-send", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
      });

      const rawText = (await bpResp.text()).trim();
      const idGet = Number(rawText);

      if (!Number.isFinite(idGet) || idGet <= 0) {
        return jsonResponse(
          {
            ok: false,
            code: rawText,
            error: `BitPay gateway-send failed (code: ${rawText})`,
          },
          502
        );
      }

      const updatedData = {
        ...orderData,
        paymentGateway: "bitpay",
        bitpayIdGet: idGet,
      };
      const { data: saved, error: requestSaveError } = await supabase
        .from("orders")
        .update({ data: updatedData, updated_at: new Date().toISOString() })
        .eq("id", order.id)
        .eq("status", "pending_verification")
        .is("data->>bitpayIdGet", null)
        .select("id").maybeSingle();
      if (!saved && !requestSaveError) return jsonResponse({ ok: false, error: "وضعیت سفارش تغییر کرده، دوباره بررسی کنید." }, 409);
      if (requestSaveError) {
        console.error("BitPay id_get could not be saved", {
          orderId: order.id,
          message: requestSaveError.message,
        });
        return jsonResponse({ ok: false, error: "درخواست پرداخت ساخته شد اما اطلاعات آن روی سفارش ذخیره نشد. دوباره تلاش کنید." }, 500);
      }

      return jsonResponse({
        ok: true,
        idGet,
        paymentUrl: `https://bitpay.ir/payment/gateway-${idGet}-get`,
      });
    }

    if (action === "verify") {
      const transId = String(body.transId || "").trim();
      const idGet = String(body.idGet || orderData.bitpayIdGet || "").trim();

      if (!transId || !idGet) {
        return jsonResponse(
          { ok: false, error: "transId and idGet are required" },
          400
        );
      }
      if (!orderData.bitpayIdGet || idGet !== String(orderData.bitpayIdGet)) {
        return jsonResponse({ ok: false, paid: false, error: "شناسه پرداخت با این سفارش مطابقت ندارد." }, 403);
      }

      if (order.status === "paid") {
        return jsonResponse({
          ok: true,
          paid: true,
          alreadyPaid: true,
          refId: orderData.bitpayTransId || transId,
          orderId: order.id,
        });
      }

      const form = new URLSearchParams({
        api: apiKey,
        trans_id: transId,
        id_get: idGet,
        json: "1",
      });

      const verifyResp = await fetch("https://bitpay.ir/payment/gateway-result-second", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
      });

      const result = await verifyResp.json().catch(() => ({}));
      const status = Number(result?.status);

      if (status !== 1 && status !== 11) {
        return jsonResponse(
          {
            ok: false,
            paid: false,
            status,
            error: `BitPay verification failed (status: ${result?.status ?? "unknown"})`,
          },
          400
        );
      }

      const updatedData = {
        ...orderData,
        status: "paid",
        paymentGateway: "bitpay",
        bitpayIdGet: idGet,
        bitpayTransId: transId,
        bitpayCardNum: result?.cardNum || null,
        adminNote: `تایید خودکار با درگاه بیت‌پی (شماره تراکنش: ${transId})`,
      };

      const { data: updatedOrder, error: updateError } = await supabase
        .from("orders")
        .update({
          status: "paid",
          tracking_code: transId,
          data: updatedData,
          updated_at: new Date().toISOString(),
        })
        .eq("id", order.id)
        .eq("status", "pending_verification")
        .select("id")
        .maybeSingle();

      if (updateError) {
        console.error("BitPay payment verified but order update failed", {
          orderId: order.id,
          message: updateError.message,
        });
        return jsonResponse(
          {
            ok: false,
            paid: false,
            error: "پرداخت تایید شد، اما ثبت وضعیت سفارش انجام نشد. دوباره از پنل مشتری تلاش کنید.",
          },
          500
        );
      }

      if (!updatedOrder) {
        const { data: currentOrder } = await supabase
          .from("orders")
          .select("status, data")
          .eq("id", order.id)
          .maybeSingle();
        if (currentOrder?.status === "paid") {
          const currentData = (currentOrder.data || {}) as Record<string, unknown>;
          return jsonResponse({
            ok: true,
            paid: true,
            alreadyPaid: true,
            refId: currentData.bitpayTransId || transId,
            orderId: order.id,
          });
        }
        return jsonResponse(
          {
            ok: false,
            paid: false,
            error: "وضعیت سفارش تغییر کرده است. لطفاً وضعیت پرداخت را از پنل مشتری بررسی کنید.",
          },
          409
        );
      }

      return jsonResponse({
        ok: true,
        paid: true,
        refId: transId,
        orderId: order.id,
      });
    }

    return jsonResponse({ ok: false, error: "Invalid action (use request or verify)" }, 400);
  } catch (err) {
    return jsonResponse(
      { ok: false, error: err instanceof Error ? err.message : "Unknown error" },
      500
    );
  }
});

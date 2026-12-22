// Supabase Edge Function: zarinpal-payment (ZarinPal REST API v4)
// Deploy with: supabase functions deploy zarinpal-payment --no-verify-jwt
// Required secrets (recommended):
//   supabase secrets set ZARINPAL_MERCHANT_ID=<your-36-char-uuid>
//   supabase secrets set ZARINPAL_SANDBOX=false
//
// Endpoints (POST JSON):
//   1) { "action": "request", "orderId": "...", "callbackUrl": "https://tarhdxf.ir/panel?gateway=zarinpal&orderId=..." }
//      -> { "ok": true, "authority": "...", "paymentUrl": "https://payment.zarinpal.com/pg/StartPay/..." }
//   2) { "action": "verify", "orderId": "...", "authority": "..." }
//      -> { "ok": true, "paid": true, "refId": 12345678, "orderId": "..." }

// @ts-ignore: Deno runtime import
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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

async function resolveZarinpalConfig(supabase: ReturnType<typeof createClient>) {
  const envMerchant = Deno.env.get("ZARINPAL_MERCHANT_ID")?.trim();
  const envSandbox = Deno.env.get("ZARINPAL_SANDBOX")?.toLowerCase() === "true";

  if (envMerchant) {
    return { merchantId: envMerchant, sandbox: envSandbox };
  }

  // Fallback to Supabase settings table if secret is not yet set
  const { data } = await supabase
    .from("settings")
    .select("data")
    .eq("id", "global")
    .maybeSingle();

  const row = (data?.data || {}) as Record<string, unknown>;
  const merchantId = String(row.zarinpalMerchantId || "").trim();
  const sandbox = Boolean(row.zarinpalSandbox);
  return { merchantId, sandbox };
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

    const { merchantId, sandbox } = await resolveZarinpalConfig(supabase);
    if (!merchantId) {
      return jsonResponse(
        { ok: false, error: "ZARINPAL_MERCHANT_ID is not configured" },
        500
      );
    }

    const apiBase = sandbox
      ? "https://sandbox.zarinpal.com/pg/v4/payment"
      : "https://api.zarinpal.com/pg/v4/payment";
    const startPayBase = sandbox
      ? "https://sandbox.zarinpal.com/pg/StartPay"
      : "https://www.zarinpal.com/pg/StartPay";

    const { data: order, error: orderErr } = await supabase
      .from("orders")
      .select("id, status, total, customer_phone, data")
      .eq("id", orderId)
      .maybeSingle();

    if (orderErr || !order) {
      return jsonResponse({ ok: false, error: "Order not found" }, 404);
    }

    const orderTotalToman = Number(order.total || 0);
    if (!Number.isFinite(orderTotalToman) || orderTotalToman <= 0) {
      return jsonResponse({ ok: false, error: "Invalid order total" }, 400);
    }

    const amountRial = Math.round(orderTotalToman * 10);
    const orderData = (order.data || {}) as Record<string, unknown>;

    if (action === "request") {
      if (order.status === "paid") {
        return jsonResponse({ ok: false, error: "Order is already paid" }, 409);
      }

      const callbackUrl = String(body.callbackUrl || "").trim();
      if (!callbackUrl || !/^https?:\/\//i.test(callbackUrl)) {
        return jsonResponse({ ok: false, error: "Valid callbackUrl is required" }, 400);
      }

      const zarinResp = await fetch(`${apiBase}/request.json`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          merchant_id: merchantId,
          amount: amountRial,
          callback_url: callbackUrl,
          description: `خرید از tarhdxf - سفارش ${order.id}`,
          currency: "IRR",
          metadata: {
            order_id: order.id,
            ...(order.customer_phone ? { mobile: String(order.customer_phone) } : {}),
          },
        }),
      });

      const result = await zarinResp.json().catch(() => ({}));
      const code = Number(result?.data?.code);
      const authority = String(result?.data?.authority || "");

      if (code !== 100 || !authority) {
        console.error("ZarinPal request rejected", {
          httpStatus: zarinResp.status,
          code,
          errors: result?.errors || null,
          data: result?.data || null,
        });
        return jsonResponse(
          {
            ok: false,
            error: "ZarinPal request failed",
            details: result?.errors || result?.data || result,
          },
          502
        );
      }

      const updatedData = {
        ...orderData,
        paymentGateway: "zarinpal",
        zarinpalAuthority: authority,
      };
      const { error: requestSaveError } = await supabase
        .from("orders")
        .update({ data: updatedData, updated_at: new Date().toISOString() })
        .eq("id", order.id);
      if (requestSaveError) {
        console.error("ZarinPal authority could not be saved", {
          orderId: order.id,
          message: requestSaveError.message,
        });
        return jsonResponse({ ok: false, error: "درخواست پرداخت ساخته شد اما اطلاعات آن روی سفارش ذخیره نشد. دوباره تلاش کنید." }, 500);
      }

      return jsonResponse({
        ok: true,
        authority,
        paymentUrl: `${startPayBase}/${authority}`,
      });
    }

    if (action === "verify") {
      const authority = String(body.authority || orderData.zarinpalAuthority || "").trim();
      if (!authority) {
        return jsonResponse({ ok: false, error: "authority is required" }, 400);
      }
      if (!orderData.zarinpalAuthority || authority !== String(orderData.zarinpalAuthority)) {
        return jsonResponse({ ok: false, paid: false, error: "شناسه پرداخت با این سفارش مطابقت ندارد." }, 403);
      }

      if (order.status === "paid") {
        return jsonResponse({
          ok: true,
          paid: true,
          alreadyPaid: true,
          refId: orderData.zarinpalRefId || null,
          orderId: order.id,
        });
      }

      const verifyResp = await fetch(`${apiBase}/verify.json`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          merchant_id: merchantId,
          amount: amountRial,
          authority,
        }),
      });

      const result = await verifyResp.json().catch(() => ({}));
      const code = Number(result?.data?.code);
      const refId = result?.data?.ref_id ?? null;

      if (code !== 100 && code !== 101) {
        return jsonResponse(
          {
            ok: false,
            paid: false,
            code,
            error: "Payment verification failed",
            details: result?.errors || result?.data || result,
          },
          400
        );
      }

      const updatedData = {
        ...orderData,
        status: "paid",
        paymentGateway: "zarinpal",
        zarinpalAuthority: authority,
        zarinpalRefId: refId,
        zarinpalCardPan: result?.data?.card_pan || null,
        adminNote: `تایید خودکار با درگاه زرین‌پال (کد پیگیری: ${refId ?? "-"})`,
      };

      const { data: updatedOrder, error: updateError } = await supabase
        .from("orders")
        .update({
          status: "paid",
          tracking_code: refId ? String(refId) : undefined,
          data: updatedData,
          updated_at: new Date().toISOString(),
        })
        .eq("id", order.id)
        .select("id")
        .maybeSingle();

      if (updateError || !updatedOrder) {
        console.error("ZarinPal payment verified but order update failed", {
          orderId: order.id,
          message: updateError?.message || "Order row was not updated",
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

      return jsonResponse({
        ok: true,
        paid: true,
        refId,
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

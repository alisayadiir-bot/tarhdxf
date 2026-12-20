// Supabase Edge Function: bank-sms-webhook
// Deploy with: supabase functions deploy bank-sms-webhook --no-verify-jwt
// Receives POST JSON from Android SMS Forwarder:
// { "text": "<bank sms text>", "secret": "<SMS_WEBHOOK_SECRET>" }

// @ts-ignore: Deno runtime import
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

declare const Deno: {
  env: { get(key: string): string | undefined };
  serve(handler: (req: Request) => Promise<Response> | Response): void;
};

function normalizeDigits(input: string): string {
  const persian = "۰۱۲۳۴۵۶۷۸۹";
  const arabic = "٠١٢٣٤٥٦٧٨٩";
  return input
    .replace(/[۰-۹]/g, (d) => String(persian.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(arabic.indexOf(d)))
    .replace(/٬/g, ",")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک");
}

function parseBankSms(rawText: string) {
  const text = normalizeDigits(rawText).trim();
  const hasWithdrawal =
    /(برداشت|بدهکار|خرید از|خرید ناموفق|کسر از حساب|مانده کسر|انتقال از|ناموفق|لغو تراکنش)/i.test(
      text
    );
  const hasDeposit =
    /(واریز|بستانکار|انتقال به|دریافت وجه|افزایش موجودی|مبلغ\s*\+)/i.test(text) ||
    /\+\s*[\d,]{4,}/.test(text);
  const isDeposit = hasDeposit && !hasWithdrawal;

  const hasRial = /ریال|rial/i.test(text);
  const hasToman = /تومان|تومن|toman/i.test(text);
  const currencyDetected: "rial" | "toman" | "unknown" = hasToman
    ? "toman"
    : hasRial
      ? "rial"
      : "unknown";

  let rawAmount: number | null = null;
  for (const pat of [
    /(?:مبلغ|واریز|بستانکار|انتقال)\s*[:\-]?\s*\+?\s*([\d,]{4,15})/i,
    /\+\s*([\d,]{4,15})/,
    /([\d,]{4,15})\s*(?:ریال|تومان|تومن)/i,
  ]) {
    const m = text.match(pat);
    if (m && m[1]) {
      const n = Number(m[1].replace(/,/g, ""));
      if (!Number.isNaN(n) && n >= 1000) {
        rawAmount = n;
        break;
      }
    }
  }

  let amountToman: number | null = null;
  if (rawAmount !== null) {
    if (currencyDetected === "rial") amountToman = Math.round(rawAmount / 10);
    else if (currencyDetected === "toman") amountToman = rawAmount;
    else amountToman = rawAmount >= 500000 && rawAmount % 10 === 0 ? Math.round(rawAmount / 10) : rawAmount;
  }

  const trackingMatch = text.match(
    /(?:پیگیری|کد پیگیری|شماره پیگیری|ارجاع|شماره ارجاع)\s*[:\-]?\s*(\d{4,12})/i
  );
  const cardMatch =
    text.match(
      /(?:از کارت|شماره کارت|کارت)\s*[:\-]?\s*(?:[\d*]{4}[-\s]+){3}(\d{4})\b/i
    ) ||
    text.match(
      /(?:از کارت|شماره کارت|کارت)\s*[:\-]?\s*(?:[\d*]{4}[-\s*]+)+(\d{4})(?![\d\-*])/i
    ) ||
    text.match(
      /(?:از کارت|شماره کارت|کارت)\s*[:\-]?\s*(?:\*{2,}[-\s*]*)?(\d{4})(?![\d\-*])/i
    ) ||
    text.match(/\*{4}[-\s]*(\d{4})\b/);

  return {
    isDeposit,
    amountToman,
    rawAmount,
    currencyDetected,
    trackingCode: trackingMatch?.[1] ?? null,
    cardLast4: cardMatch?.[1] ?? null,
  };
}

const AMOUNT_TOLERANCE_TOMAN = 1000;

function doesAmountMatch(orderTotal: number, candidateAmounts: number[]): boolean {
  return candidateAmounts.some(
    (amt) => Math.abs(orderTotal - amt) <= AMOUNT_TOLERANCE_TOMAN
  );
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "content-type, authorization, x-sms-secret",
      },
    });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ ok: false, error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const body = await req.json();
    const smsText = String(body.text || body.message || body.sms || "");
    const secret = String(body.secret || req.headers.get("x-sms-secret") || "");

    const expectedSecret = Deno.env.get("SMS_WEBHOOK_SECRET")?.trim();
    if (!expectedSecret) {
      return new Response(
        JSON.stringify({ ok: false, error: "SMS_WEBHOOK_SECRET is not configured on server" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }
    if (secret !== expectedSecret) {
      return new Response(JSON.stringify({ ok: false, error: "Unauthorized webhook secret" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const parsed = parseBankSms(smsText);
    if (!parsed.isDeposit || (!parsed.amountToman && !parsed.trackingCode)) {
      await supabase.from("sms_logs").insert({
        id: `SMS-${Date.now()}`,
        raw_text: smsText,
        amount_toman: parsed.amountToman,
        tracking_code: parsed.trackingCode,
        card_last4: parsed.cardLast4,
        is_deposit: parsed.isDeposit,
        status: parsed.isDeposit ? "invalid" : "ignored_withdrawal",
        message: "پیامک واریز معتبر نبود.",
      });
      return new Response(JSON.stringify({ ok: true, unlocked: false, reason: "Not a valid deposit SMS" }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    const { data: pendingOrders } = await supabase
      .from("orders")
      .select("id, total, tracking_code, card_last4, data")
      .eq("status", "pending_verification");

    type PendingOrderRow = {
      id: string;
      total: number;
      tracking_code?: string;
      card_last4?: string;
      data: Record<string, unknown>;
    };
    const orders = (pendingOrders || []) as PendingOrderRow[];

    const candidateAmountSet = new Set<number>();
    if (parsed.amountToman !== null) candidateAmountSet.add(parsed.amountToman);
    if (parsed.currencyDetected === "unknown" && parsed.rawAmount !== null) {
      candidateAmountSet.add(parsed.rawAmount);
      candidateAmountSet.add(Math.round(parsed.rawAmount / 10));
    }
    const candidateAmounts = Array.from(candidateAmountSet);

    let matched: PendingOrderRow | undefined;

    if (parsed.trackingCode) {
      const trackingMatches = orders.filter(
        (o) => normalizeDigits(String(o.tracking_code || "").trim()) === parsed.trackingCode
      );
      if (trackingMatches.length > 0) {
        if (parsed.amountToman === null) {
          await supabase.from("sms_logs").insert({
            id: `SMS-${Date.now()}`,
            raw_text: smsText,
            amount_toman: null,
            tracking_code: parsed.trackingCode,
            card_last4: parsed.cardLast4,
            is_deposit: true,
            status: "ambiguous",
            message: "کد پیگیری مطابقت دارد اما مبلغ واریزی در پیامک موجود نیست؛ نیاز به تایید دستی مدیر.",
          });
          return new Response(
            JSON.stringify({
              ok: true,
              unlocked: false,
              ambiguous: true,
              reason: "Tracking code matched but deposit amount is missing",
            }),
            { headers: { "Content-Type": "application/json" } }
          );
        }

        const verifiedTracking = trackingMatches.filter((o) =>
          doesAmountMatch(o.total, candidateAmounts)
        );
        if (verifiedTracking.length === 1) {
          matched = verifiedTracking[0];
        } else if (verifiedTracking.length > 1) {
          const cardMatches = parsed.cardLast4
            ? verifiedTracking.filter(
                (o) => normalizeDigits(String(o.card_last4 || "").trim()) === parsed.cardLast4
              )
            : [];
          if (cardMatches.length === 1) {
            matched = cardMatches[0];
          } else {
            await supabase.from("sms_logs").insert({
              id: `SMS-${Date.now()}`,
              raw_text: smsText,
              amount_toman: parsed.amountToman,
              tracking_code: parsed.trackingCode,
              card_last4: parsed.cardLast4,
              is_deposit: true,
              status: "ambiguous",
              message: "چند سفارش در انتظار تایید با کد پیگیری و مبلغ مشابه یافت شد؛ نیاز به تایید دستی مدیر.",
            });
            return new Response(
              JSON.stringify({
                ok: true,
                unlocked: false,
                ambiguous: true,
                reason: "Multiple pending orders match tracking code and amount",
              }),
              { headers: { "Content-Type": "application/json" } }
            );
          }
        } else {
          await supabase.from("sms_logs").insert({
            id: `SMS-${Date.now()}`,
            raw_text: smsText,
            amount_toman: parsed.amountToman,
            tracking_code: parsed.trackingCode,
            card_last4: parsed.cardLast4,
            is_deposit: true,
            status: "unmatched",
            message: "کد پیگیری مطابقت دارد اما مبلغ واریزی با مبلغ سفارش همخوانی ندارد.",
          });
          return new Response(
            JSON.stringify({
              ok: true,
              unlocked: false,
              reason: "Tracking code matched but amount mismatch",
            }),
            { headers: { "Content-Type": "application/json" } }
          );
        }
      }
    }

    if (!matched && parsed.amountToman !== null) {
      const candidates = orders.filter((o) =>
        doesAmountMatch(o.total, candidateAmounts)
      );
      if (candidates.length === 1) {
        matched = candidates[0];
      } else if (candidates.length > 1) {
        const cardMatches = parsed.cardLast4
          ? candidates.filter(
              (o) => normalizeDigits(String(o.card_last4 || "").trim()) === parsed.cardLast4
            )
          : [];
        if (cardMatches.length === 1) {
          matched = cardMatches[0];
        } else {
          await supabase.from("sms_logs").insert({
            id: `SMS-${Date.now()}`,
            raw_text: smsText,
            amount_toman: parsed.amountToman,
            tracking_code: parsed.trackingCode,
            card_last4: parsed.cardLast4,
            is_deposit: true,
            status: "ambiguous",
            message: "چند سفارش در انتظار تایید با مبلغ مشابه وجود دارد؛ برای جلوگیری از آزادسازی اشتباه نیاز به بررسی دستی است.",
          });
          return new Response(
            JSON.stringify({
              ok: true,
              unlocked: false,
              ambiguous: true,
              reason: "Ambiguous amount match across multiple pending orders",
            }),
            { headers: { "Content-Type": "application/json" } }
          );
        }
      }
    }

    if (!matched) {
      const { error: logErr } = await supabase.from("sms_logs").insert({
        id: `SMS-${Date.now()}`,
        raw_text: smsText,
        amount_toman: parsed.amountToman,
        tracking_code: parsed.trackingCode,
        card_last4: parsed.cardLast4,
        is_deposit: true,
        status: "unmatched",
        message: "سفارش در انتظار تایید منطبق پیدا نشد.",
      });
      return new Response(
        JSON.stringify({
          ok: true,
          unlocked: false,
          reason: "No matching pending order",
          ...(logErr ? { logError: logErr.message } : {}),
        }),
        { headers: { "Content-Type": "application/json" } }
      );
    }

    const updatedData = {
      ...matched.data,
      status: "paid",
      adminNote: `تایید خودکار با پیامک بانکی (${parsed.amountToman ?? matched.total} تومان)`,
    };

    await supabase
      .from("orders")
      .update({ status: "paid", data: updatedData, updated_at: new Date().toISOString() })
      .eq("id", matched.id);

    await supabase.from("sms_logs").insert({
      id: `SMS-${Date.now()}`,
      raw_text: smsText,
      amount_toman: parsed.amountToman,
      tracking_code: parsed.trackingCode,
      card_last4: parsed.cardLast4,
      is_deposit: true,
      matched_order_id: matched.id,
      status: "matched_unlocked",
      message: `سفارش ${matched.id} به صورت خودکار آزاد شد.`,
    });

    return new Response(
      JSON.stringify({ ok: true, unlocked: true, orderId: matched.id }),
      { headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: err instanceof Error ? err.message : "Unknown error" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});

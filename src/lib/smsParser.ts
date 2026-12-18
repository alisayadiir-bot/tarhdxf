import type { StoreOrder } from "@/types";

export interface ParsedBankSms {
  rawText: string;
  normalizedText: string;
  bankName: string;
  isDeposit: boolean;
  amountToman: number | null;
  rawAmount: number | null;
  currencyDetected: "rial" | "toman" | "unknown";
  trackingCode: string | null;
  cardLast4: string | null;
}

export interface SmsMatchResult {
  matched: boolean;
  order: StoreOrder | null;
  reason: string;
  parsed: ParsedBankSms;
}

export function normalizeDigits(input: string): string {
  const persian = "۰۱۲۳۴۵۶۷۸۹";
  const arabic = "٠١٢٣٤٥٦٧٨٩";
  return input
    .replace(/[۰-۹]/g, (d) => String(persian.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(arabic.indexOf(d)))
    .replace(/٬/g, ",")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک");
}

function detectBankName(text: string): string {
  const banks: [RegExp, string][] = [
    [/پاسارگاد|pasargad/i, "بانک پاسارگاد"],
    [/ملت|mellat/i, "بانک ملت"],
    [/ملی|melli|bmi/i, "بانک ملی"],
    [/صادرات|saderat/i, "بانک صادرات"],
    [/سپه|sepah/i, "بانک سپه"],
    [/تجارت|tejarat/i, "بانک تجارت"],
    [/کشاورزی|keshavarzi/i, "بانک کشاورزی"],
    [/سامان|saman/i, "بانک سامان"],
    [/بلوبانک|بلو|blu/i, "بلوبانک"],
    [/پارسیان|parsian/i, "بانک پارسیان"],
    [/شهر|shahr/i, "بانک شهر"],
    [/آینده|ayandeh/i, "بانک آینده"],
    [/رسالت|resalat/i, "بانک رسالت"],
  ];
  for (const [regex, name] of banks) {
    if (regex.test(text)) return name;
  }
  return "بانک نامشخص";
}

export function parseBankSms(rawText: string): ParsedBankSms {
  const normalizedText = normalizeDigits(rawText).trim();
  const bankName = detectBankName(normalizedText);

  // Deposit vs Withdrawal detection
  const hasWithdrawal =
    /(برداشت|بدهکار|خرید از|خرید ناموفق|کسر از حساب|مانده کسر|انتقال از|ناموفق|لغو تراکنش)/i.test(
      normalizedText
    );
  const hasDeposit =
    /(واریز|بستانکار|انتقال به|دریافت وجه|افزایش موجودی|مبلغ\s*\+)/i.test(
      normalizedText
    ) || /\+\s*[\d,]{4,}/.test(normalizedText);

  const isDeposit = hasDeposit && !hasWithdrawal;

  // Currency detection
  const hasRial = /ریال|rial/i.test(normalizedText);
  const hasToman = /تومان|تومن|toman/i.test(normalizedText);
  const currencyDetected: "rial" | "toman" | "unknown" = hasToman
    ? "toman"
    : hasRial
      ? "rial"
      : "unknown";

  // Extract amount: look near مبلغ / واریز / بستانکار / + / ریال / تومان
  let rawAmount: number | null = null;
  const amountPatterns = [
    /(?:مبلغ|واریز|بستانکار|انتقال)\s*[:\-]?\s*\+?\s*([\d,]{4,15})/i,
    /\+\s*([\d,]{4,15})/,
    /([\d,]{4,15})\s*(?:ریال|تومان|تومن)/i,
  ];

  for (const pat of amountPatterns) {
    const m = normalizedText.match(pat);
    if (m && m[1]) {
      const num = Number(m[1].replace(/,/g, ""));
      if (!Number.isNaN(num) && num >= 1000) {
        rawAmount = num;
        break;
      }
    }
  }

  let amountToman: number | null = null;
  if (rawAmount !== null) {
    if (currencyDetected === "rial") {
      amountToman = Math.round(rawAmount / 10);
    } else if (currencyDetected === "toman") {
      amountToman = rawAmount;
    } else {
      // Heuristic: Iranian bank SMS almost always uses Rial if >= 1,000,000 or ends in 0
      amountToman = rawAmount >= 500000 && rawAmount % 10 === 0 ? Math.round(rawAmount / 10) : rawAmount;
    }
  }

  // Tracking code
  let trackingCode: string | null = null;
  const trackingMatch = normalizedText.match(
    /(?:پیگیری|کد پیگیری|شماره پیگیری|ارجاع|شماره ارجاع)\s*[:\-]?\s*(\d{4,12})/i
  );
  if (trackingMatch && trackingMatch[1]) {
    trackingCode = trackingMatch[1];
  }

  // Card last 4 digits
  let cardLast4: string | null = null;
  const cardMatch =
    normalizedText.match(/(?:از کارت|شماره کارت|کارت)\s*[:\-]?\s*(?:\*{2,}|\d{4}[-\s*]+)?(\d{4})/i) ||
    normalizedText.match(/\*{4}(\d{4})/);
  if (cardMatch && cardMatch[1]) {
    cardLast4 = cardMatch[1];
  }

  return {
    rawText,
    normalizedText,
    bankName,
    isDeposit,
    amountToman,
    rawAmount,
    currencyDetected,
    trackingCode,
    cardLast4,
  };
}

export function matchSmsToOrder(
  rawText: string,
  orders: StoreOrder[]
): SmsMatchResult {
  const parsed = parseBankSms(rawText);

  if (!parsed.rawText.trim()) {
    return {
      matched: false,
      order: null,
      reason: "متن پیامک خالی است.",
      parsed,
    };
  }

  if (!parsed.isDeposit) {
    return {
      matched: false,
      order: null,
      reason: "این پیامک مربوط به برداشت/خرید است و واریز وجه محسوب نمی‌شود.",
      parsed,
    };
  }

  if (parsed.amountToman === null && !parsed.trackingCode) {
    return {
      matched: false,
      order: null,
      reason: "مبلغ واریزی یا کد پیگیری معتبری در پیامک شناسایی نشد.",
      parsed,
    };
  }

  const pendingOrders = orders.filter((o) => o.status === "pending_verification");
  if (pendingOrders.length === 0) {
    return {
      matched: false,
      order: null,
      reason: "هیچ سفارش در انتظار تاییدی (pending_verification) وجود ندارد.",
      parsed,
    };
  }

  // 1. Tracking code exact match
  if (parsed.trackingCode) {
    const byTracking = pendingOrders.find(
      (o) => o.trackingCode.trim() === parsed.trackingCode
    );
    if (byTracking) {
      return {
        matched: true,
        order: byTracking,
        reason: `تطابق دقیق با کد پیگیری ${parsed.trackingCode} برای سفارش ${byTracking.id}`,
        parsed,
      };
    }
  }

  // 2. Amount match (check both amountToman and rawAmount / rawAmount/10 if currency was unknown)
  const candidateAmounts = new Set<number>();
  if (parsed.amountToman !== null) candidateAmounts.add(parsed.amountToman);
  if (parsed.currencyDetected === "unknown" && parsed.rawAmount !== null) {
    candidateAmounts.add(parsed.rawAmount);
    candidateAmounts.add(Math.round(parsed.rawAmount / 10));
  }

  const amountMatches = pendingOrders.filter((o) =>
    candidateAmounts.has(o.total)
  );

  if (amountMatches.length > 0) {
    // Prefer matching cardLast4 if available
    const cardMatch = parsed.cardLast4
      ? amountMatches.find((o) => o.cardLast4.trim() === parsed.cardLast4)
      : undefined;
    const chosen = cardMatch ?? amountMatches[0];
    return {
      matched: true,
      order: chosen,
      reason: cardMatch
        ? `تطابق مبلغ (${chosen.total.toLocaleString("fa-IR")} تومان) و ۴ رقم کارت (${parsed.cardLast4}) با سفارش ${chosen.id}`
        : `تطابق دقیق مبلغ (${chosen.total.toLocaleString("fa-IR")} تومان) با سفارش ${chosen.id}`,
      parsed,
    };
  }

  return {
    matched: false,
    order: null,
    reason: `سفارش در انتظار تاییدی با مبلغ ${parsed.amountToman?.toLocaleString("fa-IR") ?? "نامشخص"} تومان پیدا نشد.`,
    parsed,
  };
}

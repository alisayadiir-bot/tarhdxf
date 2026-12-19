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
  ambiguous?: boolean;
  order: StoreOrder | null;
  reason: string;
  parsed: ParsedBankSms;
}

const AMOUNT_TOLERANCE_TOMAN = 1000;

function buildCandidateAmounts(parsed: ParsedBankSms): number[] {
  const amounts = new Set<number>();
  if (parsed.amountToman !== null) amounts.add(parsed.amountToman);
  if (parsed.currencyDetected === "unknown" && parsed.rawAmount !== null) {
    amounts.add(parsed.rawAmount);
    amounts.add(Math.round(parsed.rawAmount / 10));
  }
  return Array.from(amounts);
}

function doesAmountMatch(orderTotal: number, candidateAmounts: number[]): boolean {
  return candidateAmounts.some(
    (amt) => Math.abs(orderTotal - amt) <= AMOUNT_TOLERANCE_TOMAN
  );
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

  // Card last 4 digits (handle full/masked 16-digit cards, ****1234, or bare 4 digits)
  let cardLast4: string | null = null;
  const cardMatch =
    normalizedText.match(
      /(?:از کارت|شماره کارت|کارت)\s*[:\-]?\s*(?:[\d*]{4}[-\s]+){3}(\d{4})\b/i
    ) ||
    normalizedText.match(
      /(?:از کارت|شماره کارت|کارت)\s*[:\-]?\s*(?:[\d*]{4}[-\s*]+)+(\d{4})(?![\d\-*])/i
    ) ||
    normalizedText.match(
      /(?:از کارت|شماره کارت|کارت)\s*[:\-]?\s*(?:\*{2,}[-\s*]*)?(\d{4})(?![\d\-*])/i
    ) ||
    normalizedText.match(/\*{4}[-\s]*(\d{4})\b/);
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

  const candidateAmounts = buildCandidateAmounts(parsed);

  // 1. Tracking code exact match — MUST also verify amountToman matches within tolerance
  if (parsed.trackingCode) {
    const trackingMatches = pendingOrders.filter(
      (o) => normalizeDigits(o.trackingCode.trim()) === parsed.trackingCode
    );
    if (trackingMatches.length > 0) {
      if (parsed.amountToman === null) {
        return {
          matched: false,
          ambiguous: true,
          order: null,
          reason: `کد پیگیری ${parsed.trackingCode} در سفارش ${trackingMatches.map((o) => o.id).join("، ")} یافت شد، اما مبلغ واریزی در پیامک مشخص نیست. برای جلوگیری از آزادسازی اشتباه، تایید دستی مدیر لازم است.`,
          parsed,
        };
      }

      const verifiedTracking = trackingMatches.filter((o) =>
        doesAmountMatch(o.total, candidateAmounts)
      );

      if (verifiedTracking.length === 1) {
        const matchedOrder = verifiedTracking[0];
        return {
          matched: true,
          order: matchedOrder,
          reason: `تطابق دقیق کد پیگیری ${parsed.trackingCode} و مبلغ (${matchedOrder.total.toLocaleString("fa-IR")} تومان) برای سفارش ${matchedOrder.id}`,
          parsed,
        };
      }

      if (verifiedTracking.length > 1) {
        const cardFiltered = parsed.cardLast4
          ? verifiedTracking.filter(
              (o) => normalizeDigits(o.cardLast4.trim()) === parsed.cardLast4
            )
          : [];
        if (cardFiltered.length === 1) {
          const matchedOrder = cardFiltered[0];
          return {
            matched: true,
            order: matchedOrder,
            reason: `تطابق کد پیگیری، مبلغ و ۴ رقم کارت (${parsed.cardLast4}) برای سفارش ${matchedOrder.id}`,
            parsed,
          };
        }
        return {
          matched: false,
          ambiguous: true,
          order: null,
          reason: `چند سفارش در انتظار تایید با کد پیگیری ${parsed.trackingCode} و مبلغ مشابه پیدا شد. نیاز به بررسی دستی مدیر است.`,
          parsed,
        };
      }

      return {
        matched: false,
        order: null,
        reason: `کد پیگیری ${parsed.trackingCode} پیدا شد اما مبلغ واریزی (${parsed.amountToman.toLocaleString("fa-IR")} تومان) با مبلغ سفارش مطابقت ندارد.`,
        parsed,
      };
    }
  }

  // 2. Amount match (within tolerance) — NEVER silently fall back to amountMatches[0] when ambiguous
  const amountMatches =
    candidateAmounts.length > 0
      ? pendingOrders.filter((o) => doesAmountMatch(o.total, candidateAmounts))
      : [];

  if (amountMatches.length === 1) {
    const chosen = amountMatches[0];
    const hasCardMatch =
      Boolean(parsed.cardLast4) &&
      normalizeDigits(chosen.cardLast4.trim()) === parsed.cardLast4;
    return {
      matched: true,
      order: chosen,
      reason: hasCardMatch
        ? `تطابق مبلغ (${chosen.total.toLocaleString("fa-IR")} تومان) و ۴ رقم کارت (${parsed.cardLast4}) با سفارش ${chosen.id}`
        : `تطابق یکتای مبلغ (${chosen.total.toLocaleString("fa-IR")} تومان) با سفارش ${chosen.id}`,
      parsed,
    };
  }

  if (amountMatches.length > 1) {
    const cardMatches = parsed.cardLast4
      ? amountMatches.filter(
          (o) => normalizeDigits(o.cardLast4.trim()) === parsed.cardLast4
        )
      : [];
    if (cardMatches.length === 1) {
      const chosen = cardMatches[0];
      return {
        matched: true,
        order: chosen,
        reason: `تطابق مبلغ (${chosen.total.toLocaleString("fa-IR")} تومان) و ۴ رقم کارت (${parsed.cardLast4}) با سفارش ${chosen.id}`,
        parsed,
      };
    }
    return {
      matched: false,
      ambiguous: true,
      order: null,
      reason: `چند سفارش در انتظار تایید (${amountMatches.length.toLocaleString("fa-IR")} سفارش) با مبلغ حدود ${parsed.amountToman?.toLocaleString("fa-IR") ?? "نامشخص"} تومان وجود دارد و بدون تطابق یکتای ۴ رقم کارت یا کد پیگیری قابل آزادسازی خودکار نیست.`,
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

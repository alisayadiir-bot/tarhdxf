import test from "node:test";
import assert from "node:assert/strict";
import { matchSmsToOrder, normalizeDigits, parseBankSms } from "./smsParser.ts";
import type { StoreOrder } from "../types/index.ts";

const sampleOrders: StoreOrder[] = [
  {
    id: "ORD-8894",
    customerName: "صنایع فلزی پارسه",
    customerPhone: "09128887766",
    items: [],
    total: 210000,
    paymentMethod: "card_to_card",
    trackingCode: "592041",
    cardLast4: "6319",
    createdAt: "1405/09/28",
    status: "pending_verification",
  },
  {
    id: "ORD-8895",
    customerName: "کارگاه برش نوین",
    customerPhone: "09121112233",
    items: [],
    total: 210000,
    paymentMethod: "card_to_card",
    trackingCode: "771122",
    cardLast4: "9988",
    createdAt: "1405/09/28",
    status: "pending_verification",
  },
  {
    id: "ORD-8821",
    customerName: "کارگاه آرمان",
    customerPhone: "09123456789",
    items: [],
    total: 165000,
    paymentMethod: "card_to_card",
    trackingCode: "884129",
    cardLast4: "4421",
    createdAt: "1405/09/27",
    status: "paid",
  },
];

test("normalizeDigits converts Persian and Arabic numerals", () => {
  assert.equal(normalizeDigits("مبلغ: ۲٬۱۰۰٬۰۰۰ ریال"), "مبلغ: 2,100,000 ریال");
  assert.equal(normalizeDigits("١٦٥٠٠٠"), "165000");
});

test("parseBankSms parses Pasargad Rial deposit with Persian digits", () => {
  const parsed = parseBankSms(
    "بانک پاسارگاد\nواریز به حساب ۵۰۲۲****۵۰۱۲\nمبلغ: ۲٬۱۰۰٬۰۰۰ ریال\nشماره پیگیری: ۵۹۲۰۴۱"
  );
  assert.equal(parsed.bankName, "بانک پاسارگاد");
  assert.equal(parsed.isDeposit, true);
  assert.equal(parsed.amountToman, 210000);
  assert.equal(parsed.trackingCode, "592041");
});

test("parseBankSms rejects withdrawal SMS", () => {
  const res = matchSmsToOrder(
    "بانک ملی\nبرداشت: 2,100,000 ریال\nبابت خرید اینترنتی",
    sampleOrders
  );
  assert.equal(res.matched, false);
  assert.equal(res.parsed.isDeposit, false);
});

test("matchSmsToOrder matches by tracking code and amount", () => {
  const res = matchSmsToOrder(
    "بانک پاسارگاد\nواریز مبلغ 2,100,000 ریال\nپیگیری: 592041",
    sampleOrders
  );
  assert.equal(res.matched, true);
  assert.equal(res.order?.id, "ORD-8894");
});

test("matchSmsToOrder breaks amount tie using cardLast4", () => {
  const res = matchSmsToOrder(
    "بانک ملت\nواریز مبلغ 210,000 تومان از کارت ****9988",
    sampleOrders
  );
  assert.equal(res.matched, true);
  assert.equal(res.order?.id, "ORD-8895");
});

test("matchSmsToOrder ignores already paid orders and handles empty input", () => {
  const emptyRes = matchSmsToOrder("   ", sampleOrders);
  assert.equal(emptyRes.matched, false);

  const paidRes = matchSmsToOrder(
    "بانک صادرات\nواریز مبلغ 1,650,000 ریال\nپیگیری: 884129",
    sampleOrders
  );
  assert.equal(paidRes.matched, false);
});

test("parseBankSms rejects balance inquiry and failed purchase SMS", () => {
  const balanceRes = matchSmsToOrder(
    "بانک ملی\nموجودی حساب شما ۲,۱۰۰,۰۰۰ ریال است",
    sampleOrders
  );
  assert.equal(balanceRes.parsed.isDeposit, false);
  assert.equal(balanceRes.matched, false);

  const failedRes = matchSmsToOrder(
    "خرید ناموفق مبلغ ۲۱۰,۰۰۰ تومان",
    sampleOrders
  );
  assert.equal(failedRes.parsed.isDeposit, false);
  assert.equal(failedRes.matched, false);
});

test("matchSmsToOrder does not confuse explicit Rial deposit with 10x Toman order", () => {
  const highOrder: StoreOrder[] = [
    {
      ...sampleOrders[0],
      id: "ORD-HIGH",
      total: 2100000,
      trackingCode: "111111",
    },
  ];
  const res = matchSmsToOrder(
    "بانک پاسارگاد\nواریز مبلغ 2,100,000 ریال",
    highOrder
  );
  assert.equal(res.matched, false);
});

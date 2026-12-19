"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Calculator,
  RotateCcw,
  Scale,
  Scissors,
  Coins,
  Info,
  RefreshCw,
  ExternalLink,
} from "lucide-react";

interface MarketPriceItem {
  pricePerKg: number;
  range?: string;
  note?: string;
}

interface MarketPricesPayload {
  updatedAt: string;
  updatedLabel: string;
  source: string;
  sourceUrl?: string;
  isLiveApi?: boolean;
  materials: Record<string, MarketPriceItem>;
}

const FALLBACK_MARKET_PRICES: MarketPricesPayload = {
  updatedAt: "2026-12-20T00:52:00+03:30",
  updatedLabel: "۲۹ آذر ۱۴۰۵",
  source: "میانگین بازار آهن ایران (آهن‌آنلاین / امروزآهن) — نرخ مرجع",
  sourceUrl:
    "https://ahanonline.com/product-category/%D9%88%D8%B1%D9%82/%D9%88%D8%B1%D9%82-%D8%B3%DB%8C%D8%A7%D9%87/",
  isLiveApi: false,
  materials: {
    st37: { pricePerKg: 179000, range: "۱۶۵,۰۰۰ تا ۱۹۳,۰۰۰" },
    steel304: { pricePerKg: 1250000, range: "۱,۱۵۰,۰۰۰ تا ۱,۳۵۰,۰۰۰" },
    aluminum: { pricePerKg: 620000, range: "تقریبی بازار" },
    brass: { pricePerKg: 1450000, range: "تقریبی بازار" },
    mdf: { pricePerKg: 85000, range: "تقریبی بازار" },
    plexi: { pricePerKg: 420000, range: "تقریبی بازار" },
  },
};

interface MaterialOption {
  id: string;
  label: string;
  density: number; // g/cm³
  badge: string;
}

const MATERIALS: MaterialOption[] = [
  { id: "st37", label: "آهن سیاه ST37", density: 7.85, badge: "فولاد" },
  { id: "steel304", label: "استیل 304", density: 7.93, badge: "ضدزنگ" },
  { id: "aluminum", label: "آلومینیوم", density: 2.7, badge: "سبک" },
  { id: "brass", label: "برنج", density: 8.5, badge: "تزئینی" },
  { id: "mdf", label: "MDF", density: 0.75, badge: "چوبی" },
  { id: "plexi", label: "پلکسی", density: 1.19, badge: "اکریلیک" },
];

function formatFaNumber(value: number, maxFraction = 2) {
  if (!Number.isFinite(value)) return "۰";
  return value.toLocaleString("fa-IR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxFraction,
  });
}

function formatFaToman(value: number) {
  if (!Number.isFinite(value) || value <= 0) return "۰ تومان";
  return `${Math.round(value).toLocaleString("fa-IR")} تومان`;
}

export default function LaserCalculatorClient() {
  const [materialId, setMaterialId] = useState("st37");
  const [widthMm, setWidthMm] = useState("1000");
  const [heightMm, setHeightMm] = useState("2000");
  const [thicknessMm, setThicknessMm] = useState("2");
  const [quantity, setQuantity] = useState("1");
  const [wastePercent, setWastePercent] = useState("10");
  const [cutLengthMeters, setCutLengthMeters] = useState("12");
  const [ratePerMeter, setRatePerMeter] = useState("18000");
  const [marketPrices, setMarketPrices] = useState<MarketPricesPayload>(FALLBACK_MARKET_PRICES);
  const [loadingPrices, setLoadingPrices] = useState(false);
  const [materialPricePerKg, setMaterialPricePerKg] = useState(
    String(FALLBACK_MARKET_PRICES.materials.st37.pricePerKg)
  );
  const [userEditedPrice, setUserEditedPrice] = useState(false);

  const loadMarketPrices = async () => {
    setLoadingPrices(true);
    try {
      const res = await fetch(`/market-prices.json?t=${Date.now()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as MarketPricesPayload;
        if (data?.materials) {
          setMarketPrices(data);
          const rate = data.materials[materialId]?.pricePerKg;
          if (!userEditedPrice && rate) {
            setMaterialPricePerKg(String(rate));
          }
        }
      }
    } catch {
      // keep fallback prices
    } finally {
      setLoadingPrices(false);
    }
  };

  useEffect(() => {
    void loadMarketPrices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectMaterial = (id: string) => {
    setMaterialId(id);
    setUserEditedPrice(false);
    const rate = marketPrices.materials[id]?.pricePerKg;
    if (rate) {
      setMaterialPricePerKg(String(rate));
    }
  };

  const activeMarketItem = marketPrices.materials[materialId];

  const material = useMemo(
    () => MATERIALS.find((m) => m.id === materialId) ?? MATERIALS[0],
    [materialId]
  );

  const results = useMemo(() => {
    const w = Math.max(0, Number(widthMm) || 0);
    const h = Math.max(0, Number(heightMm) || 0);
    const t = Math.max(0, Number(thicknessMm) || 0);
    const qty = Math.max(0, Math.floor(Number(quantity) || 0));
    const waste = Math.min(100, Math.max(0, Number(wastePercent) || 0));
    const cutLen = Math.max(0, Number(cutLengthMeters) || 0);
    const cutRate = Math.max(0, Number(ratePerMeter) || 0);
    const kgPrice = Math.max(0, Number(materialPricePerKg) || 0);

    // area (m²) = (w * h) / 1,000,000
    // weight (kg) = area (m²) * thickness (mm) * density (g/cm³)
    const singleAreaM2 = (w * h) / 1_000_000;
    const singleWeightKg = singleAreaM2 * t * material.density;
    const rawTotalWeightKg = singleWeightKg * qty;
    const totalWeightWithWasteKg = rawTotalWeightKg * (1 + waste / 100);

    const estimatedCutCost = cutLen * cutRate * qty;
    const estimatedMaterialCost = totalWeightWithWasteKg * kgPrice;
    const totalEstimatedCost = estimatedCutCost + estimatedMaterialCost;

    return {
      qty,
      singleAreaM2,
      singleWeightKg,
      rawTotalWeightKg,
      totalWeightWithWasteKg,
      estimatedCutCost,
      estimatedMaterialCost,
      totalEstimatedCost,
      waste,
      hasMaterialRate: kgPrice > 0,
    };
  }, [
    widthMm,
    heightMm,
    thicknessMm,
    quantity,
    wastePercent,
    cutLengthMeters,
    ratePerMeter,
    materialPricePerKg,
    material.density,
  ]);

  const handleReset = () => {
    setMaterialId("st37");
    setWidthMm("1000");
    setHeightMm("2000");
    setThicknessMm("2");
    setQuantity("1");
    setWastePercent("10");
    setCutLengthMeters("12");
    setRatePerMeter("18000");
    setUserEditedPrice(false);
    setMaterialPricePerKg(String(marketPrices.materials.st37?.pricePerKg || 179000));
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Inputs */}
      <div className="lg:col-span-7 rounded-2xl border border-[#e0e0e2] bg-white p-5 sm:p-6 shadow-sm space-y-6">
        <div className="flex items-center justify-between border-b border-[#f0f0f1] pb-4">
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-[#ef394e]" />
            <h2 className="text-base font-black text-[#0c0c0c]">
              مشخصات ورق و برش
            </h2>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-lg border border-[#e0e0e2] bg-[#f5f5f7] px-3 py-1.5 text-[11px] font-bold text-[#424750] hover:text-[#ef394e] transition cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            بازنشانی
          </button>
        </div>

        {/* Material Selector */}
        <div className="space-y-2.5">
          <label className="block text-xs font-bold text-[#0c0c0c]">
            ۱. انتخاب جنس متریال (دانسیته استاندارد g/cm³)
          </label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {MATERIALS.map((mat) => {
              const active = mat.id === materialId;
              return (
                <button
                  key={mat.id}
                  type="button"
                  onClick={() => handleSelectMaterial(mat.id)}
                  className={`rounded-xl border p-3 text-right transition cursor-pointer ${
                    active
                      ? "border-[#ef394e] bg-[#ef394e]/5 text-[#0c0c0c] ring-2 ring-[#ef394e]/20"
                      : "border-[#e0e0e2] bg-[#f9f9fa] text-[#424750] hover:border-[#ef394e]/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-extrabold">{mat.label}</span>
                    <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#62666d] border border-[#e0e0e2]">
                      {mat.badge}
                    </span>
                  </div>
                  <p className="mt-1 font-[family-name:var(--font-mono)] text-[11px] text-[#62666d]">
                    {mat.density.toFixed(2)} g/cm³
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dimensions & Quantity */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <label className="space-y-1.5">
            <span className="block text-xs font-bold text-[#424750]">عرض (mm)</span>
            <input
              type="number"
              min="0"
              dir="ltr"
              value={widthMm}
              onChange={(e) => setWidthMm(e.target.value)}
              className="w-full rounded-xl border border-[#e0e0e2] bg-[#f9f9fa] px-3 py-2.5 text-sm font-[family-name:var(--font-mono)] text-[#0c0c0c] focus:border-[#ef394e] focus:bg-white focus:outline-none"
            />
          </label>
          <label className="space-y-1.5">
            <span className="block text-xs font-bold text-[#424750]">طول (mm)</span>
            <input
              type="number"
              min="0"
              dir="ltr"
              value={heightMm}
              onChange={(e) => setHeightMm(e.target.value)}
              className="w-full rounded-xl border border-[#e0e0e2] bg-[#f9f9fa] px-3 py-2.5 text-sm font-[family-name:var(--font-mono)] text-[#0c0c0c] focus:border-[#ef394e] focus:bg-white focus:outline-none"
            />
          </label>
          <label className="space-y-1.5">
            <span className="block text-xs font-bold text-[#424750]">ضخامت (mm)</span>
            <input
              type="number"
              min="0"
              step="0.1"
              dir="ltr"
              value={thicknessMm}
              onChange={(e) => setThicknessMm(e.target.value)}
              className="w-full rounded-xl border border-[#e0e0e2] bg-[#f9f9fa] px-3 py-2.5 text-sm font-[family-name:var(--font-mono)] text-[#0c0c0c] focus:border-[#ef394e] focus:bg-white focus:outline-none"
            />
          </label>
          <label className="space-y-1.5">
            <span className="block text-xs font-bold text-[#424750]">تعداد ورق</span>
            <input
              type="number"
              min="1"
              step="1"
              dir="ltr"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full rounded-xl border border-[#e0e0e2] bg-[#f9f9fa] px-3 py-2.5 text-sm font-[family-name:var(--font-mono)] text-[#0c0c0c] focus:border-[#ef394e] focus:bg-white focus:outline-none"
            />
          </label>
        </div>

        {/* Cutting & Waste */}
        <div className="border-t border-[#f0f0f1] pt-5 space-y-3">
          <p className="text-xs font-bold text-[#0c0c0c]">
            ۲. پارامترهای برآورد هزینه برش و پرت (قابل ویرایش)
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1.5">
              <span className="block text-xs font-bold text-[#424750]">
                متراژ برش هر ورق (متر) — اختیاری
              </span>
              <input
                type="number"
                min="0"
                step="0.5"
                dir="ltr"
                value={cutLengthMeters}
                onChange={(e) => setCutLengthMeters(e.target.value)}
                className="w-full rounded-xl border border-[#e0e0e2] bg-[#f9f9fa] px-3 py-2.5 text-sm font-[family-name:var(--font-mono)] text-[#0c0c0c] focus:border-[#ef394e] focus:bg-white focus:outline-none"
              />
            </label>
            <label className="space-y-1.5">
              <span className="block text-xs font-bold text-[#424750]">
                تعرفه هر متر برش (تومان)
              </span>
              <input
                type="number"
                min="0"
                step="1000"
                dir="ltr"
                value={ratePerMeter}
                onChange={(e) => setRatePerMeter(e.target.value)}
                className="w-full rounded-xl border border-[#e0e0e2] bg-[#f9f9fa] px-3 py-2.5 text-sm font-[family-name:var(--font-mono)] text-[#0c0c0c] focus:border-[#ef394e] focus:bg-white focus:outline-none"
              />
            </label>
            <label className="space-y-1.5">
              <span className="block text-xs font-bold text-[#424750]">
                درصد پرت ورق (%)
              </span>
              <input
                type="number"
                min="0"
                max="100"
                step="1"
                dir="ltr"
                value={wastePercent}
                onChange={(e) => setWastePercent(e.target.value)}
                className="w-full rounded-xl border border-[#e0e0e2] bg-[#f9f9fa] px-3 py-2.5 text-sm font-[family-name:var(--font-mono)] text-[#0c0c0c] focus:border-[#ef394e] focus:bg-white focus:outline-none"
              />
            </label>
            <label className="space-y-1.5">
              <span className="block text-xs font-bold text-[#424750]">
                قیمت هر کیلو ورق (تومان) — نرخ مرجع بازار
              </span>
              <input
                type="number"
                min="0"
                step="1000"
                dir="ltr"
                value={materialPricePerKg}
                onChange={(e) => {
                  setUserEditedPrice(true);
                  setMaterialPricePerKg(e.target.value);
                }}
                placeholder="مثلاً 179000"
                className="w-full rounded-xl border border-[#e0e0e2] bg-[#f9f9fa] px-3 py-2.5 text-sm font-[family-name:var(--font-mono)] text-[#0c0c0c] placeholder:text-[#9ca3af] focus:border-[#ef394e] focus:bg-white focus:outline-none"
              />
              {activeMarketItem?.range && (
                <span className="block text-[10px] text-[#62666d]">
                  بازه مرجع بازار: {activeMarketItem.range} تومان/کیلو
                </span>
              )}
            </label>
          </div>
        </div>
      </div>

      {/* Live Output */}
      <div className="lg:col-span-5 space-y-4">
        <div className="rounded-2xl border border-[#e0e0e2] bg-white p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-[#f0f0f1] pb-3">
            <h2 className="text-base font-black text-[#0c0c0c]">
              نتیجه محاسبه زنده
            </h2>
            <span className="rounded-full bg-[#ef394e]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#ef394e]">
              {material.label}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <div className="rounded-xl bg-[#f5f5f7] p-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Scale className="h-5 w-5 text-[#424750]" />
                <div>
                  <p className="text-[11px] text-[#62666d]">وزن یک ورق</p>
                  <p className="text-lg font-black text-[#0c0c0c]">
                    {formatFaNumber(results.singleWeightKg)} کیلوگرم
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-[#62666d]">
                {formatFaNumber(results.singleAreaM2, 3)} m²
              </span>
            </div>

            <div className="rounded-xl bg-[#f5f5f7] p-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] text-[#62666d]">
                  وزن کل بدون پرت ({formatFaNumber(results.qty, 0)} ورق)
                </p>
                <p className="text-lg font-black text-[#0c0c0c]">
                  {formatFaNumber(results.rawTotalWeightKg)} کیلوگرم
                </p>
              </div>
              <div className="text-left">
                <p className="text-[10px] text-[#81858b]">
                  با {formatFaNumber(results.waste, 0)}٪ پرت
                </p>
                <p className="text-sm font-extrabold text-[#ef394e]">
                  {formatFaNumber(results.totalWeightWithWasteKg)} kg
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Scissors className="h-5 w-5 text-sky-600" />
                <div>
                  <p className="text-[11px] text-sky-800">برآورد هزینه برش</p>
                  <p className="text-base font-black text-sky-950">
                    {formatFaToman(results.estimatedCutCost)}
                  </p>
                </div>
              </div>
            </div>

            {results.hasMaterialRate && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Coins className="h-5 w-5 text-amber-600" />
                  <div>
                    <p className="text-[11px] text-amber-800">
                      برآورد هزینه ورق (با احتساب پرت)
                    </p>
                    <p className="text-base font-black text-amber-950">
                      {formatFaToman(results.estimatedMaterialCost)}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-gradient-to-l from-[#1e2235] to-[#282c42] p-5 text-white">
            <p className="text-[11px] text-gray-300">
              {results.hasMaterialRate
                ? "جمع کل برآوردی (ورق + برش)"
                : "جمع کل برآوردی (هزینه برش)"}
            </p>
            <p className="mt-1 text-2xl font-black">
              {formatFaToman(results.totalEstimatedCost)}
            </p>
          </div>

          {/* Daily Market Rate Status Strip */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-[11px] space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-emerald-900">
                نرخ روز مرجع: {formatFaToman(Number(materialPricePerKg) || 0)} / کیلو
              </span>
              <button
                type="button"
                onClick={() => {
                  setUserEditedPrice(false);
                  void loadMarketPrices();
                }}
                disabled={loadingPrices}
                className="inline-flex items-center gap-1 rounded-md bg-white border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700 hover:bg-emerald-100 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`h-3 w-3 ${loadingPrices ? "animate-spin" : ""}`} />
                به‌روزرسانی
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-emerald-800/90">
              <span>
                آخرین به‌روزرسانی: <strong>{marketPrices.updatedLabel}</strong>
                {userEditedPrice ? " (ویرایش دستی)" : ""}
              </span>
              {marketPrices.sourceUrl && (
                <a
                  href={marketPrices.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 font-bold text-emerald-700 hover:underline"
                >
                  استعلام لحظه‌ای بازار آهن
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
            <p className="text-[10px] text-emerald-800/75">{marketPrices.source}</p>
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-[#e0e0e2] bg-[#f9f9fa] p-3 text-[11px] leading-5 text-[#62666d]">
            <Info className="h-4 w-4 shrink-0 text-[#81858b] mt-0.5" />
            <p>
              این محاسبه صرفاً برای برآورد اولیه کارگاهی است. هزینه نهایی ممکن است بسته به تعداد
              سوراخ‌کاری (Pierce)، نوع گاز (اکسیژن/نیتروژن) و پیچیدگی طرح تغییر کند.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

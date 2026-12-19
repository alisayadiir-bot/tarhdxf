"use client";

import React, { useState } from "react";
import DxfSvgThumb from "@/components/DxfSvgThumb";
import { downloadSampleDxf } from "@/lib/dxfGenerator";
import { ShapePattern } from "@/types";
import { Download, CheckCircle2, Ruler, FileCode2 } from "lucide-react";

interface FreeSample {
  pattern: ShapePattern;
  filename: string;
  title: string;
  category: string;
  dimensions: string;
  suitableFor: string;
  description: string;
}

const FREE_SAMPLES: FreeSample[] = [
  {
    pattern: "mandala",
    filename: "tarhdxf-free-mandala.dxf",
    title: "طرح نمونه ماندالای ۱۲ پر",
    category: "ماندالا و دکوراتیو",
    dimensions: "500 × 500 mm",
    suitableFor: "لیزر فایبر، CO2 و CNC چوب",
    description:
      "فایل تست دایره‌های هم‌مرکز و خطوط شعاعی برای بررسی دقت کمان‌ها و تنظیم توان دستگاه.",
  },
  {
    pattern: "islamic",
    filename: "tarhdxf-free-islamic.dxf",
    title: "طرح نمونه گره هندسی اسلامی",
    category: "پارتیشن و نما",
    dimensions: "500 × 500 mm",
    suitableFor: "لیزر فایبر، CO2 و پلاسما",
    description:
      "مناسب تست گوشه‌های تیز و تقارن مسیرهای چندضلعی در ورق‌های نازک فلزی یا MDF.",
  },
  {
    pattern: "geometric",
    filename: "tarhdxf-free-geometric.dxf",
    title: "طرح نمونه شبکه هندسی مدرن",
    category: "نرده و پارتیشن",
    dimensions: "500 × 500 mm",
    suitableFor: "لیزر فایبر، پلاسما و CNC",
    description:
      "الگوی پارامتریک با خطوط متقاطع برای بررسی ترتیب برش داخلی و قاب بیرونی.",
  },
  {
    pattern: "gate",
    filename: "tarhdxf-free-gate.dxf",
    title: "طرح نمونه پنل درب و حفاظ",
    category: "درب و ست ورودی",
    dimensions: "500 × 500 mm",
    suitableFor: "لیزر فایبر و پلاسما",
    description:
      "نمونه کارگاهی برای تست خطوط عمودی متوازن، فاصله پل‌ها و اجرای قاب بیرونی درب.",
  },
  {
    pattern: "mountain",
    filename: "tarhdxf-free-mountain.dxf",
    title: "طرح نمونه تابلو مینیمال کوهستان",
    category: "تابلو دیواری",
    dimensions: "500 × 500 mm",
    suitableFor: "لیزر CO2، فایبر و CNC",
    description:
      "طرح دکوراتیو سبک و سریع برای تست برش ورق پلکسی، چوب، MDF و فلز نازک.",
  },
  {
    pattern: "clock",
    filename: "tarhdxf-free-clock.dxf",
    title: "طرح نمونه صفحه ساعت دیواری",
    category: "ساعت و دکوراتیو",
    dimensions: "500 × 500 mm",
    suitableFor: "لیزر CO2، فایبر و CNC",
    description:
      "دایره‌های هم‌مرکز و تقسیم‌بندی دقیق ۱۲ ساعته برای تست هم‌محوری و دقت مقیاس.",
  },
];

export default function FreeDxfGrid() {
  const [downloadedPattern, setDownloadedPattern] = useState<ShapePattern | null>(null);

  const handleDownload = (sample: FreeSample) => {
    downloadSampleDxf(sample.filename, sample.pattern);
    setDownloadedPattern(sample.pattern);
    window.setTimeout(() => {
      setDownloadedPattern((prev) => (prev === sample.pattern ? null : prev));
    }, 2500);
  };

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {FREE_SAMPLES.map((sample) => {
        const isDone = downloadedPattern === sample.pattern;
        return (
          <article
            key={sample.pattern}
            className="group flex flex-col justify-between rounded-2xl border border-[#e0e0e2] bg-white p-4 shadow-sm hover:border-[#ef394e]/40 hover:shadow-lg transition"
          >
            <div className="space-y-3.5">
              <div className="relative">
                <DxfSvgThumb pattern={sample.pattern} />
                <span className="absolute top-2.5 right-2.5 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
                  رایگان • بدون ورود
                </span>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-[#ef394e]">
                  {sample.category}
                </span>
                <h2 className="text-sm font-black text-[#0c0c0c]">{sample.title}</h2>
                <p className="text-xs leading-6 text-[#62666d]">
                  {sample.description}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#f5f5f7] p-2.5 text-[11px] text-[#424750]">
                <div className="flex items-center gap-1.5">
                  <Ruler className="h-3.5 w-3.5 text-[#81858b] shrink-0" />
                  <span dir="ltr" className="font-[family-name:var(--font-mono)] font-semibold">
                    {sample.dimensions}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <FileCode2 className="h-3.5 w-3.5 text-[#81858b] shrink-0" />
                  <span className="font-[family-name:var(--font-mono)] font-semibold">
                    DXF AC1015
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-[#62666d]">
                مناسب برای: <span className="font-semibold text-[#0c0c0c]">{sample.suitableFor}</span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleDownload(sample)}
              className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition cursor-pointer ${
                isDone
                  ? "bg-emerald-600 text-white"
                  : "bg-[#ef394e] text-white hover:bg-[#d91e36]"
              }`}
            >
              {isDone ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  فایل DXF دانلود شد
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  دانلود آنی DXF رایگان
                </>
              )}
            </button>
          </article>
        );
      })}
    </div>
  );
}

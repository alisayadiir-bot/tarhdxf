"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Lock, RotateCcw, Unlock, Upload } from "lucide-react";

type FitMode = "contain" | "cover";

// Exact white-window coordinates matching src/components/ProductArtwork.module.css
const WIN_TOP = 0.266;
const WIN_RIGHT = 0.116;
const WIN_BOTTOM = 0.212;
const WIN_LEFT = 0.103;
const WIN_W_FRAC = 1 - WIN_LEFT - WIN_RIGHT; // 0.781
const WIN_H_FRAC = 1 - WIN_TOP - WIN_BOTTOM; // 0.522

export default function FramedPreviewComposer({
  initialUrl,
  formats,
  code,
  cutReady,
  busy,
  onUploadFile,
  onNotify,
}: {
  initialUrl?: string;
  formats: string[];
  code?: string;
  cutReady?: boolean;
  busy?: boolean;
  onUploadFile: (file: File) => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [sourceUrl, setSourceUrl] = useState<string>("");
  const [objectUrl, setObjectUrl] = useState<string>("");
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);
  const [fitMode, setFitMode] = useState<FitMode>("contain");
  const [lockRatio, setLockRatio] = useState(true);
  const [scalePct, setScalePct] = useState(100);
  const [widthPct, setWidthPct] = useState(100);
  const [heightPct, setHeightPct] = useState(100);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [open, setOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const activeSrc = objectUrl || sourceUrl || initialUrl || "";
  const uniqueFormats = useMemo(
    () => Array.from(new Set(formats.filter(Boolean))),
    [formats]
  );

  useEffect(() => {
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [objectUrl]);

  const resetControls = () => {
    setFitMode("contain");
    setLockRatio(true);
    setScalePct(100);
    setWidthPct(100);
    setHeightPct(100);
    setOffsetX(0);
    setOffsetY(0);
  };

  const handlePickFile = (file: File) => {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    const nextUrl = URL.createObjectURL(file);
    setObjectUrl(nextUrl);
    setSourceUrl("");
    resetControls();
    setOpen(true);
  };

  const handleWidthChange = (val: number) => {
    setWidthPct(val);
    if (lockRatio) setHeightPct(val);
  };

  const handleHeightChange = (val: number) => {
    setHeightPct(val);
    if (lockRatio) setWidthPct(val);
  };

  // Compute draw rect inside any canvas window (w x h) without distorting when locked
  const computeDrawRect = (imgW: number, imgH: number, boxW: number, boxH: number) => {
    const padX = boxW * 0.03;
    const padY = boxH * 0.03;
    const innerW = boxW - padX * 2;
    const innerH = boxH - padY * 2;
    const imgRatio = imgW / Math.max(1, imgH);
    const boxRatio = innerW / Math.max(1, innerH);

    let baseW: number;
    let baseH: number;
    if (fitMode === "contain") {
      if (imgRatio > boxRatio) {
        baseW = innerW;
        baseH = innerW / imgRatio;
      } else {
        baseH = innerH;
        baseW = innerH * imgRatio;
      }
    } else {
      if (imgRatio > boxRatio) {
        baseH = innerH;
        baseW = innerH * imgRatio;
      } else {
        baseW = innerW;
        baseH = innerW / imgRatio;
      }
    }

    const scale = scalePct / 100;
    const drawW = baseW * scale * (widthPct / 100);
    const drawH = baseH * scale * (heightPct / 100);
    const x = (boxW - drawW) / 2 + (offsetX / 100) * innerW * 0.5;
    const y = (boxH - drawH) / 2 + (offsetY / 100) * innerH * 0.5;
    return { x, y, drawW, drawH };
  };

  const loadImage = (src: string, useCors: boolean) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      if (useCors) img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("بارگذاری تصویر ناموفق بود."));
      img.src = src;
    });

  const renderWindowCanvas = async (): Promise<HTMLCanvasElement> => {
    if (!activeSrc) throw new Error("ابتدا یک تصویر انتخاب کنید.");
    const isExternal = /^https?:\/\//i.test(activeSrc) && !activeSrc.startsWith(window.location.origin);
    const img = await loadImage(activeSrc, isExternal);
    const w = 800;
    const h = Math.round(w * (WIN_H_FRAC / WIN_W_FRAC)); // 535px — matches ProductArtwork window
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("خطا در آماده‌سازی بوم تصویر.");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    const { x, y, drawW, drawH } = computeDrawRect(img.naturalWidth, img.naturalHeight, w, h);
    ctx.drawImage(img, x, y, drawW, drawH);
    return canvas;
  };

  const handleUploadFittedWindow = async () => {
    if (exporting || busy || !activeSrc) return;
    setExporting(true);
    try {
      const canvas = await renderWindowCanvas();
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("تبدیل WebP ناموفق بود."))), "image/webp", 0.9)
      );
      const file = new File([blob], `framed-${Date.now()}.webp`, { type: "image/webp" });
      await onUploadFile(file);
    } catch (e) {
      onNotify(e instanceof Error ? e.message : "خطا در آماده‌سازی تصویر.");
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadFullFramed = async () => {
    if (exporting || !activeSrc) return;
    setExporting(true);
    try {
      const size = 800;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("خطا در آماده‌سازی بوم قالب.");

      const frameImg = await loadImage("/product-frame.webp", false);
      ctx.drawImage(frameImg, 0, 0, size, size);

      const wx = Math.round(WIN_LEFT * size);
      const wy = Math.round(WIN_TOP * size);
      const ww = Math.round(WIN_W_FRAC * size);
      const wh = Math.round(WIN_H_FRAC * size);
      const r = size * 0.06;

      // Clip rounded white window
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(wx, wy, ww, wh, r);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.clip();

      const isExternal = /^https?:\/\//i.test(activeSrc) && !activeSrc.startsWith(window.location.origin);
      const photo = await loadImage(activeSrc, isExternal);
      const { x, y, drawW, drawH } = computeDrawRect(photo.naturalWidth, photo.naturalHeight, ww, wh);
      ctx.drawImage(photo, wx + x, wy + y, drawW, drawH);
      ctx.restore();

      // Draw top-right red format ribbon matching ProductArtwork
      const rx = size * (1 - 0.026 - 0.41);
      const ry = size * 0.063;
      const rw = size * 0.41;
      const rh = size * 0.139;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(rx, ry, rw, rh, [size * 0.04, size * 0.04, 0, 0]);
      const grad = ctx.createLinearGradient(rx, ry, rx + rw, ry + rh);
      grad.addColorStop(0, "#d90c16");
      grad.addColorStop(1, "#95070d");
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 ${Math.round(size * 0.032)}px Arial, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(uniqueFormats.slice(0, 4).join("  ·  ") || "DXF", rx + rw / 2, ry + rh / 2);
      ctx.restore();

      // Optional bottom code bar when !cutReady
      if (!cutReady && code) {
        const bx = size * 0.04;
        const by = size * 0.82;
        const bw = size * 0.92;
        const bh = size * 0.13;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, [0, 0, size * 0.04, size * 0.04]);
        ctx.fillStyle = "#191d21";
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = `700 ${Math.round(size * 0.05)}px monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(code.toUpperCase(), bx + bw / 2, by + bh / 2);
        ctx.restore();
      }

      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("تبدیل WebP ناموفق بود."))), "image/webp", 0.92)
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${(code || "tarhdxf").toLowerCase()}-framed.webp`;
      a.click();
      URL.revokeObjectURL(url);
      onNotify("تصویر کامل داخل قالب مشکی‌قرمز دانلود شد.");
    } catch (e) {
      onNotify(e instanceof Error ? e.message : "دانلود تصویر کامل ناموفق بود.");
    } finally {
      setExporting(false);
    }
  };

  // Inline preview style for the live CSS window (mirrors canvas math exactly)
  const previewTransform = `translate(${offsetX * 0.5}%, ${offsetY * 0.5}%) scale(${(scalePct / 100) * (widthPct / 100)}, ${(scalePct / 100) * (heightPct / 100)})`;
  const distorted = !lockRatio && Math.abs(widthPct - heightPct) >= 1;

  return (
    <div className="rounded-xl border border-rose-500/25 bg-[#0b0e15] p-3 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="text-right text-xs font-bold text-rose-200 hover:text-white cursor-pointer"
        >
          {open ? "▾ " : "▸ "}تنظیم تصویر داخل قالب مشکی‌قرمز tarhdxf
        </button>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-lg bg-rose-500/20 px-2.5 py-1 text-[10px] font-bold text-rose-200 hover:bg-rose-500/30 cursor-pointer"
          >
            <Upload className="h-3 w-3" />
            انتخاب عکس خام
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handlePickFile(f);
              e.target.value = "";
            }}
          />
        </div>
      </div>

      {open && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[200px_1fr] items-start">
          {/* Live Template Preview */}
          <div
            className="relative mx-auto w-full max-w-[200px] aspect-square overflow-hidden rounded-xl border border-white/10"
            style={{ background: "#191b20 url(/product-frame.webp) center/100% 100% no-repeat" }}
          >
            <div
              className="absolute grid place-items-center overflow-hidden bg-white"
              style={{
                top: `${WIN_TOP * 100}%`,
                right: `${WIN_RIGHT * 100}%`,
                bottom: `${WIN_BOTTOM * 100}%`,
                left: `${WIN_LEFT * 100}%`,
                borderRadius: "6%",
              }}
            >
              {activeSrc ? (
                <img
                  src={activeSrc}
                  alt="پیش‌نمایش در قالب"
                  onLoad={(e) =>
                    setNaturalSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })
                  }
                  className="h-[94%] w-[94%] select-none pointer-events-none"
                  style={{
                    objectFit: fitMode,
                    transform: previewTransform,
                    transformOrigin: "center",
                  }}
                />
              ) : (
                <span className="text-[10px] text-gray-500 px-2 text-center">
                  یک عکس انتخاب کنید
                </span>
              )}
            </div>
            <div
              dir="ltr"
              className="absolute flex items-center justify-center text-[9px] font-black text-white"
              style={{
                top: "6.3%",
                right: "2.6%",
                height: "13.9%",
                width: "41%",
                borderRadius: "8px 8px 0 0",
                background: "linear-gradient(115deg,#d90c16,#95070d)",
              }}
            >
              {uniqueFormats.slice(0, 4).join(" · ") || "DXF"}
            </div>
            {!cutReady && code && (
              <div
                dir="ltr"
                className="absolute flex items-center justify-center font-mono text-[10px] font-bold tracking-wider text-white"
                style={{
                  top: "82%",
                  right: "4%",
                  bottom: "5%",
                  left: "4%",
                  borderRadius: "0 0 8px 8px",
                  background: "linear-gradient(100deg,#191d21,#262a2f,#161a1e)",
                }}
              >
                {code.toUpperCase()}
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="space-y-2.5 text-[11px] text-gray-300">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFitMode("contain")}
                className={`rounded-lg px-2.5 py-1 font-bold cursor-pointer ${
                  fitMode === "contain"
                    ? "bg-cyan-400 text-black"
                    : "border border-white/10 bg-white/5 text-gray-300"
                }`}
              >
                کامل بدون برش
              </button>
              <button
                type="button"
                onClick={() => setFitMode("cover")}
                className={`rounded-lg px-2.5 py-1 font-bold cursor-pointer ${
                  fitMode === "cover"
                    ? "bg-cyan-400 text-black"
                    : "border border-white/10 bg-white/5 text-gray-300"
                }`}
              >
                پر کردن کادر
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !lockRatio;
                  setLockRatio(next);
                  if (next) setHeightPct(widthPct);
                }}
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-bold cursor-pointer ${
                  lockRatio
                    ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-200"
                    : "border-amber-400/40 bg-amber-400/15 text-amber-200"
                }`}
              >
                {lockRatio ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                {lockRatio ? "قفل تناسب" : "آزاد"}
              </button>
              <button
                type="button"
                onClick={resetControls}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-gray-400 hover:text-white cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                بازنشانی
              </button>
            </div>

            {distorted && (
              <p className="rounded-lg border border-amber-400/40 bg-amber-500/10 px-2.5 py-1 text-[10px] text-amber-200">
                هشدار: عرض و ارتفاع متفاوت هستند؛ برای جلوگیری از دفرمه‌شدن طرح، «قفل تناسب» را روشن کنید.
              </p>
            )}

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="grid gap-1">
                <span>بزرگ‌نمایی: {scalePct}%</span>
                <input
                  type="range" min={50} max={200} value={scalePct}
                  onChange={(e) => setScalePct(Number(e.target.value))}
                  className="accent-rose-500"
                />
              </label>
              <label className="grid gap-1">
                <span>عرض: {widthPct}%</span>
                <input
                  type="range" min={50} max={150} value={widthPct}
                  onChange={(e) => handleWidthChange(Number(e.target.value))}
                  className="accent-cyan-400"
                />
              </label>
              <label className="grid gap-1">
                <span>ارتفاع: {heightPct}%</span>
                <input
                  type="range" min={50} max={150} value={heightPct}
                  onChange={(e) => handleHeightChange(Number(e.target.value))}
                  className="accent-cyan-400"
                />
              </label>
              <label className="grid gap-1">
                <span>جابه‌جایی افقی: {offsetX}%</span>
                <input
                  type="range" min={-50} max={50} value={offsetX}
                  onChange={(e) => setOffsetX(Number(e.target.value))}
                  className="accent-amber-400"
                />
              </label>
              <label className="grid gap-1 sm:col-span-2">
                <span>جابه‌جایی عمودی: {offsetY}%</span>
                <input
                  type="range" min={-50} max={50} value={offsetY}
                  onChange={(e) => setOffsetY(Number(e.target.value))}
                  className="accent-amber-400"
                />
              </label>
            </div>

            {naturalSize && (
              <p className="text-[10px] text-gray-500">
                ابعاد اصلی عکس: {naturalSize.w} × {naturalSize.h} پیکسل
              </p>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                disabled={!activeSrc || exporting || busy}
                onClick={() => void handleUploadFittedWindow()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-[11px] font-bold text-black hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                {exporting ? "در حال تولید..." : "ثبت و آپلود برای سایت (بدون دابل‌کادر)"}
              </button>
              <button
                type="button"
                disabled={!activeSrc || exporting}
                onClick={() => void handleDownloadFullFramed()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-[11px] font-bold text-rose-200 hover:bg-rose-500/25 disabled:opacity-50 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                دانلود با قالب کامل
              </button>
            </div>
            <p className="text-[10px] leading-5 text-gray-500">
              قالب مشکی‌قرمز سایت به‌صورت خودکار دور عکس محصول قرار می‌گیرد؛ بنابراین دکمهٔ سبز فقط بخش داخلی را با کادربندی دقیق آپلود می‌کند تا دو قالب روی هم نیفتد. برای تلگرام و اینستاگرام از دکمهٔ «دانلود با قالب کامل» استفاده کنید.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

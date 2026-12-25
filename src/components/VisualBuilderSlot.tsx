"use client";
import { useState, type CSSProperties } from "react";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useStore } from "@/lib/store";
import { getVisualBuilder, getWidgetStyle, safeBuilderUrl, type BuilderSlot, type Device, type VisualWidget } from "@/lib/visualBuilder";

function WidgetSlider({ widget }: { widget: VisualWidget }) {
  const images = widget.images.map(safeBuilderUrl).filter(Boolean);
  const [index, setIndex] = useState(0);
  const current = index % (images.length || 1);
  if (!images.length) return null;
  return <div className="relative overflow-hidden rounded-xl">
    <img src={images[current]} alt={widget.title || "تصویر اسلایدر"} className="mx-auto max-h-[480px] w-full object-contain" />
    {images.length > 1 && <div className="absolute inset-x-2 bottom-2 flex items-center justify-between">
      <button type="button" aria-label="تصویر قبلی" onClick={() => setIndex((current + images.length - 1) % images.length)} className="rounded-full bg-white p-2 text-black shadow"><ChevronRight size={20}/></button>
      <span className="rounded-full bg-black/70 px-3 py-1 text-xs text-white">{(current + 1).toLocaleString("fa")} / {images.length.toLocaleString("fa")}</span>
      <button type="button" aria-label="تصویر بعدی" onClick={() => setIndex((current + 1) % images.length)} className="rounded-full bg-white p-2 text-black shadow"><ChevronLeft size={20}/></button>
    </div>}
  </div>;
}

export function VisualWidgetView({ widget }: { widget: VisualWidget }) {
  const link = safeBuilderUrl(widget.url);
  const image = safeBuilderUrl(widget.images[0] || "");
  if (widget.type === "code") {
    const css = widget.css.replace(/<\/style/gi, "<\\/style");
    const doc = '<!doctype html><html dir="rtl" lang="fa"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src https: data:; font-src https: data:; base-uri \'none\'; form-action \'none\'"><style>body{margin:0;font-family:Tahoma,sans-serif;overflow-wrap:anywhere}' + css + '</style></head><body>' + widget.html + '</body></html>';
    return <iframe title={widget.title || "ویجت HTML و CSS"} sandbox="" srcDoc={doc} className="min-h-48 w-full rounded-xl border border-gray-200" />;
  }
  return <div className="space-y-2" style={{ color: widget.color }}>
    {widget.type === "heading" && <h2 className="text-xl font-black sm:text-2xl">{widget.title || "عنوان"}</h2>}
    {widget.type === "text" && <p className="whitespace-pre-wrap text-sm leading-8">{widget.text}</p>}
    {widget.type === "button" && (link
      ? <a href={link} className="inline-flex rounded-xl px-5 py-3 text-sm font-bold text-white" style={{backgroundColor: widget.color}}>{widget.title || "مشاهده"}</a>
      : <span className="inline-flex rounded-xl px-5 py-3 text-sm font-bold text-white" style={{backgroundColor: widget.color}}>{widget.title || "مشاهده"}</span>)}
    {widget.type === "image" && image && <img src={image} alt={widget.title || "تصویر"} className="mx-auto max-h-[480px] w-full rounded-xl object-contain" />}
    {widget.type === "slider" && <WidgetSlider widget={widget}/>}
  </div>;
}

export function VisualWidgetFrame({ widget, device }: { widget: VisualWidget; device?: Device }) {
  const desktop = getWidgetStyle(widget, "desktop");
  const mobile = getWidgetStyle(widget, "mobile");
  const variables = {
    "--vb-d-font": desktop.fontSize + "px", "--vb-m-font": mobile.fontSize + "px",
    "--vb-d-padding": desktop.padding + "px", "--vb-m-padding": mobile.padding + "px",
    "--vb-d-gap": desktop.gap + "px", "--vb-m-gap": mobile.gap + "px",
    "--vb-d-align": desktop.align, "--vb-m-align": mobile.align,
    "--vb-d-bg": desktop.background, "--vb-m-bg": mobile.background,
  } as CSSProperties;
  return <div className={device ? "vb-frame" : "vb-frame vb-live"} data-device={device}
    data-visibility={widget.visibility || "all"} style={variables}>
    <div className="vb-content"><VisualWidgetView widget={widget}/></div>
  </div>;
}

export default function VisualBuilderSlot({ slot }: { slot: BuilderSlot }) {
  const { siteConfig } = useStore();
  const pathname = usePathname();
  if (pathname.startsWith("/admin") || (slot.startsWith("home-") && pathname !== "/")) return null;
  const widgets = getVisualBuilder(siteConfig).widgets.filter(w => w.enabled && w.slot === slot);
  if (!widgets.length) return null;
  return <div dir="rtl" className="mx-auto w-full max-w-7xl px-4 py-3 sm:px-6">
    {widgets.map(widget => <VisualWidgetFrame key={widget.id} widget={widget}/>)}
  </div>;
}

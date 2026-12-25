"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Send, Clock, Instagram, MapPin, Phone, Trees } from "lucide-react";
import { woodSample, DEFAULT_ZAHEDAN, safeInstagramUrl, type ZahedanConfig } from "@/data/zahedancnc";
import { safeContentUrl } from "@/components/RichContent";
import WoodIllustration from "@/components/WoodIllustration";
import ZahedanOrderForm from "@/components/ZahedanOrderForm";
import WoodSample from "./WoodSample";
import PageServices, { WorkshopBanner } from "@/components/PageServices";
import { getSupabaseConfig } from "@/lib/db";
import { useStore } from "@/lib/store";
export default function ZahedanContent({ initial }: { initial: ZahedanConfig }) {
  const { paymentSettings } = useStore();
  const [orderKind, setOrderKind] = useState("");
  const [cfg, setCfg] = useState(initial);
  useEffect(() => {
    const connection = getSupabaseConfig(paymentSettings);
    if (!connection) return;
    const controller = new AbortController();
    const url = new URL("/rest/v1/settings", connection.url);
    url.search = new URLSearchParams({select:"data", id:"eq.zahedancnc_page"}).toString();
    void fetch(url, {headers:{apikey:connection.anonKey}, signal:controller.signal})
      .then(r => r.ok ? r.json() : [])
      .then((rows: {data?: Partial<ZahedanConfig>}[]) => {
        if (rows[0]?.data && !controller.signal.aborted) setCfg({...DEFAULT_ZAHEDAN, ...rows[0].data});
      }).catch(() => {});
    return () => controller.abort();
  }, [paymentSettings.supabaseUrl, paymentSettings.supabaseAnonKey]);
  const instagram = safeInstagramUrl(cfg.instagram);
  const telegram = cfg.telegram?.trim().replace(/^@/, "");
  const hero = safeContentUrl(cfg.heroImage);
  if (!cfg.enabled) return <p className="p-8 text-center">این صفحه در حال حاضر در دسترس نیست.</p>;
  return <main dir="rtl" className="mx-auto max-w-7xl space-y-8 px-4 py-6 text-[#30251e] sm:px-6 sm:py-10">
    <nav aria-label="مسیر صفحه" className="text-xs text-stone-600"><Link href="/">صفحه اصلی</Link> / {cfg.title}</nav>
    <header className="overflow-hidden rounded-[2rem] bg-[#36271e] text-[#fff5e8] shadow-lg">
      <div className="grid items-center gap-6 p-6 sm:p-10 lg:grid-cols-2 lg:p-12">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-[#dfb88e]/35 bg-white/5 px-3 py-1.5 text-xs font-bold text-[#f3c89a]"><Trees size={16}/> کارگاه CNC چوب زاهدان</span>
          <h1 className="mt-4 text-3xl font-black leading-snug sm:text-5xl">{cfg.title}</h1>
          <p className="mt-4 max-w-xl text-sm leading-8 text-[#e8d8c7] sm:text-base">{cfg.subtitle}</p>
          <div className="mt-6 flex flex-wrap gap-2 [&>a]:justify-center max-sm:[&>a]:flex-auto max-sm:[&>a]:px-3 max-sm:[&>a:first-child]:w-full">
            {cfg.orderEnabled && <a href="#order" className="rounded-xl bg-[#edc08f] px-5 py-3 text-sm font-black text-[#39271b]">ثبت سفارش ساخت</a>}
            {instagram && <a href={instagram} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-5 py-3 text-sm font-bold"><Instagram size={17}/> اینستاگرام</a>}
            {/^[a-zA-Z0-9_]{5,32}$/.test(telegram) && <a href={`https://t.me/${telegram}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-5 py-3 text-sm font-bold"><Send size={17}/> تلگرام</a>}
          </div>
        </div>
        <figure className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#e6c9a7] aspect-[360/230]">
          {hero ? <img src={hero} alt={cfg.title} className="h-full w-full object-cover" /> : <WoodIllustration kind="table"/>}
          {cfg.heroCaption && <figcaption className="absolute bottom-3 right-3 rounded-full bg-[#36271e]/80 px-3 py-1 text-[10px] text-white">{cfg.heroCaption}</figcaption>}
        </figure>
      </div>
    </header>
    <section aria-labelledby="wood-products" className="space-y-4">
      <div><p className="text-xs font-bold text-[#895d3b]">کاتالوگ کارگاه</p><h2 id="wood-products" className="mt-1 text-2xl font-black">{cfg.catalogHeading}</h2></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{cfg.sections.map((section) => {
        const image = safeContentUrl(section.imageUrl);
        const model = woodSample(section);
        return <article key={section.id} className="overflow-hidden rounded-2xl border border-[#e2d5c5] bg-white shadow-sm transition hover:shadow-md">
          {model ? <WoodSample key={model} model={model} image={image}/> : <div className="aspect-[360/230] overflow-hidden">{image ? <img src={image} alt={section.title} loading="lazy" className="h-full w-full object-cover"/> : <WoodIllustration kind={section.illustration}/>}</div>}
          <div className="space-y-2 p-5">
            {!image && !model && <span className="text-[10px] font-bold text-[#895d3b]">تصویر شماتیک</span>}
            <h3 className="text-lg font-black">{section.title}</h3><p className="text-sm leading-7 text-stone-600">{section.description}</p>
            {section.priceLabel && <p className="text-sm font-bold text-[#68432d]">{section.priceLabel}</p>}
            {cfg.orderEnabled && <a href="#order" onClick={()=>setOrderKind(section.title)} className="inline-flex rounded-lg bg-[#f4e7d8] px-4 py-2 text-xs font-bold text-[#68432d]">درخواست ساخت</a>}
          </div>
        </article>;
      })}</div>
    </section>
    <WorkshopBanner title={cfg.bannerTitle} text={cfg.bannerText} />
    <section className="grid gap-4 rounded-2xl border border-[#e2d5c5] bg-[#fffaf3] p-5 sm:grid-cols-2 sm:p-6">
      <div className="flex items-start gap-3"><MapPin className="shrink-0 text-[#895d3b]"/><div><h2 className="font-black">{cfg.addressHeading}</h2><p className="mt-1 text-sm leading-7">{cfg.address}</p></div></div>
      <div className="flex items-start gap-3"><Clock className="shrink-0 text-[#895d3b]"/><div><h2 className="font-black">{cfg.hoursHeading}</h2><p className="mt-1 text-sm leading-7">{cfg.hours}</p></div></div>
      {cfg.phone && <a href={`tel:${cfg.phone.replace(/[^+\d]/g, "")}`} className="inline-flex items-center gap-2 text-sm font-bold"><Phone size={17}/> {cfg.phone}</a>}
    </section>
    {cfg.orderEnabled && <section id="order" className="scroll-mt-52 space-y-4 rounded-3xl border border-[#e2d5c5] bg-white p-5 shadow-sm sm:p-8">
      <h2 className="text-2xl font-black">{cfg.orderHeading}</h2>
      <p className="text-sm leading-7 text-stone-600">{cfg.orderDescription}</p>
      <ZahedanOrderForm kind={orderKind} setKind={setOrderKind} sections={cfg.sections}/>
    </section>}
    <PageServices page="zahedancnc" />
  </main>;
}

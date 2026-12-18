"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CATEGORIES } from "@/data/mockData";
import { formatToman, useStore } from "@/lib/store";
import { downloadSampleDxf } from "@/lib/dxfGenerator";
import { DxfProduct, MachineType } from "@/types";
import DxfSvgThumb from "@/components/DxfSvgThumb";
import ProductPreviewModal from "@/components/ProductPreviewModal";
import {
  Sparkles,
  Search,
  ShoppingBag,
  Download,
  Star,
  CheckCircle2,
  Check,
  ArrowLeft,
  SlidersHorizontal,
  PenTool,
  Zap,
  ShieldCheck,
  Layers,
  Eye,
} from "lucide-react";

export default function HomePage() {
  const { products, addToCart } = useStore();
  const featuredProducts = useMemo(
    () => products.filter((p) => p.featured && p.previewImage).slice(0, 4),
    [products]
  );
  const [heroIdx, setHeroIdx] = useState(0);
  const activeHero = featuredProducts[heroIdx] ?? products[0];
  const [selectedCategory, setSelectedCategory] = useState("همه طرح‌ها");
  const [selectedMachine, setSelectedMachine] = useState<MachineType | "همه">("همه");
  const [searchQuery, setSearchQuery] = useState("");
  const [previewProduct, setPreviewProduct] = useState<DxfProduct | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);

  const handleQuickBuy = (product: DxfProduct) => {
    addToCart(product, "personal");
    setAddedId(product.id);
    setTimeout(() => {
      setAddedId((prev) => (prev === product.id ? null : prev));
    }, 1400);
  };

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchCat =
        selectedCategory === "همه طرح‌ها" || p.category === selectedCategory;
      const matchMachine =
        selectedMachine === "همه" || p.machines.includes(selectedMachine);
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.catalogName && p.catalogName.toLowerCase().includes(q)) ||
        (p.tags && p.tags.some((t) => t.toLowerCase().includes(q)));
      return matchCat && matchMachine && matchSearch;
    });
  }, [products, selectedCategory, selectedMachine, searchQuery]);

  return (
    <div className="relative">
      {/* Ambient Radial Glows */}
      <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-[520px] w-[900px] rounded-full bg-amber-500/10 blur-[140px]" />
      <div className="pointer-events-none absolute top-40 right-0 h-[360px] w-[420px] rounded-full bg-cyan-500/10 blur-[130px]" />

      {/* HERO SECTION */}
      <section
        id="studio-3d"
        className="relative mx-auto max-w-7xl px-4 pt-10 pb-16 sm:px-6 lg:px-8 lg:pt-16"
      >
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          {/* Hero Copy */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1.5 text-xs font-medium text-amber-300">
              <Zap className="h-3.5 w-3.5" />
              نسل جدید فروشگاه فایل‌های آماده DXF، CNC و برش لیزر
            </div>

            <h1 className="text-3xl sm:text-5xl font-black leading-[1.25] tracking-tight text-white">
              طرح‌های آماده{" "}
              <span className="bg-gradient-to-l from-amber-300 via-amber-400 to-orange-500 bg-clip-text text-transparent">
                DXF برش لیزر و CNC
              </span>{" "}
              با پیش‌نمایش واقعی!
            </h1>

            <p className="text-base leading-8 text-gray-400 max-w-xl">
              در <strong className="text-white">tarhdxf</strong> تمام فایل‌ها با خطوط کاملاً بسته (Cut-Ready) و پیش‌نمایش واقعی JPEG بررسی شده‌اند. طرح مورد نظرتان را انتخاب کنید، کارت‌به‌کارت بپردازید و بلافاصله پس از تایید، فایل را دانلود کنید.
            </p>

            {/* Quick Featured Switcher */}
            {featuredProducts.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs text-gray-400">نمونه طرح‌های پرفروش کاتالوگ:</span>
                <div className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap gap-2 pb-1">
                  {featuredProducts.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setHeroIdx(idx)}
                      className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                        heroIdx === idx
                          ? "border-amber-400/60 bg-amber-500/15 text-amber-300"
                          : "border-white/10 bg-white/5 text-gray-400 hover:text-white"
                      }`}
                    >
                      {item.catalogName || item.category}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#catalog"
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-3.5 text-sm font-bold text-black shadow-lg shadow-amber-500/25 hover:brightness-110 transition"
              >
                <ShoppingBag className="h-4 w-4" />
                مشاهده کاتالوگ طرح‌ها
              </a>
              <Link
                href="/panel?tab=new-request"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white hover:border-cyan-400/50 hover:bg-cyan-500/10 transition"
              >
                <PenTool className="h-4 w-4 text-cyan-400" />
                ثبت سفارش طراحی اختصاصی
              </Link>
            </div>

            {/* Mini Trust Stats */}
            <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-6">
              <div>
                <div className="text-xl sm:text-2xl font-black text-white">+۳,۴۰۰</div>
                <div className="text-xs text-gray-400">دانلود موفق کارگاهی</div>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-black text-amber-400">۱۰۰٪</div>
                <div className="text-xs text-gray-400">تضمین خطوط بسته</div>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-black text-cyan-400">آنی</div>
                <div className="text-xs text-gray-400">تحویل پس از تایید واریز</div>
              </div>
            </div>
          </div>

          {/* Featured Real JPEG Showcase */}
          <div className="lg:col-span-6">
            {activeHero && (
              <div className="overflow-hidden rounded-3xl border border-white/15 bg-[#0b0e15] shadow-2xl">
                <div
                  onClick={() => setPreviewProduct(activeHero)}
                  className="relative h-[300px] sm:h-[360px] bg-[#07090e] cursor-pointer group overflow-hidden"
                >
                  {activeHero.previewImage ? (
                    <img
                      src={activeHero.previewImage}
                      alt={activeHero.title}
                      className="h-full w-full object-contain p-3 transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <DxfSvgThumb pattern={activeHero.pattern} />
                  )}
                  <span className="absolute top-3 right-3 rounded-full border border-amber-500/40 bg-black/75 px-3 py-1 text-xs font-semibold text-amber-300 backdrop-blur-md">
                    {activeHero.catalogName || activeHero.category}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 p-4 sm:p-5">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-white">
                      {activeHero.title}
                    </h2>
                    <p className="text-xs text-amber-400 font-bold mt-1 tabular-nums">
                      {formatToman(activeHero.price)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewProduct(activeHero)}
                      className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
                    >
                      مشخصات
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickBuy(activeHero)}
                      className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-black hover:bg-amber-400 cursor-pointer"
                    >
                      خرید طرح
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* FEATURES BAR */}
      <section className="border-y border-white/10 bg-[#080b11]/80">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-8 sm:grid-cols-2 lg:grid-cols-4 sm:px-6 lg:px-8">
          {[
            {
              icon: ShieldCheck,
              title: "فایل‌های تمیز و Cut-Ready",
              desc: "بدون خطوط روی‌هم‌افتاده (Overlap) و آماده اجرا در LightBurn و AutoCAD",
              color: "text-emerald-400",
            },
            {
              icon: Layers,
              title: "پیش‌نمایش سه‌بعدی متریال",
              desc: "تست طرح روی استیل، آهن، چوب گردو و پلکسی با ضخامت دلخواه",
              color: "text-cyan-400",
            },
            {
              icon: Download,
              title: "تحویل آنی در پنل مشتری",
              desc: "بلافاصله پس از خرید، پکیج کامل DXF، DWG و SVG در پنل شما باز می‌شود",
              color: "text-amber-400",
            },
            {
              icon: PenTool,
              title: "طراحی اختصاصی سفارشی",
              desc: "ابعاد و عکس ایده خود را بفرستید تا فایل مهندسی اختصاصی برایتان بسازیم",
              color: "text-purple-400",
            },
          ].map((f) => (
            <div
              key={f.title}
              className="flex items-start gap-3.5 rounded-2xl border border-white/5 bg-white/[0.02] p-4"
            >
              <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
                <f.icon className={`h-5 w-5 ${f.color}`} />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-white">{f.title}</p>
                <p className="text-xs leading-6 text-gray-400">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CATALOG SECTION */}
      <section
        id="catalog"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-8"
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-black text-white">
              کاتالوگ طرح‌های آماده <span className="text-amber-400">DXF</span>
            </h2>
            <p className="text-sm text-gray-400">
              روی هر طرح کلیک کنید تا مدل سه‌بعدی آن را بچرخانید و مشخصات برش را ببینید.
            </p>
          </div>

          {/* Search */}
          <div className="relative w-full md:w-80">
            <Search className="absolute right-3.5 top-3.5 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جستجوی طرح (مثلاً اسلیمی، درب، ساعت...)"
              className="w-full rounded-2xl border border-white/10 bg-[#0d1118] pr-10 pl-4 py-2.5 text-sm text-white placeholder:text-gray-500 focus:border-amber-500/50 focus:outline-none"
            />
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap gap-2 pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                  selectedCategory === cat
                    ? "bg-amber-500 text-black shadow-lg shadow-amber-500/20"
                    : "border border-white/10 bg-white/5 text-gray-300 hover:bg-white/10"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-nowrap overflow-x-auto no-scrollbar items-center gap-2 text-xs pb-1">
            <SlidersHorizontal className="h-4 w-4 shrink-0 text-cyan-400" />
            <span className="text-gray-400 shrink-0">دستگاه:</span>
            {(["همه", "لیزر فایبر", "لیزر CO2", "CNC روتر", "پلاسما"] as const).map(
              (m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSelectedMachine(m)}
                  className={`shrink-0 rounded-lg px-2.5 py-1.5 transition cursor-pointer ${
                    selectedMachine === m
                      ? "border border-cyan-400/50 bg-cyan-500/15 text-cyan-300"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  {m}
                </button>
              )
            )}
          </div>
        </div>

        {/* Free DXF Sample Trust Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] px-5 py-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              تست رایگان کیفیت فایل‌ها قبل از خرید
            </div>
            <p className="text-xs text-gray-300">
              یک فایل نمونه استاندارد DXF با خطوط بسته را رایگان دانلود کنید و در AutoCAD، LightBurn یا CorelDraw امتحان نمایید.
            </p>
          </div>
          <button
            type="button"
            onClick={() => downloadSampleDxf("tarhdxf-test-sample.dxf", "mandala")}
            className="shrink-0 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-black hover:bg-emerald-400 transition cursor-pointer"
          >
            <Download className="h-4 w-4" />
            دانلود فایل تست رایگان (DXF)
          </button>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-white/[0.02] py-16 text-center space-y-4">
            <p className="text-base font-semibold text-gray-300">
              طرحی با این فیلتر پیدا نشد.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("همه طرح‌ها");
                  setSelectedMachine("همه");
                  setSearchQuery("");
                }}
                className="rounded-xl bg-white/10 px-4 py-2.5 text-xs text-white hover:bg-white/20 cursor-pointer"
              >
                نمایش همه طرح‌ها
              </button>
              <Link
                href="/panel?tab=new-request"
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-4 py-2.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/25"
              >
                <PenTool className="h-3.5 w-3.5" />
                سفارش طراحی اختصاصی همین عنوان
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="group card-3d flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0b0e15] p-4 hover:border-amber-500/40"
              >
                <div className="space-y-3.5">
                  {/* Interactive Thumb (Real JPEG Preview or SVG Fallback) */}
                  <div
                    onClick={() => setPreviewProduct(product)}
                    className="relative cursor-pointer overflow-hidden rounded-xl border border-white/10 bg-[#07090e] aspect-[4/3]"
                  >
                    {product.previewImage ? (
                      <img
                        src={product.previewImage}
                        alt={`پیش‌نمایش طرح ${product.title}`}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <DxfSvgThumb pattern={product.pattern} />
                    )}
                    <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-lg border border-white/20 bg-black/75 px-2 py-1 text-[10px] font-medium text-white backdrop-blur-md">
                      <Eye className="h-3 w-3 text-amber-400" />
                      پیش‌نمایش
                    </span>
                    {product.catalogName && (
                      <span className="absolute top-2.5 right-2.5 rounded-lg bg-black/75 border border-white/15 px-2 py-0.5 text-[10px] text-amber-300 backdrop-blur-md">
                        {product.catalogName}
                      </span>
                    )}
                  </div>

                  {/* Title & Category */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-gray-400">
                      <span>{product.category}</span>
                      <span className="inline-flex items-center gap-1 text-amber-300">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {product.rating}
                      </span>
                    </div>
                    <h3
                      onClick={() => setPreviewProduct(product)}
                      className="cursor-pointer text-sm font-bold text-white group-hover:text-amber-300 transition line-clamp-2"
                    >
                      {product.title}
                    </h3>
                  </div>

                  {/* Specs pills */}
                  <div className="flex flex-wrap gap-1.5">
                    {product.formats.slice(0, 3).map((fmt) => (
                      <span
                        key={fmt}
                        className="font-[family-name:var(--font-mono)] rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] text-gray-300"
                      >
                        {fmt}
                      </span>
                    ))}
                    <span
                      dir="ltr"
                      className="font-[family-name:var(--font-mono)] rounded-md bg-white/5 px-1.5 py-0.5 text-[10px] text-cyan-300"
                    >
                      {product.dimensions}
                    </span>
                  </div>
                </div>

                {/* Footer Price & Cart */}
                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                  <div>
                    {product.originalPrice && (
                      <span className="block text-[10px] text-gray-500 line-through">
                        {formatToman(product.originalPrice)}
                      </span>
                    )}
                    <span className="text-sm font-extrabold text-amber-400">
                      {formatToman(product.price)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleQuickBuy(product)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                      addedId === product.id
                        ? "bg-emerald-500 text-black"
                        : "bg-white/10 text-white hover:bg-amber-500 hover:text-black"
                    }`}
                  >
                    {addedId === product.id ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        اضافه شد
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="h-3.5 w-3.5" />
                        خرید
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* CUSTOM DESIGN CTA SECTION */}
      <section
        id="custom-design"
        className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8"
      >
        <div className="relative overflow-hidden rounded-3xl border border-cyan-500/25 bg-gradient-to-br from-[#0c1320] via-[#090d16] to-[#14100a] p-8 sm:p-12">
          <div className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-cyan-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -right-20 h-72 w-72 rounded-full bg-amber-500/15 blur-3xl" />

          <div className="relative grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
            <div className="lg:col-span-8 space-y-4">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-xs text-cyan-300">
                <Sparkles className="h-3.5 w-3.5" />
                سرویس ویژه کارگاه‌ها و معماران
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-white">
                طرح مدنظرتان را پیدا نکردید؟ سفارش{" "}
                <span className="text-amber-400">طراحی اختصاصی DXF</span> بدهید!
              </h2>
              <p className="text-sm sm:text-base leading-8 text-gray-300 max-w-2xl">
                کافیست ابعاد کار، نوع دستگاه (لیزر، CNC یا پلاسما)، ضخامت ورق و عکس یا توضیح ایده خود را در پنل مشتری ثبت کنید. ما طرح را مهندسی می‌کنیم و پس از تایید شما، فایل آماده برش را تحویل می‌دهیم.
              </p>
            </div>

            <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
              <Link
                href="/panel?tab=new-request"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 px-6 py-4 text-sm font-bold text-black shadow-lg shadow-cyan-500/20 hover:brightness-110 transition"
              >
                ثبت سفارش طراحی اختصاصی
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <a
                href="#catalog"
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-6 py-3.5 text-xs font-semibold text-gray-200 hover:bg-white/10 transition"
              >
                بازگشت به کاتالوگ طرح‌ها
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 3D Preview Modal */}
      <ProductPreviewModal
        product={previewProduct}
        onClose={() => setPreviewProduct(null)}
      />
    </div>
  );
}

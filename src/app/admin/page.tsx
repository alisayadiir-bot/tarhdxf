"use client";

import React, { useState } from "react";
import { CATEGORIES } from "@/data/mockData";
import { formatToman, STATUS_LABELS, useStore } from "@/lib/store";
import {
  CustomOrderStatus,
  MachineType,
  MaterialPreset,
  ShapePattern,
} from "@/types";
import {
  ShieldCheck,
  TrendingUp,
  Package,
  PenTool,
  ShoppingBag,
  Plus,
  Trash2,
  Save,
  CheckCircle2,
} from "lucide-react";

type AdminTab = "custom-orders" | "products" | "store-orders";

export default function AdminPanelPage() {
  const {
    products,
    orders,
    customRequests,
    addProduct,
    deleteProduct,
    updateProductPrice,
    updateCustomRequest,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>("custom-orders");
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // New Product Form State
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState(CATEGORIES[1]);
  const [newPrice, setNewPrice] = useState("220000");
  const [newDimensions, setNewDimensions] = useState("1000 × 1000 mm");
  const [newThickness, setNewThickness] = useState("3 میلی‌متر");
  const [newPattern, setNewPattern] = useState<ShapePattern>("islamic");
  const [newMaterial, setNewMaterial] = useState<MaterialPreset>("brass");
  const [newMachine, setNewMachine] = useState<MachineType>("لیزر فایبر");

  const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);
  const totalDownloads = products.reduce((sum, p) => sum + p.downloads, 0);
  const activeCustomCount = customRequests.filter(
    (r) => r.status !== "completed"
  ).length;

  const notify = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addProduct({
      title: newTitle,
      slug: `custom-${Date.now()}`,
      category: newCategory,
      price: Number(newPrice) || 150000,
      dimensions: newDimensions,
      recommendedThickness: newThickness,
      formats: ["DXF", "DWG", "SVG"],
      machines: [newMachine],
      pattern: newPattern,
      defaultMaterial: newMaterial,
      cutReady: true,
      description: "طرح اضافه‌شده از پنل مدیریت tarhdxf با خطوط کاملاً بسته.",
    });
    setNewTitle("");
    notify("طرح جدید با موفقیت به فروشگاه اضافه شد!");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Admin Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-3xl border border-amber-500/20 bg-gradient-to-l from-[#120f09] to-[#0b0e15] p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-500/40 bg-amber-500/15">
            <ShieldCheck className="h-6 w-6 text-amber-400" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white">
              پنل مدیریت جامع tarhdxf
            </h1>
            <p className="text-xs sm:text-sm text-gray-400">
              مدیریت سفارشات طراحی اختصاصی مشتریان، کاتالوگ محصولات DXF و فروش‌ها
            </p>
          </div>
        </div>

        {savedNotice && (
          <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            {savedNotice}
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "فروش کل ثبت‌شده",
            value: formatToman(totalRevenue),
            icon: TrendingUp,
            accent: "text-emerald-400",
          },
          {
            label: "سفارشات اختصاصی فعال",
            value: `${activeCustomCount} سفارش`,
            icon: PenTool,
            accent: "text-cyan-400",
          },
          {
            label: "تعداد طرح‌های کاتالوگ",
            value: `${products.length} طرح`,
            icon: Package,
            accent: "text-amber-400",
          },
          {
            label: "مجموع دانلودهای موفق",
            value: new Intl.NumberFormat("fa-IR").format(totalDownloads),
            icon: ShoppingBag,
            accent: "text-purple-400",
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-white/10 bg-[#0b0e15] p-5 flex items-center justify-between"
          >
            <div className="space-y-1">
              <span className="text-xs text-gray-400">{kpi.label}</span>
              <div className="text-lg font-black text-white">{kpi.value}</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <kpi.icon className={`h-5 w-5 ${kpi.accent}`} />
            </div>
          </div>
        ))}
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-4">
        <button
          type="button"
          onClick={() => setActiveTab("custom-orders")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
            activeTab === "custom-orders"
              ? "bg-cyan-400 text-black"
              : "border border-white/10 bg-white/5 text-gray-300 hover:bg-white/10"
          }`}
        >
          <PenTool className="h-4 w-4" />
          مدیریت سفارشات طراحی اختصاصی ({customRequests.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("products")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
            activeTab === "products"
              ? "bg-amber-500 text-black"
              : "border border-white/10 bg-white/5 text-gray-300 hover:bg-white/10"
          }`}
        >
          <Package className="h-4 w-4" />
          مدیریت محصولات فروشگاه ({products.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("store-orders")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
            activeTab === "store-orders"
              ? "bg-white text-black"
              : "border border-white/10 bg-white/5 text-gray-300 hover:bg-white/10"
          }`}
        >
          <ShoppingBag className="h-4 w-4" />
          سفارشات فروشگاهی ({orders.length})
        </button>
      </div>

      {/* TAB 1: CUSTOM DESIGN ORDERS MANAGEMENT */}
      {activeTab === "custom-orders" && (
        <div className="space-y-4">
          {customRequests.map((req) => (
            <CustomRequestAdminCard
              key={req.id}
              req={req}
              onSave={(patch) => {
                updateCustomRequest(req.id, patch);
                notify(`تغییرات سفارش ${req.id} ذخیره و برای مشتری بروزرسانی شد.`);
              }}
            />
          ))}
        </div>
      )}

      {/* TAB 2: PRODUCTS MANAGEMENT */}
      {activeTab === "products" && (
        <div className="space-y-8">
          {/* Add Product Form */}
          <form
            onSubmit={handleAddProduct}
            className="rounded-3xl border border-white/10 bg-[#0b0e15] p-6 space-y-4"
          >
            <h2 className="text-base font-extrabold text-white flex items-center gap-2">
              <Plus className="h-5 w-5 text-amber-400" />
              افزودن طرح DXF جدید به فروشگاه
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <input
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="عنوان طرح (مثلاً پنل مشبک موج)"
                className="sm:col-span-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              />

              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="rounded-xl border border-white/10 bg-[#101521] px-3.5 py-2.5 text-sm text-white focus:outline-none"
              >
                {CATEGORIES.filter((c) => c !== "همه طرح‌ها").map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <input
                type="number"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                placeholder="قیمت (تومان)"
                className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white focus:outline-none"
              />

              <input
                value={newDimensions}
                onChange={(e) => setNewDimensions(e.target.value)}
                placeholder="ابعاد"
                dir="ltr"
                className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white text-right font-[family-name:var(--font-mono)] focus:outline-none"
              />

              <input
                value={newThickness}
                onChange={(e) => setNewThickness(e.target.value)}
                placeholder="ضخامت پیشنهادی"
                className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-sm text-white focus:outline-none"
              />

              <select
                value={newPattern}
                onChange={(e) => setNewPattern(e.target.value as ShapePattern)}
                className="rounded-xl border border-white/10 bg-[#101521] px-3.5 py-2.5 text-sm text-white focus:outline-none"
              >
                <option value="islamic">الگوی سه‌بعدی: اسلیمی</option>
                <option value="mandala">الگوی سه‌بعدی: ماندالا</option>
                <option value="geometric">الگوی سه‌بعدی: هندسی</option>
                <option value="gate">الگوی سه‌بعدی: درب پارامتریک</option>
                <option value="mountain">الگوی سه‌بعدی: تابلو کوهستان</option>
                <option value="clock">الگوی سه‌بعدی: ساعت</option>
              </select>

              <select
                value={newMaterial}
                onChange={(e) => setNewMaterial(e.target.value as MaterialPreset)}
                className="rounded-xl border border-white/10 bg-[#101521] px-3.5 py-2.5 text-sm text-white focus:outline-none"
              >
                <option value="brass">متریال پیش‌فرض: برنج طلایی</option>
                <option value="steel">متریال پیش‌فرض: استیل</option>
                <option value="blackIron">متریال پیش‌فرض: آهن مشکی</option>
                <option value="walnut">متریال پیش‌فرض: چوب گردو</option>
                <option value="neonAcrylic">متریال پیش‌فرض: پلکسی نئون</option>
              </select>

              <select
                value={newMachine}
                onChange={(e) => setNewMachine(e.target.value as MachineType)}
                className="rounded-xl border border-white/10 bg-[#101521] px-3.5 py-2.5 text-sm text-white focus:outline-none"
              >
                <option value="لیزر فایبر">لیزر فایبر</option>
                <option value="لیزر CO2">لیزر CO2</option>
                <option value="CNC روتر">CNC روتر</option>
                <option value="پلاسما">پلاسما</option>
              </select>

              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-black hover:bg-amber-400 transition cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                انتشار در فروشگاه
              </button>
            </div>
          </form>

          {/* Products Table */}
          <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0b0e15]">
            <table className="w-full text-right text-sm">
              <thead className="border-b border-white/10 bg-white/[0.03] text-xs text-gray-400">
                <tr>
                  <th className="p-4">نام طرح</th>
                  <th className="p-4">دسته‌بندی</th>
                  <th className="p-4">ابعاد</th>
                  <th className="p-4">دانلود</th>
                  <th className="p-4">قیمت (تومان)</th>
                  <th className="p-4">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-white/[0.02]">
                    <td className="p-4 font-semibold text-white">{p.title}</td>
                    <td className="p-4 text-xs text-gray-400">{p.category}</td>
                    <td
                      dir="ltr"
                      className="p-4 text-xs font-[family-name:var(--font-mono)] text-cyan-300 text-right"
                    >
                      {p.dimensions}
                    </td>
                    <td className="p-4 text-xs text-gray-300">{p.downloads}</td>
                    <td className="p-4">
                      <input
                        type="number"
                        defaultValue={p.price}
                        onBlur={(e) => {
                          const val = Number(e.target.value);
                          if (val > 0 && val !== p.price) {
                            updateProductPrice(p.id, val);
                            notify(`قیمت «${p.title}» بروزرسانی شد.`);
                          }
                        }}
                        className="w-28 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-amber-300 focus:border-amber-400 focus:outline-none"
                      />
                    </td>
                    <td className="p-4">
                      <button
                        type="button"
                        onClick={() => {
                          deleteProduct(p.id);
                          notify("محصول حذف شد.");
                        }}
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-rose-500/15 hover:text-rose-400 transition cursor-pointer"
                        title="حذف طرح"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: STORE ORDERS */}
      {activeTab === "store-orders" && (
        <div className="space-y-3">
          {orders.map((order) => (
            <div
              key={order.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#0b0e15] p-5"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-[family-name:var(--font-mono)] text-xs font-bold text-amber-400">
                    {order.id}
                  </span>
                  <span className="text-sm font-bold text-white">
                    {order.customerName}
                  </span>
                </div>
                <p className="text-xs text-gray-400">
                  اقلام: {order.items.map((i) => i.title).join("، ")}
                </p>
              </div>
              <div className="text-left">
                <div className="text-sm font-extrabold text-emerald-400">
                  {formatToman(order.total)}
                </div>
                <div className="text-[11px] text-gray-500">{order.createdAt}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function CustomRequestAdminCard({
  req,
  onSave,
}: {
  req: ReturnType<typeof useStore>["customRequests"][number];
  onSave: (patch: {
    status: CustomOrderStatus;
    quotedPrice?: number;
    designerNote?: string;
    readyFileName?: string;
  }) => void;
}) {
  const [status, setStatus] = useState<CustomOrderStatus>(req.status);
  const [quotedPrice, setQuotedPrice] = useState(
    String(req.quotedPrice ?? req.budget)
  );
  const [designerNote, setDesignerNote] = useState(req.designerNote ?? "");
  const [readyFileName, setReadyFileName] = useState(req.readyFileName ?? "");

  const st = STATUS_LABELS[status];

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0b0e15] p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-[family-name:var(--font-mono)] text-xs font-bold text-cyan-400">
              {req.id}
            </span>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${st.color}`}
            >
              {st.label}
            </span>
            <span className="text-xs text-gray-400">
              مشتری: <strong className="text-white">{req.customerName}</strong> (
              {req.customerPhone})
            </span>
          </div>
          <h3 className="text-base font-bold text-white">{req.title}</h3>
          <p className="text-xs text-gray-400">
            {req.machine} • {req.material} ({req.thickness}) • ابعاد:{" "}
            <span dir="ltr" className="font-[family-name:var(--font-mono)]">
              {req.dimensions}
            </span>{" "}
            • بودجه مشتری: {formatToman(req.budget)}
          </p>
          {req.description && (
            <p className="text-xs text-gray-300 pt-1">{req.description}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4 border-t border-white/10 pt-4">
        <div className="space-y-1">
          <label className="text-[11px] text-gray-400">تغییر وضعیت</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as CustomOrderStatus)}
            className="w-full rounded-xl border border-white/10 bg-[#101521] px-3 py-2 text-xs text-white focus:outline-none"
          >
            <option value="pending">در انتظار بررسی</option>
            <option value="designing">در حال طراحی</option>
            <option value="review">آماده تایید مشتری</option>
            <option value="completed">تحویل نهایی شده</option>
          </select>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] text-gray-400">قیمت اعلامی (تومان)</label>
          <input
            type="number"
            value={quotedPrice}
            onChange={(e) => setQuotedPrice(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-amber-300 focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] text-gray-400">نام فایل آماده برای دانلود مشتری</label>
          <input
            value={readyFileName}
            onChange={(e) => setReadyFileName(e.target.value)}
            placeholder="مثلاً: final-design.dxf"
            dir="ltr"
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-emerald-300 text-right font-[family-name:var(--font-mono)] focus:outline-none"
          />
        </div>

        <div className="flex items-end">
          <button
            type="button"
            onClick={() =>
              onSave({
                status,
                quotedPrice: Number(quotedPrice) || undefined,
                designerNote: designerNote || undefined,
                readyFileName: readyFileName.trim() || undefined,
              })
            }
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-cyan-400 px-4 py-2 text-xs font-bold text-black hover:bg-cyan-300 transition cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            ذخیره و ارسال به مشتری
          </button>
        </div>

        <div className="sm:col-span-4 space-y-1">
          <label className="text-[11px] text-gray-400">یادداشت یا پاسخ به مشتری</label>
          <input
            value={designerNote}
            onChange={(e) => setDesignerNote(e.target.value)}
            placeholder="توضیحات طراح درباره فایل، زمان تحویل یا اصلاحات..."
            className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import { CATEGORIES } from "@/data/mockData";
import {
  formatToman,
  ORDER_STATUS_LABELS,
  STATUS_LABELS,
  useStore,
} from "@/lib/store";
import {
  CustomOrderStatus,
  MachineType,
  OrderStatus,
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
  CheckCircle2,
  XCircle,
  Tag,
  CreditCard,
  Lock,
  LogOut,
  Users,
} from "lucide-react";

type AdminTab =
  | "orders"
  | "products"
  | "coupons"
  | "custom-orders"
  | "settings";

export default function AdminPanelPage() {
  const {
    products,
    orders,
    customRequests,
    coupons,
    paymentSettings,
    users,
    isAdminAuthenticated,
    loginAdmin,
    logoutAdmin,
    updateOrderStatus,
    addProduct,
    updateProduct,
    deleteProduct,
    addCoupon,
    toggleCoupon,
    deleteCoupon,
    updatePaymentSettings,
    updateCustomRequest,
  } = useStore();

  const [adminPass, setAdminPass] = useState("");
  const [authErr, setAuthErr] = useState("");
  const [activeTab, setActiveTab] = useState<AdminTab>("orders");
  const [orderFilter, setOrderFilter] = useState<"all" | OrderStatus>("all");
  const [notice, setNotice] = useState<string | null>(null);

  // New Product State
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState(CATEGORIES[1]);
  const [newPrice, setNewPrice] = useState("220000");
  const [newDimensions, setNewDimensions] = useState("1000 × 1000 mm");
  const [newThickness, setNewThickness] = useState("3 میلی‌متر");
  const [newCatalogName, setNewCatalogName] = useState("دکوراتیو");
  const [newPreviewImage, setNewPreviewImage] = useState("/tarhdxf/previews/new-001.jpg");
  const [newPattern, setNewPattern] = useState<ShapePattern>("islamic");
  const [newMachine, setNewMachine] = useState<MachineType>("لیزر فایبر");

  // New Coupon State
  const [couponCode, setCouponCode] = useState("");
  const [couponPercent, setCouponPercent] = useState("15");

  // Payment Settings State
  const [cardNumber, setCardNumber] = useState(paymentSettings.cardNumber);
  const [cardHolder, setCardHolder] = useState(paymentSettings.cardHolder);
  const [bankName, setBankName] = useState(paymentSettings.bankName);
  const [snappPayEnabled, setSnappPayEnabled] = useState(paymentSettings.snappPayEnabled);
  const [snappPayMerchantId, setSnappPayMerchantId] = useState(
    paymentSettings.snappPayMerchantId || ""
  );
  const [digipayEnabled, setDigipayEnabled] = useState(paymentSettings.digipayEnabled);
  const [digipayMerchantId, setDigipayMerchantId] = useState(
    paymentSettings.digipayMerchantId || ""
  );

  const notify = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3000);
  };

  if (!isAdminAuthenticated) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-md items-center justify-center px-4 py-12">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!loginAdmin(adminPass)) {
              setAuthErr("رمز عبور مدیریت اشتباه است.");
            } else {
              setAuthErr("");
              setAdminPass("");
            }
          }}
          className="w-full rounded-3xl border border-white/15 bg-[#0b0e15] p-7 shadow-2xl space-y-5"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-black text-white">ورود به پنل مدیریت</h1>
              <p className="text-xs text-gray-400">بخش اختصاصی مدیر فروشگاه tarhdxf</p>
            </div>
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1.5">رمز عبور مدیر</label>
            <input
              type="password"
              required
              value={adminPass}
              onChange={(e) => setAdminPass(e.target.value)}
              placeholder="رمز عبور را وارد کنید..."
              className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white focus:border-amber-500/50 focus:outline-none"
            />
            <p className="mt-2 text-[11px] text-gray-500">
              رمز پیش‌فرض برای تست: <span className="font-[family-name:var(--font-mono)] text-amber-300">tarh1405</span>
            </p>
          </div>

          {authErr && <p className="text-xs text-rose-400">{authErr}</p>}

          <button
            type="submit"
            className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 py-3 text-sm font-bold text-black hover:brightness-110 transition cursor-pointer"
          >
            ورود به پیشخوان مدیریت
          </button>
        </form>
      </div>
    );
  }

  const paidRevenue = orders
    .filter((o) => o.status === "paid")
    .reduce((sum, o) => sum + o.total, 0);
  const pendingOrdersCount = orders.filter(
    (o) => o.status === "pending_verification"
  ).length;
  const filteredOrders =
    orderFilter === "all"
      ? orders
      : orders.filter((o) => o.status === orderFilter);

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addProduct({
      title: newTitle.trim(),
      slug: `custom-${Date.now()}`,
      category: newCategory,
      catalogName: newCatalogName.trim() || newCategory,
      previewImage: newPreviewImage.trim() || undefined,
      price: Number(newPrice) || 150000,
      dimensions: newDimensions,
      recommendedThickness: newThickness,
      formats: ["DXF", "DWG", "SVG"],
      machines: [newMachine],
      pattern: newPattern,
      defaultMaterial: "brass",
      cutReady: true,
      description: "طرح آماده برش با خطوط کاملاً بسته و بهینه‌شده برای دستگاه‌های کارگاهی.",
    });
    setNewTitle("");
    notify("محصول جدید با موفقیت به فروشگاه اضافه شد.");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-7">
      {/* Top Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-white/10 pb-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-400">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">
              پیشخوان مدیریت فروشگاه (WooCommerce Mode)
            </h1>
            <p className="text-xs text-gray-400 mt-0.5">
              تایید پرداخت‌های کارت‌به‌کارت، مدیریت محصولات، کدهای تخفیف و سفارش‌های اختصاصی
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={logoutAdmin}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-gray-300 hover:text-white cursor-pointer self-start sm:self-auto"
        >
          <LogOut className="h-3.5 w-3.5" />
          خروج مدیر
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-[#0b0e15] p-5">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>درآمد تاییدشده</span>
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-black text-emerald-400 tabular-nums">
            {formatToman(paidRevenue)}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/[0.06] p-5">
          <div className="flex items-center justify-between text-xs text-amber-200">
            <span>در انتظار تایید کارت‌به‌کارت</span>
            <CreditCard className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-black text-amber-400 tabular-nums">
            {pendingOrdersCount.toLocaleString("fa-IR")} سفارش
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0b0e15] p-5">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>محصولات کاتالوگ</span>
            <Package className="h-4 w-4 text-cyan-400" />
          </div>
          <p className="mt-2 text-2xl font-black text-white tabular-nums">
            {products.length.toLocaleString("fa-IR")} طرح
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0b0e15] p-5">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>کاربران ثبت‌نام‌شده</span>
            <Users className="h-4 w-4 text-purple-400" />
          </div>
          <p className="mt-2 text-2xl font-black text-white tabular-nums">
            {users.length.toLocaleString("fa-IR")} کاربر
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          {
            id: "orders",
            label: `سفارش‌ها و تایید پرداخت (${pendingOrdersCount})`,
            icon: ShoppingBag,
          },
          { id: "products", label: "محصولات و قیمت‌ها", icon: Package },
          { id: "coupons", label: "کدهای تخفیف", icon: Tag },
          { id: "custom-orders", label: "طراحی اختصاصی", icon: PenTool },
          { id: "settings", label: "تنظیمات کارت‌به‌کارت", icon: CreditCard },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id as AdminTab)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
              activeTab === t.id
                ? "bg-amber-500 text-black"
                : "border border-white/10 bg-white/5 text-gray-300 hover:text-white"
            }`}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
          </button>
        ))}
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-bold text-emerald-300">
          {notice}
        </div>
      )}

      {/* TAB 1: ORDERS & CARD-TO-CARD VERIFICATION */}
      {activeTab === "orders" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {[
              { id: "all", label: "همه سفارش‌ها" },
              { id: "pending_verification", label: "در انتظار تایید" },
              { id: "paid", label: "تاییدشده" },
              { id: "rejected", label: "ردشده" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setOrderFilter(f.id as "all" | OrderStatus)}
                className={`rounded-lg px-3 py-1.5 font-semibold cursor-pointer ${
                  orderFilter === f.id
                    ? "bg-cyan-400 text-black"
                    : "border border-white/10 bg-white/5 text-gray-300"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredOrders.map((order) => {
              const st = ORDER_STATUS_LABELS[order.status];
              return (
                <div
                  key={order.id}
                  className="rounded-2xl border border-white/10 bg-[#0b0e15] p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-[family-name:var(--font-mono)] text-sm font-bold text-amber-300">
                          {order.id}
                        </span>
                        <span className="text-sm font-bold text-white">
                          {order.customerName}
                        </span>
                        <span className="text-xs text-gray-400">
                          ({order.customerPhone})
                        </span>
                      </div>
                      <p className="text-xs text-gray-400">
                        کد پیگیری بانکی:{" "}
                        <strong className="font-[family-name:var(--font-mono)] text-cyan-300">
                          {order.trackingCode}
                        </strong>{" "}
                        • ۴ رقم آخر کارت:{" "}
                        <strong className="font-[family-name:var(--font-mono)] text-white">
                          {order.cardLast4}
                        </strong>{" "}
                        • تاریخ: {order.createdAt}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className="text-base font-black text-amber-400 tabular-nums">
                        {formatToman(order.total)}
                      </span>
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-semibold ${st.badge}`}
                      >
                        {st.label}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-gray-300">
                      اقلام: {order.items.map((i) => i.title).join("، ")}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {order.status !== "paid" && (
                        <button
                          type="button"
                          onClick={() => {
                            updateOrderStatus(order.id, "paid");
                            notify(`پرداخت سفارش ${order.id} تایید و لینک دانلود آزاد شد!`);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-black hover:bg-emerald-400 cursor-pointer"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          تایید پرداخت و آزادسازی دانلود
                        </button>
                      )}
                      {order.status !== "rejected" && (
                        <button
                          type="button"
                          onClick={() => {
                            updateOrderStatus(
                              order.id,
                              "rejected",
                              "فیش واریزی در حساب یافت نشد."
                            );
                            notify(`سفارش ${order.id} رد شد.`);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                        >
                          <XCircle className="h-4 w-4" />
                          رد پرداخت
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCTS (WOOCOMMERCE STYLE) */}
      {activeTab === "products" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAddProduct}
            className="lg:col-span-4 rounded-2xl border border-white/10 bg-[#0b0e15] p-5 space-y-3 h-fit"
          >
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Plus className="h-4 w-4 text-amber-400" />
              افزودن محصول جدید
            </h2>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="عنوان طرح DXF *"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#0d1118] px-3 py-2 text-xs text-white"
            >
              {CATEGORIES.filter((c) => c !== "همه طرح‌ها").map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                placeholder="قیمت (تومان)"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                value={newCatalogName}
                onChange={(e) => setNewCatalogName(e.target.value)}
                placeholder="نام کاتالوگ"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={newDimensions}
                onChange={(e) => setNewDimensions(e.target.value)}
                placeholder="ابعاد"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                value={newThickness}
                onChange={(e) => setNewThickness(e.target.value)}
                placeholder="ضخامت"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              />
            </div>
            <input
              type="text"
              value={newPreviewImage}
              onChange={(e) => setNewPreviewImage(e.target.value)}
              placeholder="مسیر عکس پیش‌نمایش JPEG"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              dir="ltr"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newMachine}
                onChange={(e) => setNewMachine(e.target.value as MachineType)}
                className="w-full rounded-xl border border-white/10 bg-[#0d1118] px-3 py-2 text-xs text-white"
              >
                <option value="لیزر فایبر">لیزر فایبر</option>
                <option value="لیزر CO2">لیزر CO2</option>
                <option value="CNC روتر">CNC روتر</option>
                <option value="پلاسما">پلاسما</option>
              </select>
              <select
                value={newPattern}
                onChange={(e) => setNewPattern(e.target.value as ShapePattern)}
                className="w-full rounded-xl border border-white/10 bg-[#0d1118] px-3 py-2 text-xs text-white"
              >
                <option value="islamic">اسلیمی</option>
                <option value="mandala">ماندالا</option>
                <option value="gate">درب</option>
                <option value="geometric">هندسی</option>
                <option value="mountain">تابلو</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-black hover:bg-amber-400 cursor-pointer"
            >
              انتشار محصول
            </button>
          </form>

          <div className="lg:col-span-8 space-y-2.5">
            {products.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0b0e15] p-3.5"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  {p.previewImage && (
                    <img
                      src={p.previewImage}
                      alt={p.title}
                      className="h-12 w-14 rounded-lg object-cover border border-white/10 shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <input
                      type="text"
                      value={p.title}
                      onChange={(e) =>
                        updateProduct(p.id, { title: e.target.value })
                      }
                      className="w-full bg-transparent text-sm font-bold text-white focus:outline-none focus:underline"
                    />
                    <p className="text-[11px] text-gray-400">
                      {p.category} • {p.downloads} دانلود
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={p.price}
                    onChange={(e) =>
                      updateProduct(p.id, { price: Number(e.target.value) || 0 })
                    }
                    className="w-28 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-amber-300 tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      deleteProduct(p.id);
                      notify("محصول حذف شد.");
                    }}
                    className="rounded-lg p-2 text-gray-400 hover:bg-rose-500/15 hover:text-rose-400 cursor-pointer"
                    title="حذف محصول"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: COUPONS */}
      {activeTab === "coupons" && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addCoupon(couponCode, Number(couponPercent) || 10);
              setCouponCode("");
              notify("کد تخفیف اضافه شد.");
            }}
            className="md:col-span-4 rounded-2xl border border-white/10 bg-[#0b0e15] p-5 space-y-3 h-fit"
          >
            <h2 className="text-base font-bold text-white">ساخت کد تخفیف</h2>
            <input
              type="text"
              required
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              placeholder="کد (مثلاً EID20)"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
              dir="ltr"
            />
            <input
              type="number"
              min={1}
              max={90}
              value={couponPercent}
              onChange={(e) => setCouponPercent(e.target.value)}
              placeholder="درصد تخفیف"
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-black cursor-pointer"
            >
              ذخیره کد تخفیف
            </button>
          </form>

          <div className="md:col-span-8 space-y-2.5">
            {coupons.map((c) => (
              <div
                key={c.code}
                className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#0b0e15] p-4"
              >
                <div>
                  <span className="font-[family-name:var(--font-mono)] text-sm font-bold text-cyan-300">
                    {c.code}
                  </span>
                  <span className="mr-3 text-xs text-gray-400">
                    {c.percent}٪ تخفیف
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleCoupon(c.code)}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer ${
                      c.active
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-white/5 text-gray-400"
                    }`}
                  >
                    {c.active ? "فعال" : "غیرفعال"}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCoupon(c.code)}
                    className="rounded-lg p-1.5 text-gray-400 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: CUSTOM DESIGN REQUESTS */}
      {activeTab === "custom-orders" && (
        <div className="space-y-3">
          {customRequests.map((req) => {
            const st = STATUS_LABELS[req.status];
            return (
              <div
                key={req.id}
                className="rounded-2xl border border-white/10 bg-[#0b0e15] p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-[family-name:var(--font-mono)] text-xs text-cyan-300">
                      {req.id}
                    </span>
                    <h3 className="text-sm font-bold text-white">{req.title}</h3>
                    <p className="text-xs text-gray-400">
                      {req.customerName} ({req.customerPhone}) • {req.machine} • {req.dimensions}
                    </p>
                  </div>
                  <span className={`rounded-full border px-3 py-1 text-xs ${st.badge}`}>
                    {st.label}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={req.status}
                    onChange={(e) => {
                      updateCustomRequest(req.id, {
                        status: e.target.value as CustomOrderStatus,
                      });
                      notify("وضعیت سفارش اختصاصی بروزرسانی شد.");
                    }}
                    className="rounded-xl border border-white/10 bg-[#0d1118] px-3 py-1.5 text-xs text-white"
                  >
                    <option value="pending">در انتظار بررسی</option>
                    <option value="designing">در حال طراحی</option>
                    <option value="review">آماده تایید مشتری</option>
                    <option value="completed">تکمیل‌شده</option>
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 5: PAYMENT, BNPL & TOROB SETTINGS */}
      {activeTab === "settings" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updatePaymentSettings({
                cardNumber,
                cardHolder,
                bankName,
                snappPayEnabled,
                snappPayMerchantId,
                digipayEnabled,
                digipayMerchantId,
              });
              notify("تنظیمات کارت‌به‌کارت، اسنپ‌پی و دیجی‌پی ذخیره شد.");
            }}
            className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#0b0e15] p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-white">
              تنظیمات درگاه‌های پرداخت (کارت‌به‌کارت، اسنپ‌پی و دیجی‌پی)
            </h2>
            <div>
              <label className="block text-xs text-gray-400 mb-1">شماره کارت / حساب جهت واریز</label>
              <input
                type="text"
                required
                dir="ltr"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white font-[family-name:var(--font-mono)]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-400 mb-1">نام صاحب حساب</label>
                <input
                  type="text"
                  required
                  value={cardHolder}
                  onChange={(e) => setCardHolder(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">نام بانک</label>
                <input
                  type="text"
                  required
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white"
                />
              </div>
            </div>

            <div className="border-t border-white/10 pt-4 space-y-3">
              <label className="flex items-center justify-between text-xs font-bold text-white cursor-pointer">
                <span>فعال‌سازی پرداخت اقساطی اسنپ‌پی (SnappPay)</span>
                <input
                  type="checkbox"
                  checked={snappPayEnabled}
                  onChange={(e) => setSnappPayEnabled(e.target.checked)}
                  className="h-4 w-4 accent-amber-500"
                />
              </label>
              <input
                type="text"
                dir="ltr"
                value={snappPayMerchantId}
                onChange={(e) => setSnappPayMerchantId(e.target.value)}
                placeholder="SnappPay Merchant ID / Client ID (پس از دریافت از پنل پذیرندگان)"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs text-white"
              />
            </div>

            <div className="border-t border-white/10 pt-4 space-y-3">
              <label className="flex items-center justify-between text-xs font-bold text-white cursor-pointer">
                <span>فعال‌سازی پرداخت اعتباری دیجی‌پی (DigiPay)</span>
                <input
                  type="checkbox"
                  checked={digipayEnabled}
                  onChange={(e) => setDigipayEnabled(e.target.checked)}
                  className="h-4 w-4 accent-amber-500"
                />
              </label>
              <input
                type="text"
                dir="ltr"
                value={digipayMerchantId}
                onChange={(e) => setDigipayMerchantId(e.target.value)}
                placeholder="DigiPay Merchant / API Key (پس از دریافت از دیجی‌پی)"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs text-white"
              />
            </div>

            <button
              type="submit"
              className="rounded-xl bg-amber-500 px-6 py-2.5 text-xs font-bold text-black hover:bg-amber-400 cursor-pointer"
            >
              ذخیره تنظیمات پرداخت
            </button>
          </form>

          {/* Torob Integration Box */}
          <div className="lg:col-span-5 rounded-2xl border border-cyan-500/30 bg-[#0b0e15] p-6 space-y-4 h-fit">
            <h2 className="text-base font-bold text-cyan-300">
              اتصال مستقیم به ترب (Torob Product Feed)
            </h2>
            <p className="text-xs leading-6 text-gray-300">
              فید استاندارد محصولات شما به فرمت JSON برای ربات ترب آماده شده است. پس از ثبت فروشگاه در پنل پذیرندگان ترب (`panel.torob.com`)، آدرس زیر را در بخش فید محصولات وارد کنید:
            </p>
            <div
              dir="ltr"
              className="rounded-xl border border-white/10 bg-black/50 p-3 font-[family-name:var(--font-mono)] text-[11px] text-amber-300 break-all"
            >
              https://alisayadiir-bot.github.io/tarhdxf/torob-products.json
            </div>
            <p className="text-[11px] text-gray-400 leading-6">
              شامل تمام {products.length} طرح کاتالوگ با قیمت، تخفیف، وضعیت موجودی (instock) و لینک تصویر پیش‌نمایش JPEG.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

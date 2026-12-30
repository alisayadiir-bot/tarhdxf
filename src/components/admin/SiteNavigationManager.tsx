"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { getCategoryByName } from "@/data/categories";
import { getAdminClient } from "@/lib/adminAuth";
import { getSupabaseConfig } from "@/lib/db";
import { getCatalogNavigation, getInfoPages, getResourceNavigation } from "@/lib/siteNavigation";

const fieldClass = "min-h-10 rounded-lg border border-white/15 bg-[#151a24] px-3 text-sm text-white";

export default function SiteNavigationManager() {
  const { siteConfig, customPages, updateSiteConfig, products, paymentSettings, syncStatus } = useStore();
  const [checking, setChecking] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [editedId, setEditedId] = useState("");
  const [editedLabel, setEditedLabel] = useState("");
  const [message, setMessage] = useState("");
  const categories = getCatalogNavigation(siteConfig.categoryNavigation);
  const productCounts = new Map<string, number>();
  for (const { category } of products) productCounts.set(category, (productCounts.get(category) ?? 0) + 1);
  const pages = getInfoPages(customPages, true);
  const parents = siteConfig.pageParents ?? {};
  const resources = getResourceNavigation(siteConfig.resourceNavigation);
  const saveResource = (id: string, patch: { label?: string; hidden?: boolean }) => {
    updateSiteConfig({ resourceNavigation: resources.map((entry) => entry.id === id ? { ...entry, ...patch } : entry) });
  };

  function saveCategory(id: string, patch: Partial<(typeof categories)[number]>) {
    const category = categories.find((entry) => entry.id === id);
    if (!category) return;
    const settings = siteConfig.categoryNavigation ?? [];
    updateSiteConfig({
      categoryNavigation: [...settings.filter((entry) => entry.id !== id), { ...category, ...patch }],
    });
  }

  async function removeCategory(id: string, label: string) {
    if (checking || syncStatus === "saving" || getCategoryByName(id)) return;
    if (categories.some(entry => entry.parentId === id) || productCounts.has(id)) return;
    const cfg = getSupabaseConfig(paymentSettings);
    if (!cfg) { setMessage("ابتدا اتصال به پایگاه داده را بررسی کنید."); return; }
    if (!window.confirm(`دستهٔ «${label}» حذف شود؟ هیچ محصولی حذف نمی‌شود.`)) return;
    setChecking(id);
    setMessage("");
    try {
      // The working catalog can be cached or paginated. Verify against the full catalog.
      const { count, error } = await getAdminClient(cfg).from("products")
        .select("id", { count: "exact", head: true }).eq("data->>category", id);
      if (error || count == null) throw new Error();
      if (count > 0) {
        setMessage(`دستهٔ «${label}» هنوز محصول دارد. ابتدا محصولاتش را منتقل کنید.`);
        return;
      }
      updateSiteConfig({ categoryNavigation: (siteConfig.categoryNavigation ?? []).filter(entry => entry.id !== id) });
      setEditedId("");
    } catch {
      setMessage("بررسی دسته در پایگاه داده ناموفق بود. دسته حفظ شد.");
    } finally {
      setChecking("");
    }
  }

  return (
    <fieldset disabled={Boolean(checking)} className="min-w-0 space-y-5">
      <section className="space-y-4 rounded-2xl border border-white/10 bg-[#0b0e15] p-4 sm:p-5">
        <h2 className="font-bold text-white">صفحه‌های آموزشی و کارگاه در منوی دسته‌بندی</h2>
        <p className="text-sm text-gray-300">نام نمایشی و نمایش هر پیوند را در منوی بالای سایت تنظیم کنید.</p>
        {resources.map((entry) => <div key={entry.id} className="flex flex-wrap items-center gap-3 border-b border-white/10 pb-3">
          <input aria-label={`نام پیوند ${entry.id}`} defaultValue={entry.label} className={fieldClass}
            onBlur={(event) => { const label = event.target.value.trim(); if (label && label !== entry.label) saveResource(entry.id, { label }); }} />
          <label className="flex items-center gap-2 text-sm text-gray-300">
            <input type="checkbox" checked={!entry.hidden} onChange={(event) => saveResource(entry.id, { hidden: !event.target.checked })} /> نمایش در منو
          </label>
          <a href={entry.href} target="_blank" rel="noopener noreferrer" className="text-xs text-cyan-200">مشاهده</a>
        </div>)}
      </section>
      <section className="space-y-4 rounded-2xl border border-white/10 bg-[#0b0e15] p-4 sm:p-5">
        <h2 className="font-bold text-white">دسته‌های فروشگاه</h2>
        <p className="text-sm text-gray-300">نام نمایشی و دستهٔ مادر را تنظیم کنید. دستهٔ مادر در کاتالوگ طرح‌های زیرمجموعه را هم نشان می‌دهد.</p>
        <p className="text-xs leading-6 text-gray-400">برای حذف دستهٔ سفارشی، ابتدا محصولات را از بخش «محصولات» گروهی منتقل کنید و زیرمجموعه‌ها را مستقل کنید. دسته‌های اصلی صفحهٔ ثابت دارند و می‌توانید نمایش آن‌ها را خاموش کنید.</p>
        <form className="flex flex-wrap gap-2" onSubmit={(event) => {
          event.preventDefault();
          const label = newCategory.trim();
          if (!label || label === "همه طرح‌ها") return;
          if (categories.some((category) => category.id === label || category.label === label)) {
            setMessage("این نام قبلاً ثبت شده است.");
            return;
          }
          updateSiteConfig({ categoryNavigation: [...(siteConfig.categoryNavigation ?? []), { id: label, label }] });
          setNewCategory("");
          setMessage("");
        }}>
          <input required maxLength={70} aria-label="نام دستهٔ جدید" placeholder="نام دستهٔ جدید" className={fieldClass} value={newCategory} onChange={(event) => setNewCategory(event.target.value)} />
          <button className="rounded-lg bg-amber-400 px-3 text-sm font-bold text-black">افزودن دسته</button>
        </form>
        {message && <p role="status" className="text-sm text-amber-300">{message}</p>}
        <div className="divide-y divide-white/10">
          {categories.map((category) => {
            const hasChildren = categories.some((entry) => entry.parentId === category.id);
            const count = productCounts.get(category.id) ?? 0;
            return (
              <div key={category.id} className="flex flex-wrap items-center gap-3 py-3">
                {editedId === category.id ? (
                  <form className="flex flex-wrap gap-2" onSubmit={(event) => {
                    event.preventDefault();
                    const label = editedLabel.trim();
                    if (!label || label === "همه طرح‌ها") return;
                    if (categories.some((entry) => entry.id !== category.id && (entry.label === label || entry.id === label))) {
                      setMessage("این نام قبلاً ثبت شده است.");
                      return;
                    }
                    saveCategory(category.id, { label });
                    setEditedId("");
                    setMessage("");
                  }}>
                    <input required maxLength={70} aria-label="نام نمایشی دسته" className={fieldClass} value={editedLabel} onChange={(event) => setEditedLabel(event.target.value)} />
                    <button className="text-sm font-bold text-amber-300">ذخیره</button>
                    <button type="button" className="text-sm text-gray-300" onClick={() => setEditedId("")}>انصراف</button>
                  </form>
                ) : (
                  <button type="button" className="min-w-32 text-right text-sm font-semibold text-cyan-200" onClick={() => {
                    setEditedId(category.id);
                    setEditedLabel(category.label);
                  }}>{category.label} · ویرایش</button>
                )}
                <select aria-label={`دستهٔ مادر ${category.label}`} className={fieldClass} disabled={hasChildren} value={category.parentId ?? ""} onChange={(event) => saveCategory(category.id, { parentId: event.target.value })}>
                  <option value="">دستهٔ مستقل</option>
                  {categories.filter((entry) => entry.id !== category.id && !entry.parentId).map((entry) => (
                    <option key={entry.id} value={entry.id}>{entry.label}</option>
                  ))}
                </select>
                <label className="flex items-center gap-2 text-sm text-gray-300">
                  <input type="checkbox" checked={!category.hidden} onChange={(event) => saveCategory(category.id, { hidden: !event.target.checked })} />
                  نمایش در منو و فیلتر
                </label>
                <div className="flex items-center gap-3 text-xs sm:ms-auto">
                  <span className="text-gray-400">{count.toLocaleString("fa-IR")} محصول{hasChildren && " · دارای زیردسته"}</span>
                  {getCategoryByName(category.id)
                    ? <span className="text-gray-400">دستهٔ اصلی</span>
                    : <button type="button" aria-label={`حذف دستهٔ ${category.label}`}
                      disabled={Boolean(count) || hasChildren || syncStatus === "saving" || editedId === category.id}
                      className="min-h-10 rounded-lg border border-rose-400/30 px-3 text-rose-200 disabled:cursor-not-allowed disabled:opacity-50"
                      onClick={() => removeCategory(category.id, category.label)}>
                      {checking === category.id ? "بررسی…" : "حذف دسته"}
                    </button>}
                </div>
              </div>
            );
          })}
        </div>
      </section>
      <section className="space-y-4 rounded-2xl border border-white/10 bg-[#0b0e15] p-4 sm:p-5">
        <h2 className="font-bold text-white">صفحه‌های مادر و زیرصفحه‌ها</h2>
        <p className="text-sm text-gray-300">برگهٔ مادر را در بخش «برگه‌ها و صفحات» بسازید و نمایش در هدر را فعال کنید. اینجا می‌توانید برگه‌های سفارشی یا صفحه‌های ثابت را زیر آن قرار دهید.</p>
        {pages.map((page) => (
          <label key={page.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2 text-sm text-white">
            {page.label}
            <select className={fieldClass} value={parents[page.id] ?? ""} disabled={pages.some((child) => parents[child.id] === page.id)} onChange={(event) => {
              const nextParents = { ...parents };
              if (event.target.value) nextParents[page.id] = event.target.value;
              else delete nextParents[page.id];
              updateSiteConfig({ pageParents: nextParents });
            }}>
              <option value="">صفحهٔ مستقل</option>
              {pages.filter((entry) => entry.id !== page.id && !parents[entry.id]).map((entry) => (
                <option key={entry.id} value={entry.id}>{entry.label}</option>
              ))}
            </select>
          </label>
        ))}
      </section>
    </fieldset>
  );
}

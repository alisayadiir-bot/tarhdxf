"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { getCatalogNavigation, getInfoPages, getResourceNavigation } from "@/lib/siteNavigation";

const fieldClass = "min-h-10 rounded-lg border border-white/15 bg-[#151a24] px-3 text-sm text-white";

export default function SiteNavigationManager() {
  const { siteConfig, customPages, updateSiteConfig } = useStore();
  const [newCategory, setNewCategory] = useState("");
  const [editedId, setEditedId] = useState("");
  const [editedLabel, setEditedLabel] = useState("");
  const [message, setMessage] = useState("");
  const categories = getCatalogNavigation(siteConfig.categoryNavigation);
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

  return (
    <div className="space-y-5">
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
            return (
              <div key={category.id} className="flex flex-wrap items-center gap-3 py-3">
                {editedId === category.id ? (
                  <form className="flex flex-wrap gap-2" onSubmit={(event) => {
                    event.preventDefault();
                    const label = editedLabel.trim();
                    if (!label || label === "همه طرح‌ها") return;
                    if (categories.some((entry) => entry.id !== category.id && entry.label === label)) {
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
    </div>
  );
}

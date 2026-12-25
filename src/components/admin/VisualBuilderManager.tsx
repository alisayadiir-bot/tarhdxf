"use client";
import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Copy, Eye, LayoutTemplate, Monitor, Plus, Save, Smartphone, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { VisualWidgetView } from "@/components/VisualBuilderSlot";
import { getVisualBuilder, SLOT_LABELS, WIDGET_LABELS, type BuilderSlot, type VisualBuilderConfig, type VisualWidget, type WidgetType } from "@/lib/visualBuilder";

const fieldClass = "w-full rounded-xl border border-white/15 bg-[#111923] px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400";
const buttonClass = "inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-xs font-bold hover:bg-white/10 disabled:opacity-40";
const slots = Object.keys(SLOT_LABELS) as BuilderSlot[];
const types = Object.keys(WIDGET_LABELS) as WidgetType[];
function newWidget(type: WidgetType, slot: BuilderSlot): VisualWidget {
  return { id: crypto.randomUUID(), type, slot, enabled: true, title: "", text: "", url: "", images: [], color: "#ef394e", html: "", css: "" };
}

export default function VisualBuilderManager() {
  const { siteConfig, updateSiteConfig, syncStatus, lastSyncError, isSupabaseConnected, isAdminAuthenticated } = useStore();
  const [draft, setDraft] = useState<VisualBuilderConfig>(() => getVisualBuilder(siteConfig));
  const [slot, setSlot] = useState<BuilderSlot>("home-top");
  const [type, setType] = useState<WidgetType>("heading");
  const [selected, setSelected] = useState<string | null>(null);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!dirty && !saving) setDraft(getVisualBuilder(siteConfig));
  }, [siteConfig, dirty, saving]);
  useEffect(() => {
    if (!saving) return;
    if (syncStatus === "saved") { setSaving(false); setDirty(false); setMessage("تنظیمات در پایگاه داده ذخیره شد. برای انتشار خروجی استاتیک، بیلد سایت را اجرا کنید."); }
    if (syncStatus === "error") { setSaving(false); setMessage("ذخیره انجام نشد. " + (lastSyncError || "دوباره تلاش کنید.")); }
  }, [saving, syncStatus, lastSyncError]);
  const change = (widgets: VisualWidget[]) => { setDraft({ version: 1, widgets }); setDirty(true); setMessage(""); };
  const patch = (id: string, value: Partial<VisualWidget>) => change(draft.widgets.map(w => w.id === id ? { ...w, ...value } : w));
  const add = () => {
    if (draft.widgets.length >= 100) { setMessage("حداکثر ۱۰۰ ویجت قابل افزودن است."); return; }
    const w = newWidget(type, slot); change([...draft.widgets, w]); setSelected(w.id);
  };
  const move = (id: string, direction: number) => {
    const list = [...draft.widgets], index = list.findIndex(w => w.id === id);
    const inSlot = list.map((w, i) => w.slot === slot ? i : -1).filter(i => i >= 0);
    const target = inSlot[inSlot.indexOf(index) + direction];
    if (target === undefined) return;
    [list[index], list[target]] = [list[target], list[index]]; change(list);
  };
  const save = () => {
    if (!isSupabaseConnected || !isAdminAuthenticated) { setMessage("برای ذخیره به حساب مدیریت و اتصال پایگاه داده نیاز است."); return; }
    setMessage(""); setSaving(true);
    const patchConfig = { ...siteConfig, visualBuilder: draft };
    updateSiteConfig(patchConfig);
  };
  const widgets = draft.widgets.filter(w => w.slot === slot);
  return <section className="space-y-5 rounded-2xl border border-white/10 bg-[#0b0e15] p-4 sm:p-6" dir="rtl">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="flex items-center gap-2 text-xl font-black text-white"><LayoutTemplate className="text-cyan-300"/> صفحه‌ساز بصری</h2>
      <p className="mt-2 text-xs leading-6 text-gray-400">ویجت اضافه کنید، ترتیب را تغییر دهید و پیش‌نمایش بگیرید. تغییرات پس از ذخیره و انتشار اعمال می‌شوند.</p></div>
      <button type="button" className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-black disabled:opacity-50" disabled={!dirty || saving} onClick={save}><Save size={17}/>{saving ? "در حال ذخیره" : "ذخیره تغییرات"}</button>
    </div>
    {message && <p role="status" className="rounded-xl bg-white/10 p-3 text-xs leading-6 text-cyan-200">{message}</p>}
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="space-y-1 text-xs text-gray-300">جایگاه
        <select className={fieldClass} value={slot} onChange={e => { setSlot(e.target.value as BuilderSlot); setSelected(null); }}>
          {slots.map(s => <option key={s} value={s}>{SLOT_LABELS[s]}</option>)}
        </select>
      </label>
      <label className="space-y-1 text-xs text-gray-300">نوع ویجت
        <select className={fieldClass} value={type} onChange={e => setType(e.target.value as WidgetType)}>
          {types.map(t => <option key={t} value={t}>{WIDGET_LABELS[t]}</option>)}
        </select>
      </label>
    </div>
    <button type="button" className={buttonClass} onClick={add}><Plus size={16}/> افزودن ویجت</button>
    <div className="grid items-start gap-5 xl:grid-cols-2">
      <div className="space-y-3">
        {!widgets.length && <p className="rounded-xl border border-dashed border-white/20 p-5 text-xs text-gray-400">در این جایگاه هنوز ویجتی وجود ندارد.</p>}
        {widgets.map((w, i) => <div key={w.id} className="space-y-3 rounded-xl border border-white/15 bg-white/5 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setSelected(selected === w.id ? null : w.id)} className="flex-1 text-right text-sm font-bold text-white">{WIDGET_LABELS[w.type]} {w.title && "· " + w.title}</button>
            <button type="button" className={buttonClass} disabled={i === 0} onClick={() => move(w.id, -1)} aria-label="بالا"><ArrowUp size={15}/></button>
            <button type="button" className={buttonClass} disabled={i === widgets.length - 1} onClick={() => move(w.id, 1)} aria-label="پایین"><ArrowDown size={15}/></button>
            <button type="button" className={buttonClass} onClick={() => { if (draft.widgets.length >= 100) return; const copy = { ...w, id: crypto.randomUUID() }; change([...draft.widgets, copy]); setSelected(copy.id); }} aria-label="کپی"><Copy size={15}/></button>
            <button type="button" className={buttonClass} onClick={() => { if (window.confirm("این ویجت حذف شود؟")) change(draft.widgets.filter(x => x.id !== w.id)); }} aria-label="حذف"><Trash2 size={15}/></button>
          </div>
          {selected === w.id && <div className="space-y-3 border-t border-white/10 pt-3">
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={w.enabled} onChange={e => patch(w.id, { enabled: e.target.checked })}/> فعال</label>
            <label className="block text-xs text-gray-300">عنوان<input className={fieldClass} value={w.title} onChange={e => patch(w.id, { title: e.target.value })}/></label>
            {(w.type === "text") && <label className="block text-xs text-gray-300">متن<textarea className={fieldClass} rows={4} value={w.text} onChange={e => patch(w.id, { text: e.target.value })}/></label>}
            {w.type === "button" && <label className="block text-xs text-gray-300">لینک<input dir="ltr" className={fieldClass} placeholder="/contact/" value={w.url} onChange={e => patch(w.id, { url: e.target.value })}/></label>}
            {(w.type === "image" || w.type === "slider") && <label className="block text-xs text-gray-300">نشانی تصویر{w.type === "slider" ? "ها، هر خط یک نشانی" : ""}
              <textarea dir="ltr" className={fieldClass} rows={w.type === "slider" ? 4 : 2} value={w.images.join("\n")} onChange={e => patch(w.id, { images: e.target.value.split("\n").slice(0, w.type === "slider" ? 20 : 1) })}/></label>}
            {w.type === "code" && <>
              <label className="block text-xs text-gray-300">HTML<textarea dir="ltr" className={fieldClass} rows={6} value={w.html} maxLength={30000} onChange={e => patch(w.id, { html: e.target.value })}/></label>
              <label className="block text-xs text-gray-300">CSS<textarea dir="ltr" className={fieldClass} rows={5} value={w.css} maxLength={15000} onChange={e => patch(w.id, { css: e.target.value })}/></label>
              <p className="text-xs text-gray-400">کد در قاب جدا اجرا می‌شود. اجرای JavaScript مجاز نیست.</p>
            </>}
            {["heading","text","button"].includes(w.type) && <label className="flex items-center gap-3 text-xs text-gray-300">رنگ<input type="color" value={w.color} onChange={e => patch(w.id, { color: e.target.value })}/></label>}
          </div>}
        </div>)}
      </div>
      <div className="space-y-3 rounded-2xl border border-white/10 bg-black/20 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="flex items-center gap-2 text-sm font-bold"><Eye size={16}/> پیش‌نمایش</h3>
          <div className="flex gap-1">{(["desktop","mobile"] as const).map(d => <button key={d} type="button" className={buttonClass + (device === d ? " bg-cyan-900" : "")} onClick={() => setDevice(d)} aria-label={d === "desktop" ? "رایانه" : "موبایل"}>{d === "desktop" ? <Monitor size={16}/> : <Smartphone size={16}/>}</button>)}</div>
        </div>
        <div className="mx-auto overflow-hidden rounded-xl bg-white p-3 text-right text-black" style={{ maxWidth: device === "mobile" ? 375 : "100%" }}>
          <div className="mb-3 rounded-lg bg-gray-100 p-2 text-xs text-gray-500">{SLOT_LABELS[slot]}</div>
          <div className="space-y-3">{widgets.filter(w => w.enabled).map(w => <VisualWidgetView key={w.id} widget={w}/>)}</div>
          {!widgets.some(w => w.enabled) && <p className="text-xs text-gray-500">ویجت فعالی برای نمایش وجود ندارد.</p>}
        </div>
      </div>
    </div>
    <p className="text-xs leading-6 text-gray-400">هدر و فوتر اصلی حفظ می‌شوند و ویجت‌ها کنار آن‌ها نمایش داده می‌شوند. تنظیم نام برند و متن‌های اصلی در بخش قالب، هدر و فوتر در دسترس است.</p>
  </section>;
}

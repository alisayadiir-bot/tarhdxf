"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Copy, Eye, LayoutTemplate, Monitor, Plus, RotateCcw, Save, Smartphone, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { VisualWidgetFrame } from "@/components/VisualBuilderSlot";
import { getChrome, getWidgetStyle, getVisualBuilder, hasPreviousBuilder, SLOT_LABELS, WIDGET_LABELS, type BuilderSlot, type ChromeStyle, type Device, type VisualBuilderConfig, type VisualWidget, type WidgetStyle, type WidgetType } from "@/lib/visualBuilder";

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
  const [styleDevice, setStyleDevice] = useState<Device>("desktop");
  const [mode, setMode] = useState<"widgets" | "chrome">("widgets");
  const saved = useRef(getVisualBuilder(siteConfig));
  const pending = useRef<VisualBuilderConfig | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!dirty && !saving) {
      const current = getVisualBuilder(siteConfig);
      setDraft(current);
      saved.current = current;
    }
  }, [siteConfig, dirty, saving]);
  useEffect(() => {
    if (!saving) return;
    if (syncStatus === "saved") { if (pending.current) saved.current = pending.current; pending.current = null; setSaving(false); setDirty(false); setMessage("تنظیمات ذخیره شد. انتشار سایت پس از بیلد انجام می‌شود."); }
    if (syncStatus === "error") { pending.current = null; setSaving(false); setMessage("ذخیره انجام نشد. " + (lastSyncError || "دوباره تلاش کنید.")); }
  }, [saving, syncStatus, lastSyncError]);
  const change = (widgets: VisualWidget[]) => { setDraft(d => ({ ...d, widgets })); setDirty(true); setMessage(""); };
  const changeChrome = (d: Device, patch: Partial<ChromeStyle>) => {
    setDraft(old => ({ ...old, chrome: { ...old.chrome, [d]: { ...getChrome(old, d), ...patch } } }));
    setDirty(true); setMessage("");
  };
  const changeStyle = (w: VisualWidget, patchStyle: Partial<WidgetStyle>) => patch(w.id, {
    styles: { ...w.styles, [styleDevice]: { ...getWidgetStyle(w, styleDevice), ...patchStyle } },
  });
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
    pending.current = draft;
    const patchConfig = { ...siteConfig, visualBuilderPrevious: saved.current, visualBuilder: draft };
    updateSiteConfig(patchConfig);
  };
  const widgets = draft.widgets.filter(w => w.slot === slot);
  return <section className="space-y-5 rounded-2xl border border-white/10 bg-[#0b0e15] p-4 sm:p-6" dir="rtl">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="flex items-center gap-2 text-xl font-black text-white"><LayoutTemplate className="text-cyan-300"/> صفحه‌ساز بصری</h2>
      <p className="mt-2 text-xs leading-6 text-gray-400">ویجت اضافه کنید، ترتیب را تغییر دهید و پیش‌نمایش بگیرید. تغییرات پس از ذخیره و انتشار اعمال می‌شوند.</p></div>
      <button type="button" className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-black disabled:opacity-50" disabled={!dirty || saving} onClick={save}><Save size={17}/>{saving ? "در حال ذخیره" : "ذخیره تغییرات"}</button>
    </div>
    <div className="flex flex-wrap gap-2">
      <button type="button" className={buttonClass + (mode === "widgets" ? " bg-cyan-900" : "")} onClick={() => setMode("widgets")}>ویجت‌ها</button>
      <button type="button" className={buttonClass + (mode === "chrome" ? " bg-cyan-900" : "")} onClick={() => setMode("chrome")}>هدر و فوتر</button>
      <button type="button" className={buttonClass} disabled={!hasPreviousBuilder(siteConfig) || saving} onClick={() => {
        setDraft(getVisualBuilder(siteConfig, "visualBuilderPrevious")); setDirty(true); setSelected(null);
        setMessage("نسخه قبلی در پیش‌نمایش قرار گرفت. برای اعمال، ذخیره تغییرات را بزنید.");
      }}><RotateCcw size={15}/> بازگردانی نسخه قبلی</button>
    </div>
    {message && <p role="status" className="rounded-xl bg-white/10 p-3 text-xs leading-6 text-cyan-200">{message}</p>}
    {mode === "chrome" && <div className="space-y-4 rounded-xl border border-white/15 p-4">
      <p className="text-xs leading-6 text-gray-400">تنظیمات هدر و فوتر برای هر نمایشگر جدا ذخیره می‌شوند. جستجو، حساب و سبد خرید همیشه در دسترس می‌مانند.</p>
      <div className="flex gap-2">{(["desktop","mobile"] as const).map(d => <button key={d} type="button" className={buttonClass + (styleDevice === d ? " bg-cyan-900" : "")} onClick={() => { setStyleDevice(d); setDevice(d); }}>{d === "desktop" ? "رایانه" : "موبایل"}</button>)}</div>
      {([
        ["showPromo", "نمایش نوار پیام بالای هدر"], ["compactHeader", "هدر فشرده"],
        ["showTrust", "نمایش کارت‌های اعتماد فوتر"], ["compactFooter", "فوتر فشرده"],
      ] as const).map(([key, label]) => <label key={key} className="flex items-center gap-3 text-sm">
        <input type="checkbox" checked={getChrome(draft, styleDevice)[key]} onChange={e => changeChrome(styleDevice, { [key]: e.target.checked })}/>{label}
      </label>)}
      {([["headerBackground", "زمینه هدر"], ["footerBackground", "زمینه فوتر"]] as const).map(([key,label]) =>
        <label key={key} className="flex items-center gap-3 text-sm">{label}
          <input type="color" value={getChrome(draft, styleDevice)[key]} onChange={e => changeChrome(styleDevice, { [key]: e.target.value })}/>
        </label>)}
      <div className="rounded-xl p-3 text-[#424750]">
        <p className="mb-2 text-xs">پیش‌نمایش تقریبی هدر و فوتر</p>
        {getChrome(draft, styleDevice).showPromo && <div className="rounded-lg p-2 text-center text-xs text-white" style={{ backgroundColor: siteConfig.primaryColor }}>{siteConfig.promoText}</div>}
        <div className="flex items-center justify-between border-b p-2" style={{ backgroundColor: getChrome(draft, styleDevice).headerBackground, minHeight: getChrome(draft, styleDevice).compactHeader ? 52 : 64 }}>
          <strong>{siteConfig.brandName}</strong><span className="text-xs">جستجو · حساب · سبد</span>
        </div>
        <div className="py-4 text-center text-xs text-gray-500">محتوای صفحه</div>
        <div className="border-t" style={{ backgroundColor: getChrome(draft, styleDevice).footerBackground, padding: getChrome(draft, styleDevice).compactFooter ? 8 : 24 }}>
          {getChrome(draft, styleDevice).showTrust && <p className="mb-2 text-xs">کارت‌های اعتماد و پشتیبانی</p>}
          <p className="text-xs">{siteConfig.footerAbout}</p>
        </div>
      </div>
    </div>}
    {mode === "widgets" && <>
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
            <label className="block text-xs text-gray-300">نمایش در
              <select className={fieldClass} value={w.visibility || "all"} onChange={e => patch(w.id, { visibility: e.target.value as VisualWidget["visibility"] })}>
                <option value="all">همه نمایشگرها</option><option value="desktop">فقط رایانه</option><option value="mobile">فقط موبایل</option>
              </select>
            </label>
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
            <div className="space-y-3 rounded-xl border border-white/10 p-3">
              <div className="flex gap-2">{(["desktop","mobile"] as const).map(d => <button key={d} type="button" className={buttonClass + (styleDevice === d ? " bg-cyan-900" : "")} onClick={() => { setStyleDevice(d); setDevice(d); }}>{d === "desktop" ? "رایانه" : "موبایل"}</button>)}</div>
              {([["fontSize","اندازه متن",10,64],["padding","فاصله داخلی",0,64],["gap","فاصله پس از ویجت",0,48]] as const).map(([key,label,min,max]) =>
                <label key={key} className="block text-xs text-gray-300">{label} · {getWidgetStyle(w, styleDevice)[key].toLocaleString("fa")} پیکسل
                  <input className="block w-full" type="range" min={min} max={max} value={getWidgetStyle(w, styleDevice)[key]} onChange={e => changeStyle(w, { [key]: Number(e.target.value) })}/>
                </label>)}
              <label className="block text-xs text-gray-300">تراز متن
                <select className={fieldClass} value={getWidgetStyle(w, styleDevice).align} onChange={e => changeStyle(w, { align: e.target.value as WidgetStyle["align"] })}>
                  <option value="start">ابتدای خط</option><option value="center">وسط</option><option value="end">انتهای خط</option>
                </select>
              </label>
              <label className="flex items-center gap-3 text-xs text-gray-300">رنگ زمینه<input type="color" value={getWidgetStyle(w, styleDevice).background} onChange={e => changeStyle(w, { background: e.target.value })}/></label>
            </div>
          </div>}
        </div>)}
      </div>
      <div className="space-y-3 rounded-2xl border border-white/10 bg-black/20 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="flex items-center gap-2 text-sm font-bold"><Eye size={16}/> پیش‌نمایش</h3>
          <div className="flex gap-1">{(["desktop","mobile"] as const).map(d => <button key={d} type="button" className={buttonClass + (device === d ? " bg-cyan-900" : "")} onClick={() => setDevice(d)} aria-label={d === "desktop" ? "رایانه" : "موبایل"}>{d === "desktop" ? <Monitor size={16}/> : <Smartphone size={16}/>}</button>)}</div>
        </div>
        <div className="mx-auto overflow-hidden rounded-xl bg-white p-3 text-right text-black" style={{ maxWidth: device === "mobile" ? 375 : "100%" }}>
          <div className="mb-3 rounded-lg bg-gray-100 p-2 text-xs text-gray-500">{SLOT_LABELS[slot]}</div>
          <div className="space-y-3">{widgets.filter(w => w.enabled && (!w.visibility || w.visibility === "all" || w.visibility === device)).map(w => <VisualWidgetFrame key={w.id} widget={w} device={device}/>)}</div>
          {!widgets.some(w => w.enabled && (!w.visibility || w.visibility === "all" || w.visibility === device)) && <p className="text-xs text-gray-500">ویجت فعالی برای نمایش وجود ندارد.</p>}
        </div>
      </div>
    </div>
    </>}
    <p className="text-xs leading-6 text-gray-400">هدر و فوتر اصلی حفظ می‌شوند و ویجت‌ها کنار آن‌ها نمایش داده می‌شوند. تنظیم نام برند و متن‌های اصلی در بخش قالب، هدر و فوتر در دسترس است.</p>
  </section>;
}

"use client";
import CorelEditor from "./CorelEditor";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { getAdminClient } from "@/lib/adminAuth";
import { getSupabaseConfig, uploadPrivateProductFile } from "@/lib/db";
import { COREL_SETTINGS_ID, defaults, extras, safeCheckoutUrl, type CorelCourse } from "@/data/corelCourses";

const field = "block w-full rounded-xl border border-white/15 bg-[#182331] p-3 text-sm text-white";
export default function CorelCourseManager() {
  const { paymentSettings, addProduct } = useStore();
  const cfg = getSupabaseConfig(paymentSettings);
  const url = cfg?.url, key = cfg?.anonKey;
  const [content, setContent] = useState(defaults);
  const [ready, setReady] = useState(false);
  const [courses, setCourses] = useState<CorelCourse[]>([]);
  const [draft, setDraft] = useState<CorelCourse>({ id: "", title: "", description: "", price: "" });
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<"link" | "upload">("upload");
  const [busy, setBusy] = useState(true), [message, setMessage] = useState("");
  useEffect(() => {
    let active = true; setReady(false);
    if (!url || !key) { setBusy(false); setMessage("اتصال مدیریت تنظیم نشده است."); return; }
    void (async () => {
      const { data, error } = await getAdminClient({ url, anonKey: key }).from("settings").select("data").eq("id", COREL_SETTINGS_ID).maybeSingle();
      if (!active) return;
      if (error) setMessage("خواندن دوره‌ها ناموفق بود.");
      else { setCourses(Array.isArray(data?.data?.courses) ? data.data.courses : []); setContent(extras(data?.data)); setReady(true); }
      setBusy(false);
    })().catch(() => { if (active) { setBusy(false); setMessage("ارتباط برقرار نشد."); } });
    return () => { active = false; };
  }, [url, key]);
  const persist = async (next: CorelCourse[], extra = content) => {
    if (!url || !key) throw new Error("اتصال مدیریت تنظیم نشده است.");
    const client = getAdminClient({ url, anonKey: key });
    const { data: admin, error: authError } = await client.rpc("is_site_admin");
    if (authError || !admin) throw new Error("دسترسی مدیریت تأیید نشد.");
    const { error } = await client.from("settings").upsert({ id: COREL_SETTINGS_ID, data: { ...extra, courses: next } });
    if (error) throw new Error("ذخیره دوره‌ها ناموفق بود.");
    setCourses(next); setContent(extra);
  };
  const save = async () => {
    if (!ready || busy || !cfg || !draft.title.trim() || !draft.description.trim()) return;
    if (draft.cover && !safeCheckoutUrl(draft.cover)) { setMessage("نشانی تصویر باید با https شروع شود."); return; }
    if (mode === "link" && !safeCheckoutUrl(draft.checkoutUrl)) { setMessage("لینک HTTPS صفحه خرید را وارد کنید."); return; }
    if (mode === "upload" && !draft.productSlug && (!file || !/^\d+$/.test(draft.price) || Number(draft.price) <= 0)) {
      setMessage("فایل دوره و قیمت معتبر به تومان را وارد کنید."); return;
    }
    if (mode === "upload" && file && !/\.(mp4|webm|zip|pdf)$/i.test(file.name)) {
      setMessage("فایل دوره باید MP4، WebM، ZIP یا PDF باشد."); return;
    }
    setBusy(true); setMessage("");
    try {
      const id = draft.id || crypto.randomUUID();
      let productSlug = draft.productSlug;
      if (mode === "upload" && !productSlug) {
        const client = getAdminClient(cfg);
        const { data: admin } = await client.rpc("is_site_admin");
        if (!admin) throw new Error("دسترسی مدیریت تأیید نشد.");
        const uploaded = await uploadPrivateProductFile(cfg, file!);
        if (!uploaded.ok || !uploaded.path) throw new Error(uploaded.error || "بارگذاری ناموفق بود.");
        productSlug = `corel-course-${id}`;
        const result = await addProduct({ title: draft.title.trim(), slug: productSlug, category: "دوره آموزشی",
          catalogName: "آموزش کورل‌دراو", price: Number(draft.price), pricingTier: "manual", isFree: false, description: draft.description.trim(),
          privateFilePath: uploaded.path, dimensions: "دوره دیجیتال", recommendedThickness: "ندارد",
          formats: [file!.name.split(".").pop()!.toUpperCase()], machines: ["CNC روتر"], pattern: "geometric",
          defaultMaterial: "walnut", cutReady: false, seoTitle: draft.title.trim(), seoDescription: draft.description.trim().slice(0, 155) });
        if (!result.ok) throw new Error(result.error || "ساخت محصول دوره ناموفق بود.");
        setDraft(d => ({ ...d, id, productSlug }));
      }
      const entry: CorelCourse = { id, teacher: draft.teacher, duration: draft.duration, level: draft.level, cover: safeCheckoutUrl(draft.cover), title: draft.title.trim(), description: draft.description.trim(), price: draft.price,
        ...(mode === "link" ? { checkoutUrl: safeCheckoutUrl(draft.checkoutUrl) } : { productSlug }) };
      await persist([...courses.filter(c => c.id !== id), entry]);
      setDraft({ id: "", title: "", description: "", price: "" }); setFile(null);
      setMessage("دوره ذخیره شد. برای صفحه محصول تازه، انتشار مجدد سایت را اجرا کنید.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "ذخیره ناموفق بود."); }
    finally { setBusy(false); }
  };
  return <section dir="rtl" className="space-y-4 rounded-2xl bg-[#0b0e15] p-5 text-white">
    <h2 className="text-xl font-black text-amber-300">مدیریت دوره‌های کورل‌دراو</h2>
    <a className="inline-block text-sm text-cyan-200" href="/pages/اموزشcoreldraw/" target="_blank" rel="noopener noreferrer">مشاهده صفحه کورل ↗</a>
    {ready && <CorelEditor value={content} busy={busy} save={async extra=>{setBusy(true);try {await persist(courses,extra);} finally {setBusy(false);}}}/>}
    <h3 className="font-bold">دوره‌های فروشی</h3>
    <p className="text-xs leading-6 text-gray-300">فایل دوره را خصوصی بارگذاری کنید یا نشانی صفحه خرید دوره را وارد کنید. حذف از فهرست، محصول و فایل اصلی را حذف نمی‌کند.</p>
    {courses.map(c => <div key={c.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-white/5 p-3 text-sm">
      <span className="flex-1">{c.title}</span>
      <button onClick={() => { setDraft(c); setMode(c.checkoutUrl ? "link" : "upload"); setFile(null); }}>ویرایش</button>
      <button disabled={busy || !ready} className="text-rose-300" onClick={async () => {
        if (!window.confirm("دوره از فهرست صفحه برداشته شود؟")) return;
        setBusy(true); try { await persist(courses.filter(x => x.id !== c.id)); setMessage("از فهرست برداشته شد."); }
        catch { setMessage("تغییر ذخیره نشد."); } finally { setBusy(false); }
      }}>برداشتن از فهرست</button>
    </div>)}
    <form className="space-y-3" onSubmit={e => { e.preventDefault(); void save(); }}>
      <input required className={field} placeholder="عنوان دوره" value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })}/>
      <div className="grid gap-3 sm:grid-cols-2">
        {([["level","سطح دوره"],["duration","مدت آموزش"],["teacher","نام مدرس"],["cover","لینک HTTPS تصویر جلد"]] as const).map(([fieldName,label])=>
          <label key={fieldName} className="space-y-1 text-xs">{label}
            <input className={field} type={fieldName==="cover"?"url":"text"} value={draft[fieldName] || ""} onChange={e=>setDraft({...draft,[fieldName]:e.target.value})}/>
          </label>)}
      </div>
      <textarea required className={field} placeholder="توضیحات و سرفصل‌ها" value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })}/>
      <select className={field} value={mode} onChange={e => setMode(e.target.value as typeof mode)}>
        <option value="upload">فروش در سایت و بارگذاری فایل خصوصی</option><option value="link">لینک صفحه خرید دوره</option>
      </select>
      {mode === "link" ? <input required type="url" className={field} placeholder="https://..." value={draft.checkoutUrl || ""} onChange={e => setDraft({ ...draft, checkoutUrl: e.target.value })}/>
        : <><input className={field} type="number" min="1" placeholder="قیمت به تومان" value={draft.price} disabled={Boolean(draft.productSlug)} onChange={e => setDraft({ ...draft, price: e.target.value })}/>
          {!draft.productSlug && <input className={field} type="file" accept=".mp4,.webm,.zip,.pdf" onChange={e => setFile(e.target.files?.[0] || null)}/>}
          {draft.productSlug && <p className="text-xs text-gray-300">قیمت و فایل محصول موجود را در بخش محصولات ویرایش کنید.</p>}</>}
      <button disabled={busy || !ready} className="rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-black disabled:opacity-50">ذخیره دوره</button>
      {draft.id && <button type="button" className="mr-3 text-sm" onClick={() => { setDraft({ id: "", title: "", description: "", price: "" }); setFile(null); }}>انصراف</button>}
    </form>
    {message && <p role="status" className="text-sm text-cyan-200">{message}</p>}
  </section>;
}

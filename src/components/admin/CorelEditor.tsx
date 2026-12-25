"use client";
import { useState } from "react";
import { aparatId, defaults, type CorelExtras, type VideoRow } from "@/data/corelCourses";

const input = "mt-1 w-full rounded-xl border border-white/15 bg-[#111b28] p-3 text-sm text-white";
export default function CorelEditor({ value, save, busy }: {
  value: CorelExtras; save: (data: CorelExtras) => Promise<void>; busy: boolean;
}) {
  const [draft,set] = useState(value);
  const [notice,notify] = useState("");
  const update = (patch: Partial<CorelExtras>) => { set({...draft,...patch}); notify("تغییرات ذخیره نشده"); };
  const submit = async () => {
    const videos = draft.videos.map(([url,title,time]):VideoRow=>[aparatId(url),title.trim(),time.trim()]);
    if(videos.some(([id,title])=>!id || !title)) return notify("برای هر ویدئو عنوان و لینک معتبر آپارات وارد کنید.");
    if(new Set(videos.map(([id])=>id)).size !== videos.length) return notify("یک ویدئو چند بار اضافه شده است.");
    if(draft.samples.some(s=>!s[2].trim()) || !draft.videoTitle.trim() || !draft.shopTitle.trim()) return notify("عنوان‌ها را کامل کنید.");
    try {
      await save({...draft,videos});
      set({...draft,videos});
      notify("ذخیره شد. برای بررسی، صفحه کورل را باز کنید.");
    } catch (e) { notify(e instanceof Error ? e.message : "ذخیره ناموفق بود."); }
  };
  return <fieldset disabled={busy} className="min-w-0 space-y-4 rounded-2xl border border-white/10 bg-white/[.03] p-3 text-xs text-gray-200">
    <details className="space-y-3">
      <summary className="cursor-pointer py-3 text-sm font-bold text-cyan-300">ویدئوهای رایگان آپارات ({draft.videos.length})</summary>
      <label className="block">عنوان بخش<input className={input} value={draft.videoTitle} onChange={e=>update({videoTitle:e.target.value})}/></label>
      {draft.videos.map((row,i)=><div key={i} className="space-y-3 rounded-xl border border-white/10 p-3">
        <div className="flex flex-wrap gap-4"><span className="flex-1">فیلم {i+1}</span>
          {aparatId(row[0]) && <a className="text-cyan-300" target="_blank" rel="noopener noreferrer" href={"https://www.aparat.com/v/"+aparatId(row[0])}>پیش‌نمایش ↗</a>}
          <button type="button" disabled={!i} onClick={()=>{const videos=[...draft.videos];[videos[i-1],videos[i]]=[videos[i],videos[i-1]];update({videos});}}>بالا ↑</button>
          <button type="button" className="text-rose-300" onClick={()=>update({videos:draft.videos.filter((_,n)=>n!==i)})}>برداشتن</button>
        </div>
        <div className="grid gap-3 lg:grid-cols-[2fr_2fr_1fr]">{["لینک یا کد آپارات","عنوان ویدئو","مدت (اختیاری)"].map((label,j)=>
          <label key={label}>{label}<input className={input} dir={j===1?"rtl":"ltr"} value={row[j]} onChange={e=>{
            const videos=[...draft.videos];videos[i]=[...row];videos[i][j]=e.target.value;update({videos});
          }}/></label>)}</div>
      </div>)}
      <button type="button" className="rounded-xl bg-cyan-400/15 p-3 text-cyan-200" onClick={()=>update({videos:[...draft.videos,["","",""]]})}>+ افزودن ویدئو</button>
    </details>
    <details className="space-y-3 border-t border-white/10">
      <summary className="cursor-pointer py-3 text-sm font-bold text-cyan-300">عنوان فروشگاه و نمونه‌دوره‌ها ({draft.samples.length})</summary>
      <label className="block">عنوان فروشگاه<input className={input} value={draft.shopTitle} onChange={e=>update({shopTitle:e.target.value})}/></label>
      <p>نمونه‌ها فقط وقتی نمایش داده می‌شوند که دوره قابل خرید ندارید.</p>
      {draft.samples.map((row,i)=><div key={row[0]} className="grid gap-3 rounded-xl border border-white/10 p-3 sm:grid-cols-2">
        <img src={"/zahedancnc/"+row[0]+".webp"} alt="" className="h-16 rounded-lg"/>
        <button type="button" className="text-rose-300" onClick={()=>update({samples:draft.samples.filter((_,n)=>n!==i)})}>برداشتن نمونه</button>
        {["سطح","عنوان","سرفصل‌ها","تمرین"].map((label,j)=><label key={label}>{label}<textarea className={input} rows={j<2?1:4} value={row[j+1]} onChange={e=>{
          const samples=[...draft.samples];samples[i]=[...row];samples[i][j+1]=e.target.value;update({samples});
        }}/></label>)}
      </div>)}
      {defaults.samples.filter(row=>!draft.samples.some(item=>item[0]===row[0])).map(row=><button type="button" className="p-3 text-cyan-300" key={row[0]} onClick={()=>update({samples:[...draft.samples,row]})}>بازگردانی {row[2]}</button>)}
    </details>
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className="rounded-xl bg-cyan-300 px-4 py-3 font-bold text-black" onClick={()=>void submit()}>ذخیره ویدئوها و نمونه‌ها</button>
      <button type="button" onClick={()=>{set(value);notify("");}}>لغو تغییرات</button>
      <span role="status">{notice}</span>
    </div>
  </fieldset>;
}

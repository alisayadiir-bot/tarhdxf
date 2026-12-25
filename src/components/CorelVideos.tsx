"use client";
import { useState } from "react";
import { CirclePlay } from "lucide-react";

const videos = [
  ["ytYW9", "طراحی در کورل‌دراو برای برش لیزر", "۶۹:۵۴"],
  ["e202a4k", "آماده‌سازی متن برای حکاکی لیزری", "۰۶:۴۲"],
  ["j34j9ux", "آماده‌سازی عکس برای حک با لیزر", "۰۵:۴۷"],
  ["r34nl6e", "طراحی جعبه چوبی و MDF در کورل", "۲۵:۴۳"],
  ["n98zg1e", "ذخیره فایل برای لیزر و خروجی DXF", "۰۹:۵۹"],
];
export default function CorelVideos() {
  const [active, setActive] = useState("");
  return <div className="rounded-3xl border border-slate-200 bg-white p-5">
    <h2 className="mb-3 text-xl font-black text-[#153247]">فیلم‌های رایگان کورل‌دراو در آپارات</h2>
    {videos.map(([id,title,time]) => <div key={id} className="border-t border-slate-100 py-2">
      <button type="button" aria-expanded={active===id} onClick={()=>setActive(active===id?"":id)} className="flex w-full items-center gap-3 py-3 text-right text-sm font-bold text-teal-800">
        <CirclePlay className="shrink-0"/>{title}<span dir="ltr" className="ms-auto text-xs text-slate-500">{time}</span>
      </button>
      {active===id && <iframe className="aspect-video w-full rounded-xl bg-black" title={title} src={"https://www.aparat.com/video/video/embed/videohash/"+id+"/vt/frame"} allowFullScreen allow="fullscreen; picture-in-picture"/>}
      <a href={"https://www.aparat.com/v/"+id} target="_blank" rel="noopener noreferrer" className="text-xs text-slate-600 underline">تماشا در آپارات</a>
    </div>)}
  </div>;
}

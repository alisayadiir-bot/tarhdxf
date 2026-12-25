"use client";
import { useState } from "react";
import { Box, Download, ImageIcon } from "lucide-react";
import StlPreview from "./StlPreview";

const samples = {
  table: ["میز گرد با پایه پره‌ای", "قطر ۸۰۰، ارتفاع ۴۰۰"],
  wall: ["دیوارکوب خورشیدی", "قطر ۶۰۰، عمق ۵۶"],
  shelf: ["شلف قوسی سه‌طبقه", "عرض ۵۰۴، عمق ۲۰۲، ارتفاع ۸۰۰"],
};
export default function WoodSample({model, image}: {model: keyof typeof samples; image: string}) {
  const [rotate, setRotate] = useState(false);
  const path = "/zahedancnc/" + model;
  const [name, dimensions] = samples[model];
  return <div className="border-b border-stone-200">
    {rotate ? <StlPreview url={path+".stl"} wood/> :
      <button type="button" className="block w-full" aria-label={"چرخاندن " + name} onClick={()=>setRotate(true)}>
        <img src={image || path+".webp"} alt={name} loading="lazy" className="aspect-[49/38] w-full object-contain bg-[#f4ece0]"/>
      </button>}
    <div className="space-y-3 p-4">
      <p className="font-black">{name}</p>
      <p className="text-xs leading-6 text-stone-600">{dimensions} میلی‌متر</p>
      <div className="flex flex-wrap gap-2 text-xs font-bold">
        <button type="button" aria-pressed={rotate} onClick={()=>setRotate(!rotate)} className="inline-flex grow items-center justify-center gap-2 rounded-xl border border-stone-300 px-3 py-3">
          {rotate ? <><ImageIcon size={16}/> تصویر</> : <><Box size={16}/> نمای سه‌بعدی</>}
        </button>
        <a href={path+".stl"} download aria-label={"دانلود رایگان مدل " + name} className="inline-flex grow items-center justify-center gap-2 rounded-xl bg-[#39271b] px-3 py-3 text-white"><Download size={16}/> دانلود رایگان STL</a>
      </div>
      <p className="text-xs text-stone-600">مدل یکپارچهٔ سه‌بعدی برای بررسی فرم و ابعاد</p>
    </div>
  </div>;
}

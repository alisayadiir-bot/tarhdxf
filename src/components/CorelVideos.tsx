"use client";

import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ExternalLink, Film, Play, X } from "lucide-react";
import { videoInfo } from "@/data/corelVideoSeo";
import type { CorelExtras } from "@/data/corelCourses";

const themes = [
  ["#092c40", "#086e73", "#70efcd"],
  ["#392357", "#865692", "#ffcfac"],
  ["#103a56", "#3079a2", "#a7ebff"],
  ["#552c20", "#ad6335", "#ffd391"],
  ["#1a2852", "#4856a1", "#c7cfff"],
];
const covers = ["ytYW9","e202a4k","j34j9ux","r34nl6e","n98zg1e"];

function Poster({id,index}:{id:string;index:number}) {
  const kind = covers.indexOf(id);
  const [dark,light,accent] = themes[kind < 0 ? index % themes.length : kind];
  return <span aria-hidden="true" className="absolute inset-0 overflow-hidden" style={{
    background: "radial-gradient(ellipse at 24% 16%,"+light+","+dark+" 94%)", color:accent,
  }}>
    <span className="absolute inset-0 opacity-10" style={{backgroundImage:"linear-gradient(#fff 1px, transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)",backgroundSize:"24px 24px"}}/>
    <svg viewBox="0 0 320 180" className="absolute inset-0 size-full" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
      {kind === 1 ? <g>
        <text x="160" y="134" textAnchor="middle" fontFamily="Georgia,serif" fontSize="132" fontWeight="bold" fill="currentColor" stroke="none" direction="ltr">Aa</text>
        <path d="M40 134H280M40 47H280M64 22V154M252 22V154" opacity=".55" strokeDasharray="4 4"/>
        <path d="M64 134Q105 95 126 47L161 134" stroke="white"/>
        {[64,161,252].map(x=><rect key={x} x={x-4} y="130" width="8" height="8" fill={dark}/>)}
      </g> : kind === 2 ? <g>
        <circle cx="202" cy="58" r="25" stroke="none" fill="currentColor"/>
        {Array.from({length:11},(_,i)=><path key={i} transform={"translate(0 "+i*4+")"} d="M18 135 82 74 102 86 146 34 206 110 246 74 308 134" opacity={1-i*.065}/>)}
        <path d="m100 92 46-58 28 36-28-16-9 18-7-6Z" fill="#fff"/>
      </g> : kind === 3 ? <g transform="translate(160 88)">
        <path d="M-93-24 0-67 93-24 0 19Z" fill="currentColor" fillOpacity=".35"/>
        <path d="M-93-24V31L0 77 93 31V-24M0 19V77M-93-13 0 31 93-13"/>
        {Array.from({length:6},(_,i)=><path key={i} transform={"translate(0 "+i*8+")"} d="M-93-18l10 5M-10 20l10 5 10-5M93-18l-10 5"/>)}
        {Array.from({length:12},(_,i)=><ellipse key={i} cx="0" cy="-19" rx="7" ry="19" transform={"translate(0 -24) scale(1 .47) rotate("+i*30+")"}/>)}
      </g> : kind === 4 ? <g>
        <path d="M93 17H198L232 51V162H93ZM198 17V51H232" fill="currentColor" fillOpacity=".12"/>
        <rect x="66" y="64" width="166" height="66" rx="9" fill={dark}/>
        <text x="149" y="113" direction="ltr" textAnchor="middle" fontSize="53" fontWeight="900" fontFamily="Arial" stroke="none" fill="white">DXF</text>
        <path d="M247 96H294M276 78 294 96 276 114" strokeWidth="6"/>
      </g> : <g transform="translate(151 89)">
        {[42,74,81,105].map(r=><circle r={r} key={r} opacity=".5" strokeDasharray={r===105?"3 5":undefined}/>)}
        {Array.from({length:18},(_,i)=><g key={i} transform={"rotate("+i*20+")"}>
          <path d="M0 -9Q-40 -50 0 -95Q40 -50 0 -9Z" fill="currentColor" fillOpacity=".055" strokeWidth=".9"/>
          <path d="M0 -31Q-22 -58 0 -78Q22 -58 0 -31Z" strokeWidth=".7" stroke="#fff"/>
          <circle cy="-95" r="2" fill="currentColor"/>
        </g>)}
        <path d="M-122 25Q-68-101 66-60L122-43" stroke="#fff" strokeWidth="1"/>
        <path d="M-122 25 -68-101 66-60 122-43" opacity=".6" strokeWidth=".7"/>
        <rect x="63" y="-63" width="6" height="6" fill={dark}/>
        <path d="M67-59 74-29 80-39 90-42Z" fill="white" stroke={dark}/>
      </g>}
    </svg>
  </span>;
}

export default function CorelVideos({videos,videoTitle}: CorelExtras) {
  const graph = videos.flatMap(row => {
    const info = videoInfo(row);
    if (!info) return [];
    const { seconds, ...schema } = info;
    return seconds > 0 ? [schema] : [];
  });
  const dialog = useRef<HTMLDialogElement>(null);
  const [active,setActive] = useState("");
  const position = videos.findIndex(([id])=>id===active);
  const current = videos[position];
  return <div className="rounded-3xl border border-slate-200 bg-white p-3 shadow-sm sm:p-6">
    {graph.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({"@context":"https://schema.org","@graph":graph}).replace(/</g,"\\u003c")}}/>}
    <div className="mb-5 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-base font-black leading-7 text-[#153247] sm:text-xl"><Film className="shrink-0 text-teal-700"/>{videoTitle}</h2>
      <span className="shrink-0 rounded-full bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800">{videos.length.toLocaleString("fa-IR")} ویدئو</span>
    </div>
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {videos.map(([id,title,time],index)=>{
        const info = videoInfo(videos[index]);
        const feature = index===0 && videos.length%2===1;
        return <article key={id} className={"group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-teal-400 hover:shadow-md "+(feature?"col-span-2 lg:row-span-2":"")}>
          <button type="button" aria-haspopup="dialog" aria-label={"پخش "+title} onClick={()=>{setActive(id);dialog.current?.showModal();}} className="flex flex-1 flex-col text-right focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-teal-500">
            <span className="relative block aspect-video w-full grow overflow-hidden">
              {info ? <img src={info.thumbnailUrl} alt={title} width={1280} height={720} loading="lazy" className="absolute inset-0 size-full object-cover"/> : <Poster id={id} index={index}/>}
              <span className={"absolute bottom-2 right-2 grid place-items-center rounded-full bg-white text-teal-900 shadow-lg transition group-hover:bg-teal-200 motion-safe:group-hover:scale-110 "+(feature?"size-12 sm:bottom-5 sm:right-5 sm:size-14":"size-8 sm:size-9")}><Play fill="currentColor" size={feature?22:15}/></span>
              {time && <span dir="ltr" className="absolute bottom-2 left-2 rounded-md bg-black/70 px-2 py-1 text-[11px] font-semibold text-white">{time}</span>}
            </span>
            <span className={"w-full break-words px-3 pt-3 font-black text-slate-900 group-hover:text-teal-800 "+(feature?"text-base sm:text-xl":"text-xs leading-6 sm:text-sm")}>{title}</span>
          </button>
          {info && <details className="mx-3 mt-2 text-xs leading-6 text-slate-600"><summary className="cursor-pointer font-semibold text-teal-800">درباره درس</summary><p>{info.description}</p></details>}
          <a href={"https://www.aparat.com/v/"+id} target="_blank" rel="noopener noreferrer" className="inline-flex w-fit items-center gap-1 px-3 py-3 text-[11px] font-semibold text-slate-600 hover:text-rose-700">تماشا در آپارات <ExternalLink size={13}/></a>
        </article>;
      })}
    </div>
    <dialog ref={dialog} aria-label="پخش درس کورل‌دراو" onClose={()=>setActive("")} className="fixed inset-0 m-auto max-h-[90dvh] w-[94vw] max-w-4xl overflow-auto rounded-2xl bg-slate-950 text-white shadow-2xl backdrop:bg-slate-950/80">
      {current && <>
        <div className="flex items-center justify-between gap-3 p-4"><h3 aria-live="polite" className="text-sm font-bold">{current[1]}</h3>
          <button type="button" onClick={()=>dialog.current?.close()} aria-label="بستن پخش‌کننده" className="rounded-full bg-white/10 p-2"><X size={20}/></button>
        </div>
        <iframe key={active} className="aspect-video w-full bg-black" title={current[1]} src={"https://www.aparat.com/video/video/embed/videohash/"+active+"/vt/frame"} allowFullScreen allow="fullscreen; picture-in-picture"/>
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs">
          <button disabled={!position} onClick={()=>setActive(videos[position-1][0])} className="flex items-center gap-1 rounded-xl bg-white/10 p-3 disabled:opacity-40"><ArrowRight size={15}/>قبلی</button>
          <a href={"https://www.aparat.com/v/"+active} target="_blank" rel="noopener noreferrer" className="py-3 text-teal-200">تماشا در آپارات</a>
          <button disabled={position===videos.length-1} onClick={()=>setActive(videos[position+1][0])} className="flex items-center gap-1 rounded-xl bg-white/10 p-3 disabled:opacity-40">بعدی<ArrowLeft size={15}/></button>
        </div>
      </>}
    </dialog>
  </div>;
}

import { useId } from "react";
import type { WoodSection } from "@/data/zahedancnc";

export default function WoodIllustration({ kind }: { kind: WoodSection["illustration"] }) {
  const id = useId().replace(/:/g, "");
  const fill = `url(#${id})`;
  return <svg viewBox="0 0 360 230" role="img" aria-label="تصویر شماتیک محصول چوبی" className="h-full w-full">
    <defs>
      <linearGradient id={id} x1="0" x2="1" y1="0" y2="1"><stop stopColor="#e2b681"/><stop offset=".48" stopColor="#b67a47"/><stop offset="1" stopColor="#754327"/></linearGradient>
      <linearGradient id={id+"bg"} x1="0" x2="1" y1="0" y2="1"><stop stopColor="#f4e8d7"/><stop offset="1" stopColor="#dec4a4"/></linearGradient>
    </defs>
    <rect width="360" height="230" fill={`url(#${id}bg)`}/>
    <path d="M0 170 Q100 153 180 169 T360 167 V230 H0Z" fill="#d9b995" opacity=".55"/>
    <ellipse cx="180" cy="199" rx="112" ry="13" fill="#694128" opacity=".16"/>
    {kind === "table" ? <g stroke="#794a2b" strokeWidth="2" strokeLinejoin="round">
      <path d="M91 112 103 115 98 191 87 195Z M245 112 257 110 269 185 258 190Z M145 129 155 130 153 197 142 200Z" fill="#835232"/>
      <path d="M73 100 189 68 289 103 174 143Z" fill={fill}/>
      <path d="M73 100 174 143 289 103 289 112 174 153 73 110Z" fill="#925b35"/>
      <path d="M91 103 190 76 268 103 M111 112 213 83 M133 122 235 91 M153 132 257 99" fill="none" opacity=".45"/>
    </g> : kind === "wall" ? <g stroke="#8c5835" strokeWidth="2">
      <rect x="91" y="32" width="178" height="153" rx="4" fill={fill}/>
      <rect x="101" y="42" width="158" height="133" fill="#e9d4b7"/>
      {Array.from({length: 9}, (_, i) => <path key={i} d={`M${111+i*17} 109 Q180 ${42+i*5} ${249-i*17} 109 Q180 ${175-i*5} ${111+i*17} 109Z`} fill="none" strokeWidth="3"/>)}
    </g> : <g stroke="#794a2b" strokeWidth="2" strokeLinejoin="round">
      <path d="M91 47 106 42 106 186 91 191Z M247 47 261 43 261 187 247 193Z" fill="#94613d"/>
      {[57, 102, 149].map((y) => <g key={y}><path d={`M96 ${y} 245 ${y} 271 ${y-11} 119 ${y-11}Z`} fill={fill}/><path d={`M96 ${y} H245 L271 ${y-11} V${y-4} L245 ${y+8} H96Z`} fill="#a66e43"/></g>)}
    </g>}
  </svg>;
}

import React from "react";
import type { ContentMedia, RichTextBlock } from "@/types";

export function safeContentUrl(value: string) {
  if (typeof value !== "string") return "";
  const url = value.trim();
  if (/^\/(?!\/)/.test(url) || /^https?:\/\//i.test(url)) return url;
  return "";
}

export function RichContent({ blocks }: { blocks?: RichTextBlock[] }) {
  return <div className="space-y-3 leading-8 text-[#424750]">{(blocks || []).map((block, index) => {
    const content = block.runs.map((run, i) => {
      let text: React.ReactNode = run.text;
      if (run.bold) text = <strong>{text}</strong>;
      if (run.italic) text = <em>{text}</em>;
      if (run.underline) text = <u>{text}</u>;
      const href = run.href && safeContentUrl(run.href);
      return <React.Fragment key={i}>{href ? <a href={href} rel="noopener noreferrer" className="text-sky-700 underline">{text}</a> : text}</React.Fragment>;
    });
    const style = { textAlign: block.align || "right" } as const;
    if (block.kind === "heading") return <h3 key={index} style={style} className="text-lg font-black text-[#171d28]">{content}</h3>;
    if (block.kind === "bullet" || block.kind === "number") return <p key={index} style={style}> {block.kind === "bullet" ? "• " : "◦ "}{content}</p>;
    return <p key={index} style={style} className="whitespace-pre-wrap">{content}</p>;
  })}</div>;
}

export function ContentMediaView({ media }: { media?: ContentMedia[] }) {
  return <div className="space-y-4">{(media || []).map((item, index) => {
    const url = safeContentUrl(item.url);
    if (!url) return null;
    return <figure key={index} className="overflow-hidden rounded-2xl border border-[#e1e4e9] bg-[#f6f7f9]">
      {item.kind === "image" ? <img src={url} alt={item.caption || "تصویر آموزشی"} loading="lazy" className="mx-auto max-h-[32rem] w-full object-contain" />
        : item.kind === "video" ? <video controls playsInline preload="metadata" src={url} className="w-full" />
        : <audio controls preload="none" src={url} className="w-full" />}
      {item.caption && <figcaption className="p-3 text-xs text-[#62666d]">{item.caption}</figcaption>}
    </figure>;
  })}</div>;
}

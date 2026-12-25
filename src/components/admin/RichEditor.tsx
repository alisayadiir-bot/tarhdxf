"use client";

import React, { useEffect, useRef } from "react";
import type { RichTextBlock, RichTextRun } from "@/types";
import { safeContentUrl } from "@/components/RichContent";

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function toHtml(blocks: RichTextBlock[]) {
  return blocks.map((block) => {
    const body = block.runs.map((run) => {
      let text = escapeHtml(run.text);
      if (run.bold) text = `<b>${text}</b>`;
      if (run.italic) text = `<i>${text}</i>`;
      if (run.underline) text = `<u>${text}</u>`;
      const href = run.href && safeContentUrl(run.href);
      return href ? `<a href="${escapeHtml(href)}">${text}</a>` : text;
    }).join("");
    const tag = block.kind === "heading" ? "h3" : block.kind === "bullet" ? "li" : "p";
    return `<${tag} style="text-align:${block.align || "right"}">${body}</${tag}>`;
  }).join("");
}

function readBlocks(root: HTMLElement): RichTextBlock[] {
  const blocks: RichTextBlock[] = [];
  function runs(node: Node, marks: Omit<RichTextRun, "text"> = {}): RichTextRun[] {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent ? [{ ...marks, text: node.textContent }] : [];
    if (!(node instanceof HTMLElement)) return [];
    const tag = node.tagName.toLowerCase();
    if (["script", "style", "iframe", "object"].includes(tag)) return [];
    if (tag === "br") return [{ ...marks, text: "\n" }];
    const href = tag === "a" ? safeContentUrl(node.getAttribute("href") || "") : "";
    const next = { ...marks, ...(["b", "strong"].includes(tag) ? { bold: true } : {}),
      ...(["i", "em"].includes(tag) ? { italic: true } : {}), ...(tag === "u" ? { underline: true } : {}), ...(href ? { href } : {}) };
    return Array.from(node.childNodes).flatMap((child) => runs(child, next));
  }
  function visit(node: Node, list?: "bullet" | "number") {
    if (node instanceof HTMLElement && ["UL", "OL"].includes(node.tagName)) {
      Array.from(node.childNodes).forEach((child) => visit(child, node.tagName === "OL" ? "number" : "bullet"));
      return;
    }
    const tag = node instanceof HTMLElement ? node.tagName : "";
    const kind = list || (["H1", "H2", "H3", "H4"].includes(tag) ? "heading" : "paragraph");
    const align = node instanceof HTMLElement && ["left", "right", "center"].includes(node.style.textAlign)
      ? node.style.textAlign as RichTextBlock["align"] : undefined;
    const content = runs(node);
    if (content.some((run) => run.text.trim())) blocks.push({ kind, align, runs: content });
  }
  Array.from(root.childNodes).forEach((node) => visit(node));
  return blocks;
}

export default function RichEditor({ initial, onChange }: { initial: RichTextBlock[]; onChange: (value: RichTextBlock[]) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const initialRef = useRef(initial);
  useEffect(() => { if (ref.current) ref.current.innerHTML = toHtml(initialRef.current); }, []);
  const sync = () => { if (ref.current) onChange(readBlocks(ref.current)); };
  const command = (name: string, value?: string) => {
    ref.current?.focus();
    document.execCommand(name, false, value);
    sync();
  };
  return <div className="space-y-2">
    <div className="flex flex-wrap gap-1 rounded-xl border border-white/10 bg-white/5 p-2">
      {[["bold", "پررنگ"], ["italic", "کج"], ["underline", "زیرخط"], ["insertUnorderedList", "فهرست"], ["insertOrderedList", "شماره‌دار"], ["justifyRight", "راست"], ["justifyCenter", "وسط"], ["undo", "بازگشت"]].map(([cmd, label]) =>
        <button type="button" key={cmd} onMouseDown={(e) => e.preventDefault()} onClick={() => command(cmd)} className="rounded-lg bg-white/10 px-2 py-1.5 text-xs text-white">{label}</button>)}
      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => command("formatBlock", "h3")} className="rounded-lg bg-white/10 px-2 py-1.5 text-xs">تیتر</button>
      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => command("formatBlock", "p")} className="rounded-lg bg-white/10 px-2 py-1.5 text-xs">متن</button>
      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => {
        const url = window.prompt("نشانی لینک را وارد کنید");
        if (url && safeContentUrl(url)) command("createLink", safeContentUrl(url));
      }} className="rounded-lg bg-white/10 px-2 py-1.5 text-xs">لینک</button>
    </div>
    <div ref={ref} contentEditable suppressContentEditableWarning role="textbox" aria-label="متن قالب‌دار" aria-multiline
      onInput={sync} onPaste={(e) => {
        e.preventDefault();
        const html = e.clipboardData.getData("text/html");
        if (html) {
          const doc = new DOMParser().parseFromString(html, "text/html");
          command("insertHTML", toHtml(readBlocks(doc.body)));
        } else command("insertText", e.clipboardData.getData("text/plain"));
      }}
      className="min-h-40 rounded-xl border border-white/15 bg-black/25 p-3 text-sm leading-7 text-white outline-none focus:border-cyan-400" />
  </div>;
}

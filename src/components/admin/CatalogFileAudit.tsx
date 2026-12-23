"use client";

import { useState } from "react";
import { getAdminClient } from "@/lib/adminAuth";
import { getSupabaseConfig } from "@/lib/db";
import { useStore } from "@/lib/store";
import type { DxfProduct } from "@/types";

type Issue = { id: string; title: string; messages: string[] };
const buttonClass = "rounded-xl border border-cyan-400/30 px-3 py-2 text-xs font-bold text-cyan-200 disabled:opacity-50";

export default function CatalogFileAudit({ onEdit }: { onEdit: (id: string) => void }) {
  const { products, paymentSettings } = useStore();
  const [running, setRunning] = useState(false);
  const [summary, setSummary] = useState("");
  const [issues, setIssues] = useState<Issue[]>([]);

  async function checkCatalog() {
    if (running || !products.length) return;
    const cfg = getSupabaseConfig(paymentSettings);
    if (!cfg) {
      setSummary("اتصال ابری پنل تنظیم نشده است.");
      return;
    }
    setRunning(true);
    setIssues([]);
    setSummary("در حال بررسی فایل‌ها…");
    try {
      const client = getAdminClient(cfg);
      const storageOrigin = new URL(cfg.url).origin;
      const { data, error } = await client.auth.getSession();
      if (error || !data.session) throw new Error("برای بررسی فایل‌های خصوصی دوباره وارد پنل شوید.");

      async function inspect(bucket: string, path: string, label: string) {
        const { data, error } = await client.storage.from(bucket).info(path);
        if (error || !data) return `${label} تأیید نشد. مسیر یا دسترسی فایل را بررسی کنید.`;
        return "";
      }

      async function checkProduct(product: DxfProduct): Promise<Issue> {
        const messages: string[] = [];
        const privatePath = product.privateFilePath?.trim();
        if (privatePath) {
          messages.push(await inspect("dxf-private", privatePath, "فایل خصوصی"));
        } else {
          messages.push(product.dxfFileUrl ? "فقط لینک عمومی ثبت شده است." : "مسیر فایل دانلود ثبت نشده است.");
        }
        if (!product.previewImage?.trim()) {
          messages.push("پیش‌نمایش ثبت نشده است.");
        } else {
          try {
            const url = new URL(product.previewImage, window.location.origin);
            const prefix = "/storage/v1/object/public/dxf-files/";
            if (url.origin === storageOrigin && url.pathname.startsWith(prefix)) {
              messages.push(await inspect("dxf-files", decodeURIComponent(url.pathname.slice(prefix.length)), "پیش‌نمایش"));
            } else if (url.origin === window.location.origin) {
              const response = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(10000) });
              if (!response.ok || !response.headers.get("content-type")?.startsWith("image/")) {
                messages.push("پیش‌نمایش سایت تأیید نشد.");
              }
            } else {
              messages.push("پیش‌نمایش روی دامنهٔ دیگری است و به بررسی جداگانه نیاز دارد.");
            }
          } catch {
            messages.push("پیش‌نمایش قابل بررسی نبود.");
          }
        }
        return { id: product.id, title: product.title, messages: messages.filter(Boolean) };
      }

      const results: Issue[] = [];
      for (let offset = 0; offset < products.length; offset += 6) {
        results.push(...await Promise.all(products.slice(offset, offset + 6).map(checkProduct)));
        setSummary(`${results.length.toLocaleString("fa-IR")} از ${products.length.toLocaleString("fa-IR")} محصول بررسی شد.`);
      }
      const flagged = results.filter((issue) => issue.messages.length);
      setIssues(flagged);
      setSummary(`${results.length.toLocaleString("fa-IR")} محصول بررسی شد. ${flagged.length.toLocaleString("fa-IR")} مورد نیاز به پیگیری دارد.`);
    } catch (error) {
      setSummary(error instanceof Error ? error.message : "بررسی فایل‌ها متوقف شد.");
    } finally {
      setRunning(false);
    }
  }

  return (
    <details className="rounded-xl border border-white/10 bg-[#0b0e15] p-3">
      <summary className="cursor-pointer text-sm font-bold text-white">بررسی فایل‌های کاتالوگ</summary>
      <div className="mt-3 space-y-3">
        <button type="button" className={buttonClass} disabled={running || !products.length} onClick={checkCatalog}>
          {running ? "در حال بررسی…" : "بررسی فایل‌های دانلود و پیش‌نمایش"}
        </button>
        {summary && <p role="status" className="text-xs text-gray-300">{summary}</p>}
        {!!issues.length && <ul className="max-h-80 space-y-2 overflow-y-auto">
          {issues.map(({ id, title, messages }) => (
            <li key={id} className="flex flex-wrap items-start justify-between gap-2 rounded-lg bg-white/5 p-2">
              <div className="text-xs">
                <p className="font-bold text-white">{title} · {id}</p>
                {messages.map((message) => <p className="mt-1 text-amber-200" key={message}>{message}</p>)}
              </div>
              <button type="button" className={buttonClass} onClick={() => onEdit(id)}>ویرایش محصول</button>
            </li>
          ))}
        </ul>}
      </div>
    </details>
  );
}

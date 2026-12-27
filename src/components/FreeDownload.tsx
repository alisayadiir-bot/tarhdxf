"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { useStore } from "@/lib/store";
import { getSupabaseConfig } from "@/lib/db";
import { LEGACY_FREE_FILES } from "@/lib/freeProducts";

export default function FreeDownload({ id }: { id: string }) {
  const { paymentSettings } = useStore();
  const legacy = LEGACY_FREE_FILES[id];
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function download() {
    const cfg = getSupabaseConfig(paymentSettings);
    if (!cfg) { setError("اتصال دانلود برقرار نیست. دوباره تلاش کنید."); return; }
    setBusy(id);
    setError("");
    try {
      const response = await fetch(`${cfg.url}/functions/v1/download-free-dxf`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: cfg.anonKey },
        body: JSON.stringify({ productId: id }),
      });
      const result = await response.json();
      if (!response.ok || !result.signedUrl) throw new Error();
      window.location.assign(result.signedUrl);
    } catch {
      setError("دانلود آماده نشد. لطفاً بعداً دوباره تلاش کنید.");
    } finally { setBusy(""); }
  }

  return <div className="mt-auto flex flex-col gap-1">
    {legacy ? <a href={`/free-files/${legacy}.zip`} download className="mt-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-3 text-sm font-bold text-white"><Download className="h-4 w-4" /> دانلود رایگان</a>
      : <button type="button" disabled={Boolean(busy)} onClick={() => void download()} className="mt-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-3 text-sm font-bold text-white disabled:opacity-60"><Download className="h-4 w-4" /> {busy === id ? "آماده‌سازی…" : "دانلود رایگان"}</button>}
    {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
  </div>;
}

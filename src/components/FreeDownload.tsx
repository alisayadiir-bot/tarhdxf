"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { useStore } from "@/lib/store";
import { getSupabaseConfig } from "@/lib/db";
import { getCustomerClient } from "@/lib/customerAuth";
import {
  buildFreeDownloadLoginUrl,
  clearPendingFreeDownload,
  requestFreeDownloadUrl,
  savePendingFreeDownload,
} from "@/lib/freeDownloadFlow";

export default function FreeDownload({ id, title }: { id: string; title?: string }) {
  const { paymentSettings, products } = useStore();
  const cfg = getSupabaseConfig(paymentSettings);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function redirectToLogin() {
    const resolvedTitle = title?.trim() || products.find((p) => p.id === id)?.title;
    const returnTo =
      typeof window !== "undefined"
        ? window.location.pathname + window.location.search
        : undefined;
    savePendingFreeDownload({
      productId: id,
      title: resolvedTitle,
      returnTo: returnTo?.startsWith("/panel") ? undefined : returnTo,
    });
    window.location.assign(buildFreeDownloadLoginUrl(id));
  }

  async function download() {
    if (!cfg) {
      setError("اتصال دانلود برقرار نیست. دوباره تلاش کنید.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const client = getCustomerClient(cfg);
      const {
        data: { session },
      } = await client.auth.getSession();
      const accessToken = session?.access_token;
      if (!accessToken) {
        redirectToLogin();
        return;
      }
      const result = await requestFreeDownloadUrl(cfg, accessToken, id);
      if (!result.ok) {
        if (result.status === 401 || result.code === "AUTH_REQUIRED") {
          redirectToLogin();
          return;
        }
        throw new Error(result.error);
      }
      clearPendingFreeDownload();
      window.location.assign(result.signedUrl);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : "دانلود آماده نشد. لطفاً بعداً دوباره تلاش کنید."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-auto flex flex-col gap-1">
      <button
        type="button"
        disabled={busy}
        onClick={() => void download()}
        className="mt-auto inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-3 text-sm font-bold text-white hover:bg-emerald-800 transition disabled:opacity-60 cursor-pointer"
      >
        <Download className="h-4 w-4 shrink-0" />
        {busy ? "آماده‌سازی…" : "دانلود رایگان"}
      </button>
      {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
    </div>
  );
}

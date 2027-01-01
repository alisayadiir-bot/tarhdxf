"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Download, Lock } from "lucide-react";
import { useStore } from "@/lib/store";
import { getSupabaseConfig } from "@/lib/db";
import { getCustomerClient } from "@/lib/customerAuth";

export default function FreeDownload({ id }: { id: string }) {
  const { paymentSettings } = useStore();
  const cfg = getSupabaseConfig(paymentSettings);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [needsAuth, setNeedsAuth] = useState(false);

  useEffect(() => {
    if (!cfg) {
      setSignedIn(false);
      return;
    }
    const client = getCustomerClient(cfg);
    let active = true;
    void client.auth.getSession().then(({ data: { session } }) => {
      if (active) setSignedIn(Boolean(session?.access_token));
    });
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const hasSession = Boolean(session?.access_token);
      setSignedIn(hasSession);
      if (hasSession) {
        setNeedsAuth(false);
        setError("");
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [cfg?.url, cfg?.anonKey]);

  async function download() {
    if (!cfg) {
      setError("اتصال دانلود برقرار نیست. دوباره تلاش کنید.");
      return;
    }
    setBusy(true);
    setError("");
    setNeedsAuth(false);
    try {
      const client = getCustomerClient(cfg);
      const { data: { session } } = await client.auth.getSession();
      const accessToken = session?.access_token;
      if (!accessToken) {
        setSignedIn(false);
        setNeedsAuth(true);
        return;
      }
      const response = await fetch(`${cfg.url}/functions/v1/download-free-dxf`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: cfg.anonKey,
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ productId: id }),
      });
      const result = await response.json().catch(() => ({}));
      if (response.status === 401 || result.code === "AUTH_REQUIRED") {
        setSignedIn(false);
        setNeedsAuth(true);
        return;
      }
      if (!response.ok || !result.signedUrl) {
        throw new Error(typeof result.error === "string" ? result.error : "");
      }
      window.location.assign(result.signedUrl);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "دانلود آماده نشد. لطفاً بعداً دوباره تلاش کنید.");
    } finally {
      setBusy(false);
    }
  }

  if (signedIn === false || needsAuth) {
    return (
      <div className="mt-auto flex flex-col gap-1.5">
        <Link
          href="/panel/#membership"
          className="mt-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-3 text-xs sm:text-sm font-bold text-white hover:bg-emerald-800 transition"
        >
          <Lock className="h-4 w-4 shrink-0" />
          ثبت‌نام برای دانلود رایگان
        </Link>
        {needsAuth && (
          <p role="alert" className="text-[11px] font-semibold text-amber-800 text-center">
            برای دانلود فایل رایگان ابتدا با ایمیل ثبت‌نام یا وارد حساب شوید.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="mt-auto flex flex-col gap-1">
      <button
        type="button"
        disabled={busy}
        onClick={() => void download()}
        className="mt-auto inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-3 text-sm font-bold text-white hover:bg-emerald-800 transition disabled:opacity-60 cursor-pointer"
      >
        <Download className="h-4 w-4" />
        {busy ? "آماده‌سازی…" : "دانلود رایگان"}
      </button>
      {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
    </div>
  );
}

"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Download, LogIn, Mail } from "lucide-react";
import { getSupabaseConfig } from "@/lib/db";
import { getCustomerClient } from "@/lib/customerAuth";
import { useStore } from "@/lib/store";
import {
  clearPendingFreeDownload,
  isSafeInternalPath,
  readPendingFreeDownload,
  requestFreeDownloadUrl,
  type PendingFreeDownload,
} from "@/lib/freeDownloadFlow";

type Props = {
  emailAccount: string | null;
  productIdParam?: string | null;
  isFreeDownloadIntent: boolean;
  onDismiss: () => void;
};

export default function FreeDownloadAuthCard({
  emailAccount,
  productIdParam,
  isFreeDownloadIntent,
  onDismiss,
}: Props) {
  const { paymentSettings, products, currentUser } = useStore();
  const cfg = getSupabaseConfig(paymentSettings);
  const client = cfg ? getCustomerClient(cfg) : null;

  const [pending, setPending] = useState<PendingFreeDownload | null>(null);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const stored = readPendingFreeDownload();
    const cleanParam = productIdParam?.trim() || "";
    if (cleanParam) {
      setPending({
        productId: cleanParam,
        title: stored?.productId === cleanParam ? stored.title : undefined,
        returnTo: stored?.productId === cleanParam ? stored.returnTo : undefined,
        createdAt: stored?.createdAt ?? Date.now(),
      });
    } else if (stored) {
      setPending(stored);
    } else {
      setPending(null);
    }
  }, [productIdParam, isFreeDownloadIntent]);

  useEffect(() => {
    if (emailAccount) {
      setSent(false);
      return;
    }
    if (typeof window === "undefined") return;
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const query = new URLSearchParams(window.location.search);
    if (hash.get("error") || hash.get("error_description") || query.get("error_description")) {
      setError("لینک ورود معتبر نیست یا منقضی شده است. دوباره ایمیل خود را وارد کنید.");
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }, [emailAccount]);

  const activeProductId = productIdParam?.trim() || pending?.productId || "";
  const matchedProduct = activeProductId
    ? products.find((p) => p.id === activeProductId)
    : undefined;
  const displayTitle = matchedProduct?.title || pending?.title || activeProductId;
  const returnTo = isSafeInternalPath(pending?.returnTo) ? pending.returnTo : null;

  const shouldShow = isFreeDownloadIntent || Boolean(pending);
  if (!shouldShow || !client || !cfg) return null;

  async function handleSendLink(event: FormEvent) {
    event.preventDefault();
    if (!client || busy) return;
    const cleanEmail = email.trim();
    if (!cleanEmail) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const emailRedirectTo = new URL("/panel/", window.location.origin).href;
      const { error: otpError } = await client.auth.signInWithOtp({
        email: cleanEmail,
        options: { emailRedirectTo },
      });
      if (otpError) {
        throw new Error("ارسال لینک ورود انجام نشد. چند لحظه بعد دوباره تلاش کنید.");
      }
      setEmail(cleanEmail);
      setSent(true);
      setNotice(
        "لینک ورود به ایمیل شما ارسال شد. روی لینک داخل ایمیل (صندوق اصلی یا Spam) بزنید؛ پس از ورود، دانلود این طرح آماده می‌شود."
      );
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "ارسال لینک ورود انجام نشد.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDirectDownload() {
    if (!client || !cfg || !activeProductId || downloading) return;
    setDownloading(true);
    setError("");
    setNotice("");
    try {
      const {
        data: { session },
      } = await client.auth.getSession();
      if (!session?.access_token) {
        setError("نشست کاربری شما منقضی شده است. دوباره با ایمیل وارد شوید.");
        return;
      }
      const result = await requestFreeDownloadUrl(cfg, session.access_token, activeProductId);
      if (!result.ok) {
        throw new Error(result.error);
      }
      clearPendingFreeDownload();
      setNotice("دریافت فایل رایگان آغاز شد.");
      window.location.assign(result.signedUrl);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : "دانلود آماده نشد. لطفاً دوباره تلاش کنید."
      );
    } finally {
      setDownloading(false);
    }
  }

  function handleDismiss() {
    clearPendingFreeDownload();
    setPending(null);
    onDismiss();
  }

  if (emailAccount) {
    return (
      <section
        id="login"
        className="scroll-mt-24 rounded-2xl border border-emerald-300 bg-emerald-50/90 p-5 sm:p-6 space-y-4"
        aria-label="دانلود طرح رایگان پس از ورود"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-emerald-900">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" />
              <h2 className="text-base sm:text-lg font-black">
                حساب شما تأیید شد — دانلود رایگان آماده است
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-emerald-900/90">
              وارد حساب <strong dir="ltr">{emailAccount}</strong> شده‌اید. نیازی به خرید اشتراک نیست.
            </p>
            {displayTitle && (
              <p className="text-xs sm:text-sm font-bold text-[#0c0c0c] pt-1">
                طرح انتخاب‌شده: {displayTitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            className="rounded-lg px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
          >
            بستن
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {activeProductId && (
            <button
              type="button"
              disabled={downloading}
              onClick={() => void handleDirectDownload()}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 transition disabled:opacity-60 cursor-pointer"
            >
              <Download className="h-4 w-4 shrink-0" />
              {downloading ? "در حال آماده‌سازی…" : "دانلود رایگان طرح"}
            </button>
          )}
          <Link
            href={returnTo || "/free/"}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-4 py-2.5 text-xs sm:text-sm font-bold text-emerald-900 hover:bg-emerald-100/60 transition"
          >
            <ArrowRight className="h-4 w-4" />
            {returnTo ? "بازگشت به صفحه طرح" : "مشاهده طرح‌های رایگان"}
          </Link>
        </div>

        {notice && <p role="status" className="text-xs sm:text-sm font-semibold text-emerald-900">{notice}</p>}
        {error && <p role="alert" className="text-xs sm:text-sm font-semibold text-rose-700">{error}</p>}
      </section>
    );
  }

  return (
    <section
      id="login"
      className="scroll-mt-24 rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/80 via-white to-slate-50 p-5 sm:p-6 space-y-4 shadow-xs"
      aria-label="ورود برای دانلود رایگان"
    >
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <LogIn className="h-5 w-5" />
          </div>
          <h2 className="text-base sm:text-lg font-black text-[#0c0c0c]">
            ورود برای دانلود رایگان
          </h2>
        </div>
        <p className="text-xs sm:text-sm leading-7 text-[#424750]">
          {currentUser?.name
            ? `سلام ${currentUser.name}! اول با ایمیل خود وارد شوید، بعد می‌توانید این طرح رایگان را دانلود کنید. بدون نیاز به خرید اشتراک.`
            : "اول با ایمیل خود وارد حساب کاربری شوید، بعد می‌توانید این طرح رایگان را دانلود کنید. بدون نیاز به خرید اشتراک."}
        </p>
        {displayTitle && (
          <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-xs font-bold text-emerald-900">
            <Download className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
            <span>{displayTitle}</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSendLink} className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1.5 text-xs sm:text-sm font-semibold text-[#0c0c0c] flex-1 min-w-[230px] max-w-md">
          ایمیل شما
          <div className="relative">
            <Mail className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#81858b]" />
            <input
              required
              disabled={busy}
              dir="ltr"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#d6d8dd] bg-white py-2.5 pr-9 pl-3 text-sm text-[#0c0c0c] focus:border-emerald-600 focus:outline-none"
            />
          </div>
        </label>

        <button
          type="submit"
          disabled={busy}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 transition disabled:opacity-60 cursor-pointer"
        >
          <LogIn className="h-4 w-4 shrink-0" />
          {busy ? "در حال ارسال…" : sent ? "ارسال مجدد لینک ورود" : "ارسال لینک ورود"}
        </button>

        {sent && (
          <button
            type="button"
            onClick={() => {
              setSent(false);
              setNotice("");
              setError("");
            }}
            className="text-xs sm:text-sm font-semibold text-[#62666d] underline hover:text-emerald-800 px-2 py-2.5 cursor-pointer"
          >
            تغییر ایمیل
          </button>
        )}

        <Link
          href={returnTo || "/free/"}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#e0e0e2] bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#424750] hover:border-emerald-300 hover:text-emerald-800 transition"
        >
          <ArrowRight className="h-4 w-4" />
          {returnTo ? "بازگشت به صفحه طرح" : "بازگشت به طرح‌های رایگان"}
        </Link>
      </form>

      {notice && (
        <p role="status" className="rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-emerald-900">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-rose-800">
          {error}
        </p>
      )}
    </section>
  );
}

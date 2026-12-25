"use client";

import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";

type TokenResponse = { access_token?: string; expires_in?: number; error?: string };
type GoogleOAuth = {
  initTokenClient: (options: {
    client_id: string; scope: string; callback: (response: TokenResponse) => void;
    error_callback: () => void;
  }) => { requestAccessToken: (options?: { prompt: string }) => void };
};
function oauth(): GoogleOAuth | undefined {
  return (window as unknown as { google?: { accounts?: { oauth2?: GoogleOAuth } } }).google?.accounts?.oauth2;
}
const property = "https://tarhdxf.ir/";

export default function GoogleConsoleConnection({ selectedUrl }: { selectedUrl: string }) {
  const { siteConfig, updateSiteConfig } = useStore();
  const [clientId, setClientId] = useState(siteConfig.googleSearchConsoleClientId || "");
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState("");
  const expires = useRef(0);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [inspection, setInspection] = useState<{ verdict?: string; coverageState?: string; lastCrawlTime?: string } | null>(null);
  const savedId = siteConfig.googleSearchConsoleClientId || "";
  useEffect(() => { setClientId(savedId); }, [savedId]);
  useEffect(() => {
    if (!savedId) { setReady(false); return; }
    if (oauth()) { setReady(true); return; }
    let script = document.querySelector<HTMLScriptElement>('script[data-tarhdxf-google-oauth]');
    if (!script) {
      script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.dataset.tarhdxfGoogleOauth = "true";
      document.head.appendChild(script);
    }
    const loaded = () => setReady(Boolean(oauth()));
    const failed = () => setResult("بارگذاری ابزار ورود گوگل ناموفق بود.");
    script.addEventListener("load", loaded);
    script.addEventListener("error", failed);
    if (oauth()) loaded();
    return () => { script?.removeEventListener("load", loaded); script?.removeEventListener("error", failed); };
  }, [savedId]);
  useEffect(() => { setInspection(null); }, [selectedUrl]);

  const connect = () => {
    const library = oauth();
    if (!library || !savedId) return;
    setResult("");
    library.initTokenClient({
      client_id: savedId,
      scope: "https://www.googleapis.com/auth/webmasters",
      callback: (response) => {
        if (!response.access_token || response.error) { setResult("اتصال گوگل انجام نشد."); return; }
        expires.current = Date.now() + (response.expires_in || 3600) * 1000;
        setToken(response.access_token);
        setResult("اتصال گوگل برقرار شد.");
      },
      error_callback: () => setResult("پنجره اتصال گوگل بسته شد یا خطا داشت."),
    }).requestAccessToken({ prompt: "" });
  };
  const run = async (action: "inspect" | "submit") => {
    if (!token || Date.now() >= expires.current) { setToken(""); setResult("برای ادامه دوباره به گوگل وصل شوید."); return; }
    if (action === "inspect" && !selectedUrl.startsWith(property + "product/")) return;
    setBusy(true); setResult("");
    try {
      const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
      const response = action === "inspect"
        ? await fetch("https://searchconsole.googleapis.com/v1/urlInspection/index:inspect", {
            method: "POST", headers, body: JSON.stringify({ inspectionUrl: selectedUrl, siteUrl: property, languageCode: "en-US" }),
          })
        : await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(property)}/sitemaps/${encodeURIComponent(property + "sitemap.xml")}`, {
            method: "PUT", headers,
          });
      if (response.status === 401) { setToken(""); throw new Error("نشست گوگل منقضی شده است."); }
      if (!response.ok) throw new Error(response.status === 403
        ? "حساب گوگل به این سایت دسترسی ندارد یا API فعال نیست."
        : `درخواست گوگل ناموفق بود. کد ${response.status}`);
      if (action === "inspect") {
        const data = await response.json();
        setInspection(data.inspectionResult?.indexStatusResult || {});
        setResult("وضعیت ثبت‌شده در گوگل دریافت شد.");
      } else setResult("نقشه سایت به گوگل ارسال شد.");
    } catch (error) { setResult(error instanceof Error ? error.message : "ارتباط با گوگل برقرار نشد."); }
    finally { setBusy(false); }
  };
  const saveId = () => {
    const value = clientId.trim();
    if (!/^\d+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(value)) {
      setResult("شناسه OAuth وب گوگل را وارد کنید."); return;
    }
    if (value === savedId) { setResult("این شناسه قبلاً تنظیم شده است."); return; }
    setToken(""); setReady(false);
    updateSiteConfig({ googleSearchConsoleClientId: value });
    setResult("درخواست ذخیره شناسه ارسال شد.");
  };
  return <div className="space-y-3 rounded-xl border border-white/10 bg-black/15 p-4">
    <h3 className="text-sm font-bold text-white">اتصال مستقیم به Google Search Console</h3>
    <p className="text-xs leading-6 text-gray-400">یک بار شناسه OAuth نوع Web را تنظیم کنید. در Google Cloud، Search Console API را فعال و نشانی https://tarhdxf.ir را به مبداهای مجاز اضافه کنید. هنگام اتصال، حساب دارای دسترسی سایت را انتخاب کنید.</p>
    <div className="flex flex-wrap gap-2">
      <input value={clientId} onChange={(e) => setClientId(e.target.value)} dir="ltr" placeholder="OAuth Web Client ID"
        className="min-w-0 flex-1 rounded-lg border border-white/15 bg-black/20 px-3 py-2 text-xs text-white" />
      <button type="button" onClick={saveId} className="rounded-lg border border-white/20 px-3 py-2 text-xs text-gray-200">ذخیره شناسه</button>
    </div>
    <div className="flex flex-wrap gap-2">
      <button type="button" disabled={!ready || !savedId} onClick={connect}
        className="rounded-lg bg-cyan-400 px-3 py-2 text-xs font-bold text-black disabled:opacity-40">{token ? "اتصال دوباره گوگل" : "اتصال حساب گوگل"}</button>
      <button type="button" disabled={!token || busy || !selectedUrl} onClick={() => void run("inspect")}
        className="rounded-lg border border-cyan-400/40 px-3 py-2 text-xs text-cyan-200 disabled:opacity-40">دریافت وضعیت ایندکس محصول</button>
      <button type="button" disabled={!token || busy} onClick={() => void run("submit")}
        className="rounded-lg border border-cyan-400/40 px-3 py-2 text-xs text-cyan-200 disabled:opacity-40">ارسال مستقیم نقشه سایت</button>
      {token && <button type="button" onClick={() => { setToken(""); setInspection(null); setResult("اتصال این نشست بسته شد."); }}
        className="rounded-lg border border-white/15 px-3 py-2 text-xs text-gray-300">قطع نشست</button>}
    </div>
    {result && <p role="status" className="text-xs text-cyan-300">{result}</p>}
    {inspection && <div className="rounded-lg bg-white/5 p-3 text-xs text-gray-200" dir="ltr">
      <p>{inspection.verdict || "No verdict"} · {inspection.coverageState || "No coverage data"}</p>
      <p>Last crawl: {inspection.lastCrawlTime || "Unknown"}</p>
    </div>}
  </div>;
}

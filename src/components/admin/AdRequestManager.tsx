"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, ExternalLink } from "lucide-react";
import Link from "next/link";
import { getAdminClient } from "@/lib/adminAuth";
import { getSupabaseConfig } from "@/lib/db";
import { useStore } from "@/lib/store";
import { placementLabels, type AdRequest, type AdRequestStatus } from "@/lib/advertising";

const statuses: Record<AdRequestStatus, string> = { new: "جدید", contacted: "تماس گرفته شد", closed: "بسته‌شده" };
export default function AdRequestManager() {
  const { paymentSettings } = useStore();
  const [rows, setRows] = useState<AdRequest[]>([]);
  const [filter, setFilter] = useState<"all" | AdRequestStatus>("all");
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const cfg = getSupabaseConfig(paymentSettings);
  const url = cfg?.url;
  const key = cfg?.anonKey;
  const load = useCallback(async () => {
    if (!url || !key) { setMessage("اتصال مدیریت تنظیم نشده است."); return; }
    setBusy(true); setMessage("");
    try {
      const { data, error } = await getAdminClient({ url, anonKey: key }).rpc("list_advertising_requests");
      if (error) throw error;
      setRows((data || []) as AdRequest[]);
    } catch { setMessage("دریافت درخواست‌ها انجام نشد. دوباره وارد پنل شوید."); }
    finally { setBusy(false); }
  }, [url, key]);
  useEffect(() => { void load(); }, [load]);
  const save = async (row: AdRequest) => {
    if (!url || !key || saving) return;
    setSaving(row.id); setMessage("");
    try {
      const { data, error } = await getAdminClient({ url, anonKey: key }).rpc("update_advertising_request", {
        p_id: row.id, p_status: row.status, p_note: row.admin_note,
      });
      if (error || data !== true) throw error || new Error();
      setMessage("درخواست ذخیره شد.");
    } catch { setMessage("ذخیره انجام نشد. دوباره تلاش کنید."); }
    finally { setSaving(null); }
  };
  const edit = (id: string, changes: Partial<AdRequest>) =>
    setRows((prev) => prev.map((r) => r.id === id ? { ...r, ...changes } : r));
  return <section dir="rtl" className="space-y-4 rounded-3xl border border-white/10 bg-[#0b0e15] p-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-lg font-black text-white">درخواست‌های تبلیغات</h2><p className="mt-1 text-xs text-gray-400">پیگیری تماس و وضعیت همکاری تبلیغ‌دهندگان</p></div>
      <div className="flex gap-2">
        <Link href="/advertise/" className="inline-flex items-center gap-1 rounded-xl border border-white/15 px-3 py-2 text-xs text-cyan-200"><ExternalLink className="h-4 w-4" /> صفحه تبلیغات</Link>
        <button type="button" disabled={busy} onClick={() => void load()} className="rounded-xl bg-white/10 px-3 py-2 text-xs text-white"><RefreshCw className={`h-4 w-4 ${busy ? "animate-spin" : ""}`} /></button>
      </div>
    </div>
    <select value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} className="rounded-xl border border-white/15 bg-[#182331] p-2 text-xs text-white">
      <option value="all">همه وضعیت‌ها</option>
      {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select>
    {message && <p role="status" className="text-xs text-amber-200">{message}</p>}
    {!busy && rows.filter((r) => filter === "all" || r.status === filter).length === 0 && <p className="text-sm text-gray-400">درخواستی در این فهرست نیست.</p>}
    {rows.filter((r) => filter === "all" || r.status === filter).map((row) => <article key={row.id} className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex flex-wrap items-center gap-3"><h3 className="font-bold text-white">{row.name}</h3>
        <a href={`tel:${row.phone}`} dir="ltr" className="text-sm text-cyan-300">{row.phone}</a>
        <span className="text-xs text-gray-400">{placementLabels[row.placement]} · {new Date(row.created_at).toLocaleDateString("fa-IR")}</span></div>
      <p className="whitespace-pre-wrap text-sm text-gray-200">{row.message}</p>
      <select value={row.status} onChange={(e) => edit(row.id, { status: e.target.value as AdRequestStatus })} className="rounded-lg border border-white/15 bg-[#182331] p-2 text-xs text-white">
        {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <textarea aria-label="یادداشت مدیر" placeholder="یادداشت پیگیری" maxLength={2000} value={row.admin_note}
        onChange={(e) => edit(row.id, { admin_note: e.target.value })} className="w-full rounded-xl border border-white/15 bg-black/20 p-2 text-xs text-white" />
      <button type="button" disabled={saving !== null} onClick={() => void save(row)} className="rounded-xl bg-cyan-400 px-4 py-2 text-xs font-bold text-black disabled:opacity-50">ذخیره پیگیری</button>
    </article>)}
    {rows.length === 200 && <p className="text-xs text-amber-200">۲۰۰ درخواست اخیر نمایش داده شده است.</p>}
  </section>;
}

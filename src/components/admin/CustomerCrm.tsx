"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarClock, Save, Users } from "lucide-react";
import { getAdminClient } from "@/lib/adminAuth";
import { getSupabaseConfig } from "@/lib/db";
import { useStore } from "@/lib/store";

type Customer = { name: string; phone: string; ordersCount: number; totalSpent: number };
type Stage = "new" | "contacted" | "followup" | "loyal" | "closed";
type Note = { phone: string; stage: Stage; note: string; next_contact: string | null };
const stages: Record<Stage, string> = {
  new: "جدید", contacted: "تماس گرفته شد", followup: "نیازمند پیگیری", loyal: "مشتری وفادار", closed: "بسته‌شده",
};
export default function CustomerCrm({ customers }: { customers: Customer[] }) {
  const { paymentSettings } = useStore();
  const cfg = getSupabaseConfig(paymentSettings);
  const url = cfg?.url, key = cfg?.anonKey;
  const [notes, setNotes] = useState<Record<string, Note>>({});
  const [selected, setSelected] = useState("");
  const [draft, setDraft] = useState<Note | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const load = useCallback(async () => {
    if (!url || !key) { setMessage("اتصال مدیریت تنظیم نشده است."); return; }
    try {
      const { data, error } = await getAdminClient({ url, anonKey: key }).rpc("list_admin_crm_notes");
      if (error) throw error;
      setNotes(Object.fromEntries(((data || []) as Note[]).map((n) => [n.phone, n])));
      setReady(true);
    } catch { setMessage("دریافت یادداشت‌ها انجام نشد."); }
  }, [url, key]);
  useEffect(() => { void load(); }, [load]);
  const choose = (phone: string) => {
    setSelected(phone); setMessage("");
    setDraft(phone ? notes[phone] || { phone, stage: "new", note: "", next_contact: null } : null);
  };
  const save = async () => {
    if (!draft || !url || !key || busy) return;
    setBusy(true); setMessage("");
    try {
      const { data, error } = await getAdminClient({ url, anonKey: key }).rpc("save_admin_crm_note", {
        p_phone: draft.phone, p_stage: draft.stage, p_note: draft.note, p_next_contact: draft.next_contact || null,
      });
      if (error || data !== true) throw error || new Error();
      setNotes((prev) => ({ ...prev, [draft.phone]: draft }));
      setMessage("پیگیری مشتری ذخیره شد.");
    } catch { setMessage("ذخیره انجام نشد. اتصال مدیریت را بررسی کنید."); }
    finally { setBusy(false); }
  };
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tehran" });
  const due = Object.values(notes).filter((n) => n.next_contact && n.next_contact <= today && n.stage !== "closed").length;
  return <section dir="rtl" className="space-y-4 rounded-2xl border border-cyan-400/20 bg-gradient-to-bl from-[#182b38] to-[#0b0e15] p-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2"><Users className="h-5 w-5 text-cyan-300" /><h2 className="font-black text-white">پیگیری مشتریان</h2></div>
      <span className="inline-flex items-center gap-1 rounded-xl bg-amber-400/10 px-3 py-2 text-xs text-amber-200"><CalendarClock className="h-4 w-4" /> {due.toLocaleString("fa-IR")} پیگیری سررسیدشده</span>
    </div>
    <select value={selected} disabled={!ready || busy} onChange={(e) => choose(e.target.value)}
      className="w-full rounded-xl border border-white/15 bg-[#182331] p-3 text-sm text-white">
      <option value="">انتخاب مشتری برای یادداشت و پیگیری</option>
      {customers.filter((c) => c.phone).map((c) => <option key={c.phone} value={c.phone}>{c.name} · {c.phone}</option>)}
    </select>
    {draft && <div className="grid gap-3 sm:grid-cols-2">
      <label className="space-y-1 text-xs text-gray-300">مرحله ارتباط
        <select value={draft.stage} onChange={(e) => setDraft({ ...draft, stage: e.target.value as Stage })} className="w-full rounded-xl bg-[#182331] p-3 text-white">
          {Object.entries(stages).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className="space-y-1 text-xs text-gray-300">تاریخ پیگیری
        <input type="date" value={draft.next_contact || ""} onChange={(e) => setDraft({ ...draft, next_contact: e.target.value || null })}
          className="w-full rounded-xl bg-[#182331] p-3 text-white" />
      </label>
      <label className="space-y-1 text-xs text-gray-300 sm:col-span-2">یادداشت داخلی مدیر
        <textarea maxLength={2000} value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })}
          className="w-full rounded-xl bg-[#182331] p-3 text-white" rows={3} />
      </label>
      <button type="button" disabled={busy} onClick={() => void save()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-2 text-xs font-bold text-black disabled:opacity-50"><Save className="h-4 w-4" /> ذخیره پیگیری</button>
    </div>}
    {message && <p role="status" className="text-xs text-amber-200">{message}</p>}
  </section>;
}

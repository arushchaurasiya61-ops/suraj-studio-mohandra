"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  Save,
  Search,
} from "lucide-react";
import {
  ORDER_STAGES,
  formatIndianShortDate,
  getStageDef,
  getStageIndex,
  normalizeWaPhone,
  type OrderPaymentStatus,
  type OrderStageId,
  type OrderTrackerRecord,
} from "@/lib/order-tracker";

export interface AdminTrackableEvent {
  id: string;
  event_code: string;
  slug: string;
  event_name: string;
  client_name: string;
  phone: string;
  event_date: string;
  location: string;
  photo_count: number;
  selection_count: number;
  tracker: OrderTrackerRecord;
}

export interface FlipbookOption {
  slug: string;
  coupleName: string;
  published: boolean;
}

const MONTHS = [
  { v: "", l: "Mo" },
  { v: "01", l: "Jan" }, { v: "02", l: "Feb" }, { v: "03", l: "Mar" },
  { v: "04", l: "Apr" }, { v: "05", l: "May" }, { v: "06", l: "Jun" },
  { v: "07", l: "Jul" }, { v: "08", l: "Aug" }, { v: "09", l: "Sep" },
  { v: "10", l: "Oct" }, { v: "11", l: "Nov" }, { v: "12", l: "Dec" },
];

function OptionalIndianDate({
  value,
  onChange,
}: {
  value: string;
  onChange: (nextIso: string) => void;
}) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((value || "").trim());
  const [day, setDay] = useState(m ? m[3] : "");
  const [month, setMonth] = useState(m ? m[2] : "");
  const [year, setYear] = useState(m ? m[1] : "");

  useEffect(() => {
    const parsed = /^(\d{4})-(\d{2})-(\d{2})$/.exec((value || "").trim());
    if (!value) {
      setDay("");
      setMonth("");
      setYear("");
    } else if (parsed) {
      setDay(parsed[3]);
      setMonth(parsed[2]);
      setYear(parsed[1]);
    }
  }, [value]);

  function emit(d: string, mo: string, y: string) {
    if (!d && !mo && !y) {
      onChange("");
      return;
    }
    if (d && mo && y.length === 4) {
      const clamped = String(Math.min(31, Math.max(1, Number(d) || 1))).padStart(2, "0");
      onChange(`${y}-${mo}-${clamped}`);
    }
  }

  return (
    <div className="grid grid-cols-[44px_1fr_56px] gap-1">
      <input
        type="text"
        inputMode="numeric"
        maxLength={2}
        value={day}
        placeholder="DD"
        onChange={(e) => {
          const clean = e.target.value.replace(/\D/g, "").slice(0, 2);
          setDay(clean);
          emit(clean, month, year);
        }}
        className="w-full text-center bg-black/55 border border-white/15 rounded-lg px-1 py-1.5 text-xs text-white"
      />
      <select
        value={month}
        onChange={(e) => {
          setMonth(e.target.value);
          emit(day, e.target.value, year);
        }}
        className="w-full bg-black/60 border border-white/15 rounded-lg px-1 py-1.5 text-xs text-white"
      >
        {MONTHS.map((mo) => (
          <option key={mo.v || "none"} value={mo.v}>
            {mo.l}
          </option>
        ))}
      </select>
      <input
        type="text"
        inputMode="numeric"
        maxLength={4}
        value={year}
        placeholder="YYYY"
        onChange={(e) => {
          const clean = e.target.value.replace(/\D/g, "").slice(0, 4);
          setYear(clean);
          emit(day, month, clean);
        }}
        className="w-full text-center bg-black/55 border border-white/15 rounded-lg px-1 py-1.5 text-xs text-white"
      />
    </div>
  );
}

export function OrderTrackerAdmin({
  initialEvents,
  flipbooks,
  studioName,
}: {
  initialEvents: AdminTrackableEvent[];
  flipbooks: FlipbookOption[];
  studioName: string;
}) {
  const [events, setEvents] = useState<AdminTrackableEvent[]>(initialEvents);
  const [drafts, setDrafts] = useState<Record<string, OrderTrackerRecord>>(() => {
    const map: Record<string, OrderTrackerRecord> = {};
    for (const ev of initialEvents) {
      map[ev.id] = ev.tracker;
    }
    return map;
  });

  const [origin, setOrigin] = useState("https://suraj-studio-mohandra.vercel.app");
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<string>("all");
  const [savingId, setSavingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      setOrigin(window.location.origin);
    }
  }, []);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  }

  function patchDraft(eventId: string, patch: Partial<OrderTrackerRecord>) {
    setDrafts((prev) => ({
      ...prev,
      [eventId]: {
        ...prev[eventId],
        ...patch,
      },
    }));
  }

  async function saveOrder(
    eventId: string,
    override?: Partial<OrderTrackerRecord>
  ) {
    const current = { ...drafts[eventId], ...(override || {}) };
    setSavingId(eventId);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/order-tracker", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId,
          stage: current.stage,
          expectedDeliveryDate: current.expectedDeliveryDate,
          deliveryType: current.deliveryType,
          clientNote: current.clientNote,
          paymentStatus: current.paymentStatus,
          balanceNote: current.balanceNote,
          flipbookSlug: current.flipbookSlug,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save status");

      const saved: OrderTrackerRecord = data.tracker;
      setDrafts((prev) => ({ ...prev, [eventId]: saved }));
      setEvents((prev) =>
        prev.map((ev) => (ev.id === eventId ? { ...ev, tracker: saved } : ev))
      );
      notify(`Order updated to "${getStageDef(saved.stage).label}"!`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSavingId(null);
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((ev) => {
      const stage = drafts[ev.id]?.stage || ev.tracker.stage;
      if (stageFilter !== "all" && stage !== stageFilter) return false;
      if (q) {
        const hay = `${ev.event_name} ${ev.client_name} ${ev.event_code} ${ev.phone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [events, drafts, search, stageFilter]);

  const counts = useMemo(() => {
    let designing = 0;
    let printing = 0;
    let readyOrDone = 0;
    for (const ev of events) {
      const st = drafts[ev.id]?.stage || ev.tracker.stage;
      if (st === "designing") designing++;
      if (st === "printing") printing++;
      if (st === "ready" || st === "delivered") readyOrDone++;
    }
    return { total: events.length, designing, printing, readyOrDone };
  }, [events, drafts]);

  return (
    <div className="space-y-5">
      {/* KPI Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">Total Orders</div>
          <div className="text-2xl font-semibold mt-1">{counts.total}</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">In Designing</div>
          <div className="text-2xl font-semibold mt-1 text-sky-400">{counts.designing}</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">Printing / Lab</div>
          <div className="text-2xl font-semibold mt-1 text-amber-300">{counts.printing}</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">Ready / Delivered</div>
          <div className="text-2xl font-semibold mt-1 text-emerald-400">
            {counts.readyOrDone}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="glass gold p-3.5 rounded-xl flex flex-wrap items-center gap-3">
        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          className="bg-black/60 border border-amber-500/30 rounded-lg px-3 py-2 text-xs text-white"
        >
          <option value="all">All Stages</option>
          {ORDER_STAGES.map((st) => (
            <option key={st.id} value={st.id}>
              {st.label}
            </option>
          ))}
        </select>

        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search event, client name, event code, or mobile..."
            className="w-full bg-black/55 border border-white/15 rounded-lg pl-8 pr-3 py-2 text-xs text-white"
          />
        </div>

        <Link
          href="/track"
          target="_blank"
          className="flex items-center gap-1.5 rounded-lg border border-amber-400/50 text-amber-200 hover:bg-amber-500/10 px-3 py-2 text-xs font-semibold"
        >
          Open Public /track Page <ExternalLink className="w-3 h-3" />
        </Link>
      </div>

      {toast && (
        <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
          <Check className="w-4 h-4" /> {toast}
        </div>
      )}
      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/40 text-red-300 text-xs">
          {errorMsg}
        </div>
      )}

      {/* Orders Editor List */}
      {filtered.length === 0 ? (
        <div className="glass gold p-10 rounded-xl text-center muted text-sm">
          No matching orders found.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((ev) => {
            const d = drafts[ev.id] || ev.tracker;
            const stageIdx = getStageIndex(d.stage);
            const stageDef = getStageDef(d.stage);
            const nextStage =
              stageIdx < ORDER_STAGES.length - 1 ? ORDER_STAGES[stageIdx + 1] : null;
            const isSaving = savingId === ev.id;
            const trackUrl = `${origin}/track?code=${encodeURIComponent(ev.event_code)}`;

            const waPhone = normalizeWaPhone(ev.phone);
            const waText = [
              `Namaste ${ev.client_name || "Sir/Ma'am"} ji! *${studioName}* se aapke order ka update:`,
              "",
              `Event: *${ev.event_name}* (${ev.event_code})`,
              `Current Status: *${stageDef.label}* (${stageDef.hindiLabel})`,
              d.expectedDeliveryDate
                ? `Expected Delivery: *${formatIndianShortDate(d.expectedDeliveryDate)}*`
                : "",
              d.clientNote ? `Note: ${d.clientNote}` : "",
              "",
              `Live status track karein: ${trackUrl}`,
            ]
              .filter((line) => line !== "")
              .join("\n");

            const waHref = ev.phone
              ? `https://wa.me/${waPhone}?text=${encodeURIComponent(waText)}`
              : `https://wa.me/?text=${encodeURIComponent(waText)}`;

            return (
              <div
                key={ev.id}
                className="glass gold p-4 rounded-xl border border-white/10 space-y-3"
              >
                {/* Card Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm sm:text-base font-bold text-white">
                        {ev.event_name}
                      </h3>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                        {ev.event_code}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-neutral-300">
                        {ev.photo_count.toLocaleString("en-IN")} photos
                      </span>
                      {ev.selection_count > 0 && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                          {ev.selection_count} selected
                        </span>
                      )}
                    </div>
                    <div className="text-xs muted mt-0.5">
                      {[
                        ev.client_name,
                        ev.phone,
                        ev.event_date ? formatIndianShortDate(ev.event_date) : "",
                        ev.location,
                      ]
                        .filter(Boolean)
                        .join(" \u2022 ")}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {nextStage && (
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => void saveOrder(ev.id, { stage: nextStage.id })}
                        className="flex items-center gap-1 rounded-lg border border-emerald-400/50 text-emerald-300 hover:bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-semibold"
                      >
                        Next: {nextStage.label} <ArrowRight className="w-3 h-3" />
                      </button>
                    )}

                    <a
                      href={waHref}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1.5 text-[11px] font-semibold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Update
                    </a>

                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(trackUrl);
                        setCopiedId(ev.id);
                        setTimeout(() => setCopiedId(null), 1800);
                      }}
                      className="flex items-center gap-1 rounded-lg border border-white/15 hover:border-amber-400/50 px-2.5 py-1.5 text-[11px] text-neutral-200"
                    >
                      {copiedId === ev.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> Link
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Controls Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                  <div>
                    <label className="text-[11px] muted block mb-1">Current Order Stage</label>
                    <select
                      value={d.stage}
                      onChange={(e) =>
                        patchDraft(ev.id, { stage: e.target.value as OrderStageId })
                      }
                      className="w-full bg-black/60 border border-amber-500/35 rounded-lg px-2.5 py-1.5 text-xs text-amber-200 font-semibold"
                    >
                      {ORDER_STAGES.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.label} ({st.hindiLabel})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] muted">Expected Delivery (DD/MM/YYYY)</label>
                      {d.expectedDeliveryDate && (
                        <button
                          type="button"
                          onClick={() => patchDraft(ev.id, { expectedDeliveryDate: "" })}
                          className="text-[10px] text-amber-300 hover:underline"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <OptionalIndianDate
                      value={d.expectedDeliveryDate}
                      onChange={(val) =>
                        patchDraft(ev.id, { expectedDeliveryDate: val })
                      }
                    />
                  </div>

                  <div>
                    <label className="text-[11px] muted block mb-1">Payment Status</label>
                    <select
                      value={d.paymentStatus}
                      onChange={(e) =>
                        patchDraft(ev.id, {
                          paymentStatus: e.target.value as OrderPaymentStatus,
                        })
                      }
                      className="w-full bg-black/60 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value="pending">Pending</option>
                      <option value="partial">Advance Received (Partial)</option>
                      <option value="paid">Fully Paid</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] muted block mb-1">
                      Link 3D Flipbook (Optional)
                    </label>
                    <select
                      value={d.flipbookSlug}
                      onChange={(e) =>
                        patchDraft(ev.id, { flipbookSlug: e.target.value })
                      }
                      className="w-full bg-black/60 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value="">No Flipbook Linked</option>
                      {flipbooks.map((fb) => (
                        <option key={fb.slug} value={fb.slug}>
                          {fb.coupleName} {fb.published ? "" : "(Draft)"}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="text-[11px] muted block mb-1">
                      Deliverables (e.g. Karizma Album + Pendrive)
                    </label>
                    <input
                      type="text"
                      value={d.deliveryType}
                      onChange={(e) =>
                        patchDraft(ev.id, { deliveryType: e.target.value })
                      }
                      placeholder="40-sheet Karizma + 16GB Pendrive"
                      className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] muted block mb-1">
                      Client-Visible Update Note
                    </label>
                    <input
                      type="text"
                      value={d.clientNote}
                      onChange={(e) =>
                        patchDraft(ev.id, { clientNote: e.target.value })
                      }
                      placeholder="e.g. Design ready hai, lab print Monday ko jayega"
                      className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => void saveOrder(ev.id)}
                      className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold py-2 px-3 text-xs transition"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {isSaving ? "Saving..." : "Save Update"}
                    </button>

                    <Link
                      href={`/track?code=${encodeURIComponent(ev.event_code)}`}
                      target="_blank"
                      title="Preview client tracking page"
                      className="p-2 rounded-lg border border-white/15 hover:border-amber-400/50 text-neutral-200"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
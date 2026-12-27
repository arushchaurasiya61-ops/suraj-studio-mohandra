"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { MessageCircle, Search, Trash2, Phone, Calendar, MapPin, Receipt } from "lucide-react";

export interface EnquiryItem {
  id: string;
  name: string;
  mobile: string;
  whatsapp?: string | null;
  email?: string | null;
  event_type: string;
  event_date: string;
  location: string;
  budget?: string | null;
  message?: string | null;
  status?: string | null;
  created_at?: string | null;
}

const STATUS_OPTIONS = ["new", "contacted", "booked", "closed"] as const;

export function EnquiriesAdmin({
  initialEnquiries,
}: {
  initialEnquiries: EnquiryItem[];
}) {
  const [items, setItems] = useState<EnquiryItem[]>(initialEnquiries);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const st = (item.status || "new").toLowerCase();
      if (statusFilter !== "all" && st !== statusFilter) return false;
      if (q) {
        const hay = [
          item.name,
          item.mobile,
          item.whatsapp,
          item.event_type,
          item.location,
          item.message,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, search, statusFilter]);

  function getWaLink(item: EnquiryItem) {
    const raw = (item.whatsapp || item.mobile || "").replace(/\D/g, "");
    const phone = raw.length === 10 ? `91${raw}` : raw;
    const text = encodeURIComponent(
      `Namaste ${item.name} ji! Suraj Studio Mohandra se. Aapki ${item.event_type} (${item.event_date}) ki enquiry mili hai. Batayein hum aapki kaise madad kar sakte hain?`
    );
    return `https://wa.me/${phone}?text=${text}`;
  }

  async function updateStatus(id: string, nextStatus: string) {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/bookings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Status update failed.");
      }
      setItems((prev) =>
        prev.map((it) => (it.id === id ? { ...it, status: nextStatus } : it))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update status.");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteEnquiry(item: EnquiryItem) {
    if (!window.confirm(`Delete enquiry from "${item.name}"?`)) return;
    setBusyId(item.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/bookings/${item.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Delete failed.");
      }
      setItems((prev) => prev.filter((it) => it.id !== item.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete enquiry.");
    } finally {
      setBusyId(null);
    }
  }

  const newCount = items.filter((i) => (i.status || "new") === "new").length;
  const contactedCount = items.filter((i) => i.status === "contacted").length;
  const bookedCount = items.filter((i) => i.status === "booked").length;

  return (
    <div className="space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="glass gold p-4 rounded-xl">
          <div className="text-xs uppercase tracking-wider muted">Total Leads</div>
          <div className="text-2xl font-semibold mt-1">{items.length}</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-xs uppercase tracking-wider muted">New</div>
          <div className="text-2xl font-semibold mt-1 text-amber-300">{newCount}</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-xs uppercase tracking-wider muted">Contacted</div>
          <div className="text-2xl font-semibold mt-1 text-sky-400">{contactedCount}</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-xs uppercase tracking-wider muted">Booked</div>
          <div className="text-2xl font-semibold mt-1 text-emerald-400">{bookedCount}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="glass gold p-4 rounded-xl flex flex-wrap items-center gap-3">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-black/50 border border-amber-500/30 rounded-lg px-3 py-2 text-sm text-white"
        >
          <option value="all">All Status ({items.length})</option>
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st.charAt(0).toUpperCase() + st.slice(1)}
            </option>
          ))}
        </select>

        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone, event, or village..."
            className="w-full bg-black/50 border border-amber-500/30 rounded-lg pl-9 pr-3 py-2 text-sm text-white placeholder:text-neutral-500"
          />
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/40 text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* List */}
      {filtered.length === 0 ? (
        <div className="glass gold p-10 rounded-xl text-center">
          <p className="muted">No enquiries found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const isBusy = busyId === item.id;
            const st = (item.status || "new").toLowerCase();

            return (
              <div
                key={item.id}
                className="glass gold p-4 rounded-xl flex flex-col justify-between gap-3 border border-white/10"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold text-white">
                        {item.name}
                      </h3>
                      <div className="text-xs text-amber-300 font-medium">
                        {item.event_type}
                        {item.budget ? ` • Budget: ${item.budget}` : ""}
                      </div>
                    </div>

                    <select
                      value={st}
                      disabled={isBusy}
                      onChange={(e) => updateStatus(item.id, e.target.value)}
                      className="bg-black/60 border border-amber-500/30 rounded-lg px-2 py-1 text-xs text-white"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt.toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs muted">
                    <span className="flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5" />
                      {item.whatsapp || item.mobile}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {item.event_date}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {item.location}
                    </span>
                  </div>

                  {item.message && (
                    <p className="text-xs text-neutral-300 bg-black/40 border border-white/10 rounded-lg p-2.5">
                      {item.message}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                  <div className="flex items-center gap-2">
                    <a
                      href={getWaLink(item)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 text-xs font-medium transition"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp Reply
                    </a>

                    <Link
                      href="/admin/billing"
                      className="flex items-center gap-1.5 rounded-lg border border-amber-400/40 text-amber-200 hover:bg-amber-500/10 px-3 py-1.5 text-xs transition"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      Open Billing
                    </Link>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => deleteEnquiry(item)}
                    title="Delete enquiry"
                    className="p-1.5 rounded hover:bg-red-500/20 text-red-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
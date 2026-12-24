"use client";

import { useMemo, useState } from "react";

import {
  BOOKING_STATUSES,
  type Booking,
  type BookingStatus,
  telLink,
  whatsappLink,
} from "@/lib/bookings";

const STATUS_LABELS: Record<BookingStatus, string> = {
  new: "New",
  contacted: "Contacted",
  confirmed: "Confirmed",
  done: "Done",
};

function chipClass(status: string) {
  if (status === "confirmed" || status === "done") return "status-chip success-chip";
  if (status === "new") return "status-chip new-chip";
  return "status-chip";
}

// Event date is a plain "YYYY-MM-DD" date; format it without timezone shifts.
function formatEventDate(value: string | null) {
  if (!value) return "—";
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return value;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatReceived(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

async function readJson(response: Response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Server returned non-JSON response (${response.status})`);
  }
}

export function BookingsAdmin({ initialBookings }: { initialBookings: Booking[] }) {
  const [bookings, setBookings] = useState<Booking[]>(initialBookings);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | BookingStatus>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const counts = useMemo(() => {
    const result: Record<string, number> = { all: bookings.length };
    for (const s of BOOKING_STATUSES) result[s] = 0;
    for (const b of bookings) result[b.status] = (result[b.status] || 0) + 1;
    return result;
  }, [bookings]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== "all" && b.status !== statusFilter) return false;
      if (!q) return true;
      return [b.name, b.mobile, b.whatsapp, b.email, b.event_type, b.location, b.budget, b.message, b.event_date]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [bookings, query, statusFilter]);

  async function updateStatus(booking: Booking, status: BookingStatus) {
    if (status === booking.status) return;
    setBusyId(booking.id);
    setNotice(null);
    try {
      const response = await fetch(`/api/admin/bookings/${booking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const result = await readJson(response);
      if (!response.ok) throw new Error(result.error || "Status update failed.");
      setBookings((list) =>
        list.map((b) =>
          b.id === booking.id
            ? { ...b, status: result.booking?.status ?? status, updated_at: result.booking?.updated_at ?? b.updated_at }
            : b
        )
      );
      setNotice({ type: "success", text: `${booking.name}: status set to ${STATUS_LABELS[status]}.` });
    } catch (error) {
      setNotice({ type: "error", text: error instanceof Error ? error.message : "Status update failed." });
    } finally {
      setBusyId(null);
    }
  }

  async function deleteBooking(booking: Booking) {
    if (!window.confirm(`Delete the booking from ${booking.name}? This cannot be undone.`)) return;
    setBusyId(booking.id);
    setNotice(null);
    try {
      const response = await fetch(`/api/admin/bookings/${booking.id}`, { method: "DELETE" });
      const result = await readJson(response);
      if (!response.ok) throw new Error(result.error || "Delete failed.");
      setBookings((list) => list.filter((b) => b.id !== booking.id));
      setNotice({ type: "success", text: `Booking from ${booking.name} deleted.` });
    } catch (error) {
      setNotice({ type: "error", text: error instanceof Error ? error.message : "Delete failed." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <div className="bookings-toolbar glass gold">
        <input
          className="input"
          type="search"
          placeholder="Search name, phone, email, event, location…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search bookings"
        />
        <div className="bookings-filters">
          {(["all", ...BOOKING_STATUSES] as const).map((s) => (
            <button
              key={s}
              type="button"
              className={`btn btn-ghost small-btn${statusFilter === s ? " active-filter" : ""}`}
              onClick={() => setStatusFilter(s)}
            >
              {s === "all" ? "All" : STATUS_LABELS[s]} ({counts[s] || 0})
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div className={`notice ${notice.type === "success" ? "success-notice" : "error-notice"}`}>
          {notice.text}
        </div>
      )}

      <div className="table-wrap glass gold">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Client</th>
              <th>Contact</th>
              <th>Event</th>
              <th>Location</th>
              <th>Budget</th>
              <th>Message</th>
              <th>Status</th>
              <th>Manage</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={8} className="muted">
                  {bookings.length === 0 ? "No bookings yet." : "No bookings match this search."}
                </td>
              </tr>
            )}

            {visible.map((b) => {
              const tel = telLink(b.mobile);
              const wa = whatsappLink(b.whatsapp || b.mobile);
              const busy = busyId === b.id;
              return (
                <tr key={b.id}>
                  <td>
                    <strong>{b.name}</strong>
                    <br />
                    <small className="muted">Received {formatReceived(b.created_at)}</small>
                  </td>
                  <td>
                    {tel ? (
                      <a className="text-button" href={tel}>
                        {b.mobile}
                      </a>
                    ) : (
                      b.mobile
                    )}
                    {wa && (
                      <div>
                        <a className="text-button tiny" href={wa} target="_blank" rel="noopener noreferrer">
                          WhatsApp{b.whatsapp && b.whatsapp !== b.mobile ? ` (${b.whatsapp})` : ""}
                        </a>
                      </div>
                    )}
                    {b.email && (
                      <div>
                        <a className="text-button tiny" href={`mailto:${b.email}`}>
                          {b.email}
                        </a>
                      </div>
                    )}
                  </td>
                  <td>
                    {b.event_type}
                    <br />
                    <small className="muted">{formatEventDate(b.event_date)}</small>
                  </td>
                  <td>{b.location || "—"}</td>
                  <td>{b.budget || "—"}</td>
                  <td className="booking-message">{b.message || <span className="muted">—</span>}</td>
                  <td>
                    <span className={chipClass(b.status)}>
                      {STATUS_LABELS[b.status as BookingStatus] || b.status}
                    </span>
                  </td>
                  <td>
                    <div className="booking-actions">
                      <select
                        className="input small-select"
                        value={b.status}
                        disabled={busy}
                        onChange={(e) => updateStatus(b, e.target.value as BookingStatus)}
                        aria-label={`Status for ${b.name}`}
                      >
                        {BOOKING_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {STATUS_LABELS[s]}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="text-button tiny danger-text"
                        disabled={busy}
                        onClick={() => deleteBooking(b)}
                      >
                        {busy ? "Working…" : "Delete"}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

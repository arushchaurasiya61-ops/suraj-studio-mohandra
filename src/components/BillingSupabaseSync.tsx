"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw, ExternalLink, Download, CheckCircle2 } from "lucide-react";

interface SupabaseBooking {
  id: string;
  name: string;
  mobile: string;
  whatsapp?: string | null;
  event_type: string;
  event_date: string;
  location: string;
  budget?: string | null;
  message?: string | null;
  status?: string | null;
}

interface SupabaseEvent {
  id: string;
  event_name: string;
  event_code?: string | null;
  client_name?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  event_date?: string | null;
  event_type?: string | null;
  location?: string | null;
  slug?: string | null;
  drive_folder_id?: string | null;
  photo_count?: number | null;
}

export function BillingSupabaseSync({
  onImportLeads,
  onImportEvents,
}: {
  onImportLeads: (items: SupabaseBooking[]) => number;
  onImportEvents: (items: SupabaseEvent[]) => number;
}) {
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [lastCounts, setLastCounts] = useState<{
    bookings: number;
    events: number;
  } | null>(null);

  async function handleSync() {
    setLoading(true);
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await fetch("/api/admin/billing/sync", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sync failed.");

      const fetchedBookings: SupabaseBooking[] = data.bookings || [];
      const fetchedEvents: SupabaseEvent[] = data.events || [];

      const addedLeads = onImportLeads(fetchedBookings);
      const addedEvents = onImportEvents(fetchedEvents);

      setLastCounts({
        bookings: fetchedBookings.length,
        events: fetchedEvents.length,
      });

      if (addedLeads === 0 && addedEvents === 0) {
        setStatusMsg(
          `Already up to date (${fetchedBookings.length} website bookings, ${fetchedEvents.length} events checked).`
        );
      } else {
        setStatusMsg(
          `Imported ${addedLeads} new lead(s) & ${addedEvents} new event(s) from Supabase!`
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not connect to Supabase."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void handleSync();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="mb-4 rounded-xl border border-amber-500/30 bg-black/50 p-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleSync}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold px-3 py-1.5 text-xs transition disabled:opacity-60"
        >
          {loading ? (
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Download className="w-3.5 h-3.5" />
          )}
          {loading ? "Syncing..." : "Sync Website Bookings & Events"}
        </button>

        {statusMsg && (
          <span className="flex items-center gap-1.5 text-xs text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {statusMsg}
          </span>
        )}

        {errorMsg && (
          <span className="text-xs text-red-400">{errorMsg}</span>
        )}

        {!statusMsg && !errorMsg && lastCounts === null && (
          <span className="text-xs text-neutral-400">
            Pull live bookings & galleries directly from Supabase into ERP.
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 text-xs">
        <Link
          href="/admin/events"
          className="flex items-center gap-1 px-2.5 py-1 rounded border border-white/15 hover:border-amber-400/50 text-neutral-300 hover:text-amber-300"
        >
          Events <ExternalLink className="w-3 h-3" />
        </Link>
        <Link
          href="/admin/bookings"
          className="flex items-center gap-1 px-2.5 py-1 rounded border border-white/15 hover:border-amber-400/50 text-neutral-300 hover:text-amber-300"
        >
          Bookings <ExternalLink className="w-3 h-3" />
        </Link>
        <Link
          href="/admin/photos"
          className="flex items-center gap-1 px-2.5 py-1 rounded border border-white/15 hover:border-amber-400/50 text-neutral-300 hover:text-amber-300"
        >
          Photos <ExternalLink className="w-3 h-3" />
        </Link>
      </div>
    </div>
  );
}
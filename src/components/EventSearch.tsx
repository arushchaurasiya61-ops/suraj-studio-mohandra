"use client";

import { useState } from "react";
import Link from "next/link";

interface FoundEvent {
  id: string;
  slug: string;
  event_code?: string | null;
  event_name?: string | null;
  client_name?: string | null;
  bride_name?: string | null;
  groom_name?: string | null;
  event_date?: string | null;
  event_type?: string | null;
  location?: string | null;
  photo_count?: number | null;
  password_protected?: boolean | null;
}

const MONTHS = [
  { v: "", l: "Month" },
  { v: "01", l: "Jan" },
  { v: "02", l: "Feb" },
  { v: "03", l: "Mar" },
  { v: "04", l: "Apr" },
  { v: "05", l: "May" },
  { v: "06", l: "Jun" },
  { v: "07", l: "Jul" },
  { v: "08", l: "Aug" },
  { v: "09", l: "Sep" },
  { v: "10", l: "Oct" },
  { v: "11", l: "Nov" },
  { v: "12", l: "Dec" },
];

function formatIndianDate(iso?: string | null): string {
  if (!iso) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  const label = MONTHS.find((mo) => mo.v === m[2])?.l || m[2];
  return `${m[3]} ${label} ${m[1]}`;
}

export function EventSearch() {
  const [query, setQuery] = useState("");
  const [day, setDay] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [results, setResults] = useState<FoundEvent[]>([]);

  function buildIsoDate(): string {
    if (!day.trim() || !month.trim() || year.trim().length !== 4) return "";
    const d = Math.min(31, Math.max(1, Number(day) || 1));
    return `${year.trim()}-${month}-${String(d).padStart(2, "0")}`;
  }

  function clearDate() {
    setDay("");
    setMonth("");
    setYear("");
  }

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");

    const trimmedQ = query.trim();
    const isoDate = buildIsoDate();

    if (trimmedQ.length < 2 && !isoDate) {
      setError("Please enter Event Code / Name (at least 2 letters) or a complete Date (DD / Month / YYYY).");
      setResults([]);
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (trimmedQ) params.set("q", trimmedQ);
      if (isoDate) params.set("date", isoDate);

      const res = await fetch(`/api/gallery/search?${params.toString()}`, {
        cache: "no-store",
      });
      const data = (await res.json().catch(() => ({}))) as {
        results?: FoundEvent[];
        error?: string;
        dateIgnoredFallback?: boolean;
      };

      if (!res.ok || !data.results || data.results.length === 0) {
        setResults([]);
        setError(data.error || "No matching gallery found.");
        return;
      }

      setResults(data.results);
      if (data.dateIgnoredFallback) {
        setNotice(
          "Showing gallery matched by Event Code/Name (event date differed from filter)."
        );
      }
    } catch {
      setResults([]);
      setError("Unable to search galleries right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const hasAnyDateInput = Boolean(day || month || year);

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <form
        onSubmit={handleSearch}
        className="glass gold card"
        style={{ padding: 22, display: "grid", gap: 16 }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: 14,
            alignItems: "end",
          }}
        >
          <label style={{ display: "grid", gap: 7 }}>
            <span style={{ fontSize: 13 }}>Event Code or Name</span>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. SSM-2026-2C95F4 or Rahul"
              className="input"
              style={{ width: "100%" }}
            />
          </label>

          <div style={{ display: "grid", gap: 7 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontSize: 13 }}>
                Event Date <small className="muted">(Optional — DD / Month / YYYY)</small>
              </span>
              {hasAnyDateInput && (
                <button
                  type="button"
                  onClick={clearDate}
                  style={{
                    background: "none",
                    border: 0,
                    color: "#facc15",
                    fontSize: 12,
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  Clear Date
                </button>
              )}
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "64px 1fr 84px",
                gap: 8,
              }}
            >
              <input
                type="text"
                inputMode="numeric"
                maxLength={2}
                value={day}
                onChange={(e) =>
                  setDay(e.target.value.replace(/\D/g, "").slice(0, 2))
                }
                placeholder="DD"
                className="input"
                style={{ textAlign: "center" }}
              />
              <select
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="input"
              >
                {MONTHS.map((m) => (
                  <option key={m.v || "empty"} value={m.v}>
                    {m.l}
                  </option>
                ))}
              </select>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={year}
                onChange={(e) =>
                  setYear(e.target.value.replace(/\D/g, "").slice(0, 4))
                }
                placeholder="YYYY"
                className="input"
                style={{ textAlign: "center" }}
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn btn-primary"
          style={{ width: "100%", padding: "13px 18px", fontSize: 15 }}
        >
          {loading ? "Searching Gallery..." : "Search Gallery"}
        </button>

        {error && (
          <p className="error" style={{ margin: 0 }}>
            {error}
          </p>
        )}

        {notice && (
          <p style={{ margin: 0, fontSize: 13, color: "#fde68a" }}>{notice}</p>
        )}
      </form>

      {results.length > 0 && (
        <div style={{ display: "grid", gap: 12 }}>
          <div className="muted" style={{ fontSize: 13 }}>
            Found {results.length} matching galler{results.length === 1 ? "y" : "ies"}:
          </div>

          {results.map((ev) => (
            <div
              key={ev.id}
              className="glass gold card"
              style={{
                padding: 18,
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 14,
              }}
            >
              <div style={{ display: "grid", gap: 4 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <strong style={{ fontSize: 17 }}>
                    {ev.event_name || ev.client_name || "Event Gallery"}
                  </strong>
                  {ev.event_code && (
                    <span
                      style={{
                        fontSize: 11,
                        padding: "2px 8px",
                        borderRadius: 999,
                        background: "rgba(212,175,55,0.18)",
                        color: "#facc15",
                        fontWeight: 700,
                      }}
                    >
                      {ev.event_code}
                    </span>
                  )}
                  {ev.password_protected && (
                    <span
                      style={{
                        fontSize: 11,
                        padding: "2px 8px",
                        borderRadius: 999,
                        background: "rgba(168,85,247,0.22)",
                        color: "#e9d5ff",
                      }}
                    >
                      Password Protected
                    </span>
                  )}
                </div>

                <div className="muted" style={{ fontSize: 13 }}>
                  {[
                    ev.client_name,
                    ev.event_date ? formatIndianDate(ev.event_date) : "",
                    ev.location,
                    typeof ev.photo_count === "number"
                      ? `${ev.photo_count.toLocaleString("en-IN")} photos`
                      : "",
                  ]
                    .filter(Boolean)
                    .join(" • ")}
                </div>
              </div>

              <Link
                href={`/gallery/${ev.slug}`}
                className="btn btn-primary"
                style={{ whiteSpace: "nowrap" }}
              >
                Open Gallery →
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
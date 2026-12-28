"use client";

import { useState } from "react";
import { Users, X } from "lucide-react";
import type { InvitationRsvpEntry } from "@/lib/invitation-types";

export function HostPinModal({
  open,
  onClose,
  loading,
  error,
  summary,
  onUnlock,
}: {
  open: boolean;
  onClose: () => void;
  loading: boolean;
  error: string;
  summary: {
    totalResponses: number;
    attendingFamilies: number;
    totalGuests: number;
    declinedFamilies: number;
    entries: InvitationRsvpEntry[];
  } | null;
  onUnlock: (pin: string) => void;
}) {
  const [pin, setPin] = useState("");
  if (!open) return null;

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 95,
        background: "rgba(0,0,0,0.82)",
        display: "grid",
        placeItems: "center",
        padding: 16,
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 420,
          maxHeight: "84vh",
          overflowY: "auto",
          borderRadius: 20,
          background: "#13110e",
          border: "1px solid rgba(234,179,8,0.45)",
          padding: 20,
          color: "#fff",
          display: "grid",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <strong style={{ fontSize: 15, display: "flex", alignItems: "center", gap: 6 }}>
            <Users size={16} color="#eab308" /> Live RSVP Guest List
          </strong>
          <button
            type="button"
            onClick={onClose}
            style={{ background: "none", border: 0, color: "#aaa", cursor: "pointer" }}
          >
            <X size={18} />
          </button>
        </div>

        {!summary ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onUnlock(pin);
            }}
            style={{ display: "grid", gap: 10 }}
          >
            <p style={{ margin: 0, fontSize: 12, color: "#bbb" }}>
              Enter Host PIN to view total confirmed guests & wishes.
            </p>
            <input
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Enter Host PIN"
              autoFocus
              style={{
                padding: "10px 12px",
                borderRadius: 10,
                border: "1px solid rgba(234,179,8,0.4)",
                background: "rgba(0,0,0,0.5)",
                color: "#fff",
                textAlign: "center",
                letterSpacing: "0.2em",
              }}
            />
            {error && <div style={{ fontSize: 12, color: "#f87171" }}>{error}</div>}
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: "10px",
                borderRadius: 10,
                border: 0,
                background: "#eab308",
                color: "#000",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {loading ? "Checking..." : "Unlock Guest List"}
            </button>
          </form>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, textAlign: "center" }}>
              <div style={{ background: "rgba(255,255,255,0.06)", padding: 10, borderRadius: 10 }}>
                <div style={{ fontSize: 20, fontWeight: 800, color: "#4ade80" }}>{summary.totalGuests}</div>
                <div style={{ fontSize: 10, color: "#aaa" }}>Guests</div>
              </div>
              <div style={{ background: "rgba(255,255,255,0.06)", padding: 10, borderRadius: 10 }}>
                <div style={{ fontSize: 20, fontWeight: 800, color: "#eab308" }}>{summary.attendingFamilies}</div>
                <div style={{ fontSize: 10, color: "#aaa" }}>Attending</div>
              </div>
              <div style={{ background: "rgba(255,255,255,0.06)", padding: 10, borderRadius: 10 }}>
                <div style={{ fontSize: 20, fontWeight: 800, color: "#f87171" }}>{summary.declinedFamilies}</div>
                <div style={{ fontSize: 10, color: "#aaa" }}>Declined</div>
              </div>
            </div>

            {summary.entries.length === 0 ? (
              <div style={{ fontSize: 12, color: "#aaa", textAlign: "center", padding: 12 }}>
                Abhi koi RSVP submit nahi hua hai.
              </div>
            ) : (
              summary.entries.map((e) => (
                <div
                  key={e.id}
                  style={{
                    padding: 10,
                    borderRadius: 10,
                    background: "rgba(255,255,255,0.05)",
                    fontSize: 12,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <strong>{e.name}</strong>
                    <span style={{ color: e.attending === "yes" ? "#4ade80" : "#f87171", fontWeight: 700 }}>
                      {e.attending === "yes" ? `${e.guests} Guest(s)` : "Declined"}
                    </span>
                  </div>
                  {e.phone && <div style={{ color: "#aaa", fontSize: 11 }}>{e.phone}</div>}
                  {e.message && (
                    <div style={{ color: "#fde68a", fontSize: 11, marginTop: 4 }}>
                      “{e.message}”
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
"use client";

import { useEffect, useState } from "react";
import { Camera, Check, Sparkles, Upload, X } from "lucide-react";
import {
  STRICTNESS_THRESHOLDS,
  matchDescriptorAgainstIndex,
  type AiMatchStrictness,
} from "@/lib/ai-face-types";
import { extractSelfieDescriptorFromFile } from "@/lib/ai-face-browser";

export function SelfieSearchModal({
  open,
  onClose,
  eventId,
  eventName,
  requireLead,
  canDismiss,
  onMatchResult,
}: {
  open: boolean;
  onClose: () => void;
  eventId: string;
  eventName: string;
  requireLead: boolean;
  canDismiss: boolean;
  onMatchResult: (photoIds: string[], guestName: string) => void;
}) {
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [strictness, setStrictness] = useState<AiMatchStrictness>("balanced");
  const [selfiePreview, setSelfiePreview] = useState("");
  const [lastDescriptor, setLastDescriptor] = useState<number[] | null>(null);
  const [cachedEntries, setCachedEntries] = useState<Record<string, number[][]> | null>(null);
  const [busyStatus, setBusyStatus] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("ssm_ai_guest_profile");
      if (saved) {
        const parsed = JSON.parse(saved) as { name?: string; phone?: string };
        if (parsed.name) setGuestName(parsed.name);
        if (parsed.phone) setGuestPhone(parsed.phone);
      }
    } catch {
      // ignore
    }
  }, []);

  if (!open) return null;

  async function ensureIndexLoaded(): Promise<Record<string, number[][]>> {
    if (cachedEntries) return cachedEntries;
    setBusyStatus("Fetching AI Face Index...");
    const res = await fetch(`/api/gallery/${eventId}/ai-faces`, { cache: "no-store" });
    const data = (await res.json().catch(() => ({}))) as {
      entries?: Record<string, number[][]>;
      error?: string;
    };
    if (!res.ok) throw new Error(data.error || "Could not load event face index.");
    const entries = data.entries || {};
    if (Object.keys(entries).length === 0) {
      throw new Error(
        "AI Face Index is not ready for this event yet. Please browse full gallery or ask the studio."
      );
    }
    setCachedEntries(entries);
    return entries;
  }

  async function handleSelfieFile(file: File | undefined) {
    if (!file) return;
    setErrorMsg("");

    if (requireLead) {
      if (guestName.trim().length < 2) {
        setErrorMsg("Kripya pehle apna Naam daalein.");
        return;
      }
      if (guestPhone.replace(/\D/g, "").length < 10) {
        setErrorMsg("Kripya apna 10-digit WhatsApp number daalein.");
        return;
      }
    }

    const preview = URL.createObjectURL(file);
    setSelfiePreview(preview);

    try {
      const [descriptor, entries] = await Promise.all([
        extractSelfieDescriptorFromFile(file, (msg) => setBusyStatus(msg)),
        ensureIndexLoaded(),
      ]);

      setLastDescriptor(descriptor);
      setBusyStatus("Matching your face across event photos...");
      const hits = matchDescriptorAgainstIndex(
        descriptor,
        entries,
        STRICTNESS_THRESHOLDS[strictness]
      );
      const matchedIds = hits.map((h) => h.photoId);

      // Save Guest Lead cleanly
      if (guestName.trim().length >= 2 && guestPhone.replace(/\D/g, "").length >= 8) {
        try {
          localStorage.setItem(
            "ssm_ai_guest_profile",
            JSON.stringify({ name: guestName.trim(), phone: guestPhone.trim() })
          );
        } catch {
          // ignore
        }
        void fetch(`/api/gallery/${eventId}/ai-faces`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: guestName.trim(),
            phone: guestPhone.trim(),
            matchedCount: matchedIds.length,
          }),
        }).catch(() => {});
      }

      if (matchedIds.length === 0) {
        setErrorMsg(
          'Is selfie se abhi koi exact match nahi mila. Match mode ko "Wide" par set karke retry karein ya clear front selfie upload karein.'
        );
        return;
      }

      onMatchResult(matchedIds, guestName.trim() || "Guest");
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Face search failed.");
    } finally {
      setBusyStatus("");
    }
  }

  function handleReMatchWithStrictness(nextMode: AiMatchStrictness) {
    setStrictness(nextMode);
    if (!lastDescriptor || !cachedEntries) return;
    const hits = matchDescriptorAgainstIndex(
      lastDescriptor,
      cachedEntries,
      STRICTNESS_THRESHOLDS[nextMode]
    );
    if (hits.length > 0) {
      setErrorMsg("");
      onMatchResult(
        hits.map((h) => h.photoId),
        guestName.trim() || "Guest"
      );
      onClose();
    } else {
      setErrorMsg(`No matches at "${nextMode}" mode. Try "Wide" or another selfie.`);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="AI Selfie Photo Finder"
      onClick={() => {
        if (canDismiss && !busyStatus) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 5800,
        background: "rgba(0,0,0,0.88)",
        backdropFilter: "blur(16px)",
        display: "grid",
        placeItems: "center",
        padding: 18,
      }}
    >
      <div
        className="glass gold card"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "min(480px, 100%)",
          maxHeight: "calc(100vh - 36px)",
          overflowY: "auto",
          padding: 22,
          display: "grid",
          gap: 14,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
          <div>
            <p className="gold-text" style={{ margin: "0 0 4px", fontSize: 12, display: "flex", alignItems: "center", gap: 6 }}>
              <Sparkles size={14} /> AI Face Photo Finder
            </p>
            <h2 style={{ margin: 0, fontSize: 21 }}>Find Your Photos Instantly</h2>
            <p className="muted" style={{ margin: "4px 0 0", fontSize: 12 }}>
              {eventName} — Apni ek selfie dein aur AI 2 second mein sirf aapki photos nikal dega.
            </p>
          </div>
          {canDismiss && (
            <button
              type="button"
              disabled={Boolean(busyStatus)}
              onClick={onClose}
              className="btn btn-ghost"
              style={{ padding: "6px 10px" }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Guest Lead Fields */}
        <div style={{ display: "grid", gap: 10 }}>
          <label style={{ display: "grid", gap: 5, fontSize: 13 }}>
            <span>Your Full Name {requireLead ? "*" : "(Optional)"}</span>
            <input
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="e.g. Ankit Sharma"
              className="input"
              style={{ width: "100%" }}
            />
          </label>

          <label style={{ display: "grid", gap: 5, fontSize: 13 }}>
            <span>WhatsApp Number {requireLead ? "*" : "(Optional)"}</span>
            <input
              type="tel"
              value={guestPhone}
              onChange={(e) => setGuestPhone(e.target.value)}
              placeholder="10-digit WhatsApp number"
              className="input"
              style={{ width: "100%" }}
            />
          </label>
        </div>

        {/* Match Accuracy Selector */}
        <div style={{ display: "grid", gap: 6 }}>
          <small className="muted">Match Sensitivity</small>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6 }}>
            {(
              [
                ["strict", "Strict"],
                ["balanced", "Balanced"],
                ["wide", "Wide"],
              ] as [AiMatchStrictness, string][]
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => handleReMatchWithStrictness(mode)}
                className={strictness === mode ? "btn btn-primary" : "btn btn-ghost"}
                style={{ padding: "7px 10px", fontSize: 12 }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Selfie Preview */}
        {selfiePreview && (
          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: 10, borderRadius: 12, background: "rgba(255,255,255,0.05)" }}>
            <img
              src={selfiePreview}
              alt="Your selfie"
              style={{ width: 56, height: 56, borderRadius: "50%", objectFit: "cover", border: "2px solid #eab308" }}
            />
            <div style={{ fontSize: 12 }}>
              <strong>{busyStatus || "Selfie Ready"}</strong>
              <div className="muted">100% private — your selfie is processed on your phone only.</div>
            </div>
          </div>
        )}

        {/* Camera & Gallery Upload Buttons */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <label
            className="btn btn-primary"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 7,
              cursor: busyStatus ? "wait" : "pointer",
              textAlign: "center",
              padding: "12px 10px",
              fontSize: 13,
            }}
          >
            <Camera size={16} /> Take Selfie
            <input
              type="file"
              accept="image/*"
              capture="user"
              disabled={Boolean(busyStatus)}
              style={{ display: "none" }}
              onChange={(e) => void handleSelfieFile(e.target.files?.[0])}
            />
          </label>

          <label
            className="btn btn-ghost"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 7,
              cursor: busyStatus ? "wait" : "pointer",
              textAlign: "center",
              padding: "12px 10px",
              fontSize: 13,
            }}
          >
            <Upload size={16} /> Choose Photo
            <input
              type="file"
              accept="image/*"
              disabled={Boolean(busyStatus)}
              style={{ display: "none" }}
              onChange={(e) => void handleSelfieFile(e.target.files?.[0])}
            />
          </label>
        </div>

        {busyStatus && (
          <div style={{ fontSize: 12, color: "#fde68a", textAlign: "center", padding: 8, borderRadius: 10, background: "rgba(234,179,8,0.12)" }}>
            {busyStatus}
          </div>
        )}

        {errorMsg && (
          <div style={{ fontSize: 12, color: "#fca5a5", textAlign: "center", padding: 10, borderRadius: 10, background: "rgba(239,68,68,0.14)", border: "1px solid rgba(239,68,68,0.35)" }}>
            {errorMsg}
          </div>
        )}

        <div className="muted" style={{ fontSize: 11, textAlign: "center", display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
          <Check size={12} color="#4ade80" /> Privacy Safe: Selfie is never stored on any server.
        </div>
      </div>
    </div>
  );
}
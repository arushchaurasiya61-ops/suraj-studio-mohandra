"use client";

import { useState } from "react";

const WHATSAPP_NUMBER = "919752579532";

export function BookingForm() {
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [waUrl, setWaUrl] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;

    setError("");
    setStatus("");
    setWaUrl("");
    setSaving(true);

    const form = new FormData(e.currentTarget);
    const body: Record<string, FormDataEntryValue> = Object.fromEntries(form.entries());

    try {
      const r = await fetch("/api/bookings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Unable to save booking.");

      const lines = [
        "Hello Suraj Studio Mohandra, I have submitted a booking enquiry.",
        body.name ? `Name: ${body.name}` : "",
        body.eventType ? `Event: ${body.eventType}` : "",
        body.eventDate ? `Date: ${body.eventDate}` : "",
        body.location ? `Location: ${body.location}` : "",
        body.budget ? `Budget: ${body.budget}` : "",
        body.message ? `Message: ${body.message}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines)}`;
      setWaUrl(url);
      setStatus("Booking request saved! Opening WhatsApp\u2026");
      window.setTimeout(() => {
        window.location.href = url;
      }, 900);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save booking.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="glass gold card form" onSubmit={submit} aria-busy={saving}>
      <input className="input" name="name" placeholder="Name" required disabled={saving} />
      <input className="input" name="mobile" placeholder="Mobile" required disabled={saving} />
      <input className="input" name="whatsapp" placeholder="WhatsApp" disabled={saving} />
      <input className="input" type="email" name="email" placeholder="Email" disabled={saving} />
      <select className="input" name="eventType" defaultValue="" required disabled={saving}>
        <option value="" disabled>
          Event Type
        </option>
        <option>Wedding</option>
        <option>Pre-Wedding</option>
        <option>Engagement</option>
        <option>Reception</option>
        <option>Haldi / Mehndi</option>
        <option>Birthday</option>
        <option>Baby Shoot</option>
        <option>Maternity</option>
        <option>Portrait / Family</option>
        <option>Corporate / Event</option>
        <option>Other</option>
      </select>
      <input className="input" type="date" name="eventDate" required disabled={saving} />
      <input className="input" name="location" placeholder="Location" required disabled={saving} />
      <input className="input" name="budget" placeholder="Budget (optional)" disabled={saving} />
      <textarea className="input" name="message" rows={5} placeholder="Services / Message" disabled={saving} />
      <button
        className="btn btn-primary"
        type="submit"
        disabled={saving}
        aria-busy={saving}
        data-loading={saving ? "true" : undefined}
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
        }}
      >
        {saving ? (
          <>
            <span className="studio-spinner" aria-hidden="true" />
            <span>{"Saving Booking\u2026"}</span>
          </>
        ) : (
          "Submit Booking"
        )}
      </button>
      {status && (
        <div role="status" className="notice success-notice" style={{ marginBottom: 0 }}>
          {status}
          {waUrl && (
            <div style={{ marginTop: 10 }}>
              <a className="btn btn-primary" href={waUrl} target="_blank" rel="noopener noreferrer">
                Continue on WhatsApp
              </a>
            </div>
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </form>
  );
}
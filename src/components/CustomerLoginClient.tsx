"use client";

import { useState } from "react";
import Link from "next/link";
import { SecretAdminTapArea } from "@/components/SecretAdminUnlock";
import {
  Eye,
  EyeOff,
  Lock,
  LogIn,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  User,
  UserPlus,
} from "lucide-react";

export function CustomerLoginClient({
  studioName,
  studioTagline,
  studioWhatsapp,
  studioAddress,
  logoDataUrl,
  nextPath,
}: {
  studioName: string;
  studioTagline: string;
  studioWhatsapp: string;
  studioAddress: string;
  logoDataUrl: string;
  nextPath: string;
}) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setErrorMsg("");

    const cleanPhone = phone.replace(/\D/g, "");
    if (cleanPhone.length < 10) {
      setErrorMsg("Kripya 10-digit mobile number daalein.");
      return;
    }
    if (mode === "register" && name.trim().length < 2) {
      setErrorMsg("Kripya apna poora naam daalein.");
      return;
    }
    if (password.length < 4) {
      setErrorMsg("Password kam se kam 4 akshar ya digits ka hona chahiye.");
      return;
    }

    setBusy(true);
    let navigating = false;
    try {
      const res = await fetch("/api/customer/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "register"
            ? {
                action: "register",
                name: name.trim(),
                phone: phone.trim(),
                city: city.trim(),
                password,
              }
            : {
                action: "login",
                phone: phone.trim(),
                password,
              }
        ),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Login failed. Kripya dobara try karein.");
      }

      navigating = true;
      window.location.href = nextPath || "/";
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      if (!navigating) setBusy(false);
    }
  }

  const waDigits = (studioWhatsapp || "919752579532").replace(/\D/g, "");
  const fullWa = waDigits.length === 10 ? `91${waDigits}` : waDigits;
  const forgotMsg = `Namaste ${studioName}! Mera registered mobile number ${phone || "(yahan number likhein)"} hai. Kripya mera website login password reset kar dein.`;

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "24px 16px",
        background:
          "radial-gradient(circle at top, rgba(212,175,55,0.16) 0%, #0a0806 48%, #050403 100%)",
      }}
    >
      <div
        className="glass gold card"
        style={{
          width: "min(440px, 100%)",
          padding: "28px 24px",
          borderRadius: 24,
          border: "1px solid rgba(212,175,55,0.45)",
          boxShadow: "0 28px 70px rgba(0,0,0,0.75)",
          display: "grid",
          gap: 18,
        }}
      >
        {/* Studio Header */}
        <SecretAdminTapArea>
          <div style={{ textAlign: "center", display: "grid", gap: 8, justifyItems: "center" }}>
            {logoDataUrl ? (
              <img
                src={logoDataUrl}
                alt={studioName}
                style={{
                  width: 68,
                  height: 68,
                  objectFit: "contain",
                  borderRadius: 16,
                  border: "1px solid rgba(212,175,55,0.4)",
                  padding: 6,
                  background: "rgba(0,0,0,0.5)",
                }}
              />
            ) : (
              <div
                style={{
                  width: 62,
                  height: 62,
                  borderRadius: 18,
                  background: "linear-gradient(135deg, #facc15, #a16207)",
                  color: "#0b0905",
                  display: "grid",
                  placeItems: "center",
                  fontWeight: 900,
                  fontSize: 24,
                  fontFamily: "Georgia, serif",
                }}
              >
                SS
              </div>
            )}

            <div>
              <small
                className="gold-text"
                style={{
                  letterSpacing: "0.18em",
                  textTransform: "uppercase",
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                Client Access Portal
              </small>
              <h1 style={{ margin: "4px 0 2px", fontSize: 23 }}>{studioName}</h1>
              <p className="muted" style={{ margin: 0, fontSize: 12 }}>
                {studioTagline || "Wedding Photography, Client Galleries & Photo Frames"}
              </p>
            </div>
          </div>
        </SecretAdminTapArea>

        {/* Mode Switch Tabs */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 8,
            padding: 4,
            borderRadius: 14,
            background: "rgba(255,255,255,0.05)",
            border: "1px solid rgba(255,255,255,0.1)",
          }}
        >
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setMode("login");
              setErrorMsg("");
            }}
            className={mode === "login" ? "btn btn-primary" : "btn btn-ghost"}
            style={{
              padding: "9px 10px",
              fontSize: 13,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              border: 0,
            }}
          >
            <LogIn size={14} /> Customer Login
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setMode("register");
              setErrorMsg("");
            }}
            className={mode === "register" ? "btn btn-primary" : "btn btn-ghost"}
            style={{
              padding: "9px 10px",
              fontSize: 13,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              border: 0,
            }}
          >
            <UserPlus size={14} /> New Account
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} aria-busy={busy} style={{ display: "grid", gap: 12 }}>
          {mode === "register" && (
            <label style={{ display: "grid", gap: 5, fontSize: 13 }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <User size={13} color="#facc15" /> Full Name *
              </span>
              <input
                type="text"
                required
                disabled={busy}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rahul Verma"
                className="input"
                autoComplete="name"
              />
            </label>
          )}

          <label style={{ display: "grid", gap: 5, fontSize: 13 }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Phone size={13} color="#facc15" /> Mobile / WhatsApp Number *
            </span>
            <input
              type="tel"
              required
              disabled={busy}
              inputMode="numeric"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit mobile number"
              className="input"
              autoComplete="tel"
            />
          </label>

          {mode === "register" && (
            <label style={{ display: "grid", gap: 5, fontSize: 13 }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <MapPin size={13} color="#facc15" /> Village / City (Optional)
              </span>
              <input
                type="text"
                disabled={busy}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Mohandra, Panna"
                className="input"
              />
            </label>
          )}

          <label style={{ display: "grid", gap: 5, fontSize: 13 }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Lock size={13} color="#facc15" />{" "}
              {mode === "register" ? "Create Password (min 4 digits/chars) *" : "Password *"}
            </span>
            <div style={{ position: "relative" }}>
              <input
                type={showPw ? "text" : "password"}
                required
                disabled={busy}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === "register" ? "Apna password banayein" : "Apna password daalein"}
                className="input"
                style={{ width: "100%", paddingRight: 42 }}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => setShowPw((v) => !v)}
                aria-label="Toggle password visibility"
                style={{
                  position: "absolute",
                  right: 10,
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: 0,
                  color: "#a1a1aa",
                  cursor: "pointer",
                  padding: 4,
                  display: "grid",
                  placeItems: "center",
                }}
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          {errorMsg && (
            <div
              role="alert"
              style={{
                padding: "10px 12px",
                borderRadius: 12,
                background: "rgba(239,68,68,0.14)",
                border: "1px solid rgba(239,68,68,0.4)",
                color: "#fca5a5",
                fontSize: 12,
                lineHeight: 1.45,
              }}
            >
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            aria-busy={busy}
            data-loading={busy ? "true" : undefined}
            className="btn btn-primary"
            style={{
              width: "100%",
              padding: "12px 16px",
              fontSize: 14,
              fontWeight: 700,
              marginTop: 4,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            }}
          >
            {busy ? (
              <>
                <span className="studio-spinner" aria-hidden="true" />
                <span>{mode === "register" ? "Creating Account\u2026" : "Signing In\u2026"}</span>
              </>
            ) : mode === "register" ? (
              <>
                <UserPlus size={16} aria-hidden="true" />
                <span>Create Account & Continue</span>
              </>
            ) : (
              <>
                <LogIn size={16} aria-hidden="true" />
                <span>Login & Continue</span>
              </>
            )}
          </button>
        </form>

        {/* Helpers */}
        <div
          style={{
            display: "grid",
            gap: 10,
            paddingTop: 12,
            borderTop: "1px solid rgba(255,255,255,0.1)",
            textAlign: "center",
          }}
        >
          {mode === "login" && (
            <a
              href={`https://wa.me/${fullWa}?text=${encodeURIComponent(forgotMsg)}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                fontSize: 12,
                color: "#6ee7b7",
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              <MessageCircle size={14} /> Password bhul gaye? WhatsApp par reset karwayein
            </a>
          )}

          <div
            className="muted"
            style={{
              fontSize: 11,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 5,
            }}
          >
            <ShieldCheck size={13} color="#facc15" /> {studioAddress || "Mohandra, Panna, MP"}
          </div>

          <div style={{ display: "flex", justifyContent: "center", fontSize: 11 }}>
            <Link href="/" className="muted" style={{ textDecoration: "underline" }}>
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
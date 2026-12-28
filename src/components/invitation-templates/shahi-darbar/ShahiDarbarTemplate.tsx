"use client";

import "../shared/golden-fx.css";
import { useState } from "react";
import {
  Calendar,
  Flame,
  Lock,
  MapPin,
  MessageCircle,
  RotateCcw,
  Send,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  formatInviteDate,
  getWeekdayName,
} from "@/lib/invitation-types";
import { GoldenDust } from "../shared/GoldenDust";
import { SmartArtwork } from "../shared/SmartArtwork";
import { HostPinModal } from "../shared/HostPinModal";
import {
  buildInviteCalendarUrl,
  cleanWhatsAppDigits,
  useInviteActions,
  type InviteTemplateProps,
} from "../shared/useInviteActions";

const SHUBH_VIVAH = "\u0936\u0941\u092D \u0935\u093F\u0935\u093E\u0939";
const DEFAULT_MANTRA =
  "|| \u0936\u094D\u0930\u0940 \u0917\u0923\u0947\u0936\u093E\u092F \u0928\u092E\u0903 ||";

export function ShahiDarbarTemplate({
  invitation,
  studioName,
  studioPhone,
  isPreview = false,
}: InviteTemplateProps) {
  const actions = useInviteActions(invitation, isPreview);
  const [entered, setEntered] = useState(false);

  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestCount, setGuestCount] = useState(2);
  const [attending, setAttending] = useState<"yes" | "no">("yes");
  const [wishes, setWishes] = useState("");

  const ganeshSrc =
    invitation.ganeshImageUrl || "/invite-assets/common/ganesh-traditional.png";
  const hostWa = cleanWhatsAppDigits(invitation.whatsappNumber || studioPhone);
  const weekday = getWeekdayName(invitation.weddingDate);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "radial-gradient(circle at top, #1f170a 0%, #090705 65%, #040302 100%)",
        display: "flex",
        justifyContent: "center",
        fontFamily: '"Cormorant Garamond", Georgia, serif',
        color: "#f8eed9",
        overflowX: "hidden",
      }}
    >
      {invitation.musicUrl && (
        <audio ref={actions.audioRef} src={invitation.musicUrl} loop preload="none" />
      )}

      <div
        style={{
          width: "100%",
          maxWidth: 430,
          minHeight: "100vh",
          position: "relative",
          background: "linear-gradient(180deg, #120e08 0%, #0a0805 55%, #140f08 100%)",
          boxShadow: "0 0 80px rgba(0,0,0,0.85)",
          overflow: "hidden",
        }}
      >
        <GoldenDust sparkleCount={32} />

        {/* Intro Velvet Curtain with Diya Glow */}
        {!entered && (
          <div
            onClick={() => {
              actions.startMusic();
              setEntered(true);
            }}
            style={{
              position: "fixed",
              top: 0,
              bottom: 0,
              left: "50%",
              transform: "translateX(-50%)",
              width: "100%",
              maxWidth: 430,
              zIndex: 70,
              background:
                "radial-gradient(circle at 50% 82%, rgba(234,179,8,0.28) 0%, #100c06 54%, #060503 100%)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "54px 24px 48px",
              textAlign: "center",
              cursor: "pointer",
            }}
          >
            <div style={{ fontFamily: '"Cinzel", Georgia, serif', fontSize: 11, letterSpacing: "0.3em", color: "#d4a44e" }}>
              SHAHI VIVAH PATRIKA
            </div>

            <div style={{ display: "grid", gap: 14 }}>
              <SmartArtwork
                src={ganeshSrc}
                alt="Shree Ganesh"
                style={{ width: 150, height: "auto", margin: "0 auto", filter: "drop-shadow(0 0 24px rgba(234,179,8,0.5))" }}
                fallback={
                  <div className="ssm-gold-foil-text" style={{ fontSize: 64, fontWeight: 700 }}>
                    {"\u0950"}
                  </div>
                }
              />
              <div style={{ fontSize: 14, color: "#fde68a", letterSpacing: "0.14em" }}>
                {SHUBH_VIVAH}
              </div>
              <h1 className="ssm-gold-foil-text" style={{ fontFamily: '"Cinzel", Georgia, serif', fontSize: 30, letterSpacing: "0.1em", margin: 0 }}>
                {invitation.groomName.toUpperCase()} & {invitation.brideName.toUpperCase()}
              </h1>
              <div style={{ fontSize: 13, color: "#cbb78f", letterSpacing: "0.18em" }}>
                {formatInviteDate(invitation.weddingDate)}
              </div>
            </div>

            <div style={{ display: "grid", gap: 12, placeItems: "center" }}>
              <Flame size={26} color="#f59e0b" fill="#fde68a" style={{ filter: "drop-shadow(0 0 14px #f59e0b)" }} />
              <div
                className="ssm-gold-shimmer-border"
                style={{
                  padding: "12px 28px",
                  borderRadius: 999,
                  background: "rgba(234,179,8,0.14)",
                  color: "#fff4c2",
                  fontFamily: '"Cinzel", Georgia, serif',
                  fontSize: 11,
                  letterSpacing: "0.22em",
                  textTransform: "uppercase",
                  fontWeight: 700,
                }}
              >
                Enter Shahi Darbar
              </div>
            </div>
          </div>
        )}

        {/* Main 24K Gold Foil Editorial Patrika */}
        <div style={{ padding: "30px 18px 68px", display: "grid", gap: 24, position: "relative", zIndex: 2 }}>
          <section
            className="ssm-gold-shimmer-border"
            style={{
              borderRadius: 24,
              padding: "32px 18px",
              textAlign: "center",
              background: "radial-gradient(circle at top, rgba(212,164,78,0.14), rgba(0,0,0,0.5) 70%)",
              display: "grid",
              gap: 12,
            }}
          >
            <SmartArtwork
              src={ganeshSrc}
              alt="Shree Ganesh"
              style={{ width: 96, height: "auto", margin: "0 auto" }}
              fallback={<div className="ssm-gold-foil-text" style={{ fontSize: 38 }}>{"\u0950"}</div>}
            />
            <div style={{ fontSize: 13, color: "#fde68a", letterSpacing: "0.08em" }}>
              {invitation.headerMantra || DEFAULT_MANTRA}
            </div>

            {invitation.couplePhotoUrl && (
              <div
                className="ssm-gold-shimmer-border"
                style={{
                  width: "100%",
                  maxWidth: 270,
                  aspectRatio: "4 / 5",
                  margin: "6px auto",
                  borderRadius: 18,
                  overflow: "hidden",
                }}
              >
                <img src={invitation.couplePhotoUrl} alt="Couple" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              </div>
            )}

            <h1 className="ssm-gold-foil-text" style={{ fontFamily: '"Cinzel", Georgia, serif', fontSize: 32, letterSpacing: "0.08em", margin: "4px 0 0" }}>
              {invitation.groomName.toUpperCase()}
              <span style={{ display: "block", fontFamily: '"Great Vibes", cursive', fontSize: 32, letterSpacing: 0, margin: "2px 0" }}>
                weds
              </span>
              {invitation.brideName.toUpperCase()}
            </h1>

            <div className="ssm-gold-divider" style={{ width: 140, margin: "6px auto" }} />

            <div style={{ fontSize: 15, color: "#f6e7cb", letterSpacing: "0.1em" }}>
              {weekday ? `${weekday}, ` : ""}
              {formatInviteDate(invitation.weddingDate)}
            </div>
            <p style={{ margin: 0, fontSize: 14, color: "#c2b08d", lineHeight: 1.6 }}>
              {invitation.inviteMessage}
            </p>
          </section>

          {/* Numbered Editorial Ceremonies (01 / 02 / 03) */}
          {invitation.events.length > 0 && (
            <section style={{ display: "grid", gap: 12 }}>
              <div style={{ textAlign: "center", fontFamily: '"Cinzel", Georgia, serif', fontSize: 12, letterSpacing: "0.28em", color: "#d4a44e" }}>
                ROYAL SCHEDULE
              </div>
              {invitation.events.map((ev, idx) => (
                <div
                  key={ev.id}
                  className="ssm-gold-shimmer-border"
                  style={{
                    borderRadius: 18,
                    padding: "16px 18px",
                    background: "rgba(255,244,194,0.04)",
                    display: "grid",
                    gridTemplateColumns: "42px 1fr",
                    gap: 12,
                    alignItems: "start",
                  }}
                >
                  <div className="ssm-gold-foil-text" style={{ fontFamily: '"Cinzel", Georgia, serif', fontSize: 24, fontWeight: 700 }}>
                    {String(idx + 1).padStart(2, "0")}
                  </div>
                  <div>
                    <div style={{ fontFamily: '"Cinzel", Georgia, serif', fontSize: 16, fontWeight: 600, color: "#fde68a" }}>
                      {ev.title}
                    </div>
                    <div style={{ fontSize: 13, color: "#f8eed9", marginTop: 2 }}>
                      {formatInviteDate(ev.date)} {ev.time ? `\u2022 ${ev.time}` : ""}
                    </div>
                    {ev.venue && <div style={{ fontSize: 12, color: "#b6a27d", marginTop: 2 }}>{ev.venue}</div>}
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* Venue + Calendar */}
          <section className="ssm-gold-shimmer-border" style={{ borderRadius: 20, padding: "22px 16px", textAlign: "center", background: "rgba(234,179,8,0.06)", display: "grid", gap: 8 }}>
            <MapPin size={20} color="#eab308" style={{ margin: "0 auto" }} />
            <div className="ssm-gold-foil-text" style={{ fontFamily: '"Cinzel", Georgia, serif', fontSize: 20, fontWeight: 700 }}>
              {invitation.venueName}
            </div>
            {invitation.venueAddress && <div style={{ fontSize: 13, color: "#cbb78f" }}>{invitation.venueAddress}</div>}
            <div style={{ display: "flex", justifyContent: "center", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
              <a href={buildInviteCalendarUrl(invitation)} target="_blank" rel="noopener noreferrer" style={{ padding: "8px 14px", borderRadius: 999, border: "1px solid #d4a44e", color: "#fde68a", fontSize: 12, fontWeight: 700, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 5, fontFamily: "system-ui, sans-serif" }}>
                <Calendar size={13} /> Save Date
              </a>
              {invitation.mapsUrl && (
                <a href={invitation.mapsUrl} target="_blank" rel="noopener noreferrer" style={{ padding: "8px 16px", borderRadius: 999, background: "#d4a44e", color: "#120d06", fontSize: 12, fontWeight: 700, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 5, fontFamily: "system-ui, sans-serif" }}>
                  <MapPin size={13} /> Google Maps
                </a>
              )}
            </div>
          </section>

          {/* RSVP */}
          {invitation.rsvpEnabled && (
            <section className="ssm-gold-shimmer-border" style={{ borderRadius: 20, padding: 18, background: "rgba(255,244,194,0.04)", display: "grid", gap: 10 }}>
              <div style={{ textAlign: "center", fontFamily: '"Cinzel", Georgia, serif', fontSize: 12, letterSpacing: "0.24em", color: "#fde68a" }}>
                KINDLY RSVP
              </div>
              {actions.rsvpDone ? (
                <div style={{ textAlign: "center", display: "grid", gap: 8 }}>
                  <strong style={{ color: "#4ade80" }}>{"\u2713"} Thank you, {actions.rsvpDone.name}!</strong>
                  {hostWa && (
                    <a
                      href={`https://wa.me/${hostWa}?text=${encodeURIComponent(
                        `Namaste! Main ${actions.rsvpDone.name} (${actions.rsvpDone.guests} guests) ${invitation.groomName} & ${invitation.brideName} ki shaadi mein aane ki confirmation bhej raha/rahi hoon.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "10px", borderRadius: 999, background: "#16a34a", color: "#fff", fontSize: 13, fontWeight: 700, textDecoration: "none", fontFamily: "system-ui, sans-serif" }}
                    >
                      <MessageCircle size={15} /> Confirm on WhatsApp
                    </a>
                  )}
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void actions.submitRsvp({
                      name: guestName.trim(),
                      phone: guestPhone.trim(),
                      guests: guestCount,
                      attending,
                      side: "both",
                      message: wishes.trim(),
                    });
                  }}
                  style={{ display: "grid", gap: 8, fontFamily: "system-ui, sans-serif" }}
                >
                  <input type="text" required value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="Your Full Name *" style={{ padding: "9px 12px", borderRadius: 10, border: "1px solid rgba(212,164,78,0.4)", background: "rgba(0,0,0,0.45)", color: "#fff", fontSize: 13 }} />
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 94px", gap: 8 }}>
                    <input type="tel" value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)} placeholder="Mobile" style={{ padding: "9px 12px", borderRadius: 10, border: "1px solid rgba(212,164,78,0.4)", background: "rgba(0,0,0,0.45)", color: "#fff", fontSize: 13 }} />
                    <select value={guestCount} onChange={(e) => setGuestCount(Number(e.target.value))} style={{ padding: "9px 6px", borderRadius: 10, border: "1px solid rgba(212,164,78,0.4)", background: "#1a140a", color: "#fff", fontSize: 12 }}>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                        <option key={n} value={n}>{n} Guest{n > 1 ? "s" : ""}</option>
                      ))}
                    </select>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <button type="button" onClick={() => setAttending("yes")} style={{ padding: "8px", borderRadius: 10, border: "1px solid #d4a44e", background: attending === "yes" ? "#d4a44e" : "transparent", color: attending === "yes" ? "#120d06" : "#fde68a", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>{"\u2713"} Attending</button>
                    <button type="button" onClick={() => setAttending("no")} style={{ padding: "8px", borderRadius: 10, border: "1px solid #d4a44e", background: attending === "no" ? "#d4a44e" : "transparent", color: attending === "no" ? "#120d06" : "#fde68a", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Unable to Attend</button>
                  </div>
                  <textarea rows={2} value={wishes} onChange={(e) => setWishes(e.target.value)} placeholder="Wishes (Optional)" style={{ padding: "8px 12px", borderRadius: 10, border: "1px solid rgba(212,164,78,0.4)", background: "rgba(0,0,0,0.45)", color: "#fff", fontSize: 12 }} />
                  <button type="submit" disabled={actions.rsvpBusy} style={{ padding: "10px", borderRadius: 999, border: 0, background: "#d4a44e", color: "#120d06", fontSize: 13, fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                    <Send size={14} /> {actions.rsvpBusy ? "Submitting..." : "Confirm RSVP"}
                  </button>
                </form>
              )}
            </section>
          )}

          {/* Footer */}
          <footer style={{ textAlign: "center", display: "grid", gap: 8 }}>
            {invitation.hostFamily && <div style={{ fontSize: 14, color: "#fde68a", fontWeight: 700 }}>{invitation.hostFamily}</div>}
            <div style={{ display: "flex", justifyContent: "center", gap: 8, flexWrap: "wrap" }}>
              {invitation.hasGuestPin && !isPreview && (
                <button type="button" onClick={() => { actions.setHostModalOpen(true); actions.setHostError(""); }} style={{ background: "none", border: "1px solid rgba(212,164,78,0.4)", borderRadius: 999, padding: "5px 12px", fontSize: 11, color: "#cbb78f", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <Lock size={11} /> Host Guest Count
                </button>
              )}
              <button type="button" onClick={() => setEntered(false)} style={{ background: "none", border: "1px solid rgba(212,164,78,0.4)", borderRadius: 999, padding: "5px 12px", fontSize: 11, color: "#cbb78f", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}>
                <RotateCcw size={11} /> Replay Intro
              </button>
            </div>
            <div style={{ fontSize: 11, color: "#9c8a69" }}>
              Crafted by <strong style={{ color: "#fde68a" }}>{studioName}</strong>
              {studioPhone ? ` \u2022 ${studioPhone}` : ""}
            </div>
          </footer>
        </div>
      </div>

      {invitation.musicUrl && entered && (
        <button type="button" onClick={actions.toggleMusic} style={{ position: "fixed", bottom: 16, right: 16, zIndex: 60, width: 42, height: 42, borderRadius: "50%", border: "1.5px solid #d4a44e", background: "#140f08", color: "#fde68a", display: "grid", placeItems: "center", cursor: "pointer" }}>
          {actions.musicOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
      )}

      <HostPinModal
        open={actions.hostModalOpen}
        onClose={() => actions.setHostModalOpen(false)}
        loading={actions.hostLoading}
        error={actions.hostError}
        summary={actions.hostSummary}
        onUnlock={(pin) => void actions.unlockHostList(pin)}
      />
    </div>
  );
}
"use client";

import "../shared/golden-fx.css";
import { useState } from "react";
import {
  Calendar,
  Lock,
  MapPin,
  MessageCircle,
  RotateCcw,
  Send,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  INVITATION_THEMES,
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

const DEFAULT_MANTRA =
  "|| \u0936\u094D\u0930\u0940 \u0917\u0923\u0947\u0936\u093E\u092F \u0928\u092E\u0903 ||";

export function JharokhaPalaceTemplate({
  invitation,
  studioName,
  studioPhone,
  isPreview = false,
}: InviteTemplateProps) {
  const theme =
    INVITATION_THEMES[invitation.theme] || INVITATION_THEMES["banarasi-ivory"];
  const actions = useInviteActions(invitation, isPreview);

  const [gatesOpen, setGatesOpen] = useState(false);
  const [petalsOn, setPetalsOn] = useState(false);

  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestCount, setGuestCount] = useState(2);
  const [attending, setAttending] = useState<"yes" | "no">("yes");
  const [wishes, setWishes] = useState("");

  function openPalaceGates() {
    if (gatesOpen) return;
    actions.startMusic();
    setGatesOpen(true);
    setPetalsOn(true);
    window.setTimeout(() => setPetalsOn(false), 7000);
  }

  const ganeshSrc =
    invitation.ganeshImageUrl || "/invite-assets/common/ganesh-traditional.png";
  const hostWa = cleanWhatsAppDigits(invitation.whatsappNumber || studioPhone);
  const weekday = getWeekdayName(invitation.weddingDate);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(180deg, #3c1e0c 0%, #5c2e14 50%, #2a1306 100%)",
        display: "flex",
        justifyContent: "center",
        fontFamily: '"Cormorant Garamond", Georgia, serif',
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
          background: "linear-gradient(180deg, #fdf6e6 0%, #f5e5c4 52%, #fdf4df 100%)",
          color: "#3d1e0a",
          boxShadow: "0 0 70px rgba(0,0,0,0.7)",
          overflow: "hidden",
        }}
      >
        <GoldenDust showPetals={petalsOn} petalColors={theme.petalColors} sparkleCount={20} />

        {/* ====================================================================
            3D RAJASTHANI PALACE DOUBLE GATES OVERLAY
        ==================================================================== */}
        {!gatesOpen && (
          <div
            onClick={openPalaceGates}
            style={{
              position: "fixed",
              top: 0,
              bottom: 0,
              left: "50%",
              transform: "translateX(-50%)",
              width: "100%",
              maxWidth: 430,
              zIndex: 70,
              perspective: 1200,
              cursor: "pointer",
              background: "#2d1208",
              display: "flex",
              overflow: "hidden",
            }}
          >
            {/* Left Carved Palace Gate */}
            <div
              style={{
                width: "50%",
                height: "100%",
                background: "linear-gradient(135deg, #7c2d12 0%, #4a1506 55%, #66210c 100%)",
                borderRight: "3px solid #e5b84b",
                boxShadow: "inset -12px 0 24px rgba(0,0,0,0.5)",
                position: "relative",
                transformOrigin: "left center",
                transform: gatesOpen ? "rotateY(-108deg)" : "rotateY(0deg)",
                transition: "transform 1.1s cubic-bezier(0.65,0,0.25,1)",
              }}
            >
              <div style={{ position: "absolute", inset: 14, border: "1.5px solid rgba(229,184,75,0.65)", borderRadius: "80px 0 0 12px" }} />
              {/* Brass Door Knocker */}
              <div style={{ position: "absolute", right: 18, top: "52%", width: 26, height: 26, borderRadius: "50%", border: "4px solid #f2cc6e", boxShadow: "0 0 16px rgba(242,204,110,0.7)" }} />
            </div>

            {/* Right Carved Palace Gate */}
            <div
              style={{
                width: "50%",
                height: "100%",
                background: "linear-gradient(225deg, #7c2d12 0%, #4a1506 55%, #66210c 100%)",
                borderLeft: "3px solid #e5b84b",
                boxShadow: "inset 12px 0 24px rgba(0,0,0,0.5)",
                position: "relative",
                transformOrigin: "right center",
                transform: gatesOpen ? "rotateY(108deg)" : "rotateY(0deg)",
                transition: "transform 1.1s cubic-bezier(0.65,0,0.25,1)",
              }}
            >
              <div style={{ position: "absolute", inset: 14, border: "1.5px solid rgba(229,184,75,0.65)", borderRadius: "0 80px 12px 0" }} />
              <div style={{ position: "absolute", left: 18, top: "52%", width: 26, height: 26, borderRadius: "50%", border: "4px solid #f2cc6e", boxShadow: "0 0 16px rgba(242,204,110,0.7)" }} />
            </div>

            {/* Center Royal Arch Crest */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "56px 24px 44px",
                textAlign: "center",
                pointerEvents: "none",
              }}
            >
              <div>
                <div style={{ fontFamily: '"Cinzel", Georgia, serif', fontSize: 11, letterSpacing: "0.28em", color: "#f6d373" }}>
                  SHAHI DARWAZA
                </div>
                <h1 className="ssm-gold-foil-text" style={{ fontFamily: '"Great Vibes", cursive', fontSize: 44, margin: "10px 0 4px", fontWeight: 400 }}>
                  {invitation.groomName} & {invitation.brideName}
                </h1>
                <div style={{ fontSize: 13, color: "#fde68a", letterSpacing: "0.14em" }}>
                  {formatInviteDate(invitation.weddingDate)}
                </div>
              </div>

              <div
                className="ssm-gold-shimmer-border"
                style={{
                  padding: "12px 24px",
                  borderRadius: 999,
                  background: "rgba(38, 12, 4, 0.84)",
                  color: "#fff4c2",
                  fontFamily: '"Cinzel", Georgia, serif',
                  fontSize: 11,
                  letterSpacing: "0.2em",
                  textTransform: "uppercase",
                  fontWeight: 700,
                  animation: "ssmBowBreathe 2.1s ease-in-out infinite",
                }}
              >
                Tap Palace Gates to Enter
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================
            INNER HERITAGE PALACE JHAROKHA COURTYARD
        ==================================================================== */}
        <div style={{ padding: "26px 18px 64px", display: "grid", gap: 22 }}>
          {/* Top Jharokha Scalloped Arch Card */}
          <section
            className="ssm-gold-shimmer-border"
            style={{
              borderRadius: "180px 180px 22px 22px",
              background: "linear-gradient(180deg, #7c1f24 0%, #4f1115 100%)",
              color: "#fff8e7",
              padding: "40px 20px 28px",
              textAlign: "center",
              boxShadow: "0 18px 40px rgba(61,30,10,0.28)",
              display: "grid",
              gap: 10,
            }}
          >
            <SmartArtwork
              src={ganeshSrc}
              alt="Shree Ganesh"
              style={{ width: 110, height: "auto", margin: "0 auto", display: "block" }}
              fallback={
                <div className="ssm-gold-foil-text" style={{ fontSize: 42, fontWeight: 700 }}>
                  {"\u0950"}
                </div>
              }
            />
            <div style={{ fontSize: 13, color: "#fde68a", fontWeight: 700 }}>
              {invitation.headerMantra || DEFAULT_MANTRA}
            </div>

            {invitation.couplePhotoUrl && (
              <div
                style={{
                  width: 170,
                  height: 210,
                  margin: "6px auto",
                  borderRadius: "95px 95px 14px 14px",
                  overflow: "hidden",
                  border: "3px solid #e5b84b",
                }}
              >
                <img
                  src={invitation.couplePhotoUrl}
                  alt="Couple"
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              </div>
            )}

            <h1 className="ssm-gold-foil-text" style={{ fontFamily: '"Great Vibes", cursive', fontSize: 44, margin: "4px 0 0", fontWeight: 400 }}>
              {invitation.groomName} & {invitation.brideName}
            </h1>
            <div style={{ fontSize: 13, color: "#f6e7cb", letterSpacing: "0.14em" }}>
              {weekday ? `${weekday}, ` : ""}
              {formatInviteDate(invitation.weddingDate)}
            </div>
            <p style={{ margin: "6px auto 0", fontSize: 14, color: "#f3dec0", maxWidth: 300, lineHeight: 1.55 }}>
              {invitation.inviteMessage}
            </p>
          </section>

          {/* Heritage Vertical Milestone Timeline */}
          {invitation.events.length > 0 && (
            <section style={{ display: "grid", gap: 14 }}>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontFamily: '"Cinzel", Georgia, serif', fontSize: 10, letterSpacing: "0.26em", color: "#8c5420" }}>
                  ROYAL ITINERARY
                </div>
                <h2 style={{ fontFamily: '"Great Vibes", cursive', fontSize: 40, margin: "2px 0 0", color: "#7c1f24", fontWeight: 400 }}>
                  Shahi Samaroh
                </h2>
              </div>

              <div style={{ display: "grid", gap: 12, paddingLeft: 18, borderLeft: "2px solid #d49b35" }}>
                {invitation.events.map((ev) => (
                  <div
                    key={ev.id}
                    style={{
                      position: "relative",
                      padding: "14px 16px",
                      borderRadius: 16,
                      background: "#fffdf7",
                      border: "1px solid rgba(207,147,42,0.5)",
                      boxShadow: "0 8px 20px rgba(61,30,10,0.08)",
                    }}
                  >
                    <span
                      style={{
                        position: "absolute",
                        left: -26,
                        top: 20,
                        width: 12,
                        height: 12,
                        borderRadius: "50%",
                        background: "#7c1f24",
                        border: "2px solid #e5b84b",
                      }}
                    />
                    <div style={{ fontFamily: '"Cinzel", Georgia, serif', fontSize: 16, fontWeight: 700, color: "#7c1f24" }}>
                      {ev.title}
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700, marginTop: 3 }}>
                      {formatInviteDate(ev.date)} {ev.time ? `\u2022 ${ev.time}` : ""}
                    </div>
                    {ev.venue && <div style={{ fontSize: 13, color: "#7a5332", marginTop: 2 }}>{ev.venue}</div>}
                    {ev.note && <div style={{ fontSize: 12, fontStyle: "italic", color: "#8c633c", marginTop: 3 }}>{ev.note}</div>}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Venue + Calendar */}
          <section
            style={{
              padding: "20px 16px",
              borderRadius: 18,
              background: "#fffdf7",
              border: "1.5px solid #cf932a",
              textAlign: "center",
              display: "grid",
              gap: 8,
            }}
          >
            <MapPin size={20} color="#7c1f24" style={{ margin: "0 auto" }} />
            <div style={{ fontSize: 20, fontWeight: 700, color: "#7c1f24" }}>{invitation.venueName}</div>
            {invitation.venueAddress && <div style={{ fontSize: 13, color: "#7a5332" }}>{invitation.venueAddress}</div>}
            <div style={{ display: "flex", justifyContent: "center", gap: 8, flexWrap: "wrap", marginTop: 4 }}>
              <a href={buildInviteCalendarUrl(invitation)} target="_blank" rel="noopener noreferrer" style={{ padding: "8px 14px", borderRadius: 999, border: "1px solid #cf932a", color: "#7c1f24", fontSize: 12, fontWeight: 700, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 5, fontFamily: "system-ui, sans-serif" }}>
                <Calendar size={13} /> Calendar
              </a>
              {invitation.mapsUrl && (
                <a href={invitation.mapsUrl} target="_blank" rel="noopener noreferrer" style={{ padding: "8px 16px", borderRadius: 999, background: "#7c1f24", color: "#fff", fontSize: 12, fontWeight: 700, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 5, fontFamily: "system-ui, sans-serif" }}>
                  <MapPin size={13} /> Directions
                </a>
              )}
            </div>
          </section>

          {/* RSVP */}
          {invitation.rsvpEnabled && (
            <section style={{ padding: 18, borderRadius: 18, background: "#fffdf7", border: "1.5px solid #cf932a", display: "grid", gap: 10 }}>
              <div style={{ textAlign: "center", fontFamily: '"Cinzel", Georgia, serif', fontSize: 12, letterSpacing: "0.2em", fontWeight: 700, color: "#7c1f24" }}>
                SHAHI RSVP
              </div>
              {actions.rsvpDone ? (
                <div style={{ textAlign: "center", display: "grid", gap: 8 }}>
                  <strong style={{ color: "#15803d" }}>{"\u2713"} Thank you, {actions.rsvpDone.name}!</strong>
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
                  <input type="text" required value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="Your Full Name *" style={{ padding: "9px 12px", borderRadius: 10, border: "1px solid rgba(207,147,42,0.5)", fontSize: 13 }} />
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 94px", gap: 8 }}>
                    <input type="tel" value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)} placeholder="Mobile" style={{ padding: "9px 12px", borderRadius: 10, border: "1px solid rgba(207,147,42,0.5)", fontSize: 13 }} />
                    <select value={guestCount} onChange={(e) => setGuestCount(Number(e.target.value))} style={{ padding: "9px 6px", borderRadius: 10, border: "1px solid rgba(207,147,42,0.5)", fontSize: 12 }}>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                        <option key={n} value={n}>{n} Guest{n > 1 ? "s" : ""}</option>
                      ))}
                    </select>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <button type="button" onClick={() => setAttending("yes")} style={{ padding: "8px", borderRadius: 10, border: "1px solid #cf932a", background: attending === "yes" ? "#7c1f24" : "transparent", color: attending === "yes" ? "#fff" : "#3d1e0a", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>{"\u2713"} Attending</button>
                    <button type="button" onClick={() => setAttending("no")} style={{ padding: "8px", borderRadius: 10, border: "1px solid #cf932a", background: attending === "no" ? "#7c1f24" : "transparent", color: attending === "no" ? "#fff" : "#3d1e0a", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Unable to Attend</button>
                  </div>
                  <textarea rows={2} value={wishes} onChange={(e) => setWishes(e.target.value)} placeholder="Wishes (Optional)" style={{ padding: "8px 12px", borderRadius: 10, border: "1px solid rgba(207,147,42,0.5)", fontSize: 12 }} />
                  <button type="submit" disabled={actions.rsvpBusy} style={{ padding: "10px", borderRadius: 999, border: 0, background: "#7c1f24", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                    <Send size={14} /> {actions.rsvpBusy ? "Submitting..." : "Confirm RSVP"}
                  </button>
                </form>
              )}
            </section>
          )}

          {/* Footer */}
          <footer style={{ textAlign: "center", display: "grid", gap: 8 }}>
            {invitation.hostFamily && <div style={{ fontSize: 14, fontWeight: 700 }}>{invitation.hostFamily}</div>}
            <div style={{ display: "flex", justifyContent: "center", gap: 8, flexWrap: "wrap" }}>
              {invitation.hasGuestPin && !isPreview && (
                <button type="button" onClick={() => { actions.setHostModalOpen(true); actions.setHostError(""); }} style={{ background: "none", border: "1px solid #cf932a", borderRadius: 999, padding: "5px 12px", fontSize: 11, color: "#7a5332", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <Lock size={11} /> Host Guest Count
                </button>
              )}
              <button type="button" onClick={() => setGatesOpen(false)} style={{ background: "none", border: "1px solid #cf932a", borderRadius: 999, padding: "5px 12px", fontSize: 11, color: "#7a5332", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}>
                <RotateCcw size={11} /> Replay Gates
              </button>
            </div>
            <div style={{ fontSize: 11, color: "#8c633c" }}>
              Crafted by <strong>{studioName}</strong>
              {studioPhone ? ` \u2022 ${studioPhone}` : ""}
            </div>
          </footer>
        </div>
      </div>

      {invitation.musicUrl && gatesOpen && (
        <button type="button" onClick={actions.toggleMusic} style={{ position: "fixed", bottom: 16, right: 16, zIndex: 60, width: 42, height: 42, borderRadius: "50%", border: "1.5px solid #e5b84b", background: "#fffdf7", color: "#7c1f24", display: "grid", placeItems: "center", cursor: "pointer" }}>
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
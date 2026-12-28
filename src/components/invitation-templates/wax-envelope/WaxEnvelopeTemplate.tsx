"use client";

import "../shared/golden-fx.css";
import { useMemo, useState } from "react";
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

export function WaxEnvelopeTemplate({
  invitation,
  studioName,
  studioPhone,
  isPreview = false,
}: InviteTemplateProps) {
  const theme =
    INVITATION_THEMES[invitation.theme] || INVITATION_THEMES["royal-crimson"];
  const actions = useInviteActions(invitation, isPreview);

  const [envState, setEnvState] = useState<"sealed" | "opening" | "open">("sealed");
  const [activeEventIdx, setActiveEventIdx] = useState(0);
  const [petalsOn, setPetalsOn] = useState(false);

  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestCount, setGuestCount] = useState(2);
  const [attending, setAttending] = useState<"yes" | "no">("yes");
  const [wishes, setWishes] = useState("");

  const initials = useMemo(() => {
    const g = (invitation.groomName || "S").trim().charAt(0).toUpperCase();
    const b = (invitation.brideName || "R").trim().charAt(0).toUpperCase();
    return `${g}&${b}`;
  }, [invitation.groomName, invitation.brideName]);

  const weekday = useMemo(
    () => getWeekdayName(invitation.weddingDate),
    [invitation.weddingDate]
  );

  function handleBreakSeal() {
    if (envState !== "sealed") return;
    actions.startMusic();
    setEnvState("opening");
    setPetalsOn(true);
    window.setTimeout(() => setEnvState("open"), 1150);
    window.setTimeout(() => setPetalsOn(false), 6800);
  }

  const ganeshSrc =
    invitation.ganeshImageUrl || "/invite-assets/common/ganesh-traditional.png";
  const hostWa = cleanWhatsAppDigits(invitation.whatsappNumber || studioPhone);
  const activeEv = invitation.events[activeEventIdx] || invitation.events[0];

  return (
    <div
      style={{
        minHeight: "100vh",
        background: theme.outerBg,
        display: "flex",
        justifyContent: "center",
        padding: "18px 12px 60px",
        fontFamily: '"Cormorant Garamond", Georgia, serif',
        position: "relative",
        overflowX: "hidden",
      }}
    >
      {invitation.musicUrl && (
        <audio ref={actions.audioRef} src={invitation.musicUrl} loop preload="none" />
      )}

      <GoldenDust showPetals={petalsOn} petalColors={theme.petalColors} sparkleCount={18} />

      <div style={{ width: "100%", maxWidth: 420, margin: "0 auto", position: "relative" }}>
        {envState !== "open" ? (
          /* ================================================================
             3D ROYAL POCKET ENVELOPE WITH EMBOSSED WAX SEAL
          ================================================================ */
          <div
            style={{
              minHeight: "86vh",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 20,
              perspective: 1100,
            }}
          >
            <div
              style={{
                textAlign: "center",
                color: "#fff5e1",
                letterSpacing: "0.24em",
                fontFamily: '"Cinzel", Georgia, serif',
                fontSize: 11,
                textTransform: "uppercase",
              }}
            >
              Royal Wedding Invitation
            </div>

            {/* Pocket Envelope Container */}
            <div
              onClick={handleBreakSeal}
              style={{
                position: "relative",
                width: "100%",
                maxWidth: 360,
                height: 268,
                cursor: "pointer",
                transformStyle: "preserve-3d",
              }}
            >
              {/* Envelope Back & Rising Gold-Trimmed Card */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: 18,
                  background: theme.envelopeBg,
                  border: `1.5px solid ${theme.gold}`,
                  boxShadow: "0 26px 56px rgba(0,0,0,0.55)",
                }}
              />

              {/* Inner Parchment Card Sliding Out When Flap Opens */}
              <div
                style={{
                  position: "absolute",
                  left: 16,
                  right: 16,
                  top: 14,
                  bottom: 18,
                  borderRadius: 14,
                  background: theme.parchmentBg,
                  border: `1.5px solid ${theme.gold}`,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: 16,
                  textAlign: "center",
                  color: "#3b1723",
                  transform:
                    envState === "opening"
                      ? "translateY(-118px) scale(1.03)"
                      : "translateY(8px)",
                  transition: "transform 0.9s cubic-bezier(0.22, 1, 0.36, 1) 0.25s",
                  zIndex: 2,
                }}
              >
                <div style={{ fontSize: 12, color: theme.gold, fontWeight: 700 }}>
                  {invitation.headerMantra || DEFAULT_MANTRA}
                </div>
                <div
                  style={{
                    fontFamily: '"Great Vibes", cursive',
                    fontSize: 30,
                    color: theme.accent,
                    marginTop: 6,
                  }}
                >
                  {invitation.groomName} & {invitation.brideName}
                </div>
                <div style={{ fontSize: 12, marginTop: 4 }}>
                  {formatInviteDate(invitation.weddingDate)}
                </div>
              </div>

              {/* Envelope Lower Pocket Front */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: 18,
                  background: `linear-gradient(180deg, transparent 42%, ${theme.ribbonDark} 42%, ${theme.ribbonColor} 100%)`,
                  clipPath: "polygon(0 36%, 50% 66%, 100% 36%, 100% 100%, 0 100%)",
                  borderBottom: `2px solid ${theme.gold}`,
                  zIndex: 3,
                }}
              />

              {/* 3D Triangular Top Flap */}
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  height: "62%",
                  background: theme.envelopeBg,
                  clipPath: "polygon(0 0, 100% 0, 50% 100%)",
                  borderTop: `2px solid ${theme.gold}`,
                  transformOrigin: "top center",
                  transform:
                    envState === "opening" ? "rotateX(175deg)" : "rotateX(0deg)",
                  transition: "transform 0.72s cubic-bezier(0.65, 0, 0.25, 1)",
                  zIndex: envState === "opening" ? 1 : 4,
                  filter: "drop-shadow(0 8px 14px rgba(0,0,0,0.35))",
                }}
              />

              {/* Embossed 3D Wax Seal Button */}
              <div
                style={{
                  position: "absolute",
                  left: "50%",
                  top: "56%",
                  transform:
                    envState === "opening"
                      ? "translate(-50%, -50%) scale(0.4)"
                      : "translate(-50%, -50%) scale(1)",
                  opacity: envState === "opening" ? 0 : 1,
                  transition: "all 0.45s ease",
                  zIndex: 6,
                }}
              >
                <div
                  style={{
                    width: 78,
                    height: 78,
                    borderRadius: "50%",
                    background:
                      "radial-gradient(circle at 32% 30%, #e5b84b 0%, #9b1c2c 38%, #5e0c16 100%)",
                    border: "3px solid #f2cc6e",
                    boxShadow:
                      "0 10px 24px rgba(0,0,0,0.5), inset 0 2px 6px rgba(255,244,194,0.65)",
                    display: "grid",
                    placeItems: "center",
                    fontFamily: '"Cinzel", Georgia, serif',
                    fontSize: 20,
                    fontWeight: 700,
                    color: "#fff2be",
                    letterSpacing: "0.04em",
                    animation: "ssmBowBreathe 2.1s ease-in-out infinite",
                  }}
                >
                  {initials}
                </div>
              </div>
            </div>

            <div style={{ textAlign: "center", color: "#f6e7cb" }}>
              <div style={{ fontFamily: '"Great Vibes", cursive', fontSize: 34 }}>
                {invitation.groomName} & {invitation.brideName}
              </div>
              <div style={{ fontSize: 12, letterSpacing: "0.2em", textTransform: "uppercase", marginTop: 4, opacity: 0.85 }}>
                Tap Wax Seal to Open Envelope
              </div>
            </div>
          </div>
        ) : (
          /* ================================================================
             OPENED LUXURY LETTER STATIONERY CARD
          ================================================================ */
          <div
            className="ssm-gold-shimmer-border"
            style={{
              borderRadius: 24,
              background: theme.parchmentBg,
              color: "#331624",
              boxShadow: "0 26px 60px rgba(0,0,0,0.48)",
              overflow: "hidden",
            }}
          >
            {/* Top Wax-Seal Monogram Banner */}
            <div
              style={{
                background: theme.envelopeBg,
                color: "#fff8e7",
                padding: "30px 20px 26px",
                textAlign: "center",
                borderBottom: `2px solid ${theme.gold}`,
                position: "relative",
              }}
            >
              <SmartArtwork
                src={ganeshSrc}
                alt="Shree Ganesh"
                style={{ width: 92, height: "auto", margin: "0 auto 10px", display: "block" }}
                fallback={
                  <div className="ssm-gold-foil-text" style={{ fontSize: 38, fontWeight: 700 }}>
                    {"\u0950"}
                  </div>
                }
              />
              <div style={{ fontSize: 13, color: "#fde68a", fontWeight: 700 }}>
                {invitation.headerMantra || DEFAULT_MANTRA}
              </div>
              <h1
                className="ssm-gold-foil-text"
                style={{
                  fontFamily: '"Great Vibes", cursive',
                  fontSize: 46,
                  lineHeight: 1.15,
                  margin: "10px 0 6px",
                  fontWeight: 400,
                }}
              >
                {invitation.groomName} & {invitation.brideName}
              </h1>
              <div style={{ fontFamily: '"Cinzel", Georgia, serif', fontSize: 11, letterSpacing: "0.22em", color: "#f6e7cb" }}>
                {weekday ? `${weekday.toUpperCase()} \u2022 ` : ""}
                {formatInviteDate(invitation.weddingDate).toUpperCase()}
              </div>
            </div>

            <div style={{ padding: "24px 18px 28px", display: "grid", gap: 22 }}>
              {/* Couple Photo + Formal Letter Note */}
              <section style={{ textAlign: "center", display: "grid", gap: 12 }}>
                {invitation.couplePhotoUrl && (
                  <div
                    style={{
                      width: "100%",
                      maxWidth: 270,
                      aspectRatio: "4 / 5",
                      margin: "0 auto",
                      borderRadius: 18,
                      overflow: "hidden",
                      border: `2px solid ${theme.gold}`,
                      boxShadow: "0 14px 28px rgba(0,0,0,0.18)",
                    }}
                  >
                    <img
                      src={invitation.couplePhotoUrl}
                      alt={`${invitation.groomName} & ${invitation.brideName}`}
                      style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                    />
                  </div>
                )}

                <p style={{ margin: 0, fontSize: 16, lineHeight: 1.6, color: "#4d2b38" }}>
                  {invitation.inviteMessage}
                </p>

                {(invitation.groomParents || invitation.brideParents) && (
                  <div style={{ display: "grid", gap: 4, fontSize: 13, color: "#6e4656" }}>
                    {invitation.groomParents && (
                      <div>
                        <strong>{invitation.groomName}</strong> ({invitation.groomParents})
                      </div>
                    )}
                    {invitation.brideParents && (
                      <div>
                        <strong>{invitation.brideName}</strong> ({invitation.brideParents})
                      </div>
                    )}
                  </div>
                )}

                <div style={{ display: "flex", justifyContent: "center", gap: 8, flexWrap: "wrap" }}>
                  <a
                    href={buildInviteCalendarUrl(invitation)}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "8px 16px",
                      borderRadius: 999,
                      border: `1px solid ${theme.gold}`,
                      color: "#6b223c",
                      fontSize: 12,
                      fontWeight: 700,
                      textDecoration: "none",
                      fontFamily: "system-ui, sans-serif",
                    }}
                  >
                    <Calendar size={14} /> Save Date
                  </a>
                  {invitation.mapsUrl && (
                    <a
                      href={invitation.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        padding: "8px 16px",
                        borderRadius: 999,
                        background: theme.ribbonColor,
                        color: "#fff",
                        fontSize: 12,
                        fontWeight: 700,
                        textDecoration: "none",
                        fontFamily: "system-ui, sans-serif",
                      }}
                    >
                      <MapPin size={14} /> Venue Maps
                    </a>
                  )}
                </div>
              </section>

              <div className="ssm-gold-divider" />

              {/* Unique Tabbed Ceremony Switcher */}
              {invitation.events.length > 0 && (
                <section style={{ display: "grid", gap: 12, textAlign: "center" }}>
                  <div style={{ fontFamily: '"Cinzel", Georgia, serif', fontSize: 11, letterSpacing: "0.24em", color: "#8a5a3a" }}>
                    WEDDING SCHEDULE
                  </div>

                  <div style={{ display: "flex", justifyContent: "center", gap: 6, flexWrap: "wrap" }}>
                    {invitation.events.map((ev, idx) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => setActiveEventIdx(idx)}
                        style={{
                          padding: "7px 14px",
                          borderRadius: 999,
                          border: `1px solid ${theme.gold}`,
                          background: activeEventIdx === idx ? theme.ribbonColor : "transparent",
                          color: activeEventIdx === idx ? "#fff" : "#4d2b38",
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: "pointer",
                          fontFamily: "system-ui, sans-serif",
                        }}
                      >
                        {ev.title}
                      </button>
                    ))}
                  </div>

                  {activeEv && (
                    <div
                      style={{
                        padding: "18px 16px",
                        borderRadius: 16,
                        border: `1px solid ${theme.gold}`,
                        background: "rgba(212,164,78,0.08)",
                        display: "grid",
                        gap: 6,
                      }}
                    >
                      <div style={{ fontFamily: '"Great Vibes", cursive', fontSize: 32, color: "#7a2356" }}>
                        {activeEv.title}
                      </div>
                      <div style={{ fontSize: 15, fontWeight: 700 }}>
                        {formatInviteDate(activeEv.date)} {activeEv.time ? `\u2022 ${activeEv.time}` : ""}
                      </div>
                      {activeEv.venue && <div style={{ fontSize: 14, color: "#6e4656" }}>{activeEv.venue}</div>}
                      {activeEv.note && (
                        <div style={{ fontSize: 13, fontStyle: "italic", color: "#7c5c3e" }}>
                          {activeEv.note}
                        </div>
                      )}
                    </div>
                  )}
                </section>
              )}

              {/* Countdown */}
              {!actions.countdown.past && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, textAlign: "center" }}>
                  {[
                    [actions.countdown.days, "Days"],
                    [actions.countdown.hours, "Hrs"],
                    [actions.countdown.mins, "Min"],
                    [actions.countdown.secs, "Sec"],
                  ].map(([v, l]) => (
                    <div key={String(l)} style={{ padding: "8px 4px", borderRadius: 12, border: `1px solid ${theme.gold}`, background: "rgba(212,164,78,0.08)" }}>
                      <div style={{ fontSize: 22, fontWeight: 800, color: "#7a2356" }}>
                        {String(v).padStart(2, "0")}
                      </div>
                      <div style={{ fontSize: 11, color: "#6e4656" }}>{l}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Venue Box */}
              <div style={{ textAlign: "center", padding: 14, borderRadius: 14, background: "rgba(0,0,0,0.03)", border: `1px solid ${theme.borderColor}` }}>
                <div style={{ fontFamily: '"Cinzel", Georgia, serif', fontSize: 10, letterSpacing: "0.22em", color: "#8a5a3a" }}>
                  VENUE
                </div>
                <div style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>{invitation.venueName}</div>
                {invitation.venueAddress && (
                  <div style={{ fontSize: 13, color: "#6e4656", marginTop: 2 }}>{invitation.venueAddress}</div>
                )}
              </div>

              {/* RSVP Section */}
              {invitation.rsvpEnabled && (
                <section style={{ padding: 16, borderRadius: 16, border: `1px solid ${theme.gold}`, background: "rgba(212,164,78,0.06)", display: "grid", gap: 10 }}>
                  <div style={{ textAlign: "center", fontFamily: '"Cinzel", Georgia, serif', fontSize: 12, letterSpacing: "0.2em", fontWeight: 700, color: "#7a2356" }}>
                    RSVP CONFIRMATION
                  </div>

                  {actions.rsvpDone ? (
                    <div style={{ textAlign: "center", display: "grid", gap: 8 }}>
                      <strong style={{ color: "#15803d" }}>
                        {"\u2713"} Thank you, {actions.rsvpDone.name}!
                      </strong>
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
                      <input type="text" required value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="Your Full Name *" style={{ padding: "9px 12px", borderRadius: 10, border: `1px solid ${theme.borderColor}`, fontSize: 13 }} />
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 94px", gap: 8 }}>
                        <input type="tel" value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)} placeholder="Mobile" style={{ padding: "9px 12px", borderRadius: 10, border: `1px solid ${theme.borderColor}`, fontSize: 13 }} />
                        <select value={guestCount} onChange={(e) => setGuestCount(Number(e.target.value))} style={{ padding: "9px 6px", borderRadius: 10, border: `1px solid ${theme.borderColor}`, fontSize: 12 }}>
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                            <option key={n} value={n}>{n} Guest{n > 1 ? "s" : ""}</option>
                          ))}
                        </select>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                        <button type="button" onClick={() => setAttending("yes")} style={{ padding: "8px", borderRadius: 10, border: `1px solid ${theme.borderColor}`, background: attending === "yes" ? theme.ribbonColor : "transparent", color: attending === "yes" ? "#fff" : "#331624", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>{"\u2713"} Attending</button>
                        <button type="button" onClick={() => setAttending("no")} style={{ padding: "8px", borderRadius: 10, border: `1px solid ${theme.borderColor}`, background: attending === "no" ? theme.ribbonColor : "transparent", color: attending === "no" ? "#fff" : "#331624", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Unable to Attend</button>
                      </div>
                      <textarea rows={2} value={wishes} onChange={(e) => setWishes(e.target.value)} placeholder="Wishes (Optional)" style={{ padding: "8px 12px", borderRadius: 10, border: `1px solid ${theme.borderColor}`, fontSize: 12 }} />
                      {actions.rsvpError && <div style={{ fontSize: 12, color: "#dc2626" }}>{actions.rsvpError}</div>}
                      <button type="submit" disabled={actions.rsvpBusy} style={{ padding: "10px", borderRadius: 999, border: 0, background: theme.ribbonColor, color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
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
                    <button type="button" onClick={() => { actions.setHostModalOpen(true); actions.setHostError(""); }} style={{ background: "none", border: `1px solid ${theme.borderColor}`, borderRadius: 999, padding: "5px 12px", fontSize: 11, color: "#6e4656", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <Lock size={11} /> Host Guest Count
                    </button>
                  )}
                  <button type="button" onClick={() => setEnvState("sealed")} style={{ background: "none", border: `1px solid ${theme.borderColor}`, borderRadius: 999, padding: "5px 12px", fontSize: 11, color: "#6e4656", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <RotateCcw size={11} /> Replay Envelope
                  </button>
                </div>
                <div style={{ fontSize: 11, color: "#8a6a76" }}>
                  Crafted by <strong>{studioName}</strong>
                  {studioPhone ? ` \u2022 ${studioPhone}` : ""}
                </div>
              </footer>
            </div>
          </div>
        )}
      </div>

      {invitation.musicUrl && envState === "open" && (
        <button
          type="button"
          onClick={actions.toggleMusic}
          style={{
            position: "fixed",
            bottom: 16,
            right: 16,
            zIndex: 60,
            width: 42,
            height: 42,
            borderRadius: "50%",
            border: `1.5px solid ${theme.gold}`,
            background: "rgba(255,255,255,0.92)",
            color: "#3b1723",
            display: "grid",
            placeItems: "center",
            cursor: "pointer",
          }}
        >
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
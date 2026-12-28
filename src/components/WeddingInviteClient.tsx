"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Calendar,
  Check,
  Heart,
  Lock,
  MapPin,
  MessageCircle,
  Music,
  Send,
  Users,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  INVITATION_THEMES,
  formatInviteDate,
  type InvitationRecord,
  type InvitationRsvpEntry,
} from "@/lib/invitation-types";

function cleanWa(phone: string): string {
  const d = (phone || "").replace(/\D/g, "");
  if (!d) return "";
  return d.length === 10 ? `91${d}` : d;
}

function buildGoogleCalendarUrl(inv: InvitationRecord): string {
  const compactDate = (inv.weddingDate || "").replace(/-/g, "");
  const start = compactDate.length === 8 ? `${compactDate}T133000Z` : "";
  const end = compactDate.length === 8 ? `${compactDate}T183000Z` : "";
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `${inv.groomName} Weds ${inv.brideName} — Wedding Invitation`,
    details: `${inv.inviteMessage}\nVenue: ${inv.venueName}, ${inv.venueAddress}`,
    location: `${inv.venueName}, ${inv.venueAddress}`,
  });
  if (start && end) params.set("dates", `${start}/${end}`);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function WeddingInviteClient({
  invitation,
  studioName,
  studioPhone,
  isPreview = false,
}: {
  invitation: Omit<InvitationRecord, "guestListPin"> & { hasGuestPin?: boolean };
  studioName: string;
  studioPhone: string;
  isPreview?: boolean;
}) {
  const theme =
    INVITATION_THEMES[invitation.theme] || INVITATION_THEMES["royal-crimson"];

  const [opened, setOpened] = useState(isPreview);
  const [petalsActive, setPetalsActive] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Live countdown
  const [countdown, setCountdown] = useState({
    days: 0,
    hours: 0,
    mins: 0,
    secs: 0,
    past: false,
  });

  // RSVP form
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestCount, setGuestCount] = useState(2);
  const [attending, setAttending] = useState<"yes" | "no">("yes");
  const [side, setSide] = useState<"groom" | "bride" | "both">("both");
  const [wishes, setWishes] = useState("");
  const [rsvpBusy, setRsvpBusy] = useState(false);
  const [rsvpError, setRsvpError] = useState("");
  const [rsvpDone, setRsvpDone] = useState<{
    name: string;
    guests: number;
    attending: "yes" | "no";
    replaced: boolean;
  } | null>(null);

  // Host PIN modal
  const [hostModalOpen, setHostModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [hostError, setHostError] = useState("");
  const [hostLoading, setHostLoading] = useState(false);
  const [hostSummary, setHostSummary] = useState<{
    totalResponses: number;
    attendingFamilies: number;
    totalGuests: number;
    declinedFamilies: number;
    entries: InvitationRsvpEntry[];
  } | null>(null);

  // Count view once on public route
  useEffect(() => {
    if (isPreview) return;
    void fetch(`/api/invitations/${invitation.slug}/rsvp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "view" }),
    }).catch(() => {});
  }, [invitation.slug, isPreview]);

  // Countdown tick
  useEffect(() => {
    const targetIso = invitation.weddingDate
      ? `${invitation.weddingDate}T19:00:00+05:30`
      : "";
    if (!targetIso) return;
    const targetMs = new Date(targetIso).getTime();
    if (Number.isNaN(targetMs)) return;

    const tick = () => {
      const diff = targetMs - Date.now();
      if (diff <= 0) {
        setCountdown({ days: 0, hours: 0, mins: 0, secs: 0, past: true });
        return;
      }
      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setCountdown({ days, hours, mins, secs, past: false });
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [invitation.weddingDate]);

  const petals = useMemo(
    () =>
      Array.from({ length: 22 }).map((_, i) => ({
        id: i,
        left: `${(i * 4.7) % 96}%`,
        delay: `${(i % 7) * 0.35}s`,
        duration: `${4.2 + (i % 5) * 0.7}s`,
        size: 10 + (i % 4) * 4,
        color: theme.petalColors[i % theme.petalColors.length],
      })),
    [theme.petalColors]
  );

  function handleOpenEnvelope() {
    setOpened(true);
    setPetalsActive(true);
    setTimeout(() => setPetalsActive(false), 7500);
    if (audioRef.current && invitation.musicUrl) {
      audioRef.current
        .play()
        .then(() => setMusicOn(true))
        .catch(() => {});
    }
  }

  function toggleMusic() {
    if (!audioRef.current) return;
    if (musicOn) {
      audioRef.current.pause();
      setMusicOn(false);
    } else {
      audioRef.current
        .play()
        .then(() => setMusicOn(true))
        .catch(() => {});
    }
  }

  async function handleSubmitRsvp(e: React.FormEvent) {
    e.preventDefault();
    if (!guestName.trim()) return;
    setRsvpBusy(true);
    setRsvpError("");
    try {
      const res = await fetch(`/api/invitations/${invitation.slug}/rsvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: guestName.trim(),
          phone: guestPhone.trim(),
          guests: attending === "yes" ? guestCount : 1,
          attending,
          side,
          message: wishes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit RSVP");
      setRsvpDone({
        name: guestName.trim(),
        guests: attending === "yes" ? guestCount : 0,
        attending,
        replaced: Boolean(data.replaced),
      });
    } catch (err) {
      setRsvpError(err instanceof Error ? err.message : "RSVP failed");
    } finally {
      setRsvpBusy(false);
    }
  }

  async function handleUnlockHostList(e: React.FormEvent) {
    e.preventDefault();
    setHostLoading(true);
    setHostError("");
    try {
      const res = await fetch(
        `/api/invitations/${invitation.slug}/rsvp?pin=${encodeURIComponent(pinInput.trim())}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Invalid PIN");
      setHostSummary(data);
    } catch (err) {
      setHostError(err instanceof Error ? err.message : "Wrong PIN");
    } finally {
      setHostLoading(false);
    }
  }

  const hostWaDigits = cleanWa(invitation.whatsappNumber || studioPhone);
  const rsvpWaUrl = rsvpDone
    ? `https://wa.me/${hostWaDigits}?text=${encodeURIComponent(
        rsvpDone.attending === "yes"
          ? `Namaste! Main *${rsvpDone.name}* (${rsvpDone.guests} guest${rsvpDone.guests > 1 ? "s" : ""}) *${invitation.groomName} & ${invitation.brideName}* ki shaadi mein zaroor shaamil hunga/hungi!${
              wishes.trim() ? `\nWishes: ${wishes.trim()}` : ""
            }`
          : `Namaste! Main *${rsvpDone.name}*, *${invitation.groomName} & ${invitation.brideName}* ko shaadi ki dher saari shubhkamnayein! Is baar aana mushkil hai, par hamari shubhkamnayein saath hain.`
      )}`
    : "";

  return (
    <div
      style={{
        minHeight: "100vh",
        background: theme.outerBg,
        display: "flex",
        justifyContent: "center",
        padding: "16px 12px 44px",
        position: "relative",
        overflowX: "hidden",
      }}
    >
      <style>{`
        @keyframes ssmPetalFall {
          0% { transform: translateY(-10vh) rotate(0deg) translateX(0); opacity: 0.95; }
          50% { transform: translateY(48vh) rotate(180deg) translateX(18px); opacity: 0.85; }
          100% { transform: translateY(105vh) rotate(360deg) translateX(-14px); opacity: 0; }
        }
        @keyframes ssmPulseSeal {
          0%, 100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(234,179,8,0.45); }
          50% { transform: scale(1.05); box-shadow: 0 0 28px 6px rgba(234,179,8,0.3); }
        }
      `}</style>

      {invitation.musicUrl && (
        <audio ref={audioRef} src={invitation.musicUrl} loop preload="none" />
      )}

      {/* Falling Petals Animation */}
      {petalsActive && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            pointerEvents: "none",
            zIndex: 60,
            overflow: "hidden",
          }}
        >
          {petals.map((p) => (
            <span
              key={p.id}
              style={{
                position: "absolute",
                top: -20,
                left: p.left,
                width: p.size,
                height: p.size * 1.35,
                borderRadius: "60% 40% 60% 40%",
                background: p.color,
                animation: `ssmPetalFall ${p.duration} linear ${p.delay} infinite`,
              }}
            />
          ))}
        </div>
      )}

      {/* Floating Music Toggle */}
      {opened && invitation.musicUrl && (
        <button
          type="button"
          onClick={toggleMusic}
          aria-label="Toggle music"
          style={{
            position: "fixed",
            top: 14,
            right: 14,
            zIndex: 55,
            width: 40,
            height: 40,
            borderRadius: "50%",
            border: `1px solid ${theme.borderColor}`,
            background: "rgba(0,0,0,0.65)",
            color: theme.accentSoft,
            display: "grid",
            placeItems: "center",
            cursor: "pointer",
            backdropFilter: "blur(8px)",
          }}
        >
          {musicOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
      )}

      {/* Mobile-First Centered 420px Card */}
      <div
        style={{
          width: "100%",
          maxWidth: 420,
          margin: "0 auto",
          position: "relative",
        }}
      >
        {!opened ? (
          /* ==============================================================
             ROYAL ENVELOPE REVEAL SCREEN
          ============================================================== */
          <div
            style={{
              minHeight: "88vh",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                width: "100%",
                borderRadius: 28,
                background: theme.envelopeBg,
                border: `2px solid ${theme.borderColor}`,
                padding: "42px 24px",
                textAlign: "center",
                boxShadow: "0 28px 64px rgba(0,0,0,0.65)",
                position: "relative",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: 12,
                  borderRadius: 20,
                  border: `1px solid ${theme.borderColor}`,
                  pointerEvents: "none",
                }}
              />

              <div
                style={{
                  fontSize: 13,
                  letterSpacing: "0.14em",
                  color: "#f5d78c",
                  marginBottom: 16,
                }}
              >
                {invitation.headerMantra || "|| श्री गणेशाय नमः ||"}
              </div>

              <div
                style={{
                  fontSize: 10,
                  letterSpacing: "0.32em",
                  textTransform: "uppercase",
                  color: "rgba(255,244,220,0.75)",
                  marginBottom: 12,
                }}
              >
                SHUBH VIVAH INVITATION
              </div>

              <h1
                style={{
                  fontFamily: 'Georgia, "Times New Roman", serif',
                  fontSize: 34,
                  lineHeight: 1.2,
                  color: "#fff8eb",
                  margin: "0 0 8px",
                  fontWeight: 700,
                }}
              >
                {invitation.groomName}
                <span
                  style={{
                    display: "block",
                    fontSize: 18,
                    color: "#eab308",
                    margin: "4px 0",
                    fontStyle: "italic",
                  }}
                >
                  &
                </span>
                {invitation.brideName}
              </h1>

              <div
                style={{
                  fontSize: 14,
                  color: "#f5d78c",
                  marginTop: 14,
                  marginBottom: 28,
                }}
              >
                {formatInviteDate(invitation.weddingDate)}
              </div>

              <button
                type="button"
                onClick={handleOpenEnvelope}
                style={{
                  padding: "14px 28px",
                  borderRadius: 999,
                  border: "1px solid #f7dc8e",
                  background:
                    "linear-gradient(135deg, #f3d27a 0%, #c8922d 50%, #f5dc93 100%)",
                  color: "#1b1205",
                  fontWeight: 800,
                  fontSize: 14,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  cursor: "pointer",
                  animation: "ssmPulseSeal 2.2s ease-in-out infinite",
                }}
              >
                Open Invitation
              </button>

              {invitation.musicUrl && (
                <div
                  style={{
                    marginTop: 16,
                    fontSize: 11,
                    color: "rgba(255,245,220,0.65)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                  }}
                >
                  <Music size={12} /> Best experienced with sound ON
                </div>
              )}
            </div>
          </div>
        ) : (
          /* ==============================================================
             FULL ROYAL MOBILE WEDDING INVITATION CARD
          ============================================================== */
          <div
            style={{
              borderRadius: 28,
              background: theme.cardBg,
              color: theme.textPrimary,
              border: `2px solid ${theme.borderColor}`,
              boxShadow: "0 28px 64px rgba(0,0,0,0.58)",
              overflow: "hidden",
              position: "relative",
            }}
          >
            {/* Inner Gold Frame */}
            <div
              style={{
                margin: 10,
                borderRadius: 20,
                border: `1px solid ${theme.borderColor}`,
                padding: "26px 18px 22px",
                display: "grid",
                gap: 22,
              }}
            >
              {/* 1. Header Mantra & Couple Hero */}
              <section style={{ textAlign: "center" }}>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 700,
                    color: theme.accent,
                    letterSpacing: "0.08em",
                    marginBottom: 6,
                  }}
                >
                  {invitation.headerMantra || "|| श्री गणेशाय नमः ||"}
                </div>

                <div
                  style={{
                    fontSize: 10,
                    letterSpacing: "0.28em",
                    textTransform: "uppercase",
                    color: theme.textMuted,
                    marginBottom: 14,
                  }}
                >
                  WEDDING INVITATION
                </div>

                {invitation.couplePhotoUrl && (
                  <div
                    style={{
                      width: 170,
                      height: 210,
                      margin: "0 auto 18px",
                      borderRadius: "90px 90px 18px 18px",
                      overflow: "hidden",
                      border: `3px solid ${theme.accentSoft}`,
                      boxShadow: "0 12px 28px rgba(0,0,0,0.25)",
                    }}
                  >
                    <img
                      src={invitation.couplePhotoUrl}
                      alt={`${invitation.groomName} & ${invitation.brideName}`}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        display: "block",
                      }}
                    />
                  </div>
                )}

                <h1
                  style={{
                    fontFamily: 'Georgia, "Times New Roman", serif',
                    fontSize: 32,
                    lineHeight: 1.18,
                    margin: 0,
                    color: theme.accent,
                    fontWeight: 700,
                  }}
                >
                  {invitation.groomName}
                </h1>
                {invitation.groomParents && (
                  <div style={{ fontSize: 12, color: theme.textMuted, marginTop: 4 }}>
                    {invitation.groomParents}
                  </div>
                )}

                <div
                  style={{
                    margin: "10px auto",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 10,
                    color: theme.accentSoft,
                  }}
                >
                  <span style={{ height: 1, width: 42, background: theme.borderColor }} />
                  <Heart size={16} fill={theme.accent} color={theme.accent} />
                  <span style={{ height: 1, width: 42, background: theme.borderColor }} />
                </div>

                <h2
                  style={{
                    fontFamily: 'Georgia, "Times New Roman", serif',
                    fontSize: 32,
                    lineHeight: 1.18,
                    margin: 0,
                    color: theme.accent,
                    fontWeight: 700,
                  }}
                >
                  {invitation.brideName}
                </h2>
                {invitation.brideParents && (
                  <div style={{ fontSize: 12, color: theme.textMuted, marginTop: 4 }}>
                    {invitation.brideParents}
                  </div>
                )}

                {invitation.inviteMessage && (
                  <p
                    style={{
                      fontSize: 13,
                      lineHeight: 1.65,
                      color: theme.textMuted,
                      margin: "16px 0 0",
                    }}
                  >
                    {invitation.inviteMessage}
                  </p>
                )}
              </section>

              {/* 2. Save The Date + Live Countdown */}
              <section
                style={{
                  borderRadius: 16,
                  background: theme.surfaceBg,
                  border: `1px solid ${theme.borderColor}`,
                  padding: "16px 14px",
                  textAlign: "center",
                  display: "grid",
                  gap: 10,
                }}
              >
                <div
                  style={{
                    fontSize: 10,
                    letterSpacing: "0.26em",
                    textTransform: "uppercase",
                    color: theme.accent,
                    fontWeight: 700,
                  }}
                >
                  SAVE THE DATE
                </div>

                <div
                  style={{
                    fontFamily: 'Georgia, "Times New Roman", serif',
                    fontSize: 22,
                    fontWeight: 700,
                  }}
                >
                  {formatInviteDate(invitation.weddingDate)}
                </div>

                {invitation.weddingTime && (
                  <div style={{ fontSize: 12, color: theme.textMuted }}>
                    {invitation.weddingTime}
                  </div>
                )}

                {!countdown.past && (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(4, 1fr)",
                      gap: 6,
                      marginTop: 4,
                    }}
                  >
                    {[
                      [countdown.days, "Days"],
                      [countdown.hours, "Hrs"],
                      [countdown.mins, "Min"],
                      [countdown.secs, "Sec"],
                    ].map(([val, lbl]) => (
                      <div
                        key={String(lbl)}
                        style={{
                          borderRadius: 10,
                          border: `1px solid ${theme.borderColor}`,
                          padding: "8px 4px",
                        }}
                      >
                        <div style={{ fontSize: 18, fontWeight: 800, color: theme.accent }}>
                          {String(val).padStart(2, "0")}
                        </div>
                        <div style={{ fontSize: 10, color: theme.textMuted }}>{lbl}</div>
                      </div>
                    ))}
                  </div>
                )}

                <a
                  href={buildGoogleCalendarUrl(invitation as InvitationRecord)}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    marginTop: 4,
                    padding: "9px 14px",
                    borderRadius: 999,
                    border: `1px solid ${theme.borderColor}`,
                    color: theme.accent,
                    fontSize: 12,
                    fontWeight: 700,
                    textDecoration: "none",
                  }}
                >
                  <Calendar size={14} /> Add to Google Calendar
                </a>
              </section>

              {/* 3. Wedding Events (Swipeable Horizontal Cards) */}
              {invitation.events && invitation.events.length > 0 && (
                <section style={{ display: "grid", gap: 10 }}>
                  <div style={{ textAlign: "center" }}>
                    <div
                      style={{
                        fontSize: 10,
                        letterSpacing: "0.26em",
                        textTransform: "uppercase",
                        color: theme.accent,
                        fontWeight: 700,
                      }}
                    >
                      WEDDING FUNCTIONS
                    </div>
                    <div style={{ fontSize: 11, color: theme.textMuted, marginTop: 2 }}>
                      Swipe to view all ceremonies →
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: 10,
                      overflowX: "auto",
                      paddingBottom: 6,
                      scrollSnapType: "x mandatory",
                    }}
                  >
                    {invitation.events.map((ev) => (
                      <div
                        key={ev.id}
                        style={{
                          minWidth: 230,
                          flexShrink: 0,
                          scrollSnapAlign: "start",
                          borderRadius: 16,
                          background: theme.surfaceBg,
                          border: `1px solid ${theme.borderColor}`,
                          padding: 14,
                          display: "grid",
                          gap: 6,
                        }}
                      >
                        <div
                          style={{
                            fontFamily: 'Georgia, "Times New Roman", serif',
                            fontSize: 17,
                            fontWeight: 700,
                            color: theme.accent,
                          }}
                        >
                          {ev.title}
                        </div>
                        <div style={{ fontSize: 12, fontWeight: 600 }}>
                          {formatInviteDate(ev.date)}
                        </div>
                        {ev.time && (
                          <div style={{ fontSize: 12, color: theme.textMuted }}>
                            {ev.time}
                          </div>
                        )}
                        {ev.venue && (
                          <div style={{ fontSize: 12, color: theme.textMuted }}>
                            Venue: {ev.venue}
                          </div>
                        )}
                        {ev.note && (
                          <div
                            style={{
                              fontSize: 11,
                              color: theme.textMuted,
                              fontStyle: "italic",
                            }}
                          >
                            {ev.note}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* 4. Venue & Google Maps */}
              <section
                style={{
                  borderRadius: 16,
                  background: theme.surfaceBg,
                  border: `1px solid ${theme.borderColor}`,
                  padding: "16px 14px",
                  textAlign: "center",
                  display: "grid",
                  gap: 8,
                }}
              >
                <MapPin size={20} color={theme.accent} style={{ margin: "0 auto" }} />
                <div
                  style={{
                    fontSize: 10,
                    letterSpacing: "0.24em",
                    textTransform: "uppercase",
                    color: theme.accent,
                    fontWeight: 700,
                  }}
                >
                  WEDDING VENUE
                </div>
                <div
                  style={{
                    fontFamily: 'Georgia, "Times New Roman", serif',
                    fontSize: 18,
                    fontWeight: 700,
                  }}
                >
                  {invitation.venueName}
                </div>
                {invitation.venueAddress && (
                  <div style={{ fontSize: 12, color: theme.textMuted }}>
                    {invitation.venueAddress}
                  </div>
                )}
                {invitation.mapsUrl && (
                  <a
                    href={invitation.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                      marginTop: 4,
                      padding: "10px 16px",
                      borderRadius: 999,
                      background: theme.accent,
                      color: "#fff",
                      fontSize: 12,
                      fontWeight: 700,
                      textDecoration: "none",
                    }}
                  >
                    <MapPin size={14} /> Open Google Maps
                  </a>
                )}
              </section>

              {/* 5. Live RSVP Section */}
              {invitation.rsvpEnabled && (
                <section
                  style={{
                    borderRadius: 16,
                    background: theme.surfaceBg,
                    border: `1px solid ${theme.borderColor}`,
                    padding: "16px 14px",
                    display: "grid",
                    gap: 10,
                  }}
                >
                  <div style={{ textAlign: "center" }}>
                    <div
                      style={{
                        fontSize: 10,
                        letterSpacing: "0.26em",
                        textTransform: "uppercase",
                        color: theme.accent,
                        fontWeight: 700,
                      }}
                    >
                      RSVP / CONFIRM ATTENDANCE
                    </div>
                    <div style={{ fontSize: 12, color: theme.textMuted, marginTop: 3 }}>
                      Kripya apni upasthiti confirm karein
                    </div>
                  </div>

                  {rsvpDone ? (
                    <div style={{ textAlign: "center", display: "grid", gap: 10 }}>
                      <div
                        style={{
                          padding: 12,
                          borderRadius: 12,
                          border: `1px solid ${theme.borderColor}`,
                          fontSize: 13,
                        }}
                      >
                        <strong style={{ color: theme.accent }}>
                          {"\u2713"} Thank you, {rsvpDone.name}!
                        </strong>
                        <div style={{ fontSize: 12, color: theme.textMuted, marginTop: 4 }}>
                          {rsvpDone.replaced
                            ? "Your RSVP entry has been updated."
                            : "Your RSVP has been recorded."}
                        </div>
                      </div>

                      {hostWaDigits && (
                        <a
                          href={rsvpWaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 6,
                            padding: "11px 16px",
                            borderRadius: 999,
                            background: "#16a34a",
                            color: "#fff",
                            fontSize: 13,
                            fontWeight: 700,
                            textDecoration: "none",
                          }}
                        >
                          <MessageCircle size={16} /> Send Confirmation on WhatsApp
                        </a>
                      )}
                    </div>
                  ) : (
                    <form
                      onSubmit={handleSubmitRsvp}
                      style={{ display: "grid", gap: 9 }}
                    >
                      <input
                        type="text"
                        required
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        placeholder="Your Full Name *"
                        style={{
                          width: "100%",
                          padding: "10px 12px",
                          borderRadius: 10,
                          border: `1px solid ${theme.borderColor}`,
                          background: "transparent",
                          color: theme.textPrimary,
                          fontSize: 13,
                          boxSizing: "border-box",
                        }}
                      />

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 90px",
                          gap: 8,
                        }}
                      >
                        <input
                          type="tel"
                          value={guestPhone}
                          onChange={(e) => setGuestPhone(e.target.value)}
                          placeholder="Mobile (Optional)"
                          style={{
                            width: "100%",
                            padding: "10px 12px",
                            borderRadius: 10,
                            border: `1px solid ${theme.borderColor}`,
                            background: "transparent",
                            color: theme.textPrimary,
                            fontSize: 13,
                            boxSizing: "border-box",
                          }}
                        />

                        <select
                          value={guestCount}
                          onChange={(e) => setGuestCount(Number(e.target.value))}
                          style={{
                            width: "100%",
                            padding: "10px 8px",
                            borderRadius: 10,
                            border: `1px solid ${theme.borderColor}`,
                            background: "rgba(0,0,0,0.12)",
                            color: theme.textPrimary,
                            fontSize: 12,
                          }}
                        >
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                            <option key={n} value={n} style={{ color: "#111" }}>
                              {n} Guest{n > 1 ? "s" : ""}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: 8,
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => setAttending("yes")}
                          style={{
                            padding: "8px 10px",
                            borderRadius: 10,
                            border: `1px solid ${theme.borderColor}`,
                            background:
                              attending === "yes" ? theme.accent : "transparent",
                            color:
                              attending === "yes" ? "#fff" : theme.textPrimary,
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          {"\u2713"} Attending
                        </button>
                        <button
                          type="button"
                          onClick={() => setAttending("no")}
                          style={{
                            padding: "8px 10px",
                            borderRadius: 10,
                            border: `1px solid ${theme.borderColor}`,
                            background:
                              attending === "no" ? theme.accent : "transparent",
                            color:
                              attending === "no" ? "#fff" : theme.textPrimary,
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          Unable to Attend
                        </button>
                      </div>

                      <select
                        value={side}
                        onChange={(e) =>
                          setSide(e.target.value as "groom" | "bride" | "both")
                        }
                        style={{
                          width: "100%",
                          padding: "9px 10px",
                          borderRadius: 10,
                          border: `1px solid ${theme.borderColor}`,
                          background: "rgba(0,0,0,0.10)",
                          color: theme.textPrimary,
                          fontSize: 12,
                        }}
                      >
                        <option value="both" style={{ color: "#111" }}>
                          Blessings for Both Families
                        </option>
                        <option value="groom" style={{ color: "#111" }}>
                          From {invitation.groomName}'s Side
                        </option>
                        <option value="bride" style={{ color: "#111" }}>
                          From {invitation.brideName}'s Side
                        </option>
                      </select>

                      <textarea
                        rows={2}
                        value={wishes}
                        onChange={(e) => setWishes(e.target.value)}
                        placeholder="Write your blessings / wishes (optional)..."
                        style={{
                          width: "100%",
                          padding: "9px 12px",
                          borderRadius: 10,
                          border: `1px solid ${theme.borderColor}`,
                          background: "transparent",
                          color: theme.textPrimary,
                          fontSize: 12,
                          boxSizing: "border-box",
                        }}
                      />

                      {rsvpError && (
                        <div style={{ fontSize: 12, color: "#dc2626" }}>
                          {rsvpError}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={rsvpBusy}
                        style={{
                          width: "100%",
                          padding: "11px 16px",
                          borderRadius: 999,
                          border: 0,
                          background: theme.accent,
                          color: "#fff",
                          fontSize: 13,
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 6,
                        }}
                      >
                        <Send size={14} />
                        {rsvpBusy ? "Submitting..." : "Confirm RSVP"}
                      </button>
                    </form>
                  )}
                </section>
              )}

              {/* 6. Host Family + Studio Branding Footer */}
              <footer
                style={{
                  textAlign: "center",
                  display: "grid",
                  gap: 8,
                  paddingTop: 6,
                }}
              >
                {invitation.hostFamily && (
                  <div style={{ fontSize: 13, fontWeight: 600 }}>
                    {invitation.hostFamily}
                  </div>
                )}

                {invitation.hasGuestPin && !isPreview && (
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        setHostModalOpen(true);
                        setHostError("");
                      }}
                      style={{
                        background: "none",
                        border: `1px solid ${theme.borderColor}`,
                        borderRadius: 999,
                        padding: "5px 12px",
                        fontSize: 11,
                        color: theme.textMuted,
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 5,
                      }}
                    >
                      <Lock size={11} /> Host Guest Count
                    </button>
                  </div>
                )}

                <div
                  style={{
                    marginTop: 8,
                    paddingTop: 10,
                    borderTop: `1px solid ${theme.borderColor}`,
                    fontSize: 11,
                    color: theme.textMuted,
                  }}
                >
                  Digital Invite Crafted by{" "}
                  <strong style={{ color: theme.accent }}>{studioName}</strong>
                  {studioPhone ? ` • ${studioPhone}` : ""}
                </div>
              </footer>
            </div>
          </div>
        )}
      </div>

      {/* Host PIN Guest List Modal */}
      {hostModalOpen && (
        <div
          onClick={() => setHostModalOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 80,
            background: "rgba(0,0,0,0.82)",
            display: "grid",
            placeItems: "center",
            padding: 16,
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
                <Users size={16} color="#eab308" /> Live Wedding RSVP Guest List
              </strong>
              <button
                type="button"
                onClick={() => setHostModalOpen(false)}
                style={{ background: "none", border: 0, color: "#aaa", cursor: "pointer" }}
              >
                <X size={18} />
              </button>
            </div>

            {!hostSummary ? (
              <form onSubmit={handleUnlockHostList} style={{ display: "grid", gap: 10 }}>
                <p style={{ margin: 0, fontSize: 12, color: "#bbb" }}>
                  Enter your Host PIN to check total confirmed guests & wishes.
                </p>
                <input
                  type="password"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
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
                {hostError && <div style={{ fontSize: 12, color: "#f87171" }}>{hostError}</div>}
                <button
                  type="submit"
                  disabled={hostLoading}
                  style={{
                    padding: "10px 16px",
                    borderRadius: 10,
                    border: 0,
                    background: "#eab308",
                    color: "#000",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {hostLoading ? "Checking..." : "Unlock Guest List"}
                </button>
              </form>
            ) : (
              <div style={{ display: "grid", gap: 12 }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
                  <div style={{ background: "rgba(255,255,255,0.06)", padding: 10, borderRadius: 10, textAlign: "center" }}>
                    <div style={{ fontSize: 20, fontWeight: 800, color: "#4ade80" }}>
                      {hostSummary.totalGuests}
                    </div>
                    <div style={{ fontSize: 10, color: "#aaa" }}>Total Guests</div>
                  </div>
                  <div style={{ background: "rgba(255,255,255,0.06)", padding: 10, borderRadius: 10, textAlign: "center" }}>
                    <div style={{ fontSize: 20, fontWeight: 800, color: "#eab308" }}>
                      {hostSummary.attendingFamilies}
                    </div>
                    <div style={{ fontSize: 10, color: "#aaa" }}>Attending</div>
                  </div>
                  <div style={{ background: "rgba(255,255,255,0.06)", padding: 10, borderRadius: 10, textAlign: "center" }}>
                    <div style={{ fontSize: 20, fontWeight: 800, color: "#f87171" }}>
                      {hostSummary.declinedFamilies}
                    </div>
                    <div style={{ fontSize: 10, color: "#aaa" }}>Declined</div>
                  </div>
                </div>

                {hostSummary.entries.length === 0 ? (
                  <div style={{ fontSize: 12, color: "#aaa", textAlign: "center", padding: 14 }}>
                    Abhi koi RSVP submit nahi hua hai.
                  </div>
                ) : (
                  <div style={{ display: "grid", gap: 8 }}>
                    {hostSummary.entries.map((e) => (
                      <div
                        key={e.id}
                        style={{
                          padding: 10,
                          borderRadius: 10,
                          background: "rgba(255,255,255,0.05)",
                          border: "1px solid rgba(255,255,255,0.08)",
                          fontSize: 12,
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                          <strong>{e.name}</strong>
                          <span
                            style={{
                              color: e.attending === "yes" ? "#4ade80" : "#f87171",
                              fontWeight: 700,
                            }}
                          >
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
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
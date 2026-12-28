"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Calendar,
  ChevronDown,
  Heart,
  Lock,
  MapPin,
  Menu,
  MessageCircle,
  Music,
  RotateCcw,
  Send,
  Users,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  INVITATION_THEMES,
  buildMonthCalendarGrid,
  extractCityLabel,
  formatInviteDate,
  getWeekdayName,
  type InvitationRecord,
  type InvitationRsvpEntry,
} from "@/lib/invitation-types";

const SHUBH_VIVAH = "\u0936\u0941\u092D \u0935\u093F\u0935\u093E\u0939";
const DEFAULT_MANTRA =
  "|| \u0936\u094D\u0930\u0940 \u0917\u0923\u0947\u0936\u093E\u092F \u0928\u092E\u0903 ||";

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

function GaneshaEmblem({
  size = 46,
  color = "#d4a44e",
  detailed = false,
}: {
  size?: number;
  color?: string;
  detailed?: boolean;
}) {
  if (!detailed) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        style={{ display: "block", margin: "0 auto" }}
      >
        <circle cx="32" cy="32" r="29" stroke={color} strokeWidth="1.2" strokeOpacity="0.45" />
        <path
          d="M32 12C27 12 24 16 25 20C21 20 17 24 18 29C19 33 23 34 25 32C25 37 28 41 33 41C37 41 39 39 39 36C39 34 37 33 35 34C34 36 31 36 31 33C31 29 36 28 38 25C41 28 45 27 46 23C47 18 42 15 38 17C38 14 35 12 32 12Z"
          fill={color}
          fillOpacity="0.92"
        />
        <path
          d="M22 47C26 44 38 44 42 47C39 51 25 51 22 47Z"
          fill={color}
          fillOpacity="0.85"
        />
        <circle cx="32" cy="18" r="1.8" fill="#fff7e0" />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 180 180"
      fill="none"
      style={{ display: "block", margin: "0 auto" }}
    >
      <defs>
        <radialGradient id="ganeshAura" cx="50%" cy="46%" r="50%">
          <stop offset="0%" stopColor="#fde68a" stopOpacity="0.85" />
          <stop offset="55%" stopColor={color} stopOpacity="0.32" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ganeshGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fff3c4" />
          <stop offset="48%" stopColor={color} />
          <stop offset="100%" stopColor="#a16207" />
        </linearGradient>
      </defs>
      <circle cx="90" cy="86" r="78" fill="url(#ganeshAura)" />
      <circle
        cx="90"
        cy="86"
        r="58"
        stroke="url(#ganeshGold)"
        strokeWidth="1.5"
        strokeDasharray="4 4"
        opacity="0.85"
      />
      {/* Crown */}
      <path d="M77 45L90 25L103 45H77Z" fill="url(#ganeshGold)" />
      <circle cx="90" cy="23" r="4" fill="#fde68a" />
      {/* Ears */}
      <ellipse cx="63" cy="66" rx="14" ry="18" fill="#f5c6aa" stroke={color} strokeWidth="1.5" />
      <ellipse cx="117" cy="66" rx="14" ry="18" fill="#f5c6aa" stroke={color} strokeWidth="1.5" />
      {/* Head & Trunk */}
      <circle cx="90" cy="66" r="20" fill="#fbd3b6" stroke={color} strokeWidth="1.5" />
      <path
        d="M86 68C86 81 92 92 103 91C108 90 110 86 107 83C104 81 100 84 98 81C95 77 95 70 94 67"
        fill="#f7c19e"
        stroke={color}
        strokeWidth="1.4"
      />
      {/* Tilak */}
      <path d="M87 55H93M88 58H92M90 52V60" stroke="#dc2626" strokeWidth="1.5" strokeLinecap="round" />
      {/* Eyes */}
      <circle cx="82" cy="64" r="2" fill="#3b160a" />
      <circle cx="98" cy="64" r="2" fill="#3b160a" />
      {/* Royal Torso & Dhoti */}
      <path
        d="M66 90C66 82 114 82 114 90L121 124C111 132 69 132 59 124L66 90Z"
        fill="url(#ganeshGold)"
        stroke="#92400e"
        strokeWidth="1.4"
      />
      <path
        d="M68 92C76 104 104 104 112 92"
        stroke="#dc2626"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Lotus Seat */}
      <path
        d="M42 138C58 124 74 128 90 124C106 128 122 124 138 138C122 151 58 151 42 138Z"
        fill="#f472b6"
        stroke="#be185d"
        strokeWidth="1.3"
      />
      <path
        d="M55 139C68 131 112 131 125 139C110 147 70 147 55 139Z"
        fill="#fbcfe8"
      />
    </svg>
  );
}

function OrnatePeacockCorner({
  gold,
  flip = false,
}: {
  gold: string;
  flip?: boolean;
}) {
  return (
    <svg
      width="86"
      height="136"
      viewBox="0 0 86 136"
      fill="none"
      style={{
        transform: flip ? "scaleX(-1)" : undefined,
        pointerEvents: "none",
        opacity: 0.9,
      }}
    >
      <path
        d="M6 130C6 92 26 70 50 58C35 56 20 64 12 80C12 52 24 24 44 12C35 28 34 42 40 50C50 42 60 39 68 42C58 50 54 62 56 76C42 82 32 102 30 128"
        stroke={gold}
        strokeWidth="1.8"
        fill={gold}
        fillOpacity="0.16"
      />
      {/* Peacock silhouette crest */}
      <circle cx="48" cy="36" r="6" fill={gold} fillOpacity="0.72" />
      <path d="M53 35L60 33L54 38Z" fill={gold} />
      <circle cx="49" cy="35" r="1.3" fill="#fff" />
      {/* Tail feathers */}
      <ellipse cx="22" cy="92" rx="6" ry="11" stroke={gold} strokeWidth="1.3" fill={gold} fillOpacity="0.22" />
      <ellipse cx="36" cy="108" rx="6" ry="11" stroke={gold} strokeWidth="1.3" fill={gold} fillOpacity="0.22" />
      <ellipse cx="16" cy="116" rx="5" ry="9" stroke={gold} strokeWidth="1.3" fill={gold} fillOpacity="0.22" />
      <circle cx="22" cy="92" r="2.2" fill="#fff3c4" />
      <circle cx="36" cy="108" r="2.2" fill="#fff3c4" />
    </svg>
  );
}

function SatinBowSvg({
  color,
  dark,
  gold,
  withTassel = false,
  size = 128,
}: {
  color: string;
  dark: string;
  gold: string;
  withTassel?: boolean;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={withTassel ? size * 1.15 : size * 0.78}
      viewBox={withTassel ? "0 0 140 160" : "0 0 140 110"}
      fill="none"
      style={{
        display: "block",
        filter: "drop-shadow(0 10px 18px rgba(0,0,0,0.38))",
      }}
    >
      <defs>
        <linearGradient id="satinBowG" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.35" />
          <stop offset="35%" stopColor={color} />
          <stop offset="100%" stopColor={dark} />
        </linearGradient>
      </defs>
      {/* Hanging ribbons */}
      <path d="M64 56L40 104L55 98L68 62Z" fill={dark} />
      <path d="M76 56L100 104L85 98L72 62Z" fill={dark} />
      {/* Left & Right satin loops */}
      <path
        d="M70 48C48 18 12 20 14 48C16 74 52 72 70 54Z"
        fill="url(#satinBowG)"
        stroke={gold}
        strokeWidth="1.2"
      />
      <path
        d="M70 48C92 18 128 20 126 48C124 74 88 72 70 54Z"
        fill="url(#satinBowG)"
        stroke={gold}
        strokeWidth="1.2"
      />
      {/* Center satin knot */}
      <rect
        x="59"
        y="38"
        width="22"
        height="24"
        rx="8"
        fill={color}
        stroke={gold}
        strokeWidth="1.5"
      />
      {withTassel && (
        <g>
          {/* Golden latkan cap + pearl strands */}
          <path d="M62 68H78L84 86H56L62 68Z" fill={gold} stroke="#78350f" strokeWidth="1" />
          <circle cx="70" cy="66" r="4" fill="#fff7dc" stroke={gold} strokeWidth="1.2" />
          {[58, 63, 68, 72, 77, 82].map((x, idx) => (
            <g key={x}>
              <line
                x1={x}
                y1="86"
                x2={x}
                y2={116 + (idx % 2 === 0 ? 12 : 18)}
                stroke="#fff7e6"
                strokeWidth="2"
                strokeDasharray="2 3"
              />
              <circle
                cx={x}
                cy={120 + (idx % 2 === 0 ? 12 : 18)}
                r="2.6"
                fill={idx % 2 === 0 ? "#dc2626" : gold}
              />
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}

function FloralHoopOrnament({
  gold,
  accent,
  petal,
}: {
  gold: string;
  accent: string;
  petal: string;
}) {
  return (
    <svg
      viewBox="0 0 320 320"
      fill="none"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
      }}
    >
      {/* Top brass embroidery hoop screw */}
      <rect x="148" y="4" width="24" height="10" rx="3" fill={gold} />
      <rect x="134" y="10" width="52" height="5" rx="2.5" fill={gold} />
      {/* Double golden hoop ring */}
      <circle cx="160" cy="166" r="144" stroke={gold} strokeWidth="5.5" />
      <circle cx="160" cy="166" r="137" stroke={gold} strokeWidth="1.6" strokeOpacity="0.6" />

      {/* Top-Left floral cluster */}
      <g transform="translate(36 62)">
        <ellipse cx="14" cy="24" rx="18" ry="8" transform="rotate(-35 14 24)" fill="#84a98c" fillOpacity="0.85" />
        <ellipse cx="36" cy="6" rx="16" ry="7" transform="rotate(-10 36 6)" fill="#6b9080" fillOpacity="0.8" />
        <circle cx="24" cy="20" r="16" fill={petal} stroke={accent} strokeWidth="1.2" />
        <circle cx="24" cy="20" r="9" fill={accent} fillOpacity="0.45" />
        <circle cx="6" cy="40" r="11" fill="#fde2e8" stroke={accent} strokeWidth="1" />
        <circle cx="44" cy="4" r="9" fill="#fde68a" stroke={gold} strokeWidth="1" />
      </g>

      {/* Bottom-Right floral cluster */}
      <g transform="translate(218 220)">
        <ellipse cx="34" cy="28" rx="18" ry="8" transform="rotate(-35 34 28)" fill="#84a98c" fillOpacity="0.85" />
        <ellipse cx="10" cy="44" rx="16" ry="7" transform="rotate(15 10 44)" fill="#6b9080" fillOpacity="0.8" />
        <circle cx="30" cy="26" r="17" fill={petal} stroke={accent} strokeWidth="1.2" />
        <circle cx="30" cy="26" r="9" fill={accent} fillOpacity="0.45" />
        <circle cx="10" cy="44" r="11" fill="#fde2e8" stroke={accent} strokeWidth="1" />
        <circle cx="48" cy="6" r="9" fill="#fde68a" stroke={gold} strokeWidth="1" />
      </g>
    </svg>
  );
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
    INVITATION_THEMES[invitation.theme] || INVITATION_THEMES["lavender-peacock"];

  // Choreographed Intro Stages: closed -> untying -> parting -> ganesh -> opened
  const [introStage, setIntroStage] = useState<
    "closed" | "untying" | "parting" | "ganesh" | "opened"
  >("closed");
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [petalsActive, setPetalsActive] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timersRef = useRef<number[]>([]);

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

  const calendar = useMemo(
    () => buildMonthCalendarGrid(invitation.weddingDate),
    [invitation.weddingDate]
  );
  const weekday = useMemo(
    () => getWeekdayName(invitation.weddingDate),
    [invitation.weddingDate]
  );
  const cityLabel = useMemo(
    () => extractCityLabel(invitation.venueAddress, invitation.venueName),
    [invitation.venueAddress, invitation.venueName]
  );

  // Clean up intro timers on unmount
  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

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
      setCountdown({
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff % 86400000) / 3600000),
        mins: Math.floor((diff % 3600000) / 60000),
        secs: Math.floor((diff % 60000) / 1000),
        past: false,
      });
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [invitation.weddingDate]);

  const petals = useMemo(
    () =>
      Array.from({ length: 24 }).map((_, i) => ({
        id: i,
        left: `${(i * 4.3) % 95}%`,
        delay: `${(i % 8) * 0.32}s`,
        duration: `${4.2 + (i % 5) * 0.65}s`,
        size: 9 + (i % 4) * 3.5,
        color: theme.petalColors[i % theme.petalColors.length],
      })),
    [theme.petalColors]
  );

  function clearIntroTimers() {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }

  function handleUntieCurtain() {
    if (introStage !== "closed") return;
    clearIntroTimers();

    if (audioRef.current && invitation.musicUrl) {
      audioRef.current
        .play()
        .then(() => setMusicOn(true))
        .catch(() => {});
    }

    setIntroStage("untying");
    timersRef.current.push(
      window.setTimeout(() => {
        setIntroStage("parting");
        setPetalsActive(true);
      }, 750),
      window.setTimeout(() => {
        setIntroStage("ganesh");
      }, 1750),
      window.setTimeout(() => {
        setIntroStage("opened");
      }, 3900),
      window.setTimeout(() => {
        setPetalsActive(false);
      }, 9500)
    );
  }

  function handleReplayIntro() {
    clearIntroTimers();
    setDoorsOpen(false);
    setMenuOpen(false);
    setPetalsActive(false);
    setIntroStage("closed");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function handleSkipIntro() {
    clearIntroTimers();
    setIntroStage("opened");
    setPetalsActive(true);
    timersRef.current.push(window.setTimeout(() => setPetalsActive(false), 5000));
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

  function jumpToSection(id: string) {
    setMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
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
          : `Namaste! Main *${rsvpDone.name}*, *${invitation.groomName} & ${invitation.brideName}* ko shaadi ki dher saari shubhkamnayein!`
      )}`
    : "";

  const isCurtainOpen =
    introStage === "parting" || introStage === "ganesh" || introStage === "opened";

  return (
    <div
      style={{
        minHeight: "100vh",
        background: theme.outerBg,
        display: "flex",
        justifyContent: "center",
        padding: "0 0 40px",
        position: "relative",
        overflowX: "hidden",
        fontFamily: '"Cormorant Garamond", Georgia, serif',
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Great+Vibes&display=swap');

        @keyframes ssmPetalDrift {
          0% { transform: translateY(-10vh) rotate(0deg) translateX(0); opacity: 0.95; }
          50% { transform: translateY(48vh) rotate(175deg) translateX(22px); opacity: 0.85; }
          100% { transform: translateY(108vh) rotate(350deg) translateX(-16px); opacity: 0; }
        }
        @keyframes ssmBounceSoft {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(6px); }
        }
        @keyframes ssmBowPulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.06); }
        }
        @keyframes ssmDrawHeart {
          0% { stroke-dashoffset: 140; opacity: 0.2; }
          40% { opacity: 1; }
          100% { stroke-dashoffset: 0; opacity: 1; }
        }
        @keyframes ssmFadeRise {
          0% { opacity: 0; transform: translateY(18px) scale(0.96); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>

      {invitation.musicUrl && (
        <audio ref={audioRef} src={invitation.musicUrl} loop preload="none" />
      )}

      {/* Falling Rose Petals Overlay */}
      {petalsActive && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            pointerEvents: "none",
            zIndex: 75,
            overflow: "hidden",
          }}
        >
          {petals.map((p) => (
            <span
              key={p.id}
              style={{
                position: "absolute",
                top: -24,
                left: p.left,
                width: p.size,
                height: p.size * 1.4,
                borderRadius: "65% 35% 65% 35%",
                background: p.color,
                boxShadow: "0 2px 6px rgba(0,0,0,0.18)",
                animation: `ssmPetalDrift ${p.duration} linear ${p.delay} infinite`,
              }}
            />
          ))}
        </div>
      )}

      {/* Centered Mobile-First Royal Frame (Max 430px) */}
      <div
        style={{
          width: "100%",
          maxWidth: 430,
          minHeight: "100vh",
          position: "relative",
          background: theme.cardBg,
          color: theme.textPrimary,
          boxShadow: "0 0 70px rgba(0,0,0,0.68)",
          overflow: "hidden",
        }}
      >
        {/* ====================================================================
            STAGE 1 & 2: INTERACTIVE SILK CORSET CURTAIN + GANESH BLESSING INTRO
        ==================================================================== */}
        {introStage !== "opened" && (
          <div
            style={{
              position: "fixed",
              top: 0,
              bottom: 0,
              left: "50%",
              transform: "translateX(-50%)",
              width: "100%",
              maxWidth: 430,
              zIndex: 70,
              overflow: "hidden",
              background: theme.cardBg,
            }}
          >
            {/* Underneath Layer: Lord Ganesha Blessing Reveal */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: theme.cardBg,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: 28,
                textAlign: "center",
              }}
            >
              <div
                style={{
                  opacity: isCurtainOpen ? 1 : 0,
                  transform: isCurtainOpen ? "scale(1)" : "scale(0.86)",
                  transition: "all 0.9s ease",
                }}
              >
                <GaneshaEmblem size={172} color={theme.gold} detailed />
                <div
                  style={{
                    marginTop: 14,
                    fontSize: 18,
                    fontWeight: 700,
                    color: theme.accent,
                    letterSpacing: "0.08em",
                  }}
                >
                  {invitation.headerMantra || DEFAULT_MANTRA}
                </div>
                <div
                  style={{
                    marginTop: 8,
                    fontSize: 12,
                    color: theme.textMuted,
                    letterSpacing: "0.18em",
                    textTransform: "uppercase",
                  }}
                >
                  {invitation.groomName} & {invitation.brideName}
                </div>
              </div>

              {introStage === "ganesh" && (
                <button
                  type="button"
                  onClick={handleSkipIntro}
                  style={{
                    position: "absolute",
                    bottom: 26,
                    padding: "7px 18px",
                    borderRadius: 999,
                    border: `1px solid ${theme.borderColor}`,
                    background: "rgba(0,0,0,0.12)",
                    color: theme.textPrimary,
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  Continue →
                </button>
              )}
            </div>

            {/* Left Silk Curtain Panel */}
            <div
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                left: 0,
                width: "50.5%",
                background: theme.curtainBg,
                boxShadow: `inset -14px 0 28px ${theme.curtainShadow}, 6px 0 24px rgba(0,0,0,0.32)`,
                transform: isCurtainOpen ? "translateX(-105%)" : "translateX(0)",
                transition: "transform 1.15s cubic-bezier(0.65, 0, 0.25, 1)",
                overflow: "hidden",
              }}
            >
              {/* Soft silk vertical pleat sheen */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background:
                    "repeating-linear-gradient(90deg, rgba(255,255,255,0.08) 0px, rgba(255,255,255,0.02) 18px, rgba(0,0,0,0.06) 36px)",
                }}
              />
              {/* Left peacock embroidery */}
              <div style={{ position: "absolute", bottom: 30, left: 0 }}>
                <OrnatePeacockCorner gold={theme.gold} />
              </div>
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  height: 6,
                  background: theme.gold,
                  opacity: 0.7,
                }}
              />
            </div>

            {/* Right Silk Curtain Panel */}
            <div
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                right: 0,
                width: "50.5%",
                background: theme.curtainBg,
                boxShadow: `inset 14px 0 28px ${theme.curtainShadow}, -6px 0 24px rgba(0,0,0,0.32)`,
                transform: isCurtainOpen ? "translateX(105%)" : "translateX(0)",
                transition: "transform 1.15s cubic-bezier(0.65, 0, 0.25, 1)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background:
                    "repeating-linear-gradient(90deg, rgba(0,0,0,0.05) 0px, rgba(255,255,255,0.08) 18px, rgba(255,255,255,0.02) 36px)",
                }}
              />
              <div style={{ position: "absolute", bottom: 30, right: 0 }}>
                <OrnatePeacockCorner gold={theme.gold} flip />
              </div>
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  height: 6,
                  background: theme.gold,
                  opacity: 0.7,
                }}
              />
            </div>

            {/* Curtain Top Title + Interactive Corset Ribbon Lacing & Bow */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "46px 24px 36px",
                textAlign: "center",
                pointerEvents: introStage === "closed" ? "auto" : "none",
                opacity: isCurtainOpen ? 0 : 1,
                transition: "opacity 0.55s ease",
              }}
            >
              {/* Top Heading on Closed Silk Curtain */}
              <div style={{ width: "100%" }}>
                <GaneshaEmblem size={40} color={theme.isDark ? theme.gold : theme.accent} />
                <div
                  style={{
                    marginTop: 8,
                    fontSize: 13,
                    letterSpacing: "0.14em",
                    color: theme.isDark ? "#fde68a" : theme.accent,
                    fontWeight: 600,
                  }}
                >
                  — {SHUBH_VIVAH} —
                </div>
                <h1
                  style={{
                    fontFamily: '"Cormorant Garamond", Georgia, serif',
                    fontStyle: "italic",
                    fontSize: 44,
                    lineHeight: 1.12,
                    margin: "10px 0 8px",
                    color: theme.isDark ? "#fff7e6" : theme.accent,
                    textShadow: "0 2px 14px rgba(0,0,0,0.16)",
                  }}
                >
                  {invitation.groomName}{" "}
                  <span
                    style={{
                      fontFamily: '"Great Vibes", cursive',
                      fontSize: 38,
                      color: theme.gold,
                    }}
                  >
                    &
                  </span>{" "}
                  {invitation.brideName}
                </h1>
                <div
                  style={{
                    fontSize: 13,
                    letterSpacing: "0.12em",
                    color: theme.isDark ? "#f3e5c7" : theme.textMuted,
                    fontWeight: 600,
                  }}
                >
                  {formatInviteDate(invitation.weddingDate)} • {cityLabel}
                </div>
              </div>

              {/* Center Crisscross Satin Corset Lace + Gold Eyelets + Tap-to-Untie Bow */}
              <button
                type="button"
                onClick={handleUntieCurtain}
                aria-label="Tap ribbon bow to untie and open invitation"
                style={{
                  background: "none",
                  border: 0,
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  padding: 8,
                  marginTop: -6,
                }}
              >
                {/* Corset Lacing SVG */}
                <svg
                  width="126"
                  height="156"
                  viewBox="0 0 126 156"
                  fill="none"
                  style={{ display: "block" }}
                >
                  {/* Gold Grommet Eyelets */}
                  {[22, 66, 110].map((y) => (
                    <g key={y}>
                      <circle cx="28" cy={y} r="6.5" fill="#1e130c" stroke={theme.gold} strokeWidth="2.8" />
                      <circle cx="98" cy={y} r="6.5" fill="#1e130c" stroke={theme.gold} strokeWidth="2.8" />
                    </g>
                  ))}
                  {/* Crisscross Satin Ribbon Strands (fade/untie when clicked) */}
                  <g
                    style={{
                      opacity: introStage === "untying" ? 0 : 1,
                      transform: introStage === "untying" ? "scaleY(0.45)" : "scaleY(1)",
                      transformOrigin: "center bottom",
                      transition: "all 0.65s ease",
                    }}
                  >
                    <path
                      d="M28 22 L98 66 M98 22 L28 66 M28 66 L98 110 M98 66 L28 110 M28 110 L63 148 M98 110 L63 148"
                      stroke={theme.ribbonColor}
                      strokeWidth="9"
                      strokeLinecap="round"
                    />
                    <path
                      d="M28 22 L98 66 M98 22 L28 66 M28 66 L98 110 M98 66 L28 110 M28 110 L63 148 M98 110 L63 148"
                      stroke="#ffffff"
                      strokeOpacity="0.28"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                  </g>
                </svg>

                {/* Satin Bow + Golden Latkan Tassel */}
                <div
                  style={{
                    marginTop: -22,
                    transform:
                      introStage === "untying"
                        ? "translateY(85px) scale(0.75)"
                        : "translateY(0) scale(1)",
                    opacity: introStage === "untying" ? 0 : 1,
                    transition: "all 0.72s cubic-bezier(0.55, 0, 0.85, 0.4)",
                    animation:
                      introStage === "closed"
                        ? "ssmBowPulse 2.2s ease-in-out infinite"
                        : "none",
                  }}
                >
                  <SatinBowSvg
                    color={theme.ribbonColor}
                    dark={theme.ribbonDark}
                    gold={theme.gold}
                    withTassel
                    size={134}
                  />
                </div>

                <span
                  style={{
                    marginTop: 6,
                    padding: "6px 16px",
                    borderRadius: 999,
                    background: "rgba(0,0,0,0.32)",
                    border: `1px solid ${theme.gold}`,
                    color: "#fff8e7",
                    fontSize: 11,
                    letterSpacing: "0.18em",
                    textTransform: "uppercase",
                    fontWeight: 700,
                    backdropFilter: "blur(6px)",
                  }}
                >
                  Tap Bow to Open
                </span>
              </button>

              {/* Bottom Skip / Sound hint */}
              <div
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  fontSize: 11,
                  color: theme.isDark ? "rgba(255,245,220,0.75)" : theme.textMuted,
                }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <Music size={12} /> {invitation.musicUrl ? "Sound Ready" : "Royal E-Invite"}
                </span>
                <button
                  type="button"
                  onClick={handleSkipIntro}
                  style={{
                    background: "none",
                    border: 0,
                    color: "inherit",
                    textDecoration: "underline",
                    fontSize: 11,
                    cursor: "pointer",
                  }}
                >
                  Skip Intro
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================
            MAIN SCROLLABLE ROYAL INVITATION (AFTER CURTAIN OPENS)
        ==================================================================== */}
        <div>
          {/* ==================================================================
              SECTION 1: ROYAL PALACE HERO REVEAL
          ================================================================== */}
          <section
            id="sec-hero"
            style={{
              minHeight: "94vh",
              position: "relative",
              background: theme.heroSky,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "36px 20px 26px",
              textAlign: "center",
              overflow: "hidden",
              animation: introStage === "opened" ? "ssmFadeRise 0.8s ease" : "none",
            }}
          >
            {/* Top Floral Garland Fringe */}
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: 36,
                background: `radial-gradient(circle at 20px 0, ${theme.petalColors[0]} 0 18px, transparent 19px), radial-gradient(circle at 60px 0, ${theme.petalColors[1]} 0 16px, transparent 17px), radial-gradient(circle at 105px 0, ${theme.gold} 0 14px, transparent 15px)`,
                backgroundSize: "120px 36px",
                opacity: 0.55,
                pointerEvents: "none",
              }}
            />

            {/* Hero Header */}
            <div style={{ position: "relative", zIndex: 2, marginTop: 12 }}>
              <GaneshaEmblem size={42} color={theme.isDark ? theme.gold : theme.accent} />
              <div
                style={{
                  marginTop: 8,
                  fontSize: 13,
                  color: theme.isDark ? "#fde68a" : theme.accent,
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                }}
              >
                {invitation.headerMantra || DEFAULT_MANTRA}
              </div>

              <h1
                style={{
                  fontFamily: '"Cormorant Garamond", Georgia, serif',
                  fontStyle: "italic",
                  fontSize: 48,
                  lineHeight: 1.08,
                  margin: "12px 0 8px",
                  color: theme.isDark ? "#fff8ea" : theme.accent,
                  fontWeight: 700,
                }}
              >
                {invitation.groomName}{" "}
                <span
                  style={{
                    fontFamily: '"Great Vibes", cursive',
                    fontSize: 42,
                    color: theme.gold,
                  }}
                >
                  &
                </span>{" "}
                {invitation.brideName}
              </h1>

              <div
                style={{
                  fontSize: 13,
                  letterSpacing: "0.14em",
                  color: theme.isDark ? "#f1e3c4" : theme.textMuted,
                  fontWeight: 600,
                }}
              >
                {formatInviteDate(invitation.weddingDate)} • {cityLabel}
              </div>
            </div>

            {/* Royal Palace Arch Portrait / Couple Frame */}
            <div
              style={{
                position: "relative",
                zIndex: 2,
                width: "100%",
                maxWidth: 310,
                margin: "18px auto 14px",
              }}
            >
              <div
                style={{
                  width: "100%",
                  aspectRatio: "4 / 5",
                  borderRadius: "160px 160px 20px 20px",
                  border: `3px solid ${theme.gold}`,
                  padding: 6,
                  background: "rgba(255,255,255,0.16)",
                  boxShadow: "0 20px 44px rgba(0,0,0,0.28)",
                }}
              >
                <div
                  style={{
                    width: "100%",
                    height: "100%",
                    borderRadius: "152px 152px 14px 14px",
                    overflow: "hidden",
                    position: "relative",
                    background:
                      "linear-gradient(180deg, #f7d9c4 0%, #e8b4bc 48%, #5e4b7c 100%)",
                  }}
                >
                  {invitation.couplePhotoUrl ? (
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
                  ) : (
                    /* Default Royal Palace Sunset Couple Illustration */
                    <svg
                      viewBox="0 0 300 375"
                      fill="none"
                      style={{ width: "100%", height: "100%", display: "block" }}
                    >
                      <defs>
                        <linearGradient id="palaceSunset" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#fde68a" />
                          <stop offset="45%" stopColor="#f5a8b8" />
                          <stop offset="100%" stopColor="#4c3563" />
                        </linearGradient>
                      </defs>
                      <rect width="300" height="375" fill="url(#palaceSunset)" />
                      <circle cx="150" cy="145" r="46" fill="#fff7d6" fillOpacity="0.72" />
                      {/* Distant Palace Domes */}
                      <path
                        d="M0 245H300V375H0V245Z"
                        fill="#3b224f"
                        fillOpacity="0.65"
                      />
                      <path
                        d="M30 245L45 205L60 245M115 245C115 210 185 210 185 245M240 245L255 205L270 245"
                        fill="#4f2d66"
                        fillOpacity="0.78"
                      />
                      {/* Bride Silhouette */}
                      <path
                        d="M112 222C118 212 132 212 136 225L150 365H72L102 252C104 238 107 228 112 222Z"
                        fill={theme.ribbonColor}
                        stroke={theme.gold}
                        strokeWidth="1.5"
                      />
                      <circle cx="122" cy="204" r="13" fill="#4a1f36" />
                      {/* Groom Silhouette */}
                      <path
                        d="M164 220C170 212 188 212 194 224L204 365H154L160 240Z"
                        fill="#f5e6d3"
                        stroke={theme.gold}
                        strokeWidth="1.5"
                      />
                      <circle cx="177" cy="200" r="13" fill="#4a1f36" />
                      <path d="M163 196C167 182 190 182 192 196Z" fill={theme.ribbonColor} />
                      {/* Holding hands */}
                      <path
                        d="M135 268L161 268"
                        stroke={theme.gold}
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    </svg>
                  )}
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      background:
                        "linear-gradient(to top, rgba(0,0,0,0.34) 0%, transparent 45%)",
                      pointerEvents: "none",
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Bouncing Scroll Pill */}
            <button
              type="button"
              onClick={() => jumpToSection("sec-invitation")}
              style={{
                position: "relative",
                zIndex: 2,
                padding: "7px 18px",
                borderRadius: 999,
                border: `1px solid ${theme.gold}`,
                background: "rgba(255,255,255,0.88)",
                color: "#3b1723",
                fontSize: 12,
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                cursor: "pointer",
                boxShadow: "0 8px 20px rgba(0,0,0,0.22)",
                animation: "ssmBounceSoft 1.8s ease-in-out infinite",
              }}
            >
              Scroll <ChevronDown size={14} />
            </button>
          </section>

          {/* ==================================================================
              SECTION 2: "OUR INVITATION" RIBBON-TIED DOUBLE-DOOR CARD REVEAL
          ================================================================== */}
          <section
            id="sec-invitation"
            style={{
              padding: "46px 18px",
              position: "relative",
              textAlign: "center",
              borderTop: `1px solid ${theme.borderColor}`,
            }}
          >
            <h2
              style={{
                fontFamily: '"Great Vibes", cursive',
                fontSize: 42,
                margin: "0 0 18px",
                color: theme.accent,
                fontWeight: 400,
              }}
            >
              Our invitation
            </h2>

            {/* Double-Door Frame Container */}
            <div
              onClick={() => {
                if (!doorsOpen) setDoorsOpen(true);
              }}
              style={{
                position: "relative",
                borderRadius: 20,
                border: `2px solid ${theme.gold}`,
                overflow: "hidden",
                minHeight: 420,
                boxShadow: "0 20px 44px rgba(0,0,0,0.24)",
                cursor: doorsOpen ? "default" : "pointer",
                background: theme.parchmentBg,
                color: "#331624",
              }}
            >
              {/* Formal Parchment Wedding Card Inside */}
              <div
                style={{
                  margin: 12,
                  borderRadius: 14,
                  border: `1.5px solid ${theme.gold}`,
                  padding: "28px 18px",
                  minHeight: 396,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <GaneshaEmblem size={44} color={theme.gold} />
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 700,
                    color: "#8a2c4a",
                    letterSpacing: "0.06em",
                  }}
                >
                  {invitation.headerMantra || DEFAULT_MANTRA}
                </div>

                <p
                  style={{
                    fontSize: 14,
                    lineHeight: 1.55,
                    color: "#5f3b49",
                    margin: "4px 0 8px",
                    maxWidth: 300,
                  }}
                >
                  {invitation.inviteMessage ||
                    "With the blessings of our elders, we joyfully invite you to celebrate the wedding of"}
                </p>

                <div
                  style={{
                    fontFamily: '"Great Vibes", cursive',
                    fontSize: 36,
                    color: "#7a2356",
                    lineHeight: 1.1,
                  }}
                >
                  {invitation.brideName}
                </div>
                {invitation.brideParents && (
                  <div style={{ fontSize: 12, color: "#6b4757", marginTop: -4 }}>
                    {invitation.brideParents}
                  </div>
                )}

                <div
                  style={{
                    fontStyle: "italic",
                    fontSize: 15,
                    color: "#a4742a",
                    margin: "2px 0",
                  }}
                >
                  with
                </div>

                <div
                  style={{
                    fontFamily: '"Great Vibes", cursive',
                    fontSize: 36,
                    color: "#7a2356",
                    lineHeight: 1.1,
                  }}
                >
                  {invitation.groomName}
                </div>
                {invitation.groomParents && (
                  <div style={{ fontSize: 12, color: "#6b4757", marginTop: -4 }}>
                    {invitation.groomParents}
                  </div>
                )}

                <div
                  style={{
                    width: 90,
                    height: 1,
                    background: theme.gold,
                    margin: "8px auto",
                    opacity: 0.7,
                  }}
                />

                <div style={{ fontSize: 14, fontWeight: 700, color: "#3d1626" }}>
                  {weekday ? `${weekday}, ` : ""}
                  {formatInviteDate(invitation.weddingDate)}
                </div>
                {invitation.weddingTime && (
                  <div style={{ fontSize: 13, color: "#6b4757" }}>
                    {invitation.weddingTime}
                  </div>
                )}
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 700,
                    color: "#7a2356",
                    marginTop: 4,
                  }}
                >
                  {invitation.venueName}
                </div>
                {invitation.venueAddress && (
                  <div style={{ fontSize: 12, color: "#6b4757" }}>
                    {invitation.venueAddress}
                  </div>
                )}
              </div>

              {/* Left Double-Door Silk Flap */}
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  left: 0,
                  width: "50%",
                  background: theme.curtainBg,
                  borderRight: `2px solid ${theme.gold}`,
                  boxShadow: `inset -10px 0 22px ${theme.curtainShadow}`,
                  transform: doorsOpen ? "translateX(-102%)" : "translateX(0)",
                  transition: "transform 1s cubic-bezier(0.65, 0, 0.25, 1)",
                  display: "flex",
                  alignItems: "flex-end",
                  pointerEvents: doorsOpen ? "none" : "auto",
                }}
              >
                <OrnatePeacockCorner gold={theme.gold} />
              </div>

              {/* Right Double-Door Silk Flap */}
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  right: 0,
                  width: "50%",
                  background: theme.curtainBg,
                  borderLeft: `2px solid ${theme.gold}`,
                  boxShadow: `inset 10px 0 22px ${theme.curtainShadow}`,
                  transform: doorsOpen ? "translateX(102%)" : "translateX(0)",
                  transition: "transform 1s cubic-bezier(0.65, 0, 0.25, 1)",
                  display: "flex",
                  alignItems: "flex-end",
                  justifyContent: "flex-end",
                  pointerEvents: doorsOpen ? "none" : "auto",
                }}
              >
                <OrnatePeacockCorner gold={theme.gold} flip />
              </div>

              {/* Center Ribbon Bow Over Closed Double Doors */}
              {!doorsOpen && (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    zIndex: 4,
                  }}
                >
                  <div style={{ animation: "ssmBowPulse 2.1s ease-in-out infinite" }}>
                    <SatinBowSvg
                      color={theme.ribbonColor}
                      dark={theme.ribbonDark}
                      gold={theme.gold}
                      size={136}
                    />
                  </div>
                  <span
                    style={{
                      marginTop: 8,
                      padding: "6px 14px",
                      borderRadius: 999,
                      background: "rgba(0,0,0,0.42)",
                      border: `1px solid ${theme.gold}`,
                      color: "#fff8e7",
                      fontSize: 11,
                      letterSpacing: "0.14em",
                      textTransform: "uppercase",
                      fontWeight: 700,
                    }}
                  >
                    Tap Ribbon to Open Card
                  </span>
                </div>
              )}
            </div>
          </section>

          {/* ==================================================================
              SECTION 3: "SAVE THE DATE" FLORAL EMBROIDERY HOOP CALENDAR + HEART
          ================================================================== */}
          <section
            id="sec-date"
            style={{
              padding: "46px 18px",
              textAlign: "center",
              borderTop: `1px solid ${theme.borderColor}`,
              display: "grid",
              gap: 16,
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: '"Cinzel", Georgia, serif',
                  fontSize: 11,
                  letterSpacing: "0.24em",
                  textTransform: "uppercase",
                  color: theme.textMuted,
                }}
              >
                A {(weekday || "DAY").toUpperCase()} IN {cityLabel.toUpperCase()}
              </div>
              <h2
                style={{
                  fontFamily: '"Great Vibes", cursive',
                  fontSize: 46,
                  margin: "4px 0 0",
                  color: theme.accent,
                  fontWeight: 400,
                }}
              >
                Save the date
              </h2>
            </div>

            {/* Golden Floral Embroidery Hoop Calendar */}
            <div
              style={{
                position: "relative",
                width: 310,
                height: 310,
                margin: "0 auto",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: "44px 36px 34px",
                boxSizing: "border-box",
              }}
            >
              <FloralHoopOrnament
                gold={theme.gold}
                accent={theme.accent}
                petal={theme.petalColors[1]}
              />

              <div
                style={{
                  fontFamily: '"Cormorant Garamond", Georgia, serif',
                  fontSize: 20,
                  fontWeight: 700,
                  color: theme.accent,
                  marginBottom: 10,
                  position: "relative",
                  zIndex: 2,
                }}
              >
                {calendar.monthLabel} {calendar.year}
              </div>

              {/* Weekday Headers */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(7, 1fr)",
                  width: "100%",
                  gap: 2,
                  fontSize: 11,
                  fontWeight: 700,
                  color: theme.textMuted,
                  marginBottom: 4,
                  position: "relative",
                  zIndex: 2,
                }}
              >
                {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                  <div key={i}>{d}</div>
                ))}
              </div>

              {/* Month Dates with Animated Heart on Wedding Day */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(7, 1fr)",
                  width: "100%",
                  rowGap: 4,
                  columnGap: 2,
                  fontSize: 13,
                  fontWeight: 600,
                  position: "relative",
                  zIndex: 2,
                }}
              >
                {calendar.cells.map((dayNum, idx) => {
                  const isWeddingDay = dayNum === calendar.highlightDay;
                  return (
                    <div
                      key={idx}
                      style={{
                        height: 26,
                        display: "grid",
                        placeItems: "center",
                        position: "relative",
                        color: isWeddingDay ? theme.accent : theme.textPrimary,
                        fontWeight: isWeddingDay ? 800 : 600,
                      }}
                    >
                      {isWeddingDay && (
                        <svg
                          viewBox="0 0 40 36"
                          fill="none"
                          style={{
                            position: "absolute",
                            width: 34,
                            height: 31,
                            top: -3,
                            left: "50%",
                            transform: "translateX(-50%)",
                            pointerEvents: "none",
                          }}
                        >
                          <path
                            d="M20 32C20 32 5 22.8 5 12.2C5 6.8 9.2 3 14 3C17.1 3 19.2 4.8 20 6.8C20.8 4.8 22.9 3 26 3C30.8 3 35 6.8 35 12.2C35 22.8 20 32 20 32Z"
                            stroke={theme.ribbonColor}
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            strokeDasharray="140"
                            style={{
                              animation: "ssmDrawHeart 2.4s ease forwards",
                            }}
                          />
                        </svg>
                      )}
                      <span style={{ position: "relative", zIndex: 2 }}>
                        {dayNum ?? ""}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                fontSize: 15,
                fontWeight: 600,
                color: theme.textMuted,
              }}
            >
              {weekday ? `${weekday}, ` : ""}
              {formatInviteDate(invitation.weddingDate)}
            </div>

            {/* Elegant Spaced Countdown */}
            {!countdown.past && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(4, 1fr)",
                  gap: 6,
                  maxWidth: 330,
                  margin: "0 auto",
                  width: "100%",
                }}
              >
                {[
                  [countdown.days, "Days"],
                  [countdown.hours, "Hours"],
                  [countdown.mins, "Minutes"],
                  [countdown.secs, "Seconds"],
                ].map(([val, lbl]) => (
                  <div
                    key={String(lbl)}
                    style={{
                      padding: "8px 4px",
                      borderRadius: 12,
                      background: theme.surfaceBg,
                      border: `1px solid ${theme.borderColor}`,
                    }}
                  >
                    <div
                      style={{
                        fontFamily: '"Cormorant Garamond", Georgia, serif',
                        fontSize: 28,
                        fontWeight: 700,
                        color: theme.accent,
                        lineHeight: 1.05,
                      }}
                    >
                      {String(val).padStart(2, "0")}
                    </div>
                    <div style={{ fontSize: 11, color: theme.textMuted }}>{lbl}</div>
                  </div>
                ))}
              </div>
            )}

            <div>
              <a
                href={buildGoogleCalendarUrl(invitation as InvitationRecord)}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "9px 18px",
                  borderRadius: 999,
                  border: `1px solid ${theme.gold}`,
                  background: theme.surfaceBg,
                  color: theme.accent,
                  fontSize: 12,
                  fontWeight: 700,
                  textDecoration: "none",
                }}
              >
                <Calendar size={14} /> Add to Google Calendar
              </a>
            </div>
          </section>

          {/* ==================================================================
              SECTION 4: "THE CELEBRATIONS" (SWIPEABLE EVENTS)
          ================================================================== */}
          {invitation.events && invitation.events.length > 0 && (
            <section
              id="sec-events"
              style={{
                padding: "42px 18px",
                borderTop: `1px solid ${theme.borderColor}`,
                display: "grid",
                gap: 14,
              }}
            >
              <div style={{ textAlign: "center" }}>
                <div
                  style={{
                    fontFamily: '"Cinzel", Georgia, serif',
                    fontSize: 10,
                    letterSpacing: "0.26em",
                    color: theme.textMuted,
                  }}
                >
                  WEDDING ITINERARY
                </div>
                <h2
                  style={{
                    fontFamily: '"Great Vibes", cursive',
                    fontSize: 44,
                    margin: "2px 0 0",
                    color: theme.accent,
                    fontWeight: 400,
                  }}
                >
                  The celebrations
                </h2>
              </div>

              <div
                style={{
                  display: "flex",
                  gap: 12,
                  overflowX: "auto",
                  paddingBottom: 8,
                  scrollSnapType: "x mandatory",
                }}
              >
                {invitation.events.map((ev) => (
                  <div
                    key={ev.id}
                    style={{
                      minWidth: 255,
                      flexShrink: 0,
                      scrollSnapAlign: "start",
                      borderRadius: 18,
                      background: theme.surfaceBg,
                      border: `1.5px solid ${theme.borderColor}`,
                      padding: "18px 16px",
                      textAlign: "center",
                      display: "grid",
                      gap: 6,
                    }}
                  >
                    <div
                      style={{
                        fontFamily: '"Cormorant Garamond", Georgia, serif',
                        fontSize: 21,
                        fontWeight: 700,
                        color: theme.accent,
                      }}
                    >
                      {ev.title}
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>
                      {formatInviteDate(ev.date)}
                    </div>
                    {ev.time && (
                      <div style={{ fontSize: 13, color: theme.textMuted }}>
                        {ev.time}
                      </div>
                    )}
                    {ev.venue && (
                      <div style={{ fontSize: 12, color: theme.textMuted }}>
                        {ev.venue}
                      </div>
                    )}
                    {ev.note && (
                      <div
                        style={{
                          fontSize: 12,
                          color: theme.accent,
                          fontStyle: "italic",
                          marginTop: 2,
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

          {/* ==================================================================
              SECTION 5: VENUE & GOOGLE MAPS
          ================================================================== */}
          <section
            id="sec-venue"
            style={{
              padding: "36px 18px",
              borderTop: `1px solid ${theme.borderColor}`,
            }}
          >
            <div
              style={{
                borderRadius: 20,
                background: theme.surfaceBg,
                border: `1.5px solid ${theme.borderColor}`,
                padding: "24px 16px",
                textAlign: "center",
                display: "grid",
                gap: 8,
              }}
            >
              <MapPin size={24} color={theme.accent} style={{ margin: "0 auto" }} />
              <div
                style={{
                  fontFamily: '"Cinzel", Georgia, serif',
                  fontSize: 10,
                  letterSpacing: "0.26em",
                  color: theme.textMuted,
                }}
              >
                WEDDING VENUE
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color: theme.accent }}>
                {invitation.venueName}
              </div>
              {invitation.venueAddress && (
                <div style={{ fontSize: 13, color: theme.textMuted }}>
                  {invitation.venueAddress}
                </div>
              )}
              {invitation.mapsUrl && (
                <div style={{ marginTop: 6 }}>
                  <a
                    href={invitation.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "10px 20px",
                      borderRadius: 999,
                      background: theme.ribbonColor,
                      color: "#fff",
                      fontSize: 12,
                      fontWeight: 700,
                      textDecoration: "none",
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                    }}
                  >
                    <MapPin size={14} /> Open Google Maps
                  </a>
                </div>
              )}
            </div>
          </section>

          {/* ==================================================================
              SECTION 6: LIVE RSVP FORM
          ================================================================== */}
          {invitation.rsvpEnabled && (
            <section
              id="sec-rsvp"
              style={{
                padding: "36px 18px",
                borderTop: `1px solid ${theme.borderColor}`,
              }}
            >
              <div
                style={{
                  borderRadius: 20,
                  background: theme.surfaceBg,
                  border: `1.5px solid ${theme.borderColor}`,
                  padding: "22px 16px",
                  display: "grid",
                  gap: 12,
                }}
              >
                <div style={{ textAlign: "center" }}>
                  <h2
                    style={{
                      fontFamily: '"Great Vibes", cursive',
                      fontSize: 38,
                      margin: 0,
                      color: theme.accent,
                      fontWeight: 400,
                    }}
                  >
                    Kindly RSVP
                  </h2>
                  <div style={{ fontSize: 13, color: theme.textMuted }}>
                    Kripya apni upasthiti confirm karein
                  </div>
                </div>

                {rsvpDone ? (
                  <div style={{ textAlign: "center", display: "grid", gap: 10 }}>
                    <div
                      style={{
                        padding: 14,
                        borderRadius: 12,
                        border: `1px solid ${theme.gold}`,
                        fontSize: 14,
                      }}
                    >
                      <strong style={{ color: theme.accent }}>
                        {"\u2713"} Thank you, {rsvpDone.name}!
                      </strong>
                      <div style={{ fontSize: 12, color: theme.textMuted, marginTop: 4 }}>
                        {rsvpDone.replaced
                          ? "Your RSVP has been updated."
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
                  <form onSubmit={handleSubmitRsvp} style={{ display: "grid", gap: 10 }}>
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
                        fontSize: 14,
                        boxSizing: "border-box",
                      }}
                    />

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 100px", gap: 8 }}>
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
                          fontSize: 14,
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
                          background: "rgba(0,0,0,0.08)",
                          color: theme.textPrimary,
                          fontSize: 13,
                        }}
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                          <option key={n} value={n} style={{ color: "#111" }}>
                            {n} Guest{n > 1 ? "s" : ""}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => setAttending("yes")}
                        style={{
                          padding: "9px 10px",
                          borderRadius: 10,
                          border: `1px solid ${theme.borderColor}`,
                          background:
                            attending === "yes" ? theme.ribbonColor : "transparent",
                          color: attending === "yes" ? "#fff" : theme.textPrimary,
                          fontSize: 13,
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
                          padding: "9px 10px",
                          borderRadius: 10,
                          border: `1px solid ${theme.borderColor}`,
                          background:
                            attending === "no" ? theme.ribbonColor : "transparent",
                          color: attending === "no" ? "#fff" : theme.textPrimary,
                          fontSize: 13,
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
                        background: "rgba(0,0,0,0.08)",
                        color: theme.textPrimary,
                        fontSize: 13,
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
                        fontSize: 13,
                        boxSizing: "border-box",
                      }}
                    />

                    {rsvpError && (
                      <div style={{ fontSize: 12, color: "#dc2626" }}>{rsvpError}</div>
                    )}

                    <button
                      type="submit"
                      disabled={rsvpBusy}
                      style={{
                        width: "100%",
                        padding: "11px 16px",
                        borderRadius: 999,
                        border: 0,
                        background: theme.ribbonColor,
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
              </div>
            </section>
          )}

          {/* ==================================================================
              FOOTER: HOST FAMILY + HOST PIN + STUDIO CREDIT
          ================================================================== */}
          <footer
            style={{
              padding: "22px 18px 80px",
              textAlign: "center",
              borderTop: `1px solid ${theme.borderColor}`,
              display: "grid",
              gap: 10,
            }}
          >
            {invitation.hostFamily && (
              <div style={{ fontSize: 15, fontWeight: 700, color: theme.accent }}>
                {invitation.hostFamily}
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "center", gap: 8, flexWrap: "wrap" }}>
              {invitation.hasGuestPin && !isPreview && (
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
                    padding: "6px 14px",
                    fontSize: 12,
                    color: theme.textMuted,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                  }}
                >
                  <Lock size={12} /> Host Guest Count
                </button>
              )}

              <button
                type="button"
                onClick={handleReplayIntro}
                style={{
                  background: "none",
                  border: `1px solid ${theme.borderColor}`,
                  borderRadius: 999,
                  padding: "6px 14px",
                  fontSize: 12,
                  color: theme.textMuted,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                }}
              >
                <RotateCcw size={12} /> Replay Curtain Intro
              </button>
            </div>

            <div style={{ fontSize: 12, color: theme.textMuted, marginTop: 4 }}>
              Crafted with <Heart size={11} style={{ display: "inline", verticalAlign: "middle" }} color={theme.accent} /> by{" "}
              <strong style={{ color: theme.accent }}>{studioName}</strong>
              {studioPhone ? ` \u2022 ${studioPhone}` : ""}
            </div>
          </footer>
        </div>

        {/* ====================================================================
            FLOATING BOTTOM-LEFT MUSIC & BOTTOM-RIGHT MENU BUTTONS (LIKE VIDEO)
        ==================================================================== */}
        {introStage === "opened" && (
          <>
            {invitation.musicUrl && (
              <button
                type="button"
                onClick={toggleMusic}
                aria-label="Toggle music"
                style={{
                  position: "fixed",
                  bottom: 16,
                  left: 16,
                  zIndex: 55,
                  width: 42,
                  height: 42,
                  borderRadius: "50%",
                  border: `1.5px solid ${theme.gold}`,
                  background: "rgba(255,255,255,0.92)",
                  color: "#4a1942",
                  display: "grid",
                  placeItems: "center",
                  cursor: "pointer",
                  boxShadow: "0 8px 20px rgba(0,0,0,0.28)",
                }}
              >
                {musicOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
              </button>
            )}

            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Quick navigation"
              style={{
                position: "fixed",
                bottom: 16,
                right: 16,
                zIndex: 55,
                width: 42,
                height: 42,
                borderRadius: "50%",
                border: `1.5px solid ${theme.gold}`,
                background: "rgba(255,255,255,0.92)",
                color: "#4a1942",
                display: "grid",
                placeItems: "center",
                cursor: "pointer",
                boxShadow: "0 8px 20px rgba(0,0,0,0.28)",
              }}
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>

            {menuOpen && (
              <div
                style={{
                  position: "fixed",
                  bottom: 68,
                  right: 16,
                  zIndex: 56,
                  borderRadius: 16,
                  background: "rgba(22, 16, 24, 0.94)",
                  border: `1px solid ${theme.gold}`,
                  padding: 10,
                  display: "grid",
                  gap: 6,
                  minWidth: 165,
                  boxShadow: "0 14px 32px rgba(0,0,0,0.45)",
                }}
              >
                {[
                  ["sec-hero", "Top Hero"],
                  ["sec-invitation", "Our Invitation"],
                  ["sec-date", "Save the Date"],
                  ["sec-events", "The Celebrations"],
                  ["sec-venue", "Venue & Maps"],
                  ["sec-rsvp", "RSVP Form"],
                ].map(([secId, label]) => (
                  <button
                    key={secId}
                    type="button"
                    onClick={() => jumpToSection(secId)}
                    style={{
                      textAlign: "left",
                      padding: "7px 12px",
                      borderRadius: 10,
                      border: 0,
                      background: "rgba(255,255,255,0.06)",
                      color: "#fff7e6",
                      fontSize: 12,
                      cursor: "pointer",
                    }}
                  >
                    {label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleReplayIntro}
                  style={{
                    textAlign: "left",
                    padding: "7px 12px",
                    borderRadius: 10,
                    border: 0,
                    background: "rgba(234,179,8,0.2)",
                    color: "#fde68a",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Replay Ribbon Intro
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Host PIN Guest List Modal */}
      {hostModalOpen && (
        <div
          onClick={() => setHostModalOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 90,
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
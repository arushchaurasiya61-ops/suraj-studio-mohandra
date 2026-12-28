"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Calendar,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Lock,
  MapPin,
  MessageCircle,
  Send,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  INVITATION_THEMES,
  formatInviteDate,
  formatScrollDateParts,
  type InvitationGuestPhoto,
  type InvitationRecord,
  type InvitationRsvpEntry,
  type InvitationWishEntry,
} from "@/lib/invitation-types";

const DEFAULT_OM_MANTRA =
  "\u0950 \u0936\u094D\u0930\u0940 \u0917\u0923\u0947\u0936\u093E\u092F \u0928\u092E\u0903";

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
    text: `${inv.groomName} & ${inv.brideName} — Wedding Invitation`,
    details: `${inv.inviteMessage}\nVenue: ${inv.venueName}, ${inv.venueAddress}`,
    location: `${inv.venueName}, ${inv.venueAddress}`,
  });
  if (start && end) params.set("dates", `${start}/${end}`);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function downloadAppleOutlookIcs(inv: InvitationRecord) {
  const compact = (inv.weddingDate || new Date().toISOString().slice(0, 10)).replace(
    /-/g,
    ""
  );
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Suraj Studio Mohandra//Wedding Invitation//EN",
    "BEGIN:VEVENT",
    `DTSTART:${compact}T133000Z`,
    `DTEND:${compact}T193000Z`,
    `SUMMARY:${inv.groomName} & ${inv.brideName} - Wedding Celebration`,
    `LOCATION:${inv.venueName}, ${inv.venueAddress}`,
    `DESCRIPTION:${(inv.inviteMessage || "").replace(/\n/g, " ")}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${inv.slug || "wedding"}-save-the-date.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

async function compressGuestPhoto(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const u = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(u);
      const maxDim = 1400;
      let w = img.naturalWidth;
      let h = img.naturalHeight;
      if (w > maxDim || h > maxDim) {
        const s = maxDim / Math.max(w, h);
        w = Math.round(w * s);
        h = Math.round(h * s);
      }
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      if (!ctx) return reject(new Error("Canvas unavailable"));
      ctx.drawImage(img, 0, 0, w, h);
      c.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Compression failed"))),
        "image/webp",
        0.82
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(u);
      reject(new Error("Could not read image"));
    };
    img.src = u;
  });
}

function CornerPeonySvg({
  accent,
  gold,
  petal,
  flipX = false,
  flipY = false,
}: {
  accent: string;
  gold: string;
  petal: string;
  flipX?: boolean;
  flipY?: boolean;
}) {
  return (
    <svg
      width="126"
      height="126"
      viewBox="0 0 130 130"
      fill="none"
      style={{
        transform: `scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1})`,
        pointerEvents: "none",
        display: "block",
      }}
    >
      {/* Sage botanical leaves */}
      <path
        d="M8 92C22 72 42 54 66 48C54 66 36 84 14 96Z"
        fill="#7f9b76"
        fillOpacity="0.72"
      />
      <path
        d="M42 18C52 38 66 56 88 64C76 44 62 28 46 14Z"
        fill="#668560"
        fillOpacity="0.65"
      />
      <path
        d="M74 14C78 28 88 40 104 42C94 28 84 18 74 14Z"
        fill="#96ad84"
        fillOpacity="0.72"
      />
      {/* Main Mughal Peony */}
      <circle cx="38" cy="36" r="24" fill={petal} stroke={accent} strokeWidth="1.2" />
      <circle cx="38" cy="36" r="16" fill={accent} fillOpacity="0.32" />
      <circle cx="38" cy="36" r="7" fill={gold} />
      {/* Secondary Bud */}
      <circle cx="72" cy="24" r="11" fill="#f7d7df" stroke={accent} strokeWidth="1" />
      <circle cx="22" cy="72" r="12" fill="#f8e3b8" stroke={gold} strokeWidth="1" />
      {/* Golden branch accents */}
      <path
        d="M12 108C40 86 64 56 108 16"
        stroke={gold}
        strokeWidth="1.2"
        strokeOpacity="0.65"
        strokeDasharray="2 3"
      />
    </svg>
  );
}

function GaneshLotusSacredCard({
  mantra,
  gold,
  accent,
  isDark,
}: {
  mantra: string;
  gold: string;
  accent: string;
  isDark: boolean;
}) {
  return (
    <div
      style={{
        position: "relative",
        borderRadius: 24,
        overflow: "hidden",
        padding: "0 16px 26px",
        textAlign: "center",
        background: isDark
          ? "linear-gradient(180deg, #1b1710 0%, #241d12 65%, #16120c 100%)"
          : "linear-gradient(180deg, #efebd8 0%, #f6f2e2 56%, #e7e2cc 100%)",
        border: `1.5px solid ${gold}`,
        boxShadow: "0 14px 36px rgba(0,0,0,0.14)",
      }}
    >
      {/* Top Hanging Marigold Garlands & Brass Bells */}
      <svg
        viewBox="0 0 380 86"
        fill="none"
        style={{ width: "100%", height: "auto", display: "block", marginBottom: 4 }}
      >
        {/* Left & right garlands */}
        {[24, 52, 328, 356].map((x, idx) => (
          <g key={x}>
            <line x1={x} y1="0" x2={x} y2={idx % 2 === 0 ? 58 : 42} stroke={gold} strokeWidth="1.6" />
            {[12, 24, 36].map((y) => (
              <circle
                key={y}
                cx={x}
                cy={y}
                r="6"
                fill={y === 24 ? "#dc2626" : "#f59e0b"}
                stroke="#fde68a"
                strokeWidth="0.8"
              />
            ))}
            {/* Hanging temple bell */}
            <path
              d={`M${x - 8} ${idx % 2 === 0 ? 64 : 48} Q${x} ${idx % 2 === 0 ? 50 : 34} ${x + 8} ${idx % 2 === 0 ? 64 : 48} Z`}
              fill={gold}
              stroke="#92400e"
              strokeWidth="1"
            />
            <circle cx={x} cy={idx % 2 === 0 ? 67 : 51} r="2.3" fill="#92400e" />
          </g>
        ))}
        {/* Curved toran drapes */}
        <path
          d="M60 0 Q190 36 320 0"
          stroke={gold}
          strokeWidth="1.5"
          strokeDasharray="4 4"
          fill="none"
        />
      </svg>

      <div
        style={{
          fontSize: 18,
          fontWeight: 700,
          color: isDark ? "#fde68a" : accent,
          letterSpacing: "0.06em",
          marginBottom: 8,
        }}
      >
        {mantra || DEFAULT_OM_MANTRA}
      </div>

      {/* Lord Ganesha Seated on Pink Lotus */}
      <svg
        width="176"
        height="176"
        viewBox="0 0 180 180"
        fill="none"
        style={{ display: "block", margin: "0 auto" }}
      >
        <defs>
          <radialGradient id="scrollGaneshGlow" cx="50%" cy="46%" r="50%">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.65" />
            <stop offset="100%" stopColor={gold} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="90" cy="84" r="76" fill="url(#scrollGaneshGlow)" />
        {/* Crown */}
        <path d="M77 44L90 22L103 44H77Z" fill={gold} stroke="#92400e" strokeWidth="1.2" />
        <circle cx="90" cy="20" r="3.8" fill="#dc2626" />
        {/* Ears */}
        <ellipse cx="64" cy="66" rx="14" ry="18" fill="#f6c7ab" stroke={gold} strokeWidth="1.4" />
        <ellipse cx="116" cy="66" rx="14" ry="18" fill="#f6c7ab" stroke={gold} strokeWidth="1.4" />
        {/* Face + Trunk */}
        <circle cx="90" cy="66" r="20" fill="#fbd5ba" stroke={gold} strokeWidth="1.4" />
        <path
          d="M86 68C86 82 92 92 103 91C108 90 110 86 107 83C104 81 100 84 98 81C95 77 95 70 94 67"
          fill="#f7c19e"
          stroke={gold}
          strokeWidth="1.3"
        />
        <path d="M87 55H93M90 52V60" stroke="#dc2626" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="82" cy="64" r="2" fill="#3b160a" />
        <circle cx="98" cy="64" r="2" fill="#3b160a" />
        {/* Torso & Garland */}
        <path
          d="M66 90C66 82 114 82 114 90L121 124C110 132 70 132 59 124L66 90Z"
          fill="#f59e0b"
          stroke="#92400e"
          strokeWidth="1.3"
        />
        <path d="M70 92C78 106 102 106 110 92" stroke="#16a34a" strokeWidth="3.5" strokeLinecap="round" />
        {/* Blooming Pink Lotus Base */}
        <path
          d="M28 136C48 118 70 124 90 118C110 124 132 118 152 136C132 154 48 154 28 136Z"
          fill="#ec6c98"
          stroke="#9d174d"
          strokeWidth="1.3"
        />
        <path
          d="M46 138C64 126 116 126 134 138C114 150 66 150 46 138Z"
          fill="#f9a8d4"
        />
      </svg>

      {/* Bottom Palace Domes & Peacock Silhouette */}
      <svg
        viewBox="0 0 380 62"
        fill="none"
        style={{ width: "100%", height: "auto", display: "block", marginTop: 4 }}
      >
        <path
          d="M20 60V36L34 22L48 36V60M284 60V30C284 14 336 14 336 30V60M336 60V38L350 26L364 38V60"
          fill={isDark ? "rgba(234,179,8,0.16)" : "rgba(130,115,85,0.22)"}
          stroke={gold}
          strokeOpacity="0.5"
          strokeWidth="1"
        />
        {/* Peacock in garden */}
        <path
          d="M158 58C164 42 178 36 190 42C194 44 196 42 200 40C196 46 192 52 184 58Z"
          fill="#1d6fa5"
          fillOpacity="0.82"
        />
        <circle cx="192" cy="40" r="4" fill="#0d4a75" />
        <path d="M126 58C144 46 156 46 168 58" fill="#4f8a65" fillOpacity="0.65" />
        <path d="M214 58C232 46 250 46 266 58" fill="#4f8a65" fillOpacity="0.65" />
      </svg>
    </div>
  );
}

export function RoyalScrollInviteClient({
  invitation,
  studioName,
  studioPhone,
  initialWishes = [],
  initialGuestPhotos = [],
  isPreview = false,
}: {
  invitation: Omit<InvitationRecord, "guestListPin"> & { hasGuestPin?: boolean };
  studioName: string;
  studioPhone: string;
  initialWishes?: InvitationWishEntry[];
  initialGuestPhotos?: InvitationGuestPhoto[];
  isPreview?: boolean;
}) {
  const theme =
    INVITATION_THEMES[invitation.theme] || INVITATION_THEMES["parchment-botanical"];

  const [scrollUnrolled, setScrollUnrolled] = useState(false);
  const [petalsBurst, setPetalsBurst] = useState(false);
  const [calendarMenuOpen, setCalendarMenuOpen] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Pre-Wedding Carousel + Fullscreen Lightbox
  const preWeddingList = useMemo(() => {
    const arr = Array.isArray(invitation.preWeddingPhotos)
      ? invitation.preWeddingPhotos.filter(Boolean)
      : [];
    if (arr.length > 0) return arr;
    return invitation.couplePhotoUrl ? [invitation.couplePhotoUrl] : [];
  }, [invitation.preWeddingPhotos, invitation.couplePhotoUrl]);

  const [preSlideIdx, setPreSlideIdx] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  // Live Wishes Guestbook
  const [wishes, setWishes] = useState<InvitationWishEntry[]>(initialWishes);
  const [wishName, setWishName] = useState("");
  const [wishText, setWishText] = useState("");
  const [wishSending, setWishSending] = useState(false);
  const [wishFeedback, setWishFeedback] = useState("");
  const [lastWishWaUrl, setLastWishWaUrl] = useState("");

  // Live Guest Photo Uploader
  const [guestPhotos, setGuestPhotos] =
    useState<InvitationGuestPhoto[]>(initialGuestPhotos);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [uploadStatusText, setUploadStatusText] = useState("");
  const [guestLightboxUrl, setGuestLightboxUrl] = useState("");

  // RSVP + Host PIN
  const [rsvpOpen, setRsvpOpen] = useState(false);
  const [rsvpName, setRsvpName] = useState("");
  const [rsvpPhone, setRsvpPhone] = useState("");
  const [rsvpGuests, setRsvpGuests] = useState(2);
  const [rsvpAttending, setRsvpAttending] = useState<"yes" | "no">("yes");
  const [rsvpBusy, setRsvpBusy] = useState(false);
  const [rsvpDoneMsg, setRsvpDoneMsg] = useState("");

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

  const dateParts = useMemo(
    () => formatScrollDateParts(invitation.weddingDate),
    [invitation.weddingDate]
  );

  const initials = useMemo(() => {
    const g = (invitation.groomName || "V").trim().charAt(0).toUpperCase();
    const b = (invitation.brideName || "T").trim().charAt(0).toUpperCase();
    return { g, b };
  }, [invitation.groomName, invitation.brideName]);

  const petals = useMemo(
    () =>
      Array.from({ length: 24 }).map((_, i) => ({
        id: i,
        left: `${(i * 4.4) % 94}%`,
        delay: `${(i % 7) * 0.25}s`,
        duration: `${3.6 + (i % 5) * 0.55}s`,
        size: 9 + (i % 4) * 3.5,
        color: theme.petalColors[i % theme.petalColors.length],
      })),
    [theme.petalColors]
  );

  // Auto-unroll scroll cleanly on load + count view
  useEffect(() => {
    const t = window.setTimeout(() => setScrollUnrolled(true), 240);
    if (!isPreview) {
      void fetch(`/api/invitations/${invitation.slug}/rsvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "view" }),
      }).catch(() => {});
    }
    return () => window.clearTimeout(t);
  }, [invitation.slug, isPreview]);

  function triggerPetalShower() {
    setPetalsBurst(false);
    window.setTimeout(() => setPetalsBurst(true), 20);
    window.setTimeout(() => setPetalsBurst(false), 6200);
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

  async function handleSendWish(e: React.FormEvent) {
    e.preventDefault();
    if (!wishName.trim() || !wishText.trim()) return;
    setWishSending(true);
    setWishFeedback("");
    try {
      if (isPreview) {
        const fake: InvitationWishEntry = {
          id: `preview-${Date.now()}`,
          name: wishName.trim(),
          message: wishText.trim(),
          createdAt: new Date().toISOString(),
        };
        setWishes((prev) => [fake, ...prev]);
      } else {
        const res = await fetch(`/api/invitations/${invitation.slug}/wishes`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: wishName.trim(), message: wishText.trim() }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not save wish");
        if (Array.isArray(data.wishes)) setWishes(data.wishes);
      }

      const waDigits = cleanWa(invitation.whatsappNumber || studioPhone);
      if (waDigits) {
        setLastWishWaUrl(
          `https://wa.me/${waDigits}?text=${encodeURIComponent(
            `Wedding Wishes for ${invitation.groomName} & ${invitation.brideName}:\n"${wishText.trim()}"\n— ${wishName.trim()}`
          )}`
        );
      }
      setWishFeedback("Your heartfelt wish has been added to the wall!");
      setWishName("");
      setWishText("");
      triggerPetalShower();
    } catch (err) {
      setWishFeedback(err instanceof Error ? err.message : "Failed to send wish");
    } finally {
      setWishSending(false);
    }
  }

  async function handleGuestPhotoUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    const list = Array.from(files).slice(0, 8);
    setUploadingPhotos(true);
    setUploadStatusText(`Uploading ${list.length} photo(s)...`);

    let uploadedCount = 0;
    try {
      for (let i = 0; i < list.length; i++) {
        setUploadStatusText(`Compressing & uploading ${i + 1}/${list.length}...`);
        const blob = await compressGuestPhoto(list[i]);
        if (isPreview) {
          const previewUrl = URL.createObjectURL(blob);
          setGuestPhotos((prev) => [
            {
              id: `prev-${Date.now()}-${i}`,
              url: previewUrl,
              uploadedBy: "Preview Guest",
              createdAt: new Date().toISOString(),
            },
            ...prev,
          ]);
          uploadedCount++;
          continue;
        }

        const form = new FormData();
        form.append("file", new File([blob], `guest-${i}.webp`, { type: "image/webp" }));
        form.append("uploadedBy", wishName.trim() || "Wedding Guest");

        const res = await fetch(
          `/api/invitations/${invitation.slug}/guest-photos`,
          {
            method: "POST",
            body: form,
          }
        );
        const data = await res.json();
        if (res.ok && Array.isArray(data.photos)) {
          setGuestPhotos(data.photos);
          uploadedCount++;
        }
      }
      setUploadStatusText(
        `\u2713 ${uploadedCount} photo${uploadedCount === 1 ? "" : "s"} added to the wedding album`
      );
      triggerPetalShower();
    } catch (err) {
      setUploadStatusText(
        err instanceof Error ? err.message : "Photo upload failed"
      );
    } finally {
      setUploadingPhotos(false);
    }
  }

  async function handleSubmitRsvp(e: React.FormEvent) {
    e.preventDefault();
    if (!rsvpName.trim()) return;
    setRsvpBusy(true);
    try {
      if (!isPreview) {
        const res = await fetch(`/api/invitations/${invitation.slug}/rsvp`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: rsvpName.trim(),
            phone: rsvpPhone.trim(),
            guests: rsvpAttending === "yes" ? rsvpGuests : 1,
            attending: rsvpAttending,
            side: "both",
            message: "",
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "RSVP failed");
      }
      setRsvpDoneMsg(`Thank you ${rsvpName.trim()}! Your RSVP is confirmed.`);
      setRsvpName("");
      setRsvpPhone("");
      triggerPetalShower();
    } catch (err) {
      setRsvpDoneMsg(err instanceof Error ? err.message : "RSVP failed");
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

  const cardSurface = theme.isDark
    ? "rgba(255, 250, 240, 0.05)"
    : theme.parchmentBg;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: theme.outerBg,
        padding: "16px 12px 54px",
        color: theme.textPrimary,
        fontFamily: '"Cormorant Garamond", Georgia, serif',
        position: "relative",
        overflowX: "hidden",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500;600;700&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,500&display=swap');

        @keyframes ssmScrollPetal {
          0% { transform: translateY(-8vh) rotate(0deg) translateX(0); opacity: 0.95; }
          50% { transform: translateY(46vh) rotate(160deg) translateX(20px); opacity: 0.88; }
          100% { transform: translateY(105vh) rotate(320deg) translateX(-18px); opacity: 0; }
        }
      `}</style>

      {invitation.musicUrl && (
        <>
          <audio ref={audioRef} src={invitation.musicUrl} loop preload="none" />
          <button
            type="button"
            onClick={toggleMusic}
            aria-label="Toggle wedding music"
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
              color: "#4d361d",
              display: "grid",
              placeItems: "center",
              cursor: "pointer",
              boxShadow: "0 8px 20px rgba(0,0,0,0.22)",
            }}
          >
            {musicOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        </>
      )}

      {/* Falling Rose Petals Shower */}
      {petalsBurst && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            pointerEvents: "none",
            zIndex: 80,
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
                height: p.size * 1.45,
                borderRadius: "70% 30% 70% 30%",
                background: p.color,
                animation: `ssmScrollPetal ${p.duration} linear ${p.delay} infinite`,
              }}
            />
          ))}
        </div>
      )}

      {/* Centered Editorial 430px Column */}
      <div
        style={{
          width: "100%",
          maxWidth: 430,
          margin: "0 auto",
          display: "grid",
          gap: 18,
        }}
      >
        {/* ====================================================================
            1. SACRED GANESH LOTUS & HANGING GARLANDS CARD
        ==================================================================== */}
        <GaneshLotusSacredCard
          mantra={invitation.headerMantra}
          gold={theme.gold}
          accent={theme.accent}
          isDark={theme.isDark}
        />

        {/* ====================================================================
            2. UNROLLING GOLDEN SCROLL CARD + MONOGRAM + CALENDAR PICKER
        ==================================================================== */}
        <section
          onClick={() => triggerPetalShower()}
          style={{
            position: "relative",
            borderRadius: 24,
            background: cardSurface,
            border: `1.5px solid ${theme.borderColor}`,
            padding: "46px 20px 52px",
            overflow: "hidden",
            boxShadow: "0 16px 38px rgba(0,0,0,0.12)",
            cursor: "pointer",
          }}
        >
          {/* Corner Botanical Illustrations */}
          <div style={{ position: "absolute", top: -10, left: -12 }}>
            <CornerPeonySvg
              accent={theme.accent}
              gold={theme.gold}
              petal={theme.petalColors[1]}
            />
          </div>
          <div style={{ position: "absolute", bottom: -10, right: -12 }}>
            <CornerPeonySvg
              accent={theme.accent}
              gold={theme.gold}
              petal={theme.petalColors[0]}
              flipX
              flipY
            />
          </div>

          {/* Golden Scroll Top Roller */}
          <div
            style={{
              position: "relative",
              zIndex: 2,
              maxWidth: 320,
              margin: "0 auto",
            }}
          >
            <div
              style={{
                height: 15,
                borderRadius: 999,
                background:
                  "linear-gradient(180deg, #f3d27a 0%, #b5822a 55%, #6e4a12 100%)",
                boxShadow: "0 6px 14px rgba(0,0,0,0.28)",
                border: "1px solid #8a5e18",
              }}
            />

            {/* Unrolling Parchment Scroll Body */}
            <div
              style={{
                margin: "0 14px",
                background: theme.isDark ? "#1a150f" : "#fffdf7",
                borderLeft: `1px solid ${theme.borderColor}`,
                borderRight: `1px solid ${theme.borderColor}`,
                boxShadow: "0 10px 26px rgba(0,0,0,0.12)",
                overflow: "hidden",
                maxHeight: scrollUnrolled ? 560 : 20,
                opacity: scrollUnrolled ? 1 : 0.2,
                transition: "all 1.1s cubic-bezier(0.22, 1, 0.36, 1)",
                padding: scrollUnrolled ? "28px 18px 26px" : "0 18px",
                textAlign: "center",
              }}
            >
              {/* Interlocked Couple Initials Monogram */}
              <div
                style={{
                  position: "relative",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: 14,
                }}
              >
                <span
                  style={{
                    fontFamily: '"Cinzel", Georgia, serif',
                    fontSize: 44,
                    fontWeight: 600,
                    letterSpacing: "-0.12em",
                    color: theme.accent,
                    lineHeight: 1,
                  }}
                >
                  {initials.g}
                  {initials.b}
                </span>
                <Sparkles
                  size={15}
                  color={theme.gold}
                  fill={theme.gold}
                  style={{ position: "absolute", top: -2, right: -12 }}
                />
              </div>

              <div
                style={{
                  fontFamily: '"Cinzel", Georgia, serif',
                  fontSize: 10,
                  letterSpacing: "0.28em",
                  color: theme.textMuted,
                  marginBottom: 14,
                }}
              >
                WEDDING INVITATION
              </div>

              <h1
                style={{
                  fontFamily: '"Cinzel", Georgia, serif',
                  fontSize: 28,
                  letterSpacing: "0.08em",
                  margin: 0,
                  color: theme.textPrimary,
                  fontWeight: 500,
                }}
              >
                {invitation.groomName.toUpperCase()}
              </h1>

              <div
                style={{
                  fontSize: 12,
                  letterSpacing: "0.24em",
                  color: theme.textMuted,
                  margin: "6px 0",
                }}
              >
                AND
              </div>

              <h2
                style={{
                  fontFamily: '"Cinzel", Georgia, serif',
                  fontSize: 28,
                  letterSpacing: "0.08em",
                  margin: "0 0 20px",
                  color: theme.textPrimary,
                  fontWeight: 500,
                }}
              >
                {invitation.brideName.toUpperCase()}
              </h2>

              {/* Interactive Save-The-Date Pill Button */}
              <div
                style={{ position: "relative", display: "inline-block" }}
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => {
                    triggerPetalShower();
                    setCalendarMenuOpen((v) => !v);
                  }}
                  style={{
                    padding: "9px 18px",
                    borderRadius: 999,
                    border: `1px solid ${theme.gold}`,
                    background: theme.surfaceBg,
                    color: theme.textPrimary,
                    fontFamily: '"Cormorant Garamond", Georgia, serif',
                    fontSize: 15,
                    fontWeight: 700,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    cursor: "pointer",
                  }}
                >
                  <Calendar size={14} color={theme.gold} />
                  {dateParts.compact}
                </button>

                {/* Google / Apple / Outlook Calendar Popover */}
                {calendarMenuOpen && (
                  <div
                    style={{
                      marginTop: 8,
                      borderRadius: 14,
                      background: theme.isDark ? "#231d14" : "#ffffff",
                      border: `1px solid ${theme.gold}`,
                      boxShadow: "0 14px 30px rgba(0,0,0,0.20)",
                      overflow: "hidden",
                      minWidth: 225,
                      textAlign: "center",
                    }}
                  >
                    <a
                      href={buildGoogleCalendarUrl(invitation as InvitationRecord)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setCalendarMenuOpen(false)}
                      style={{
                        display: "block",
                        padding: "11px 14px",
                        fontSize: 14,
                        fontWeight: 600,
                        color: theme.textPrimary,
                        textDecoration: "none",
                        borderBottom: `1px solid ${theme.borderColor}`,
                      }}
                    >
                      Google Calendar
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        downloadAppleOutlookIcs(invitation as InvitationRecord);
                        setCalendarMenuOpen(false);
                      }}
                      style={{
                        display: "block",
                        width: "100%",
                        padding: "11px 14px",
                        fontSize: 14,
                        fontWeight: 600,
                        color: theme.textPrimary,
                        background: "transparent",
                        border: 0,
                        cursor: "pointer",
                        fontFamily: "inherit",
                      }}
                    >
                      Apple or Outlook Calendar
                    </button>
                  </div>
                )}
              </div>

              <div
                style={{
                  fontSize: 12,
                  fontStyle: "italic",
                  color: theme.textMuted,
                  marginTop: 8,
                }}
              >
                Tap the date to add it to your calendar
              </div>

              <div
                style={{
                  marginTop: 14,
                  fontSize: 15,
                  fontWeight: 600,
                  color: theme.textPrimary,
                }}
              >
                {invitation.venueName}
              </div>
              {invitation.venueAddress && (
                <div style={{ fontSize: 12, color: theme.textMuted, marginTop: 2 }}>
                  {invitation.venueAddress}
                </div>
              )}
            </div>

            {/* Golden Scroll Bottom Roller */}
            <div
              style={{
                height: 15,
                borderRadius: 999,
                background:
                  "linear-gradient(180deg, #f3d27a 0%, #b5822a 55%, #6e4a12 100%)",
                boxShadow: "0 6px 14px rgba(0,0,0,0.28)",
                border: "1px solid #8a5e18",
              }}
            />
          </div>
        </section>

        {/* ====================================================================
            3. SWIPEABLE WEDDING FUNCTIONS + 3-DOT DRESS CODE COLOUR SWATCHES
        ==================================================================== */}
        {invitation.events && invitation.events.length > 0 && (
          <section style={{ display: "grid", gap: 10 }}>
            <div style={{ textAlign: "center", paddingTop: 4 }}>
              <div
                style={{
                  fontFamily: '"Cinzel", Georgia, serif',
                  fontSize: 10,
                  letterSpacing: "0.28em",
                  color: theme.textMuted,
                }}
              >
                THE CELEBRATIONS
              </div>
              <div style={{ fontSize: 13, fontStyle: "italic", color: theme.textMuted }}>
                Swipe across functions & dress codes →
              </div>
            </div>

            <div
              style={{
                display: "flex",
                gap: 14,
                overflowX: "auto",
                padding: "4px 2px 10px",
                scrollSnapType: "x mandatory",
              }}
            >
              {invitation.events.map((ev, idx) => {
                const evParts = formatScrollDateParts(ev.date);
                const colors =
                  ev.dressCodeColors && ev.dressCodeColors.length > 0
                    ? ev.dressCodeColors
                    : idx === 0
                      ? ["#2b2d5c", "#8f2448", "#d49b35"]
                      : idx === 1
                        ? ["#e8c547", "#f7e8a4", "#ffffff"]
                        : ["#f4c7d0", "#c9e4de", "#f7e3af"];
                const dressLabel =
                  ev.dressCodeLabel ||
                  (idx === 0
                    ? "Jewel tones & sparkle"
                    : idx === 1
                      ? "Yellow & White"
                      : "Royal pastels");

                return (
                  <div
                    key={ev.id}
                    style={{
                      minWidth: 286,
                      maxWidth: 286,
                      flexShrink: 0,
                      scrollSnapAlign: "center",
                      display: "grid",
                      gap: 10,
                    }}
                  >
                    {/* Tall Illustrated Stationery Event Card */}
                    <div
                      style={{
                        position: "relative",
                        borderRadius: 22,
                        background: cardSurface,
                        border: `1.5px solid ${theme.borderColor}`,
                        padding: "26px 18px 28px",
                        minHeight: 320,
                        textAlign: "center",
                        overflow: "hidden",
                        boxShadow: "0 12px 28px rgba(0,0,0,0.10)",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "center",
                        gap: 8,
                      }}
                    >
                      {/* Hanging Gold Bead Strings */}
                      <div
                        style={{
                          position: "absolute",
                          top: 0,
                          left: 24,
                          width: 2,
                          height: 68,
                          background: `repeating-linear-gradient(180deg, ${theme.gold} 0 4px, transparent 4px 8px)`,
                        }}
                      />
                      <div
                        style={{
                          position: "absolute",
                          top: 0,
                          right: 24,
                          width: 2,
                          height: 54,
                          background: `repeating-linear-gradient(180deg, ${theme.gold} 0 4px, transparent 4px 8px)`,
                        }}
                      />

                      {/* Subtle floral corner accent */}
                      <div
                        style={{
                          position: "absolute",
                          bottom: -24,
                          left: -24,
                          opacity: 0.72,
                        }}
                      >
                        <CornerPeonySvg
                          accent={colors[0]}
                          gold={theme.gold}
                          petal={colors[1] || theme.petalColors[0]}
                          flipY
                        />
                      </div>

                      <div style={{ position: "relative", zIndex: 2 }}>
                        <div
                          style={{
                            fontFamily: '"Cinzel", Georgia, serif',
                            fontSize: 22,
                            color: theme.textPrimary,
                            fontWeight: 500,
                          }}
                        >
                          {evParts.ordinal.toUpperCase()}
                        </div>
                        <div
                          style={{
                            fontSize: 10,
                            letterSpacing: "0.22em",
                            color: theme.textMuted,
                            textTransform: "uppercase",
                          }}
                        >
                          {evParts.shortMonth} {evParts.year}, {evParts.weekday}
                        </div>

                        {ev.note && (
                          <p
                            style={{
                              fontSize: 13,
                              fontStyle: "italic",
                              color: theme.textMuted,
                              lineHeight: 1.45,
                              margin: "12px auto 10px",
                              maxWidth: 230,
                            }}
                          >
                            {ev.note}
                          </p>
                        )}

                        <h3
                          style={{
                            fontFamily: '"Cinzel", Georgia, serif',
                            fontSize: 26,
                            letterSpacing: "0.08em",
                            color: theme.accent,
                            margin: "6px 0 10px",
                            textTransform: "uppercase",
                          }}
                        >
                          {ev.title}
                        </h3>

                        {ev.time && (
                          <div style={{ fontSize: 13, fontWeight: 700 }}>{ev.time}</div>
                        )}
                        {ev.venue && (
                          <div
                            style={{
                              fontSize: 13,
                              color: theme.textMuted,
                              marginTop: 4,
                            }}
                          >
                            at {ev.venue}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Caption + Dress Code Colour Swatches Pill Below Card */}
                    <div style={{ textAlign: "center", display: "grid", gap: 6 }}>
                      <div
                        style={{
                          fontFamily: '"Cinzel", Georgia, serif',
                          fontSize: 14,
                          fontWeight: 600,
                          letterSpacing: "0.1em",
                          textTransform: "uppercase",
                        }}
                      >
                        {ev.title}
                      </div>
                      <div style={{ fontSize: 12, color: theme.textMuted }}>
                        {formatInviteDate(ev.date)}
                        {ev.time ? `, ${ev.time}` : ""}
                      </div>

                      {/* 3-Dot Colour Theme Swatch Pill */}
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: 10,
                          margin: "2px auto 0",
                          padding: "8px 14px",
                          borderRadius: 16,
                          background: cardSurface,
                          border: `1px solid ${theme.borderColor}`,
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center" }}>
                          {colors.slice(0, 3).map((hex, ci) => (
                            <span
                              key={`${hex}-${ci}`}
                              style={{
                                width: 20,
                                height: 20,
                                borderRadius: "50%",
                                background: hex,
                                border: "1.5px solid rgba(0,0,0,0.18)",
                                marginLeft: ci === 0 ? 0 : -5,
                                display: "inline-block",
                              }}
                            />
                          ))}
                        </div>
                        <div style={{ textAlign: "left" }}>
                          <div
                            style={{
                              fontFamily: '"Cinzel", Georgia, serif',
                              fontSize: 8,
                              letterSpacing: "0.18em",
                              color: theme.textMuted,
                            }}
                          >
                            COLOUR THEME
                          </div>
                          <div style={{ fontSize: 13, fontStyle: "italic", fontWeight: 600 }}>
                            {dressLabel}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ====================================================================
            4. PRE-WEDDING SHOOT SWIPEABLE GALLERY + FULLSCREEN LIGHTBOX
        ==================================================================== */}
        {preWeddingList.length > 0 && (
          <section
            style={{
              borderRadius: 24,
              background: cardSurface,
              border: `1.5px solid ${theme.borderColor}`,
              padding: "24px 16px",
              textAlign: "center",
              display: "grid",
              gap: 14,
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: '"Cinzel", Georgia, serif',
                  fontSize: 10,
                  letterSpacing: "0.26em",
                  color: theme.textMuted,
                }}
              >
                BEFORE THE BIG DAY
              </div>
              <h2
                style={{
                  fontFamily: '"Cinzel", Georgia, serif',
                  fontSize: 25,
                  letterSpacing: "0.06em",
                  margin: "4px 0 4px",
                  color: theme.textPrimary,
                  fontWeight: 500,
                }}
              >
                PRE-WEDDING SHOOT
              </h2>
              <div style={{ fontSize: 13, fontStyle: "italic", color: theme.textMuted }}>
                Swipe through their favourite frames
              </div>
            </div>

            <div
              style={{
                position: "relative",
                borderRadius: 18,
                overflow: "hidden",
                aspectRatio: "4 / 5",
                background: "#1c1914",
                cursor: "zoom-in",
              }}
              onClick={() => setLightboxIdx(preSlideIdx)}
            >
              <img
                src={preWeddingList[preSlideIdx]}
                alt={`Pre-wedding frame ${preSlideIdx + 1}`}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  display: "block",
                }}
              />
            </div>

            {preWeddingList.length > 1 && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 12,
                }}
              >
                <button
                  type="button"
                  onClick={() =>
                    setPreSlideIdx(
                      (i) => (i - 1 + preWeddingList.length) % preWeddingList.length
                    )
                  }
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: "50%",
                    border: `1px solid ${theme.borderColor}`,
                    background: theme.surfaceBg,
                    color: theme.textPrimary,
                    display: "grid",
                    placeItems: "center",
                    cursor: "pointer",
                  }}
                >
                  <ChevronLeft size={16} />
                </button>

                <div style={{ display: "flex", gap: 6 }}>
                  {preWeddingList.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setPreSlideIdx(idx)}
                      style={{
                        width: idx === preSlideIdx ? 18 : 7,
                        height: 7,
                        borderRadius: 999,
                        border: 0,
                        background:
                          idx === preSlideIdx ? theme.gold : "rgba(140,120,90,0.35)",
                        cursor: "pointer",
                        transition: "all 0.25s ease",
                      }}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setPreSlideIdx((i) => (i + 1) % preWeddingList.length)
                  }
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: "50%",
                    border: `1px solid ${theme.borderColor}`,
                    background: theme.surfaceBg,
                    color: theme.textPrimary,
                    display: "grid",
                    placeItems: "center",
                    cursor: "pointer",
                  }}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </section>
        )}

        {/* ====================================================================
            5. "SEND YOUR WISHES" LIVE GUESTBOOK WALL + WHATSAPP
        ==================================================================== */}
        {invitation.wishesEnabled !== false && (
          <section
            style={{
              position: "relative",
              borderRadius: 24,
              background: cardSurface,
              border: `1.5px solid ${theme.borderColor}`,
              padding: "32px 18px 24px",
              overflow: "hidden",
              display: "grid",
              gap: 14,
            }}
          >
            <div style={{ position: "absolute", top: -18, left: -18, opacity: 0.85 }}>
              <CornerPeonySvg
                accent={theme.accent}
                gold={theme.gold}
                petal={theme.petalColors[0]}
              />
            </div>

            <div style={{ textAlign: "center", position: "relative", zIndex: 2 }}>
              <div
                style={{
                  fontFamily: '"Cinzel", Georgia, serif',
                  fontSize: 10,
                  letterSpacing: "0.24em",
                  color: theme.textMuted,
                }}
              >
                FOR {invitation.groomName.toUpperCase()} &{" "}
                {invitation.brideName.toUpperCase()}
              </div>
              <h2
                style={{
                  fontFamily: '"Cinzel", Georgia, serif',
                  fontSize: 24,
                  letterSpacing: "0.06em",
                  margin: "4px 0 0",
                  fontWeight: 500,
                }}
              >
                SEND YOUR WISHES
              </h2>
            </div>

            <form
              onSubmit={handleSendWish}
              style={{ display: "grid", gap: 10, position: "relative", zIndex: 2 }}
            >
              <input
                type="text"
                required
                value={wishName}
                onChange={(e) => setWishName(e.target.value)}
                placeholder="Your name"
                style={{
                  width: "100%",
                  padding: "11px 14px",
                  borderRadius: 12,
                  border: `1px solid ${theme.borderColor}`,
                  background: theme.isDark ? "rgba(0,0,0,0.3)" : "#ffffff",
                  color: theme.textPrimary,
                  fontSize: 15,
                  boxSizing: "border-box",
                  fontFamily: "inherit",
                }}
              />
              <textarea
                rows={3}
                required
                value={wishText}
                onChange={(e) => setWishText(e.target.value)}
                placeholder="Write a message for the couple"
                style={{
                  width: "100%",
                  padding: "11px 14px",
                  borderRadius: 12,
                  border: `1px solid ${theme.borderColor}`,
                  background: theme.isDark ? "rgba(0,0,0,0.3)" : "#ffffff",
                  color: theme.textPrimary,
                  fontSize: 15,
                  boxSizing: "border-box",
                  fontFamily: "inherit",
                }}
              />

              <button
                type="submit"
                disabled={wishSending}
                style={{
                  margin: "2px auto 0",
                  padding: "10px 26px",
                  borderRadius: 999,
                  border: `1px solid ${theme.gold}`,
                  background: theme.surfaceBg,
                  color: theme.textPrimary,
                  fontSize: 15,
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  cursor: "pointer",
                  fontFamily: "inherit",
                }}
              >
                <Send size={14} color={theme.gold} />
                {wishSending ? "Sending..." : "Send wishes"}
              </button>
            </form>

            {wishFeedback && (
              <div style={{ textAlign: "center", display: "grid", gap: 8 }}>
                <div style={{ fontSize: 13, color: "#15803d", fontWeight: 700 }}>
                  {wishFeedback}
                </div>
                {lastWishWaUrl && (
                  <a
                    href={lastWishWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      margin: "0 auto",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "8px 16px",
                      borderRadius: 999,
                      background: "#16a34a",
                      color: "#fff",
                      fontSize: 12,
                      fontWeight: 700,
                      textDecoration: "none",
                      fontFamily: "system-ui, sans-serif",
                    }}
                  >
                    <MessageCircle size={14} /> Also Send on WhatsApp
                  </a>
                )}
              </div>
            )}

            {/* Live Wishes Quote Cards */}
            {wishes.length > 0 && (
              <div style={{ display: "grid", gap: 10, marginTop: 4 }}>
                {wishes.slice(0, 12).map((w) => (
                  <div
                    key={w.id}
                    style={{
                      padding: "14px 16px",
                      borderRadius: 14,
                      background: theme.surfaceBg,
                      border: `1px solid ${theme.borderColor}`,
                      textAlign: "left",
                    }}
                  >
                    <div
                      style={{
                        fontSize: 15,
                        fontStyle: "italic",
                        lineHeight: 1.5,
                        color: theme.textPrimary,
                      }}
                    >
                      “{w.message}”
                    </div>
                    <div
                      style={{
                        fontFamily: '"Cinzel", Georgia, serif',
                        fontSize: 10,
                        letterSpacing: "0.18em",
                        color: theme.textMuted,
                        marginTop: 6,
                        textTransform: "uppercase",
                      }}
                    >
                      {w.name}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ====================================================================
            6. "SHARE YOUR PHOTOS" LIVE GUEST WEDDING ALBUM UPLOADER
        ==================================================================== */}
        {invitation.guestPhotosEnabled !== false && (
          <section
            style={{
              position: "relative",
              borderRadius: 24,
              background: cardSurface,
              border: `1.5px solid ${theme.borderColor}`,
              padding: "30px 18px 28px",
              overflow: "hidden",
              textAlign: "center",
              display: "grid",
              gap: 14,
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: '"Cinzel", Georgia, serif',
                  fontSize: 10,
                  letterSpacing: "0.24em",
                  color: theme.textMuted,
                }}
              >
                FOR {invitation.groomName.toUpperCase()} &{" "}
                {invitation.brideName.toUpperCase()}
              </div>
              <h2
                style={{
                  fontFamily: '"Cinzel", Georgia, serif',
                  fontSize: 24,
                  letterSpacing: "0.06em",
                  margin: "4px 0 6px",
                  fontWeight: 500,
                }}
              >
                SHARE YOUR PHOTOS
              </h2>
              <div style={{ fontSize: 14, fontStyle: "italic", color: theme.textMuted }}>
                Clicked a lovely moment of the couple?
                <br />
                Add it to their wedding album
              </div>
            </div>

            <label
              style={{
                display: "grid",
                placeItems: "center",
                gap: 6,
                padding: "24px 16px",
                borderRadius: 16,
                border: `1.5px dashed ${theme.gold}`,
                background: theme.surfaceBg,
                cursor: uploadingPhotos ? "wait" : "pointer",
              }}
            >
              <Camera size={24} color={theme.gold} />
              <div style={{ fontSize: 15, fontWeight: 700 }}>
                {uploadingPhotos
                  ? uploadStatusText
                  : "Tap to add photos of the couple"}
              </div>
              <div style={{ fontSize: 12, color: theme.textMuted }}>
                or drop them here (JPG / PNG / WebP)
              </div>
              <input
                type="file"
                accept="image/*"
                multiple
                disabled={uploadingPhotos}
                style={{ display: "none" }}
                onChange={(e) => void handleGuestPhotoUpload(e.target.files)}
              />
            </label>

            {uploadStatusText && !uploadingPhotos && (
              <div
                style={{
                  fontSize: 13,
                  color: "#15803d",
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                }}
              >
                {uploadStatusText}
              </div>
            )}

            {guestPhotos.length > 0 && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(4, 1fr)",
                  gap: 8,
                }}
              >
                {guestPhotos.slice(0, 16).map((gp) => (
                  <button
                    key={gp.id}
                    type="button"
                    onClick={() => setGuestLightboxUrl(gp.url)}
                    style={{
                      position: "relative",
                      aspectRatio: "1 / 1",
                      borderRadius: 10,
                      overflow: "hidden",
                      border: `1px solid ${theme.borderColor}`,
                      padding: 0,
                      cursor: "pointer",
                      background: "#111",
                    }}
                  >
                    <img
                      src={gp.url}
                      alt={`Uploaded by ${gp.uploadedBy}`}
                      loading="lazy"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        display: "block",
                      }}
                    />
                    <span
                      style={{
                        position: "absolute",
                        top: 4,
                        right: 4,
                        width: 16,
                        height: 16,
                        borderRadius: "50%",
                        background: "#16a34a",
                        color: "#fff",
                        display: "grid",
                        placeItems: "center",
                      }}
                    >
                      <Check size={10} />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ====================================================================
            7. "THE VENUE" BOTANICAL CARD + GOOGLE MAPS
        ==================================================================== */}
        <section
          style={{
            position: "relative",
            borderRadius: 24,
            background: cardSurface,
            border: `1.5px solid ${theme.borderColor}`,
            padding: "40px 20px 44px",
            overflow: "hidden",
            textAlign: "center",
            display: "grid",
            gap: 10,
          }}
        >
          <div style={{ position: "absolute", top: -18, right: -18, opacity: 0.85 }}>
            <CornerPeonySvg
              accent={theme.accent}
              gold={theme.gold}
              petal={theme.petalColors[1]}
              flipX
            />
          </div>

          <div
            style={{
              fontFamily: '"Cinzel", Georgia, serif',
              fontSize: 10,
              letterSpacing: "0.28em",
              color: theme.textMuted,
              position: "relative",
              zIndex: 2,
            }}
          >
            THE VENUE
          </div>

          <h2
            style={{
              fontFamily: '"Cinzel", Georgia, serif',
              fontSize: 28,
              letterSpacing: "0.08em",
              margin: "2px 0 4px",
              color: theme.textPrimary,
              fontWeight: 500,
              position: "relative",
              zIndex: 2,
            }}
          >
            {invitation.venueName.toUpperCase()}
          </h2>

          {invitation.venueAddress && (
            <div style={{ fontSize: 15, color: theme.textMuted }}>
              {invitation.venueAddress}
            </div>
          )}

          <div
            style={{
              fontSize: 13,
              fontStyle: "italic",
              color: theme.textMuted,
              marginTop: 2,
            }}
          >
            We look forward to welcoming you with love & warmth
          </div>

          {invitation.mapsUrl && (
            <div style={{ marginTop: 10 }}>
              <a
                href={invitation.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "11px 22px",
                  borderRadius: 999,
                  border: `1px solid ${theme.gold}`,
                  background: theme.surfaceBg,
                  color: theme.textPrimary,
                  fontSize: 15,
                  fontWeight: 700,
                  textDecoration: "none",
                }}
              >
                <MapPin size={15} color={theme.gold} /> Open in Google Maps
              </a>
            </div>
          )}
        </section>

        {/* ====================================================================
            8. OPTIONAL RSVP + HOST GUEST COUNT + STUDIO FOOTER
        ==================================================================== */}
        <footer
          style={{
            borderRadius: 20,
            background: cardSurface,
            border: `1px solid ${theme.borderColor}`,
            padding: "20px 16px",
            textAlign: "center",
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
            {invitation.rsvpEnabled && (
              <button
                type="button"
                onClick={() => {
                  setRsvpOpen((v) => !v);
                  setRsvpDoneMsg("");
                }}
                style={{
                  padding: "7px 16px",
                  borderRadius: 999,
                  border: `1px solid ${theme.gold}`,
                  background: theme.ribbonColor,
                  color: "#fff",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                  fontFamily: "system-ui, sans-serif",
                }}
              >
                {rsvpOpen ? "Hide RSVP" : "Confirm Attendance (RSVP)"}
              </button>
            )}

            {invitation.hasGuestPin && !isPreview && (
              <button
                type="button"
                onClick={() => {
                  setHostModalOpen(true);
                  setHostError("");
                }}
                style={{
                  padding: "7px 14px",
                  borderRadius: 999,
                  border: `1px solid ${theme.borderColor}`,
                  background: "transparent",
                  color: theme.textMuted,
                  fontSize: 12,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  fontFamily: "system-ui, sans-serif",
                }}
              >
                <Lock size={12} /> Host Guest Count
              </button>
            )}
          </div>

          {rsvpOpen && (
            <form
              onSubmit={handleSubmitRsvp}
              style={{
                display: "grid",
                gap: 8,
                marginTop: 6,
                textAlign: "left",
                fontFamily: "system-ui, sans-serif",
              }}
            >
              <input
                type="text"
                required
                value={rsvpName}
                onChange={(e) => setRsvpName(e.target.value)}
                placeholder="Your Full Name *"
                style={{
                  padding: "9px 12px",
                  borderRadius: 10,
                  border: `1px solid ${theme.borderColor}`,
                  background: theme.isDark ? "rgba(0,0,0,0.3)" : "#fff",
                  color: theme.textPrimary,
                  fontSize: 13,
                }}
              />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 95px", gap: 8 }}>
                <input
                  type="tel"
                  value={rsvpPhone}
                  onChange={(e) => setRsvpPhone(e.target.value)}
                  placeholder="Mobile (Optional)"
                  style={{
                    padding: "9px 12px",
                    borderRadius: 10,
                    border: `1px solid ${theme.borderColor}`,
                    background: theme.isDark ? "rgba(0,0,0,0.3)" : "#fff",
                    color: theme.textPrimary,
                    fontSize: 13,
                  }}
                />
                <select
                  value={rsvpGuests}
                  onChange={(e) => setRsvpGuests(Number(e.target.value))}
                  style={{
                    padding: "9px 8px",
                    borderRadius: 10,
                    border: `1px solid ${theme.borderColor}`,
                    background: theme.isDark ? "#222" : "#fff",
                    color: theme.textPrimary,
                    fontSize: 12,
                  }}
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                    <option key={n} value={n}>
                      {n} Guest{n > 1 ? "s" : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setRsvpAttending("yes")}
                  style={{
                    padding: "8px",
                    borderRadius: 10,
                    border: `1px solid ${theme.borderColor}`,
                    background: rsvpAttending === "yes" ? theme.ribbonColor : "transparent",
                    color: rsvpAttending === "yes" ? "#fff" : theme.textPrimary,
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {"\u2713"} Attending
                </button>
                <button
                  type="button"
                  onClick={() => setRsvpAttending("no")}
                  style={{
                    padding: "8px",
                    borderRadius: 10,
                    border: `1px solid ${theme.borderColor}`,
                    background: rsvpAttending === "no" ? theme.ribbonColor : "transparent",
                    color: rsvpAttending === "no" ? "#fff" : theme.textPrimary,
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Unable to Attend
                </button>
              </div>
              <button
                type="submit"
                disabled={rsvpBusy}
                style={{
                  padding: "10px",
                  borderRadius: 999,
                  border: 0,
                  background: theme.ribbonColor,
                  color: "#fff",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {rsvpBusy ? "Submitting..." : "Submit RSVP"}
              </button>
              {rsvpDoneMsg && (
                <div style={{ fontSize: 12, color: "#15803d", fontWeight: 700, textAlign: "center" }}>
                  {rsvpDoneMsg}
                </div>
              )}
            </form>
          )}

          <div style={{ fontSize: 12, color: theme.textMuted }}>
            Crafted by <strong style={{ color: theme.accent }}>{studioName}</strong>
            {studioPhone ? ` \u2022 ${studioPhone}` : ""}
          </div>
        </footer>
      </div>

      {/* PRE-WEDDING FULLSCREEN LIGHTBOX */}
      {lightboxIdx !== null && preWeddingList[lightboxIdx] && (
        <div
          onClick={() => setLightboxIdx(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 95,
            background: "rgba(22, 18, 12, 0.94)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: 18,
            gap: 16,
          }}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            style={{
              position: "absolute",
              top: 16,
              right: 16,
              width: 38,
              height: 38,
              borderRadius: "50%",
              border: `1.5px solid ${theme.gold}`,
              background: "#fff",
              color: "#222",
              display: "grid",
              placeItems: "center",
              cursor: "pointer",
            }}
          >
            <X size={18} />
          </button>

          <img
            src={preWeddingList[lightboxIdx]}
            alt="Pre-wedding full view"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: "100%",
              maxHeight: "76vh",
              borderRadius: 16,
              objectFit: "contain",
              boxShadow: "0 20px 50px rgba(0,0,0,0.6)",
            }}
          />

          <div
            onClick={(e) => e.stopPropagation()}
            style={{ display: "flex", alignItems: "center", gap: 16, color: "#f5e9d3" }}
          >
            <button
              type="button"
              onClick={() =>
                setLightboxIdx(
                  (i) => ((i ?? 0) - 1 + preWeddingList.length) % preWeddingList.length
                )
              }
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                border: "1px solid rgba(255,255,255,0.4)",
                background: "rgba(255,255,255,0.14)",
                color: "#fff",
                display: "grid",
                placeItems: "center",
                cursor: "pointer",
              }}
            >
              <ChevronLeft size={18} />
            </button>

            <span
              style={{
                fontFamily: '"Cinzel", Georgia, serif',
                fontSize: 12,
                letterSpacing: "0.2em",
              }}
            >
              PRE-WEDDING • {lightboxIdx + 1} / {preWeddingList.length}
            </span>

            <button
              type="button"
              onClick={() =>
                setLightboxIdx((i) => ((i ?? 0) + 1) % preWeddingList.length)
              }
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                border: "1px solid rgba(255,255,255,0.4)",
                background: "rgba(255,255,255,0.14)",
                color: "#fff",
                display: "grid",
                placeItems: "center",
                cursor: "pointer",
              }}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}

      {/* GUEST PHOTO LIGHTBOX */}
      {guestLightboxUrl && (
        <div
          onClick={() => setGuestLightboxUrl("")}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 95,
            background: "rgba(0,0,0,0.92)",
            display: "grid",
            placeItems: "center",
            padding: 18,
          }}
        >
          <img
            src={guestLightboxUrl}
            alt="Guest photo"
            style={{
              maxWidth: "100%",
              maxHeight: "84vh",
              borderRadius: 14,
              objectFit: "contain",
            }}
          />
        </div>
      )}

      {/* HOST PIN GUEST LIST MODAL */}
      {hostModalOpen && (
        <div
          onClick={() => setHostModalOpen(false)}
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
                  Enter your Host PIN to check total confirmed guests.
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
                          fontSize: 12,
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <strong>{e.name}</strong>
                          <span style={{ color: e.attending === "yes" ? "#4ade80" : "#f87171" }}>
                            {e.attending === "yes" ? `${e.guests} Guest(s)` : "Declined"}
                          </span>
                        </div>
                        {e.phone && <div style={{ color: "#aaa", fontSize: 11 }}>{e.phone}</div>}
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
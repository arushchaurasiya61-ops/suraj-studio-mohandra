"use client";

import "../shared/golden-fx.css";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Calendar,
  ChevronDown,
  Lock,
  MapPin,
  Menu,
  MessageCircle,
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
} from "@/lib/invitation-types";
import { GoldenDust } from "../shared/GoldenDust";
import { SmartArtwork } from "../shared/SmartArtwork";
import {
  buildInviteCalendarUrl,
  cleanWhatsAppDigits,
  useInviteActions,
  type InviteTemplateProps,
} from "../shared/useInviteActions";

const SHUBH_VIVAH = "\u0936\u0941\u092D \u0935\u093F\u0935\u093E\u0939";
const DEFAULT_MANTRA =
  "|| \u0936\u094D\u0930\u0940 \u0917\u0923\u0947\u0936\u093E\u092F \u0928\u092E\u0903 ||";

function TraditionalOmCrest({ size = 44 }: { size?: number }) {
  return (
    <div
      className="ssm-gold-foil-text"
      style={{
        fontSize: size,
        lineHeight: 1,
        fontWeight: 700,
        textAlign: "center",
        filter: "drop-shadow(0 2px 10px rgba(212,164,78,0.45))",
      }}
    >
      {"\u0950"}
    </div>
  );
}

export function ZardoziCurtainTemplate({
  invitation,
  studioName,
  studioPhone,
  isPreview = false,
}: InviteTemplateProps) {
  const theme =
    INVITATION_THEMES[invitation.theme] || INVITATION_THEMES["lavender-peacock"];
  const actions = useInviteActions(invitation, isPreview);

  // Video-accurate choreography: closed -> untying -> parting -> ganesh -> veil -> opened
  const [stage, setStage] = useState<
    "closed" | "untying" | "parting" | "ganesh" | "veil" | "opened"
  >("closed");
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [petalsOn, setPetalsOn] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestCount, setGuestCount] = useState(2);
  const [attending, setAttending] = useState<"yes" | "no">("yes");
  const [wishes, setWishes] = useState("");
  const [pinInput, setPinInput] = useState("");
  const timersRef = useRef<number[]>([]);

  const calendar = useMemo(
    () => buildMonthCalendarGrid(invitation.weddingDate),
    [invitation.weddingDate]
  );
  const weekday = useMemo(
    () => getWeekdayName(invitation.weddingDate),
    [invitation.weddingDate]
  );
  const city = useMemo(
    () => extractCityLabel(invitation.venueAddress, invitation.venueName),
    [invitation.venueAddress, invitation.venueName]
  );

  useEffect(() => {
    return () => timersRef.current.forEach((t) => window.clearTimeout(t));
  }, []);

  function clearTimers() {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }

  function handleOpenCurtain() {
    if (stage !== "closed") return;
    clearTimers();
    actions.startMusic();
    setStage("untying");
    timersRef.current.push(
      window.setTimeout(() => {
        setStage("parting");
        setPetalsOn(true);
      }, 650),
      window.setTimeout(() => setStage("ganesh"), 1650),
      window.setTimeout(() => setStage("veil"), 3600),
      window.setTimeout(() => setStage("opened"), 5000),
      window.setTimeout(() => setPetalsOn(false), 9800)
    );
  }

  function handleReplay() {
    clearTimers();
    setDoorsOpen(false);
    setMenuOpen(false);
    setPetalsOn(false);
    setStage("closed");
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const ganeshSrc =
    invitation.ganeshImageUrl || "/invite-assets/common/ganesh-traditional.png";
  const miniGaneshSrc = "/invite-assets/common/ganesh-mini-gold.png";
  const curtainLeftSrc = "/invite-assets/zardozi-curtain/curtain-left.png";
  const curtainRightSrc = "/invite-assets/zardozi-curtain/curtain-right.png";
  const coupleHeroSrc =
    invitation.couplePhotoUrl || "/invite-assets/zardozi-curtain/couple-palace.jpg";
  const hoopFrameSrc = "/invite-assets/zardozi-curtain/hoop-frame.png";

  const isParted = stage !== "closed" && stage !== "untying";
  const hostWa = cleanWhatsAppDigits(invitation.whatsappNumber || studioPhone);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: theme.outerBg,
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
          background: theme.cardBg,
          color: theme.textPrimary,
          boxShadow: "0 0 70px rgba(0,0,0,0.68)",
          overflow: "hidden",
        }}
      >
        <GoldenDust showPetals={petalsOn} petalColors={theme.petalColors} />

        {/* ====================================================================
            INTRO OVERLAY: SILK CORSET CURTAINS -> TRADITIONAL GANESH -> VEIL LIFT
        ==================================================================== */}
        {stage !== "opened" && (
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
            {/* Underneath Layer: Traditional Lord Ganesha Artwork on Silk Veil */}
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
                animation:
                  stage === "veil"
                    ? "ssmSheerVeilLift 1.35s cubic-bezier(0.65,0,0.25,1) forwards"
                    : "none",
              }}
            >
              <GoldenDust sparkleCount={28} />
              <div
                style={{
                  position: "relative",
                  zIndex: 2,
                  opacity: isParted ? 1 : 0,
                  transform: isParted ? "scale(1)" : "scale(0.9)",
                  transition: "all 0.9s ease",
                }}
              >
                <SmartArtwork
                  src={ganeshSrc}
                  alt="Shree Ganesh"
                  style={{
                    width: 210,
                    maxWidth: "70vw",
                    height: "auto",
                    margin: "0 auto",
                    display: "block",
                    filter: "drop-shadow(0 10px 28px rgba(212,164,78,0.45))",
                  }}
                  fallback={
                    <div
                      className="ssm-gold-shimmer-border"
                      style={{
                        width: 150,
                        height: 150,
                        margin: "0 auto",
                        borderRadius: "50%",
                        display: "grid",
                        placeItems: "center",
                        background:
                          "radial-gradient(circle, rgba(255,244,194,0.35), transparent 72%)",
                      }}
                    >
                      <TraditionalOmCrest size={74} />
                    </div>
                  }
                />
                <div
                  className="ssm-gold-foil-text"
                  style={{
                    marginTop: 18,
                    fontSize: 20,
                    fontWeight: 700,
                    letterSpacing: "0.08em",
                  }}
                >
                  {invitation.headerMantra || DEFAULT_MANTRA}
                </div>
                <div
                  style={{
                    marginTop: 6,
                    fontSize: 13,
                    letterSpacing: "0.2em",
                    color: theme.textMuted,
                    textTransform: "uppercase",
                  }}
                >
                  {invitation.groomName} & {invitation.brideName}
                </div>
              </div>
            </div>

            {/* Left Embroidered Silk Curtain */}
            <div
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                left: 0,
                width: "50.5%",
                background: theme.curtainBg,
                boxShadow: `inset -16px 0 32px ${theme.curtainShadow}`,
                transform: isParted ? "translateX(-106%)" : "translateX(0)",
                transition: "transform 1.15s cubic-bezier(0.65,0,0.25,1)",
                overflow: "hidden",
              }}
            >
              <SmartArtwork
                src={curtainLeftSrc}
                alt=""
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  pointerEvents: "none",
                }}
              />
            </div>

            {/* Right Embroidered Silk Curtain */}
            <div
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                right: 0,
                width: "50.5%",
                background: theme.curtainBg,
                boxShadow: `inset 16px 0 32px ${theme.curtainShadow}`,
                transform: isParted ? "translateX(106%)" : "translateX(0)",
                transition: "transform 1.15s cubic-bezier(0.65,0,0.25,1)",
                overflow: "hidden",
              }}
            >
              <SmartArtwork
                src={curtainRightSrc}
                alt=""
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  pointerEvents: "none",
                }}
              />
            </div>

            {/* Curtain Heading + Gold Foil Corset Lacing + Tap Bow */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "46px 24px 30px",
                textAlign: "center",
                opacity: isParted ? 0 : 1,
                pointerEvents: stage === "closed" ? "auto" : "none",
                transition: "opacity 0.55s ease",
              }}
            >
              <div>
                <SmartArtwork
                  src={miniGaneshSrc}
                  alt="Shree Ganesh"
                  style={{ width: 42, height: "auto", margin: "0 auto" }}
                  fallback={<TraditionalOmCrest size={34} />}
                />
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
                  className="ssm-gold-foil-text"
                  style={{
                    fontStyle: "italic",
                    fontSize: 44,
                    lineHeight: 1.12,
                    margin: "8px 0 6px",
                    fontWeight: 700,
                  }}
                >
                  {invitation.groomName}{" "}
                  <span style={{ fontFamily: '"Great Vibes", cursive', fontSize: 38 }}>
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
                  {formatInviteDate(invitation.weddingDate)} • {city}
                </div>
              </div>

              {/* Corset Lacing + Glowing Gold-Trimmed Satin Bow */}
              <button
                type="button"
                onClick={handleOpenCurtain}
                style={{
                  background: "none",
                  border: 0,
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "28px 54px",
                    marginBottom: 14,
                  }}
                >
                  {[0, 1, 2, 3, 4, 5].map((n) => (
                    <span
                      key={n}
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: "50%",
                        border: "2.5px solid #f2cc6e",
                        background: "rgba(32,16,8,0.65)",
                        boxShadow: "0 0 10px rgba(242,204,110,0.8)",
                      }}
                    />
                  ))}
                </div>

                <div
                  className="ssm-gold-shimmer-border"
                  style={{
                    padding: "13px 28px",
                    borderRadius: 999,
                    background: `linear-gradient(135deg, ${theme.ribbonColor}, ${theme.ribbonDark})`,
                    color: "#fff8e7",
                    fontFamily: '"Cinzel", Georgia, serif',
                    fontSize: 12,
                    letterSpacing: "0.2em",
                    textTransform: "uppercase",
                    fontWeight: 700,
                    transform:
                      stage === "untying" ? "translateY(54px) scale(0.75)" : "scale(1)",
                    opacity: stage === "untying" ? 0 : 1,
                    transition: "all 0.6s ease",
                    animation:
                      stage === "closed"
                        ? "ssmBowBreathe 2.2s ease-in-out infinite"
                        : "none",
                  }}
                >
                  Tap to Untie & Open
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  clearTimers();
                  setStage("opened");
                }}
                style={{
                  background: "none",
                  border: 0,
                  color: theme.isDark ? "#f3e5c7" : theme.textMuted,
                  fontSize: 11,
                  textDecoration: "underline",
                  cursor: "pointer",
                }}
              >
                Skip Intro
              </button>
            </div>
          </div>
        )}

        {/* ====================================================================
            SECTION 1: PALACE ARCH HERO
        ==================================================================== */}
        <section
          id="zc-hero"
          style={{
            minHeight: "94vh",
            background: theme.heroSky,
            padding: "36px 20px 26px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
            textAlign: "center",
            position: "relative",
          }}
        >
          <div style={{ position: "relative", zIndex: 2 }}>
            <SmartArtwork
              src={miniGaneshSrc}
              alt="Shree Ganesh"
              style={{ width: 38, height: "auto", margin: "0 auto" }}
              fallback={<TraditionalOmCrest size={30} />}
            />
            <div
              style={{
                marginTop: 6,
                fontSize: 13,
                color: theme.isDark ? "#fde68a" : theme.accent,
                fontWeight: 700,
              }}
            >
              {invitation.headerMantra || DEFAULT_MANTRA}
            </div>
            <h1
              className="ssm-gold-foil-text"
              style={{
                fontStyle: "italic",
                fontSize: 48,
                lineHeight: 1.08,
                margin: "10px 0 6px",
                fontWeight: 700,
              }}
            >
              {invitation.groomName}{" "}
              <span style={{ fontFamily: '"Great Vibes", cursive', fontSize: 42 }}>
                &
              </span>{" "}
              {invitation.brideName}
            </h1>
            <div style={{ fontSize: 13, letterSpacing: "0.14em", color: theme.textMuted }}>
              {formatInviteDate(invitation.weddingDate)} • {city}
            </div>
          </div>

          {/* Royal Arch Photo Frame with 24K Gold Shimmer */}
          <div
            className="ssm-gold-shimmer-border"
            style={{
              width: "100%",
              maxWidth: 310,
              aspectRatio: "4 / 5",
              borderRadius: "160px 160px 20px 20px",
              padding: 6,
              margin: "18px auto",
              background: "rgba(255,255,255,0.16)",
              boxShadow: "0 20px 44px rgba(0,0,0,0.28)",
              position: "relative",
              zIndex: 2,
            }}
          >
            <div
              style={{
                width: "100%",
                height: "100%",
                borderRadius: "152px 152px 14px 14px",
                overflow: "hidden",
                background: theme.envelopeBg,
                display: "grid",
                placeItems: "center",
              }}
            >
              <SmartArtwork
                src={coupleHeroSrc}
                alt={`${invitation.groomName} & ${invitation.brideName}`}
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                fallback={
                  <div style={{ padding: 24, color: "#fff8e7", textAlign: "center" }}>
                    <TraditionalOmCrest size={52} />
                    <div
                      style={{
                        fontFamily: '"Great Vibes", cursive',
                        fontSize: 36,
                        marginTop: 12,
                      }}
                    >
                      {invitation.groomName} & {invitation.brideName}
                    </div>
                    <div style={{ fontSize: 12, opacity: 0.8, marginTop: 6 }}>
                      Upload Couple Portrait in Admin to show here
                    </div>
                  </div>
                }
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              document
                .getElementById("zc-doors")
                ?.scrollIntoView({ behavior: "smooth" })
            }
            style={{
              padding: "7px 18px",
              borderRadius: 999,
              border: `1px solid ${theme.gold}`,
              background: "rgba(255,255,255,0.9)",
              color: "#3b1723",
              fontSize: 12,
              fontWeight: 700,
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              cursor: "pointer",
              animation: "ssmBounceCue 1.8s ease-in-out infinite",
            }}
          >
            Scroll <ChevronDown size={14} />
          </button>
        </section>

        {/* ====================================================================
            SECTION 2: "OUR INVITATION" DOUBLE-DOOR REVEAL
        ==================================================================== */}
        <section id="zc-doors" style={{ padding: "44px 18px", textAlign: "center" }}>
          <div className="ssm-gold-divider" style={{ marginBottom: 28 }} />
          <h2
            className="ssm-gold-foil-text"
            style={{
              fontFamily: '"Great Vibes", cursive',
              fontSize: 44,
              margin: "0 0 18px",
              fontWeight: 400,
            }}
          >
            Our invitation
          </h2>

          <div
            onClick={() => {
              if (!doorsOpen) setDoorsOpen(true);
            }}
            className="ssm-gold-shimmer-border"
            style={{
              position: "relative",
              borderRadius: 20,
              overflow: "hidden",
              minHeight: 410,
              background: theme.parchmentBg,
              color: "#331624",
              cursor: doorsOpen ? "default" : "pointer",
              boxShadow: "0 18px 42px rgba(0,0,0,0.22)",
            }}
          >
            <div
              style={{
                margin: 12,
                borderRadius: 14,
                border: `1.5px solid ${theme.gold}`,
                padding: "28px 18px",
                minHeight: 386,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
              }}
            >
              <SmartArtwork
                src={miniGaneshSrc}
                alt="Shree Ganesh"
                style={{ width: 42, height: "auto" }}
                fallback={<TraditionalOmCrest size={34} />}
              />
              <div style={{ fontSize: 13, fontWeight: 700, color: "#8a2c4a" }}>
                {invitation.headerMantra || DEFAULT_MANTRA}
              </div>
              <p style={{ fontSize: 14, color: "#5f3b49", margin: "4px 0 8px", maxWidth: 290 }}>
                {invitation.inviteMessage}
              </p>
              <div style={{ fontFamily: '"Great Vibes", cursive', fontSize: 36, color: "#7a2356" }}>
                {invitation.brideName}
              </div>
              {invitation.brideParents && (
                <div style={{ fontSize: 12, color: "#6b4757" }}>{invitation.brideParents}</div>
              )}
              <div style={{ fontStyle: "italic", fontSize: 14, color: "#a4742a" }}>with</div>
              <div style={{ fontFamily: '"Great Vibes", cursive', fontSize: 36, color: "#7a2356" }}>
                {invitation.groomName}
              </div>
              {invitation.groomParents && (
                <div style={{ fontSize: 12, color: "#6b4757" }}>{invitation.groomParents}</div>
              )}
              <div className="ssm-gold-divider" style={{ width: 100, margin: "8px auto" }} />
              <div style={{ fontSize: 14, fontWeight: 700 }}>
                {weekday ? `${weekday}, ` : ""}
                {formatInviteDate(invitation.weddingDate)}
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#7a2356" }}>
                {invitation.venueName}
              </div>
              {invitation.venueAddress && (
                <div style={{ fontSize: 12, color: "#6b4757" }}>{invitation.venueAddress}</div>
              )}
            </div>

            {/* Double Doors */}
            <div
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                left: 0,
                width: "50%",
                background: theme.curtainBg,
                borderRight: `2px solid ${theme.gold}`,
                transform: doorsOpen ? "translateX(-103%)" : "translateX(0)",
                transition: "transform 1s cubic-bezier(0.65,0,0.25,1)",
              }}
            >
              <SmartArtwork
                src={curtainLeftSrc}
                alt=""
                style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.92 }}
              />
            </div>
            <div
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                right: 0,
                width: "50%",
                background: theme.curtainBg,
                borderLeft: `2px solid ${theme.gold}`,
                transform: doorsOpen ? "translateX(103%)" : "translateX(0)",
                transition: "transform 1s cubic-bezier(0.65,0,0.25,1)",
              }}
            >
              <SmartArtwork
                src={curtainRightSrc}
                alt=""
                style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.92 }}
              />
            </div>

            {!doorsOpen && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "grid",
                  placeItems: "center",
                  zIndex: 5,
                }}
              >
                <span
                  className="ssm-gold-shimmer-border"
                  style={{
                    padding: "11px 22px",
                    borderRadius: 999,
                    background: `linear-gradient(135deg, ${theme.ribbonColor}, ${theme.ribbonDark})`,
                    color: "#fff8e7",
                    fontFamily: '"Cinzel", Georgia, serif',
                    fontSize: 11,
                    letterSpacing: "0.18em",
                    textTransform: "uppercase",
                    fontWeight: 700,
                    animation: "ssmBowBreathe 2.1s ease-in-out infinite",
                  }}
                >
                  Tap to Open Card
                </span>
              </div>
            )}
          </div>
        </section>

        {/* ====================================================================
            SECTION 3: EMBROIDERY HOOP SAVE THE DATE CALENDAR + HEART TRACE
        ==================================================================== */}
        <section id="zc-date" style={{ padding: "40px 18px", textAlign: "center", display: "grid", gap: 14 }}>
          <div className="ssm-gold-divider" />
          <div>
            <div style={{ fontFamily: '"Cinzel", Georgia, serif', fontSize: 11, letterSpacing: "0.24em", color: theme.textMuted }}>
              A {(weekday || "DAY").toUpperCase()} IN {city.toUpperCase()}
            </div>
            <h2
              className="ssm-gold-foil-text"
              style={{ fontFamily: '"Great Vibes", cursive', fontSize: 46, margin: "4px 0 0", fontWeight: 400 }}
            >
              Save the date
            </h2>
          </div>

          <div
            style={{
              position: "relative",
              width: 312,
              height: 312,
              margin: "0 auto",
              borderRadius: "50%",
              border: `4px solid ${theme.gold}`,
              boxShadow: "0 0 28px rgba(212,164,78,0.3), inset 0 0 16px rgba(212,164,78,0.22)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: "36px 34px",
              boxSizing: "border-box",
            }}
          >
            <SmartArtwork
              src={hoopFrameSrc}
              alt=""
              style={{
                position: "absolute",
                inset: -16,
                width: "calc(100% + 32px)",
                height: "calc(100% + 32px)",
                objectFit: "contain",
                pointerEvents: "none",
              }}
            />

            <div style={{ fontSize: 20, fontWeight: 700, color: theme.accent, marginBottom: 8, position: "relative", zIndex: 2 }}>
              {calendar.monthLabel} {calendar.year}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", width: "100%", fontSize: 11, fontWeight: 700, color: theme.textMuted, marginBottom: 4, position: "relative", zIndex: 2 }}>
              {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                <div key={i}>{d}</div>
              ))}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", width: "100%", rowGap: 4, fontSize: 13, fontWeight: 600, position: "relative", zIndex: 2 }}>
              {calendar.cells.map((dayNum, idx) => {
                const isDay = dayNum === calendar.highlightDay;
                return (
                  <div key={idx} style={{ height: 26, display: "grid", placeItems: "center", position: "relative", color: isDay ? theme.accent : theme.textPrimary, fontWeight: isDay ? 800 : 600 }}>
                    {isDay && (
                      <svg viewBox="0 0 40 36" fill="none" style={{ position: "absolute", width: 34, height: 31, top: -3, left: "50%", transform: "translateX(-50%)", pointerEvents: "none" }}>
                        <path
                          d="M20 32C20 32 5 22.8 5 12.2C5 6.8 9.2 3 14 3C17.1 3 19.2 4.8 20 6.8C20.8 4.8 22.9 3 26 3C30.8 3 35 6.8 35 12.2C35 22.8 20 32 20 32Z"
                          stroke={theme.ribbonColor}
                          strokeWidth="2.4"
                          strokeDasharray="150"
                          style={{ animation: "ssmHeartTrace 2.4s ease forwards" }}
                        />
                      </svg>
                    )}
                    <span style={{ position: "relative", zIndex: 2 }}>{dayNum ?? ""}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {!actions.countdown.past && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, maxWidth: 320, margin: "0 auto", width: "100%" }}>
              {[
                [actions.countdown.days, "Days"],
                [actions.countdown.hours, "Hours"],
                [actions.countdown.mins, "Minutes"],
                [actions.countdown.secs, "Seconds"],
              ].map(([val, lbl]) => (
                <div key={String(lbl)} style={{ padding: "8px 4px", borderRadius: 12, background: theme.surfaceBg, border: `1px solid ${theme.borderColor}` }}>
                  <div className="ssm-gold-foil-text" style={{ fontSize: 28, fontWeight: 700, lineHeight: 1.05 }}>
                    {String(val).padStart(2, "0")}
                  </div>
                  <div style={{ fontSize: 11, color: theme.textMuted }}>{lbl}</div>
                </div>
              ))}
            </div>
          )}

          <div>
            <a
              href={buildInviteCalendarUrl(invitation)}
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

        {/* ====================================================================
            SECTION 4: CELEBRATIONS + VENUE + RSVP
        ==================================================================== */}
        {invitation.events.length > 0 && (
          <section id="zc-events" style={{ padding: "32px 18px", display: "grid", gap: 12 }}>
            <div className="ssm-gold-divider" />
            <h2 className="ssm-gold-foil-text" style={{ fontFamily: '"Great Vibes", cursive', fontSize: 42, margin: 0, textAlign: "center", fontWeight: 400 }}>
              The celebrations
            </h2>
            <div style={{ display: "flex", gap: 12, overflowX: "auto", paddingBottom: 8, scrollSnapType: "x mandatory" }}>
              {invitation.events.map((ev) => (
                <div
                  key={ev.id}
                  className="ssm-gold-shimmer-border"
                  style={{
                    minWidth: 250,
                    flexShrink: 0,
                    scrollSnapAlign: "start",
                    borderRadius: 18,
                    background: theme.surfaceBg,
                    padding: "18px 16px",
                    textAlign: "center",
                    display: "grid",
                    gap: 6,
                  }}
                >
                  <div style={{ fontSize: 21, fontWeight: 700, color: theme.accent }}>{ev.title}</div>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{formatInviteDate(ev.date)}</div>
                  {ev.time && <div style={{ fontSize: 13, color: theme.textMuted }}>{ev.time}</div>}
                  {ev.venue && <div style={{ fontSize: 12, color: theme.textMuted }}>{ev.venue}</div>}
                </div>
              ))}
            </div>
          </section>
        )}

        <section id="zc-venue" style={{ padding: "24px 18px" }}>
          <div className="ssm-gold-shimmer-border" style={{ borderRadius: 20, background: theme.surfaceBg, padding: "24px 16px", textAlign: "center", display: "grid", gap: 8 }}>
            <MapPin size={22} color={theme.gold} style={{ margin: "0 auto" }} />
            <div style={{ fontSize: 22, fontWeight: 700, color: theme.accent }}>{invitation.venueName}</div>
            {invitation.venueAddress && <div style={{ fontSize: 13, color: theme.textMuted }}>{invitation.venueAddress}</div>}
            {invitation.mapsUrl && (
              <div style={{ marginTop: 6 }}>
                <a href={invitation.mapsUrl} target="_blank" rel="noopener noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "10px 20px", borderRadius: 999, background: theme.ribbonColor, color: "#fff", fontSize: 12, fontWeight: 700, textDecoration: "none" }}>
                  <MapPin size={14} /> Open Google Maps
                </a>
              </div>
            )}
          </div>
        </section>

        {invitation.rsvpEnabled && (
          <section id="zc-rsvp" style={{ padding: "24px 18px" }}>
            <div className="ssm-gold-shimmer-border" style={{ borderRadius: 20, background: theme.surfaceBg, padding: "22px 16px", display: "grid", gap: 10 }}>
              <h2 className="ssm-gold-foil-text" style={{ fontFamily: '"Great Vibes", cursive', fontSize: 38, margin: 0, textAlign: "center", fontWeight: 400 }}>
                Kindly RSVP
              </h2>
              {actions.rsvpDone ? (
                <div style={{ textAlign: "center", display: "grid", gap: 10 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: theme.accent }}>
                    {"\u2713"} Thank you, {actions.rsvpDone.name}!
                  </div>
                  {hostWa && (
                    <a
                      href={`https://wa.me/${hostWa}?text=${encodeURIComponent(
                        `Namaste! Main ${actions.rsvpDone.name} (${actions.rsvpDone.guests} guests) ${invitation.groomName} & ${invitation.brideName} ki shaadi mein aane ki confirmation bhej raha/rahi hoon.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "10px 16px", borderRadius: 999, background: "#16a34a", color: "#fff", fontSize: 13, fontWeight: 700, textDecoration: "none" }}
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
                  style={{ display: "grid", gap: 9 }}
                >
                  <input type="text" required value={guestName} onChange={(e) => setGuestName(e.target.value)} placeholder="Your Full Name *" style={{ padding: "10px 12px", borderRadius: 10, border: `1px solid ${theme.borderColor}`, background: "transparent", color: theme.textPrimary, fontSize: 14 }} />
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 96px", gap: 8 }}>
                    <input type="tel" value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)} placeholder="Mobile (Optional)" style={{ padding: "10px 12px", borderRadius: 10, border: `1px solid ${theme.borderColor}`, background: "transparent", color: theme.textPrimary, fontSize: 14 }} />
                    <select value={guestCount} onChange={(e) => setGuestCount(Number(e.target.value))} style={{ padding: "10px 8px", borderRadius: 10, border: `1px solid ${theme.borderColor}`, background: "rgba(0,0,0,0.08)", color: theme.textPrimary, fontSize: 13 }}>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                        <option key={n} value={n} style={{ color: "#111" }}>{n} Guest{n > 1 ? "s" : ""}</option>
                      ))}
                    </select>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <button type="button" onClick={() => setAttending("yes")} style={{ padding: "8px", borderRadius: 10, border: `1px solid ${theme.borderColor}`, background: attending === "yes" ? theme.ribbonColor : "transparent", color: attending === "yes" ? "#fff" : theme.textPrimary, fontWeight: 700, cursor: "pointer" }}>{"\u2713"} Attending</button>
                    <button type="button" onClick={() => setAttending("no")} style={{ padding: "8px", borderRadius: 10, border: `1px solid ${theme.borderColor}`, background: attending === "no" ? theme.ribbonColor : "transparent", color: attending === "no" ? "#fff" : theme.textPrimary, fontWeight: 700, cursor: "pointer" }}>Unable to Attend</button>
                  </div>
                  <textarea rows={2} value={wishes} onChange={(e) => setWishes(e.target.value)} placeholder="Blessings / Wishes (Optional)..." style={{ padding: "9px 12px", borderRadius: 10, border: `1px solid ${theme.borderColor}`, background: "transparent", color: theme.textPrimary, fontSize: 13 }} />
                  {actions.rsvpError && <div style={{ fontSize: 12, color: "#dc2626" }}>{actions.rsvpError}</div>}
                  <button type="submit" disabled={actions.rsvpBusy} style={{ padding: "11px", borderRadius: 999, border: 0, background: theme.ribbonColor, color: "#fff", fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                    <Send size={14} /> {actions.rsvpBusy ? "Submitting..." : "Confirm RSVP"}
                  </button>
                </form>
              )}
            </div>
          </section>
        )}

        <footer style={{ padding: "20px 18px 80px", textAlign: "center", display: "grid", gap: 10 }}>
          {invitation.hostFamily && <div style={{ fontSize: 15, fontWeight: 700, color: theme.accent }}>{invitation.hostFamily}</div>}
          <div style={{ display: "flex", justifyContent: "center", gap: 8, flexWrap: "wrap" }}>
            {invitation.hasGuestPin && !isPreview && (
              <button type="button" onClick={() => { actions.setHostModalOpen(true); actions.setHostError(""); }} style={{ background: "none", border: `1px solid ${theme.borderColor}`, borderRadius: 999, padding: "6px 14px", fontSize: 12, color: theme.textMuted, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 5 }}>
                <Lock size={12} /> Host Guest Count
              </button>
            )}
            <button type="button" onClick={handleReplay} style={{ background: "none", border: `1px solid ${theme.borderColor}`, borderRadius: 999, padding: "6px 14px", fontSize: 12, color: theme.textMuted, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 5 }}>
              <RotateCcw size={12} /> Replay Curtain Intro
            </button>
          </div>
          <div style={{ fontSize: 12, color: theme.textMuted }}>
            Crafted by <strong style={{ color: theme.accent }}>{studioName}</strong>
            {studioPhone ? ` \u2022 ${studioPhone}` : ""}
          </div>
        </footer>

        {/* Floating Music + Quick Nav */}
        {stage === "opened" && (
          <>
            {invitation.musicUrl && (
              <button type="button" onClick={actions.toggleMusic} style={{ position: "fixed", bottom: 16, left: 16, zIndex: 55, width: 42, height: 42, borderRadius: "50%", border: `1.5px solid ${theme.gold}`, background: "rgba(255,255,255,0.92)", color: "#4a1942", display: "grid", placeItems: "center", cursor: "pointer" }}>
                {actions.musicOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
              </button>
            )}
            <button type="button" onClick={() => setMenuOpen((v) => !v)} style={{ position: "fixed", bottom: 16, right: 16, zIndex: 55, width: 42, height: 42, borderRadius: "50%", border: `1.5px solid ${theme.gold}`, background: "rgba(255,255,255,0.92)", color: "#4a1942", display: "grid", placeItems: "center", cursor: "pointer" }}>
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            {menuOpen && (
              <div style={{ position: "fixed", bottom: 68, right: 16, zIndex: 56, borderRadius: 16, background: "rgba(22,16,24,0.95)", border: `1px solid ${theme.gold}`, padding: 10, display: "grid", gap: 6, minWidth: 160 }}>
                {[
                  ["zc-hero", "Top Hero"],
                  ["zc-doors", "Our Invitation"],
                  ["zc-date", "Save the Date"],
                  ["zc-events", "Celebrations"],
                  ["zc-venue", "Venue & Maps"],
                  ["zc-rsvp", "RSVP"],
                ].map(([id, label]) => (
                  <button key={id} type="button" onClick={() => { setMenuOpen(false); document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }); }} style={{ textAlign: "left", padding: "7px 12px", borderRadius: 10, border: 0, background: "rgba(255,255,255,0.06)", color: "#fff7e6", fontSize: 12, cursor: "pointer" }}>
                    {label}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Host PIN Modal */}
      {actions.hostModalOpen && (
        <div onClick={() => actions.setHostModalOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 95, background: "rgba(0,0,0,0.82)", display: "grid", placeItems: "center", padding: 16, fontFamily: "system-ui, sans-serif" }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 420, maxHeight: "84vh", overflowY: "auto", borderRadius: 20, background: "#13110e", border: "1px solid rgba(234,179,8,0.45)", padding: 20, color: "#fff", display: "grid", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong style={{ fontSize: 15, display: "flex", alignItems: "center", gap: 6 }}>
                <Users size={16} color="#eab308" /> Live RSVP Guest List
              </strong>
              <button type="button" onClick={() => actions.setHostModalOpen(false)} style={{ background: "none", border: 0, color: "#aaa", cursor: "pointer" }}><X size={18} /></button>
            </div>
            {!actions.hostSummary ? (
              <form onSubmit={(e) => { e.preventDefault(); void actions.unlockHostList(pinInput); }} style={{ display: "grid", gap: 10 }}>
                <input type="password" value={pinInput} onChange={(e) => setPinInput(e.target.value)} placeholder="Enter Host PIN" autoFocus style={{ padding: "10px 12px", borderRadius: 10, border: "1px solid rgba(234,179,8,0.4)", background: "rgba(0,0,0,0.5)", color: "#fff", textAlign: "center", letterSpacing: "0.2em" }} />
                {actions.hostError && <div style={{ fontSize: 12, color: "#f87171" }}>{actions.hostError}</div>}
                <button type="submit" disabled={actions.hostLoading} style={{ padding: "10px", borderRadius: 10, border: 0, background: "#eab308", color: "#000", fontWeight: 700, cursor: "pointer" }}>
                  {actions.hostLoading ? "Checking..." : "Unlock Guest List"}
                </button>
              </form>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, textAlign: "center" }}>
                  <div style={{ background: "rgba(255,255,255,0.06)", padding: 10, borderRadius: 10 }}><div style={{ fontSize: 20, fontWeight: 800, color: "#4ade80" }}>{actions.hostSummary.totalGuests}</div><div style={{ fontSize: 10, color: "#aaa" }}>Guests</div></div>
                  <div style={{ background: "rgba(255,255,255,0.06)", padding: 10, borderRadius: 10 }}><div style={{ fontSize: 20, fontWeight: 800, color: "#eab308" }}>{actions.hostSummary.attendingFamilies}</div><div style={{ fontSize: 10, color: "#aaa" }}>Attending</div></div>
                  <div style={{ background: "rgba(255,255,255,0.06)", padding: 10, borderRadius: 10 }}><div style={{ fontSize: 20, fontWeight: 800, color: "#f87171" }}>{actions.hostSummary.declinedFamilies}</div><div style={{ fontSize: 10, color: "#aaa" }}>Declined</div></div>
                </div>
                {actions.hostSummary.entries.map((e) => (
                  <div key={e.id} style={{ padding: 10, borderRadius: 10, background: "rgba(255,255,255,0.05)", fontSize: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <strong>{e.name}</strong>
                      <span style={{ color: e.attending === "yes" ? "#4ade80" : "#f87171" }}>{e.attending === "yes" ? `${e.guests} Guest(s)` : "Declined"}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
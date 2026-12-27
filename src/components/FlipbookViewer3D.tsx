"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PageFlip } from "page-flip";
import {
  ChevronLeft,
  ChevronRight,
  Grid,
  Lock,
  Maximize2,
  Minimize2,
  Music,
  Pause,
  Play,
  Share2,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  X,
} from "lucide-react";
import {
  FLIPBOOK_THEMES,
  getPageDimensions,
  type FlipbookGlobalBranding,
  type FlipbookRecord,
} from "@/lib/flipbook-types";

interface RenderedLeaf {
  id: string;
  url?: string;
  half: "full" | "left" | "right" | "brand-cover" | "brand-back";
  density: "hard" | "soft";
  label?: string;
  sheetIndex: number;
}

function playPaperFlipSound(ctxRef: React.MutableRefObject<AudioContext | null>) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    if (!ctxRef.current) ctxRef.current = new AudioCtx();
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") void ctx.resume();

    const duration = 0.22;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      const t = i / bufferSize;
      const env = Math.sin(t * Math.PI) * Math.pow(1 - t, 0.7);
      data[i] = (Math.random() * 2 - 1) * env * 0.35;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1400, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(650, ctx.currentTime + duration);
    filter.Q.value = 0.9;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.45, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  } catch {
    // Ignore autoplay restrictions
  }
}

export function FlipbookViewer3D({
  initialFlipbook,
  studioBranding,
  requiresPin = false,
  isPreview = false,
  onClosePreview,
}: {
  initialFlipbook: Omit<FlipbookRecord, "pin">;
  studioBranding?: FlipbookGlobalBranding;
  requiresPin?: boolean;
  isPreview?: boolean;
  onClosePreview?: () => void;
}) {
  const [album, setAlbum] = useState<Omit<FlipbookRecord, "pin">>(initialFlipbook);
  const resolvedStudioName =
    studioBranding?.studioName?.trim() || album.subtitle || "Suraj Studio Mohandra";
  const resolvedStudioPhone = studioBranding?.studioPhone?.trim() || "";

  const [unlocked, setUnlocked] = useState(!requiresPin || isPreview);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [unlocking, setUnlocking] = useState(false);

  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [orientation, setOrientation] = useState<"landscape" | "portrait">("landscape");
  const [soundOn, setSoundOn] = useState(initialFlipbook.soundEnabled ?? true);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [showThumbs, setShowThumbs] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const pageFlipRef = useRef<PageFlip | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const bgAudioRef = useRef<HTMLAudioElement | null>(null);
  const soundOnRef = useRef(soundOn);
  const dragRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    baseX: 0,
    baseY: 0,
  });

  useEffect(() => {
    soundOnRef.current = soundOn;
  }, [soundOn]);

  useEffect(() => {
    if (isPreview) setAlbum(initialFlipbook);
  }, [initialFlipbook, isPreview]);

  useEffect(() => {
    if (!unlocked || isPreview) return;
    if (!requiresPin) {
      void fetch(`/api/flipbooks/${album.slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ countView: true }),
      }).catch(() => {});
    }
  }, [unlocked, isPreview, requiresPin, album.slug]);

  const leaves: RenderedLeaf[] = useMemo(() => {
    const out: RenderedLeaf[] = [];
    const sheets = album.sheets || [];

    const hasExplicitFront = sheets[0]?.type === "front_cover";
    if (!hasExplicitFront) {
      out.push({
        id: "auto-front-cover",
        half: "brand-cover",
        density: "hard",
        label: "Front Cover",
        sheetIndex: -1,
      });
    }

    sheets.forEach((sheet, idx) => {
      if (sheet.type === "front_cover") {
        out.push({
          id: `${sheet.id}-front`,
          url: sheet.url,
          half: "full",
          density: "hard",
          label: sheet.label || "Front Cover",
          sheetIndex: idx,
        });
      } else if (sheet.type === "back_cover") {
        out.push({
          id: `${sheet.id}-back`,
          url: sheet.url,
          half: "full",
          density: "hard",
          label: sheet.label || "Back Cover",
          sheetIndex: idx,
        });
      } else if (sheet.type === "spread") {
        if (out.length % 2 === 0) {
          out.push({
            id: `${sheet.id}-spacer`,
            half: "brand-back",
            density: "soft",
            label: "",
            sheetIndex: idx,
          });
        }
        out.push({
          id: `${sheet.id}-L`,
          url: sheet.url,
          half: "left",
          density: "soft",
          label: sheet.label || `Sheet ${idx + 1}`,
          sheetIndex: idx,
        });
        out.push({
          id: `${sheet.id}-R`,
          url: sheet.url,
          half: "right",
          density: "soft",
          label: sheet.label || `Sheet ${idx + 1}`,
          sheetIndex: idx,
        });
      } else {
        out.push({
          id: `${sheet.id}-single`,
          url: sheet.url,
          half: "full",
          density: "soft",
          label: sheet.label || `Page ${idx + 1}`,
          sheetIndex: idx,
        });
      }
    });

    const hasExplicitBack = sheets[sheets.length - 1]?.type === "back_cover";
    if (!hasExplicitBack) {
      if (out.length % 2 === 0) {
        out.push({
          id: "auto-inner-blank",
          half: "brand-back",
          density: "soft",
          label: "",
          sheetIndex: -1,
        });
      }
      out.push({
        id: "auto-back-cover",
        half: "brand-back",
        density: "hard",
        label: "Back Cover",
        sheetIndex: -1,
      });
    } else if (out.length % 2 !== 0) {
      const back = out.pop()!;
      out.push({
        id: "auto-pre-back-spacer",
        half: "brand-back",
        density: "soft",
        label: "",
        sheetIndex: -1,
      });
      out.push(back);
    }

    return out;
  }, [album.sheets]);

  useEffect(() => {
    if (!unlocked || !hostRef.current || leaves.length === 0) return;

    const host = hostRef.current;
    host.innerHTML = "";

    const bookEl = document.createElement("div");
    bookEl.className = "flipix-book-root";
    host.appendChild(bookEl);

    const pageNodes: HTMLElement[] = [];
    const phoneCoverHtml = resolvedStudioPhone
      ? `<div style="font-size:12px;color:#e5c36b;margin-top:8px;letter-spacing:0.1em;">${escapeHtml(resolvedStudioPhone)}</div>`
      : "";
    const phoneBackHtml = resolvedStudioPhone
      ? `<div style="font-size:13px;font-weight:600;color:#eab308;margin-top:8px;letter-spacing:0.08em;">Mob: ${escapeHtml(resolvedStudioPhone)}</div>`
      : "";

    leaves.forEach((leaf, idx) => {
      const pageEl = document.createElement("div");
      pageEl.setAttribute("data-density", leaf.density);
      pageEl.style.position = "relative";
      pageEl.style.overflow = "hidden";
      pageEl.style.backgroundColor = "#11100e";
      pageEl.style.userSelect = "none";

      if (leaf.half === "brand-cover") {
        pageEl.innerHTML = `
          <div style="width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:28px;text-align:center;background:radial-gradient(circle at top,#2d2415,#120e08 75%);border:2px solid rgba(234,179,8,0.35);box-sizing:border-box;">
            <div style="font-size:10px;letter-spacing:0.35em;text-transform:uppercase;color:#eab308;margin-bottom:16px;">DIGITAL WEDDING E-ALBUM</div>
            <div style="font-size:28px;font-weight:700;color:#fff7e6;line-height:1.25;margin-bottom:10px;">${escapeHtml(album.coupleName || album.title)}</div>
            <div style="font-size:13px;color:#d6c7a9;margin-bottom:24px;">${escapeHtml(album.eventDate || "")}</div>
            <div style="width:60px;height:1px;background:linear-gradient(90deg,transparent,#eab308,transparent);margin-bottom:22px;"></div>
            <div style="font-size:11px;letter-spacing:0.22em;text-transform:uppercase;color:#eab308;">${escapeHtml(resolvedStudioName.toUpperCase())}</div>
            ${phoneCoverHtml}
          </div>
        `;
      } else if (leaf.half === "brand-back") {
        pageEl.innerHTML = `
          <div style="width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center;background:radial-gradient(circle at center,#1d170f,#0c0906 80%);border:1px solid rgba(234,179,8,0.2);box-sizing:border-box;">
            <div style="font-size:11px;letter-spacing:0.28em;text-transform:uppercase;color:#eab308;margin-bottom:8px;">CRAFTED WITH LOVE BY</div>
            <div style="font-size:18px;font-weight:700;color:#fff;letter-spacing:0.08em;">${escapeHtml(resolvedStudioName.toUpperCase())}</div>
            ${phoneBackHtml}
            <div style="font-size:11px;color:#a8a29e;margin-top:8px;">Wedding Photography • Cinematic Films • Luxury Albums</div>
          </div>
        `;
      } else if (leaf.url) {
        const img = document.createElement("img");
        img.src = leaf.url;
        img.alt = leaf.label || `Page ${idx + 1}`;
        img.draggable = false;
        img.loading = idx < 6 ? "eager" : "lazy";

        if (leaf.half === "left") {
          img.style.position = "absolute";
          img.style.top = "0";
          img.style.left = "0";
          img.style.width = "200%";
          img.style.height = "100%";
          img.style.maxWidth = "none";
          img.style.objectFit = "cover";
        } else if (leaf.half === "right") {
          img.style.position = "absolute";
          img.style.top = "0";
          img.style.left = "-100%";
          img.style.width = "200%";
          img.style.height = "100%";
          img.style.maxWidth = "none";
          img.style.objectFit = "cover";
        } else {
          img.style.width = "100%";
          img.style.height = "100%";
          img.style.objectFit = "cover";
        }
        pageEl.appendChild(img);

        if (leaf.half === "left") {
          const crease = document.createElement("div");
          crease.style.cssText =
            "position:absolute;top:0;right:0;bottom:0;width:36px;pointer-events:none;background:linear-gradient(to left,rgba(0,0,0,0.42) 0%,rgba(0,0,0,0.14) 38%,rgba(255,255,255,0.06) 65%,transparent 100%);";
          pageEl.appendChild(crease);
        } else if (leaf.half === "right") {
          const crease = document.createElement("div");
          crease.style.cssText =
            "position:absolute;top:0;left:0;bottom:0;width:36px;pointer-events:none;background:linear-gradient(to right,rgba(0,0,0,0.42) 0%,rgba(0,0,0,0.14) 38%,rgba(255,255,255,0.06) 65%,transparent 100%);";
          pageEl.appendChild(crease);
        } else if (leaf.density === "hard") {
          const gloss = document.createElement("div");
          gloss.style.cssText =
            "position:absolute;inset:0;pointer-events:none;background:linear-gradient(125deg,rgba(255,255,255,0.14) 0%,transparent 35%,rgba(0,0,0,0.22) 100%);box-shadow:inset 0 0 0 1px rgba(255,255,255,0.12);";
          pageEl.appendChild(gloss);
        }
      }

      bookEl.appendChild(pageEl);
      pageNodes.push(pageEl);
    });

    const dims = getPageDimensions(album.format || "12x36");

    const options = {
      width: dims.width,
      height: dims.height,
      size: "stretch",
      minWidth: 260,
      maxWidth: 960,
      minHeight: 200,
      maxHeight: 820,
      drawShadow: true,
      flippingTime: 900,
      usePortrait: true,
      startZIndex: 0,
      autoSize: true,
      maxShadowOpacity: 0.65,
      showCover: true,
      mobileScrollSupport: true,
      showPageCorners: true,
      useMouseEvents: true,
      swipeDistance: 25,
      clickEventForward: false,
      disableFlipByClick: false,
    } as unknown as ConstructorParameters<typeof PageFlip>[1];

    const pf = new PageFlip(bookEl, options);
    pf.loadFromHTML(pageNodes);

    pf.on("flip", (e: { data: unknown }) => {
      const idx = typeof e.data === "number" ? e.data : Number(e.data) || 0;
      setCurrentPage(idx);
    });

    pf.on("changeState", (e: { data: unknown }) => {
      if (e.data === "flipping" && soundOnRef.current) {
        playPaperFlipSound(audioCtxRef);
      }
    });

    pf.on("changeOrientation", (e: { data: unknown }) => {
      if (e.data === "portrait" || e.data === "landscape") {
        setOrientation(e.data);
      }
    });

    pageFlipRef.current = pf;
    setTotalPages(leaves.length);
    setCurrentPage(0);

    return () => {
      try {
        pf.destroy();
      } catch {
        // ignore cleanup edge case
      }
      pageFlipRef.current = null;
      host.innerHTML = "";
    };
  }, [
    unlocked,
    leaves,
    album.format,
    album.coupleName,
    album.title,
    album.eventDate,
    resolvedStudioName,
    resolvedStudioPhone,
  ]);

  const flipNext = useCallback(() => {
    pageFlipRef.current?.flipNext("bottom");
  }, []);

  const flipPrev = useCallback(() => {
    pageFlipRef.current?.flipPrev("bottom");
  }, []);

  const flipTo = useCallback((pageIndex: number) => {
    const pf = pageFlipRef.current;
    if (!pf) return;
    try {
      pf.flip(pageIndex, "bottom");
    } catch {
      pf.turnToPage(pageIndex);
    }
  }, []);

  useEffect(() => {
    if (!unlocked) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "ArrowRight") flipNext();
      if (e.key === "ArrowLeft") flipPrev();
      if (e.key === "Escape" && zoom > 1) {
        setZoom(1);
        setPan({ x: 0, y: 0 });
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [unlocked, flipNext, flipPrev, zoom]);

  useEffect(() => {
    if (!autoPlay || !unlocked) return;
    const timer = window.setInterval(() => {
      const pf = pageFlipRef.current;
      if (!pf) return;
      const idx = pf.getCurrentPageIndex();
      if (idx >= totalPages - 1) {
        pf.turnToPage(0);
      } else {
        pf.flipNext("bottom");
      }
    }, 3800);
    return () => window.clearInterval(timer);
  }, [autoPlay, unlocked, totalPages]);

  function toggleMusic() {
    if (!bgAudioRef.current) return;
    if (musicPlaying) {
      bgAudioRef.current.pause();
      setMusicPlaying(false);
    } else {
      bgAudioRef.current
        .play()
        .then(() => setMusicPlaying(true))
        .catch(() => {});
    }
  }

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement && rootRef.current) {
        await rootRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // ignore unsupported Safari
    }
  }

  async function handleShare() {
    const url = `${window.location.origin}/flipbook/${album.slug}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${album.coupleName} — Digital E-Album`,
          text: `Open ${album.coupleName}'s 3D Wedding Flipbook by ${resolvedStudioName}`,
          url,
        });
        return;
      } catch {
        // fallback to copy
      }
    }
    await navigator.clipboard.writeText(url).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  }

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    setUnlocking(true);
    setPinError("");
    try {
      const res = await fetch(`/api/flipbooks/${album.slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pinInput, countView: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Invalid PIN");
      setAlbum(data.flipbook);
      setUnlocked(true);
    } catch (err) {
      setPinError(err instanceof Error ? err.message : "Wrong PIN");
    } finally {
      setUnlocking(false);
    }
  }

  const themeCfg = FLIPBOOK_THEMES[album.theme] || FLIPBOOK_THEMES["obsidian-gold"];
  const isLightTheme = album.theme === "ivory-studio";

  if (!unlocked) {
    return (
      <div
        className={`fixed inset-0 z-50 ${themeCfg.bgClass} flex items-center justify-center p-4`}
      >
        <form
          onSubmit={handleUnlock}
          className="w-full max-w-sm rounded-2xl border border-amber-500/35 bg-black/70 backdrop-blur-xl p-6 text-center space-y-4 shadow-2xl"
        >
          <div className="w-12 h-12 rounded-full bg-amber-500/15 border border-amber-400/40 mx-auto flex items-center justify-center text-amber-300">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] tracking-[0.25em] uppercase text-amber-400">
              Private Wedding E-Album
            </div>
            <h1 className="text-xl font-bold text-white mt-1">
              {album.coupleName || album.title}
            </h1>
            <p className="text-xs text-neutral-400 mt-1">
              Enter the album PIN to open this 3D Flipbook.
            </p>
          </div>
          <input
            type="password"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="Enter PIN"
            className="w-full text-center tracking-widest bg-black/60 border border-amber-500/40 rounded-xl px-4 py-2.5 text-white text-sm"
            autoFocus
          />
          {pinError && <div className="text-xs text-red-400">{pinError}</div>}
          <button
            type="submit"
            disabled={unlocking}
            className="w-full rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-semibold py-2.5 text-sm transition"
          >
            {unlocking ? "Opening E-Album..." : "Open 3D E-Album"}
          </button>
          <div className="text-[11px] text-neutral-400 pt-2 border-t border-white/10">
            Powered by {resolvedStudioName}
            {resolvedStudioPhone ? ` • ${resolvedStudioPhone}` : ""}
          </div>
        </form>
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      onContextMenu={(e) => {
        if (album.protectImages) e.preventDefault();
      }}
      className={`fixed inset-0 z-50 ${themeCfg.bgClass} flex flex-col select-none overflow-hidden`}
    >
      {album.musicUrl && (
        <audio ref={bgAudioRef} src={album.musicUrl} loop preload="none" />
      )}

      {/* Top Luxury Bar */}
      <header
        className={`px-4 py-2.5 flex items-center justify-between gap-3 border-b ${
          isLightTheme
            ? "border-black/10 bg-white/60 text-neutral-900"
            : "border-white/10 bg-black/45 text-white"
        } backdrop-blur-md z-20`}
      >
        <div className="min-w-0">
          <div className="text-[10px] tracking-[0.22em] uppercase text-amber-500 font-semibold truncate">
            {resolvedStudioName}
            {resolvedStudioPhone ? ` • ${resolvedStudioPhone}` : ""}
          </div>
          <h1 className="text-sm sm:text-base font-bold truncate">
            {album.coupleName || album.title}
          </h1>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {album.musicUrl && (
            <button
              type="button"
              onClick={toggleMusic}
              title={musicPlaying ? "Pause wedding music" : "Play wedding music"}
              className={`p-2 rounded-lg border text-xs flex items-center gap-1 transition ${
                musicPlaying
                  ? "bg-amber-500 text-black border-amber-400"
                  : isLightTheme
                    ? "border-black/15 hover:bg-black/5"
                    : "border-white/15 hover:bg-white/10"
              }`}
            >
              <Music className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setSoundOn((s) => !s)}
            title={soundOn ? "Mute page flip sound" : "Enable page flip sound"}
            className={`p-2 rounded-lg border transition ${
              isLightTheme
                ? "border-black/15 hover:bg-black/5"
                : "border-white/15 hover:bg-white/10"
            }`}
          >
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 opacity-50" />}
          </button>

          <button
            type="button"
            onClick={() => void handleShare()}
            title="Share E-Album"
            className={`px-2.5 py-2 rounded-lg border text-xs flex items-center gap-1.5 transition ${
              isLightTheme
                ? "border-black/15 hover:bg-black/5"
                : "border-white/15 hover:bg-white/10"
            }`}
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{copiedLink ? "Copied!" : "Share"}</span>
          </button>

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            title="Fullscreen"
            className={`p-2 rounded-lg border transition ${
              isLightTheme
                ? "border-black/15 hover:bg-black/5"
                : "border-white/15 hover:bg-white/10"
            }`}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {isPreview && onClosePreview && (
            <button
              type="button"
              onClick={onClosePreview}
              className="px-2.5 py-2 rounded-lg bg-red-500/90 hover:bg-red-500 text-white text-xs font-semibold flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Close
            </button>
          )}
        </div>
      </header>

      {/* Main 3D Stage */}
      <div
        className="flex-1 relative flex items-center justify-center overflow-hidden px-3 sm:px-14 py-4"
        onMouseDown={(e) => {
          if (zoom <= 1) return;
          dragRef.current = {
            active: true,
            startX: e.clientX,
            startY: e.clientY,
            baseX: pan.x,
            baseY: pan.y,
          };
        }}
        onMouseMove={(e) => {
          if (!dragRef.current.active || zoom <= 1) return;
          setPan({
            x: dragRef.current.baseX + (e.clientX - dragRef.current.startX),
            y: dragRef.current.baseY + (e.clientY - dragRef.current.startY),
          });
        }}
        onMouseUp={() => {
          dragRef.current.active = false;
        }}
        onMouseLeave={() => {
          dragRef.current.active = false;
        }}
      >
        <button
          type="button"
          onClick={flipPrev}
          disabled={currentPage <= 0}
          aria-label="Previous page"
          className="hidden sm:flex absolute left-3 z-20 w-11 h-11 rounded-full bg-black/55 hover:bg-amber-500 hover:text-black text-white border border-white/15 items-center justify-center transition disabled:opacity-25"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        <div
          className="w-full max-w-[1160px] flex items-center justify-center transition-transform duration-200 ease-out"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            cursor: zoom > 1 ? "grab" : "default",
          }}
        >
          <div
            ref={hostRef}
            className="w-full max-h-[76vh] flex items-center justify-center"
            style={{
              filter: "drop-shadow(0 28px 48px rgba(0,0,0,0.72))",
              pointerEvents: zoom > 1 ? "none" : "auto",
            }}
          />
        </div>

        <button
          type="button"
          onClick={flipNext}
          disabled={currentPage >= totalPages - 1}
          aria-label="Next page"
          className="hidden sm:flex absolute right-3 z-20 w-11 h-11 rounded-full bg-black/55 hover:bg-amber-500 hover:text-black text-white border border-white/15 items-center justify-center transition disabled:opacity-25"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>

      {showThumbs && (
        <div className="bg-black/85 border-t border-white/15 p-3 backdrop-blur-lg z-20">
          <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
            {album.sheets.map((sheet, idx) => {
              const targetIdx = leaves.findIndex((l) => l.sheetIndex === idx);
              const isCurrent =
                targetIdx >= 0 &&
                (currentPage === targetIdx || currentPage === targetIdx + 1);
              return (
                <button
                  key={sheet.id}
                  type="button"
                  onClick={() => {
                    if (targetIdx >= 0) flipTo(targetIdx);
                    setShowThumbs(false);
                  }}
                  className={`shrink-0 rounded-lg overflow-hidden border-2 transition text-left bg-neutral-900 ${
                    isCurrent ? "border-amber-400" : "border-white/15 hover:border-white/40"
                  }`}
                >
                  <img
                    src={sheet.url}
                    alt={sheet.label || sheet.fileName}
                    className="h-16 w-auto min-w-[64px] max-w-[140px] object-cover"
                  />
                  <div className="px-1.5 py-0.5 text-[10px] text-neutral-300 truncate max-w-[130px]">
                    {sheet.label || `#${idx + 1} ${sheet.type.replace("_", " ")}`}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom Controls Dock */}
      <footer
        className={`px-4 py-2.5 border-t flex flex-wrap items-center justify-between gap-2 z-20 ${
          isLightTheme
            ? "border-black/10 bg-white/75 text-neutral-900"
            : "border-white/10 bg-black/55 text-white"
        } backdrop-blur-md`}
      >
        <div className="text-[11px] opacity-75 hidden md:block">
          Drag page corner or swipe to flip • {orientation === "portrait" ? "Mobile View" : "3D Spread View"}
        </div>

        <div className="flex items-center gap-1.5 mx-auto md:mx-0">
          <button
            type="button"
            onClick={flipPrev}
            disabled={currentPage <= 0}
            className="p-1.5 rounded-lg border border-white/15 hover:bg-white/10 disabled:opacity-30"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-400 tabular-nums">
            Page {Math.min(totalPages, currentPage + 1)} / {totalPages}
          </span>

          <button
            type="button"
            onClick={flipNext}
            disabled={currentPage >= totalPages - 1}
            className="p-1.5 rounded-lg border border-white/15 hover:bg-white/10 disabled:opacity-30"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <div className="w-px h-5 bg-white/15 mx-1" />

          <button
            type="button"
            onClick={() => setAutoPlay((a) => !a)}
            title="Auto-play flipbook"
            className={`p-1.5 rounded-lg border transition ${
              autoPlay
                ? "bg-amber-500 text-black border-amber-400"
                : "border-white/15 hover:bg-white/10"
            }`}
          >
            {autoPlay ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              setZoom((z) => Math.min(2.2, Number((z + 0.3).toFixed(1))));
            }}
            title="Zoom in"
            className="p-1.5 rounded-lg border border-white/15 hover:bg-white/10"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              const next = Math.max(1, Number((zoom - 0.3).toFixed(1)));
              setZoom(next);
              if (next === 1) setPan({ x: 0, y: 0 });
            }}
            title="Zoom out"
            className="p-1.5 rounded-lg border border-white/15 hover:bg-white/10"
          >
            <ZoomOut className="w-4 h-4" />
          </button>

          {zoom > 1 && (
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              title="Reset zoom"
              className="p-1.5 rounded-lg border border-amber-400/50 text-amber-400"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowThumbs((t) => !t)}
            title="All sheets"
            className={`p-1.5 rounded-lg border transition ${
              showThumbs
                ? "bg-amber-500 text-black border-amber-400"
                : "border-white/15 hover:bg-white/10"
            }`}
          >
            <Grid className="w-4 h-4" />
          </button>
        </div>

        <div className="text-[11px] opacity-85 flex items-center gap-2 mx-auto md:mx-0">
          <span className="font-medium text-amber-400">{resolvedStudioName}</span>
          {resolvedStudioPhone && (
            <a
              href={`tel:${resolvedStudioPhone.replace(/\s+/g, "")}`}
              className="underline hover:text-amber-300"
            >
              {resolvedStudioPhone}
            </a>
          )}
        </div>
      </footer>
    </div>
  );
}

function escapeHtml(text: string): string {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
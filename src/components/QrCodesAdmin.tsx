"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Camera,
  Check,
  Copy,
  Download,
  ExternalLink,
  Link2,
  MessageCircle,
  Printer,
  QrCode,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Trash2,
  Wallet,
} from "lucide-react";
import { generateLuxuryQrCard } from "@/lib/qr-card-generator";
import type { FlipbookGlobalBranding } from "@/lib/flipbook-types";

export interface QrEventItem {
  id: string;
  event_code: string;
  slug: string;
  event_name: string;
  client_name: string;
  event_date: string;
  photo_count: number;
  password_protected: boolean;
}

export interface QrFlipbookItem {
  id: string;
  slug: string;
  title: string;
  coupleName: string;
  eventDate: string;
  sheetsCount: number;
  hasPin: boolean;
}

export interface SavedCustomQrItem {
  id: string;
  label: string;
  url: string;
  title: string;
  subtitle: string;
  footerTitle: string;
  footerSubtitle: string;
  createdAt: string;
}

type SourceTab = "events" | "flipbooks" | "studio" | "saved";

function safeSlug(text: string): string {
  return (text || "qr-card")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48);
}

export function QrCodesAdmin({
  events,
  flipbooks,
  initialSavedQrs,
  branding,
  upiId,
  whatsappNumber,
}: {
  events: QrEventItem[];
  flipbooks: QrFlipbookItem[];
  initialSavedQrs: SavedCustomQrItem[];
  branding: FlipbookGlobalBranding;
  upiId: string;
  whatsappNumber: string;
}) {
  const [origin, setOrigin] = useState("https://suraj-studio-mohandra.vercel.app");
  const [sourceTab, setSourceTab] = useState<SourceTab>(
    events.length > 0 ? "events" : flipbooks.length > 0 ? "flipbooks" : "studio"
  );
  const [search, setSearch] = useState("");

  // Active QR Card builder state
  const [url, setUrl] = useState("https://suraj-studio-mohandra.vercel.app/booking");
  const [title, setTitle] = useState(branding.studioName || "Suraj Studio Mohandra");
  const [subtitle, setSubtitle] = useState("WEDDING PHOTOGRAPHY & FILMS");
  const [footerTitle, setFooterTitle] = useState("SCAN TO BOOK");
  const [footerSubtitle, setFooterSubtitle] = useState("INSTANT ENQUIRY & GALLERY");
  const [studioName, setStudioName] = useState(
    branding.studioName || "Suraj Studio Mohandra"
  );
  const [studioPhone, setStudioPhone] = useState(branding.studioPhone || "");
  const [logoDataUrl, setLogoDataUrl] = useState(branding.logoDataUrl || "");

  const [cardPng, setCardPng] = useState("");
  const [generating, setGenerating] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const [savedQrs, setSavedQrs] = useState<SavedCustomQrItem[]>(initialSavedQrs);
  const [savingPreset, setSavingPreset] = useState(false);
  const [toast, setToast] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  }

  useEffect(() => {
    if (typeof window !== "undefined") {
      const currentOrigin = window.location.origin;
      if (currentOrigin) {
        setOrigin(currentOrigin);
        setUrl((prev) =>
          prev.startsWith("https://suraj-studio-mohandra.vercel.app")
            ? prev.replace("https://suraj-studio-mohandra.vercel.app", currentOrigin)
            : prev
        );
      }
      if (!logoDataUrl) {
        const localLogo = window.localStorage.getItem("suraj_studio_qr_logo");
        if (localLogo) setLogoDataUrl(localLogo);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-load first event or flipbook on initial mount if available
  useEffect(() => {
    if (events.length > 0) {
      loadEventQr(events[0], origin);
    } else if (flipbooks.length > 0) {
      loadFlipbookQr(flipbooks[0], origin);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-generate Luxury Gold QR Card whenever fields change
  useEffect(() => {
    if (!url.trim()) {
      setCardPng("");
      return;
    }
    let cancelled = false;
    setGenerating(true);
    const timer = window.setTimeout(() => {
      generateLuxuryQrCard({
        url: url.trim(),
        coupleName: title.trim() || studioName || "SURAJ STUDIO",
        subtitle: subtitle.trim() || "DIGITAL ALBUM",
        footerTitle: footerTitle.trim() || "SCAN TO VIEW",
        footerSubtitle: footerSubtitle.trim() || "YOUR DIGITAL ACCESS",
        studioName: studioName.trim() || "Suraj Studio Mohandra",
        studioPhone: studioPhone.trim(),
        logoDataUrl: logoDataUrl || undefined,
      })
        .then((png) => {
          if (!cancelled) setCardPng(png);
        })
        .catch(() => {
          if (!cancelled) setCardPng("");
        })
        .finally(() => {
          if (!cancelled) setGenerating(false);
        });
    }, 140);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [url, title, subtitle, footerTitle, footerSubtitle, studioName, studioPhone, logoDataUrl]);

  function loadEventQr(ev: QrEventItem, base = origin) {
    setUrl(`${base}/gallery/${ev.slug}`);
    setTitle(ev.event_name || ev.client_name);
    setSubtitle(ev.event_code ? `EVENT CODE: ${ev.event_code}` : "CLIENT PHOTO GALLERY");
    setFooterTitle("SCAN TO VIEW");
    setFooterSubtitle("YOUR EVENT PHOTOS");
  }

  function loadFlipbookQr(fb: QrFlipbookItem, base = origin) {
    setUrl(`${base}/flipbook/${fb.slug}`);
    setTitle(fb.coupleName || fb.title);
    setSubtitle("WEDDING ALBUM");
    setFooterTitle("SCAN TO VIEW");
    setFooterSubtitle("YOUR DIGITAL ALBUM");
  }

  function loadStudioPreset(kind: "booking" | "whatsapp" | "upi" | "gallery") {
    const cleanWa = (whatsappNumber || studioPhone || "919752579532").replace(/\D/g, "");
    const waDigits = cleanWa.length === 10 ? `91${cleanWa}` : cleanWa;

    if (kind === "booking") {
      setUrl(`${origin}/booking`);
      setTitle(studioName || "Suraj Studio Mohandra");
      setSubtitle("WEDDING PHOTOGRAPHY & FILMS");
      setFooterTitle("SCAN TO BOOK");
      setFooterSubtitle("CHECK DATE & PACKAGES");
    } else if (kind === "whatsapp") {
      setUrl(
        `https://wa.me/${waDigits}?text=${encodeURIComponent(
          "Namaste Suraj Studio Mohandra! Mujhe photography / printing service ke baare mein jaankari chahiye."
        )}`
      );
      setTitle(studioName || "Suraj Studio Mohandra");
      setSubtitle("WHATSAPP DIRECT CHAT");
      setFooterTitle("SCAN TO CHAT");
      setFooterSubtitle("INSTANT STUDIO SUPPORT");
    } else if (kind === "upi") {
      const pa = (upiId || "").trim() || "yourupi@upi";
      const pn = encodeURIComponent(studioName || "Suraj Studio Mohandra");
      setUrl(`upi://pay?pa=${encodeURIComponent(pa)}&pn=${pn}&cu=INR`);
      setTitle(studioName || "Suraj Studio Mohandra");
      setSubtitle(upiId ? `UPI: ${upiId}` : "UPI DIGITAL PAYMENT");
      setFooterTitle("SCAN TO PAY");
      setFooterSubtitle("ALL UPI APPS ACCEPTED");
      if (!upiId) {
        notify("Tip: Apni real UPI ID Settings > Billing mein ya Target URL mein daal dein.");
      }
    } else {
      setUrl(`${origin}/gallery`);
      setTitle(studioName || "Suraj Studio Mohandra");
      setSubtitle("CLIENT PHOTO PORTAL");
      setFooterTitle("SCAN TO OPEN");
      setFooterSubtitle("FIND YOUR EVENT PHOTOS");
    }
  }

  function loadSavedPreset(item: SavedCustomQrItem) {
    setUrl(item.url);
    setTitle(item.title);
    setSubtitle(item.subtitle);
    setFooterTitle(item.footerTitle);
    setFooterSubtitle(item.footerSubtitle);
  }

  async function handleSaveCustomPreset() {
    if (!url.trim() || !title.trim()) {
      setErrorMsg("Title aur Target URL dono bharna zaroori hai.");
      return;
    }
    setSavingPreset(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/qr-codes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: title.trim(),
          url: url.trim(),
          title: title.trim(),
          subtitle: subtitle.trim(),
          footerTitle: footerTitle.trim(),
          footerSubtitle: footerSubtitle.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setSavedQrs(data.items || []);
      notify(`"${title.trim()}" Saved QR Presets mein save ho gaya!`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not save QR preset");
    } finally {
      setSavingPreset(false);
    }
  }

  async function handleDeleteSaved(item: SavedCustomQrItem) {
    if (!window.confirm(`Delete saved QR "${item.title}"?`)) return;
    try {
      const res = await fetch(`/api/admin/qr-codes?id=${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      setSavedQrs(data.items || []);
      notify("Saved QR deleted.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Delete failed");
    }
  }

  function handlePrintA4Sheet(copies: 2 | 4) {
    if (!cardPng) return;
    const w = window.open("", "_blank", "width=900,height=950");
    if (!w) return;
    const imgs = Array.from({ length: copies })
      .map(() => `<div class="cell"><img src="${cardPng}" alt="QR Card" /></div>`)
      .join("");

    w.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>Print QR Sheet - ${title}</title>
          <style>
            @page { size: A4 portrait; margin: 10mm; }
            * { box-sizing: border-box; }
            body { margin: 0; padding: 0; background: #fff; font-family: Arial, sans-serif; }
            .grid {
              display: grid;
              grid-template-columns: ${copies === 4 ? "repeat(2, 1fr)" : "1fr"};
              gap: ${copies === 4 ? "10mm" : "12mm"};
              width: 100%;
              justify-items: center;
              align-items: center;
            }
            .cell {
              border: 1px dashed #ccc;
              padding: 4mm;
              display: flex;
              align-items: center;
              justify-content: center;
            }
            img {
              width: ${copies === 4 ? "82mm" : "102mm"};
              height: auto;
              display: block;
            }
          </style>
        </head>
        <body>
          <div class="grid">${imgs}</div>
          <script>
            window.onload = function() { setTimeout(function() { window.print(); }, 250); };
          </script>
        </body>
      </html>
    `);
    w.document.close();
  }

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return events;
    return events.filter((e) =>
      `${e.event_name} ${e.client_name} ${e.event_code} ${e.slug}`
        .toLowerCase()
        .includes(q)
    );
  }, [events, search]);

  const filteredFlipbooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return flipbooks;
    return flipbooks.filter((f) =>
      `${f.coupleName} ${f.title} ${f.slug}`.toLowerCase().includes(q)
    );
  }, [flipbooks, search]);

  const waShareHref = `https://wa.me/?text=${encodeURIComponent(
    `*${title}*\n${subtitle}\n\nOpen Link: ${url}\n\n— ${studioName}${
      studioPhone ? ` (${studioPhone})` : ""
    }`
  )}`;

  return (
    <div className="space-y-5">
      {/* KPI Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">Event Galleries</div>
          <div className="text-2xl font-semibold mt-1">{events.length}</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">3D Flipbooks</div>
          <div className="text-2xl font-semibold mt-1 text-amber-300">{flipbooks.length}</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">Saved Custom QRs</div>
          <div className="text-2xl font-semibold mt-1 text-sky-400">{savedQrs.length}</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">Studio Branding</div>
          <div className="text-xs font-semibold mt-2 text-emerald-400 truncate">
            {logoDataUrl ? "Logo + Contact Synced" : "Contact Synced (Add Logo)"}
          </div>
        </div>
      </div>

      {toast && (
        <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
          <Check className="w-4 h-4" /> {toast}
        </div>
      )}
      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/40 text-red-300 text-xs">
          {errorMsg}
        </div>
      )}

      {/* Main Split Workspace: Left Picker & Editor | Right Live Luxury Card */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (7 cols): Source Picker + Customizer */}
        <div className="xl:col-span-7 space-y-4">
          {/* Quick Source Selector */}
          <div className="glass gold p-4 rounded-xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSourceTab("events")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border transition ${
                    sourceTab === "events"
                      ? "bg-amber-500 text-black border-amber-400 font-semibold"
                      : "border-white/15 text-neutral-300 hover:border-amber-400/40"
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" /> Event Galleries ({events.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSourceTab("flipbooks")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border transition ${
                    sourceTab === "flipbooks"
                      ? "bg-amber-500 text-black border-amber-400 font-semibold"
                      : "border-white/15 text-neutral-300 hover:border-amber-400/40"
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" /> 3D Flipbooks ({flipbooks.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSourceTab("studio")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border transition ${
                    sourceTab === "studio"
                      ? "bg-amber-500 text-black border-amber-400 font-semibold"
                      : "border-white/15 text-neutral-300 hover:border-amber-400/40"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" /> Shop & UPI Presets
                </button>
                <button
                  type="button"
                  onClick={() => setSourceTab("saved")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border transition ${
                    sourceTab === "saved"
                      ? "bg-amber-500 text-black border-amber-400 font-semibold"
                      : "border-white/15 text-neutral-300 hover:border-amber-400/40"
                  }`}
                >
                  <QrCode className="w-3.5 h-3.5" /> Saved ({savedQrs.length})
                </button>
              </div>
            </div>

            {(sourceTab === "events" || sourceTab === "flipbooks") && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search event, couple name, or code..."
                  className="w-full bg-black/50 border border-white/15 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white"
                />
              </div>
            )}

            {/* Events Picker List */}
            {sourceTab === "events" && (
              <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                {filteredEvents.length === 0 ? (
                  <div className="text-xs muted py-4 text-center">
                    No events found. Create an event first or pick Shop Presets.
                  </div>
                ) : (
                  filteredEvents.map((ev) => {
                    const isSelected = url.endsWith(`/gallery/${ev.slug}`);
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => loadEventQr(ev)}
                        className={`w-full text-left p-2.5 rounded-lg border flex items-center justify-between gap-2 transition ${
                          isSelected
                            ? "bg-amber-500/15 border-amber-400 text-white"
                            : "bg-black/40 border-white/10 hover:border-amber-400/45 text-neutral-200"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">{ev.event_name}</div>
                          <div className="text-[11px] muted truncate">
                            {ev.client_name} • Code: {ev.event_code} • {ev.photo_count} photos
                          </div>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 shrink-0">
                          Load QR
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            )}

            {/* Flipbooks Picker List */}
            {sourceTab === "flipbooks" && (
              <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                {filteredFlipbooks.length === 0 ? (
                  <div className="text-xs muted py-4 text-center">
                    No 3D Flipbooks created yet.
                  </div>
                ) : (
                  filteredFlipbooks.map((fb) => {
                    const isSelected = url.endsWith(`/flipbook/${fb.slug}`);
                    return (
                      <button
                        key={fb.id}
                        type="button"
                        onClick={() => loadFlipbookQr(fb)}
                        className={`w-full text-left p-2.5 rounded-lg border flex items-center justify-between gap-2 transition ${
                          isSelected
                            ? "bg-amber-500/15 border-amber-400 text-white"
                            : "bg-black/40 border-white/10 hover:border-amber-400/45 text-neutral-200"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">{fb.coupleName}</div>
                          <div className="text-[11px] muted truncate">
                            /flipbook/{fb.slug} • {fb.sheetsCount} sheets
                          </div>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 shrink-0">
                          Load QR
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            )}

            {/* Studio Counter & UPI Quick Presets */}
            {sourceTab === "studio" && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => loadStudioPreset("booking")}
                  className="p-3 rounded-xl bg-black/45 border border-white/10 hover:border-amber-400/60 text-left space-y-1 transition"
                >
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <div className="text-xs font-semibold text-white">Booking Form</div>
                  <div className="text-[10px] muted">Shop counter booking</div>
                </button>
                <button
                  type="button"
                  onClick={() => loadStudioPreset("whatsapp")}
                  className="p-3 rounded-xl bg-black/45 border border-white/10 hover:border-emerald-400/60 text-left space-y-1 transition"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-400" />
                  <div className="text-xs font-semibold text-white">WhatsApp Chat</div>
                  <div className="text-[10px] muted">Instant message QR</div>
                </button>
                <button
                  type="button"
                  onClick={() => loadStudioPreset("upi")}
                  className="p-3 rounded-xl bg-black/45 border border-white/10 hover:border-amber-400/60 text-left space-y-1 transition"
                >
                  <Wallet className="w-4 h-4 text-amber-300" />
                  <div className="text-xs font-semibold text-white">UPI Payment</div>
                  <div className="text-[10px] muted">{upiId || "Configure UPI"}</div>
                </button>
                <button
                  type="button"
                  onClick={() => loadStudioPreset("gallery")}
                  className="p-3 rounded-xl bg-black/45 border border-white/10 hover:border-sky-400/60 text-left space-y-1 transition"
                >
                  <Camera className="w-4 h-4 text-sky-400" />
                  <div className="text-xs font-semibold text-white">Gallery Portal</div>
                  <div className="text-[10px] muted">Search event page</div>
                </button>
              </div>
            )}

            {/* Saved Custom QRs */}
            {sourceTab === "saved" && (
              <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                {savedQrs.length === 0 ? (
                  <div className="text-xs muted py-4 text-center">
                    Abhi koi custom QR saved nahi hai. Neeche form mein koi bhi link daal kar
                    "Save QR Preset" par click karein.
                  </div>
                ) : (
                  savedQrs.map((item) => (
                    <div
                      key={item.id}
                      className="p-2.5 rounded-lg bg-black/45 border border-white/10 flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => loadSavedPreset(item)}
                        className="text-left min-w-0 flex-1"
                      >
                        <div className="text-xs font-semibold text-white truncate">
                          {item.title}
                        </div>
                        <div className="text-[11px] muted truncate">{item.url}</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteSaved(item)}
                        className="p-1.5 rounded text-red-400 hover:bg-red-500/20 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Luxury Card Text & Link Customizer */}
          <div className="glass gold p-4 rounded-xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
                Customize Luxury QR Card Text & Link
              </h2>
              <button
                type="button"
                disabled={savingPreset}
                onClick={() => void handleSaveCustomPreset()}
                className="flex items-center gap-1 rounded-lg border border-amber-400/50 text-amber-200 hover:bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold"
              >
                <Save className="w-3 h-3" />
                {savingPreset ? "Saving..." : "Save QR Preset"}
              </button>
            </div>

            <div>
              <label className="text-[11px] muted block mb-1 flex items-center gap-1">
                <Link2 className="w-3 h-3 text-amber-400" /> Target URL / UPI Link
              </label>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://suraj-studio-mohandra.vercel.app/..."
                className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-amber-200"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] muted block mb-1">Top Gold Heading</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="ROHAN WEDS PRIYA"
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">Top Subtitle</label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="WEDDING ALBUM"
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] muted block mb-1">Bottom Main Text</label>
                <input
                  type="text"
                  value={footerTitle}
                  onChange={(e) => setFooterTitle(e.target.value)}
                  placeholder="SCAN TO VIEW"
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">Bottom Subtext</label>
                <input
                  type="text"
                  value={footerSubtitle}
                  onChange={(e) => setFooterSubtitle(e.target.value)}
                  placeholder="YOUR DIGITAL ALBUM"
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-white/10">
              <div>
                <label className="text-[11px] muted block mb-1">Studio Name (Bottom Strip)</label>
                <input
                  type="text"
                  value={studioName}
                  onChange={(e) => setStudioName(e.target.value)}
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">Studio Mobile Number</label>
                <input
                  type="text"
                  value={studioPhone}
                  onChange={(e) => setStudioPhone(e.target.value)}
                  placeholder="+91 97525 79532"
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white"
                />
              </div>
            </div>

            <div className="text-[11px] muted flex items-center justify-between pt-1">
              <span>Logo change karne ke liye Settings ya Flipbooks page use karein.</span>
              <Link href="/admin/settings" className="text-amber-300 hover:underline">
                Open Settings
              </Link>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (5 cols): Live Print-Ready Luxury QR Preview */}
        <div className="xl:col-span-5 glass gold p-5 rounded-2xl border border-amber-500/35 space-y-4 text-center">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
              Live Print-Ready Preview (1000×1340)
            </span>
            {generating && <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-300" />}
          </div>

          <div className="flex items-center justify-center min-h-[360px]">
            {cardPng ? (
              <img
                src={cardPng}
                alt="Luxury Gold Studio QR Card"
                className="w-full max-w-[320px] h-auto rounded-2xl shadow-2xl border border-amber-400/25"
              />
            ) : (
              <div className="text-xs muted">Enter a URL to generate QR card...</div>
            )}
          </div>

          {/* Primary Actions */}
          <div className="grid grid-cols-2 gap-2">
            <a
              href={cardPng || "#"}
              download={`QR_${safeSlug(title)}.png`}
              className={`col-span-2 flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-semibold py-2.5 px-4 text-xs transition ${
                !cardPng ? "pointer-events-none opacity-40" : ""
              }`}
            >
              <Download className="w-4 h-4" /> Download HD QR Card (PNG)
            </a>

            <button
              type="button"
              disabled={!cardPng}
              onClick={() => handlePrintA4Sheet(4)}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-amber-400/45 text-amber-200 hover:bg-amber-500/10 py-2 px-2 text-xs disabled:opacity-40"
            >
              <Printer className="w-3.5 h-3.5" /> Print A4 (4 Stickers)
            </button>

            <button
              type="button"
              disabled={!cardPng}
              onClick={() => handlePrintA4Sheet(2)}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-amber-400/45 text-amber-200 hover:bg-amber-500/10 py-2 px-2 text-xs disabled:opacity-40"
            >
              <Printer className="w-3.5 h-3.5" /> Print A4 (2 Standee)
            </button>

            <a
              href={waShareHref}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white py-2 px-2 text-xs font-medium"
            >
              <MessageCircle className="w-3.5 h-3.5" /> Share Link
            </a>

            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(url);
                setCopiedUrl(true);
                setTimeout(() => setCopiedUrl(false), 1800);
              }}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-white/15 hover:border-amber-400/50 py-2 px-2 text-xs text-neutral-200"
            >
              {copiedUrl ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" /> Copied URL
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Copy URL
                </>
              )}
            </button>
          </div>

          {url.startsWith("http") && (
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] muted hover:text-amber-300"
            >
              Test target link in new tab <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
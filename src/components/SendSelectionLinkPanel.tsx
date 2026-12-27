"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Link2,
  Lock,
  MessageCircle,
  Send,
} from "lucide-react";

export interface SendableEvent {
  id: string;
  event_name: string;
  event_code?: string | null;
  slug: string;
  client_name?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  event_date?: string | null;
  location?: string | null;
  photo_count?: number | null;
  visibility?: string | null;
  password_protected?: boolean | null;
}

function cleanWaPhone(phone: string) {
  const digits = (phone || "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.length === 10 ? `91${digits}` : digits;
}

export function SendSelectionLinkPanel({
  events,
  submittedEventIds,
}: {
  events: SendableEvent[];
  submittedEventIds: string[];
}) {
  const submittedSet = useMemo(() => new Set(submittedEventIds), [submittedEventIds]);

  const pendingEvents = useMemo(
    () => events.filter((e) => !submittedSet.has(e.id)),
    [events, submittedSet]
  );

  const [isOpen, setIsOpen] = useState(submittedEventIds.length === 0);
  const [origin, setOrigin] = useState("https://suraj-studio-mohandra.vercel.app");
  const [selectedEventId, setSelectedEventId] = useState<string>(
    pendingEvents[0]?.id || events[0]?.id || ""
  );

  const [clientName, setClientName] = useState("");
  const [phone, setPhone] = useState("");
  const [photoLimit, setPhotoLimit] = useState("200");
  const [galleryPassword, setGalleryPassword] = useState("");
  const [lang, setLang] = useState<"hinglish" | "english">("hinglish");
  const [customMessage, setCustomMessage] = useState("");
  const [copiedType, setCopiedType] = useState<"link" | "msg" | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      setOrigin(window.location.origin);
    }
  }, []);

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) || null,
    [events, selectedEventId]
  );

  // Event change hone par client details auto-fill karein
  useEffect(() => {
    if (!selectedEvent) return;
    setClientName(selectedEvent.client_name || selectedEvent.event_name || "");
    setPhone(selectedEvent.whatsapp || selectedEvent.phone || "");
    setGalleryPassword("");
  }, [selectedEvent]);

  const galleryUrl = selectedEvent ? `${origin}/gallery/${selectedEvent.slug}` : "";

  // Auto-generate WhatsApp message whenever inputs change
  useEffect(() => {
    if (!selectedEvent) {
      setCustomMessage("");
      return;
    }

    const name = clientName.trim() || "Sir/Ma'am";
    const limitText = photoLimit.trim() ? `${photoLimit.trim()} photos` : "apni pasand ki photos";
    const passLine = galleryPassword.trim()
      ? `\nPassword: ${galleryPassword.trim()}`
      : selectedEvent.password_protected
        ? `\nPassword: [Yahan password likhein]`
        : "";
    const codeLine = selectedEvent.event_code ? `\nEvent Code: ${selectedEvent.event_code}` : "";

    if (lang === "hinglish") {
      setCustomMessage(
        `Namaste ${name} ji! Suraj Studio Mohandra se.\n\nAapke *${selectedEvent.event_name}* ki photos album selection ke liye ready hain.\n\nGallery Link: ${galleryUrl}${codeLine}${passLine}\n\n*Kaise select karein:*\n1. Link kholein aur apni pasand ki *${limitText}* select karein.\n2. Selection complete hone par neeche *Album Selection* par click karein.\n3. Apna naam aur phone number daal kar *Submit* kar dein.\n\nDhanyawad - Suraj Studio Mohandra`
      );
    } else {
      setCustomMessage(
        `Hello ${name},\n\nYour photos for *${selectedEvent.event_name}* are ready for album selection at *Suraj Studio Mohandra*.\n\nGallery Link: ${galleryUrl}${codeLine}${passLine}\n\n*How to submit your selection:*\n1. Open the link and select up to *${limitText}*.\n2. Tap *Album Selection* at the bottom.\n3. Enter your name & phone number and press *Submit*.\n\nThank you - Suraj Studio Mohandra`
      );
    }
  }, [selectedEvent, clientName, photoLimit, galleryPassword, lang, galleryUrl]);

  async function handleCopy(type: "link" | "msg") {
    const text = type === "link" ? galleryUrl : customMessage;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  const waHref = useMemo(() => {
    const target = cleanWaPhone(phone);
    const encoded = encodeURIComponent(customMessage);
    return target
      ? `https://wa.me/${target}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;
  }, [phone, customMessage]);

  return (
    <div className="glass gold rounded-xl border border-amber-500/35 overflow-hidden">
      {/* Header Bar */}
      <div className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300">
            <Send className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-white">
              Send Album Selection Link to Client
            </h2>
            <p className="text-xs muted">
              {events.length === 0
                ? "Pehle Events page mein event banakar Drive photos sync karein."
                : `${pendingEvents.length} pending event(s) jinka selection abhi submit nahi hua hai.`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className="flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold px-3.5 py-2 text-xs transition"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          {isOpen ? "Hide Sender" : "Send Link to Client"}
          {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Expandable Body */}
      {isOpen && (
        <div className="p-4 pt-0 border-t border-white/10 space-y-4">
          {events.length === 0 ? (
            <div className="pt-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="muted">
                Abhi koi event available nahi hai. Naya event create karke Drive photos sync karein.
              </span>
              <Link
                href="/admin/events"
                className="rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold px-3 py-1.5"
              >
                Go to Events
              </Link>
            </div>
          ) : (
            <>
              {/* Pending Events Quick Chips */}
              {pendingEvents.length > 0 && (
                <div className="pt-3">
                  <div className="text-[11px] uppercase tracking-wider muted mb-2">
                    Quick Pick Pending Events ({pendingEvents.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {pendingEvents.slice(0, 12).map((ev) => {
                      const active = ev.id === selectedEventId;
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => setSelectedEventId(ev.id)}
                          className={`px-2.5 py-1 rounded-lg text-xs border transition flex items-center gap-1.5 ${
                            active
                              ? "bg-amber-500/20 border-amber-400 text-amber-200 font-semibold"
                              : "bg-black/40 border-white/15 text-neutral-300 hover:border-amber-400/50"
                          }`}
                        >
                          <span>{ev.event_name}</span>
                          <span className="text-[10px] opacity-75">
                            ({ev.photo_count || 0})
                          </span>
                          {ev.password_protected && <Lock className="w-3 h-3 text-amber-300" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Form + Message Preview Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
                {/* Left: Event & Client Settings */}
                <div className="space-y-3">
                  <div>
                    <label className="text-[11px] muted block mb-1">Select Event</label>
                    <select
                      value={selectedEventId}
                      onChange={(e) => setSelectedEventId(e.target.value)}
                      className="w-full bg-black/60 border border-amber-500/30 rounded-lg px-3 py-2 text-xs text-white"
                    >
                      {events.map((ev) => (
                        <option key={ev.id} value={ev.id}>
                          {ev.event_name} — {ev.client_name || "Client"} ({ev.photo_count || 0} photos)
                          {submittedSet.has(ev.id) ? " [Submitted]" : " [Pending]"}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedEvent && (selectedEvent.photo_count || 0) === 0 && (
                    <div className="p-2.5 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        Is event mein 0 photos synced hain. Pehle Drive sync kar lein.
                      </span>
                      <Link
                        href="/admin/events"
                        className="underline font-semibold whitespace-nowrap"
                      >
                        Sync Now
                      </Link>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[11px] muted block mb-1">Client Name</label>
                      <input
                        type="text"
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="e.g. Rahul Sharma"
                        className="w-full bg-black/50 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] muted block mb-1">
                        Client WhatsApp Number
                      </label>
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="10-digit mobile (optional)"
                        className="w-full bg-black/50 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-[11px] muted block mb-1">
                        Album Photo Limit (for message)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={photoLimit}
                        onChange={(e) => setPhotoLimit(e.target.value)}
                        placeholder="200"
                        className="w-full bg-black/50 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] muted block mb-1">
                        Gallery Password {selectedEvent?.password_protected ? "(Protected)" : "(Optional)"}
                      </label>
                      <input
                        type="text"
                        value={galleryPassword}
                        onChange={(e) => setGalleryPassword(e.target.value)}
                        placeholder={
                          selectedEvent?.password_protected
                            ? "Enter password to share"
                            : "Leave blank if open"
                        }
                        className="w-full bg-black/50 border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                  </div>

                  {/* Direct Link Box */}
                  {selectedEvent && (
                    <div className="rounded-lg bg-black/50 border border-white/10 p-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Link2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        <span className="text-xs text-neutral-300 truncate">{galleryUrl}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleCopy("link")}
                        className="shrink-0 flex items-center gap-1 rounded px-2 py-1 text-[11px] bg-white/10 hover:bg-white/20 text-white"
                      >
                        {copiedType === "link" ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> Copy Link
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>

                {/* Right: WhatsApp Message Editor & Send Actions */}
                <div className="space-y-2.5 flex flex-col">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] muted">WhatsApp Message Preview (Editable)</label>
                    <div className="flex items-center gap-1 bg-black/50 p-0.5 rounded-lg border border-white/10">
                      <button
                        type="button"
                        onClick={() => setLang("hinglish")}
                        className={`px-2 py-0.5 rounded text-[11px] ${
                          lang === "hinglish"
                            ? "bg-amber-500 text-black font-semibold"
                            : "text-neutral-400"
                        }`}
                      >
                        Hinglish
                      </button>
                      <button
                        type="button"
                        onClick={() => setLang("english")}
                        className={`px-2 py-0.5 rounded text-[11px] ${
                          lang === "english"
                            ? "bg-amber-500 text-black font-semibold"
                            : "text-neutral-400"
                        }`}
                      >
                        English
                      </button>
                    </div>
                  </div>

                  <textarea
                    rows={7}
                    value={customMessage}
                    onChange={(e) => setCustomMessage(e.target.value)}
                    className="w-full flex-1 bg-black/60 border border-white/15 rounded-lg p-2.5 text-xs text-neutral-100 leading-relaxed"
                  />

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2 px-3 text-xs transition"
                    >
                      <MessageCircle className="w-4 h-4" />
                      Send on WhatsApp
                    </a>

                    <button
                      type="button"
                      onClick={() => void handleCopy("msg")}
                      className="flex items-center gap-1.5 rounded-lg border border-white/15 hover:border-amber-400/50 py-2 px-3 text-xs text-neutral-200"
                    >
                      {copiedType === "msg" ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedType === "msg" ? "Message Copied" : "Copy Message"}
                    </button>

                    {selectedEvent && (
                      <Link
                        href={`/gallery/${selectedEvent.slug}`}
                        target="_blank"
                        className="flex items-center gap-1 rounded-lg border border-white/15 hover:border-amber-400/50 py-2 px-3 text-xs text-neutral-300"
                      >
                        Preview <ExternalLink className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
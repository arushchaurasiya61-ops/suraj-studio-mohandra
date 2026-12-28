"use client";

import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Heart,
  MessageCircle,
  Music,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import {
  INVITATION_THEMES,
  formatInviteDate,
  slugifyInvite,
  type InvitationEventItem,
  type InvitationRecord,
  type InvitationRsvpEntry,
  type InvitationThemeId,
} from "@/lib/invitation-types";
import { generateLuxuryQrCard } from "@/lib/qr-card-generator";
import type { FlipbookGlobalBranding } from "@/lib/flipbook-types";
import { WeddingInviteClient } from "@/components/WeddingInviteClient";

const MONTHS = [
  { v: "01", l: "Jan" }, { v: "02", l: "Feb" }, { v: "03", l: "Mar" },
  { v: "04", l: "Apr" }, { v: "05", l: "May" }, { v: "06", l: "Jun" },
  { v: "07", l: "Jul" }, { v: "08", l: "Aug" }, { v: "09", l: "Sep" },
  { v: "10", l: "Oct" }, { v: "11", l: "Nov" }, { v: "12", l: "Dec" },
];

function IndianDateField({
  value,
  onChange,
}: {
  value: string;
  onChange: (nextIso: string) => void;
}) {
  const parse = (val: string) => {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec((val || "").trim());
    if (m) return { y: m[1], mo: m[2].padStart(2, "0"), d: m[3].padStart(2, "0") };
    const now = new Date();
    return {
      y: String(now.getFullYear()),
      mo: String(now.getMonth() + 1).padStart(2, "0"),
      d: String(now.getDate()).padStart(2, "0"),
    };
  };

  const init = parse(value);
  const [day, setDay] = useState(init.d);
  const [month, setMonth] = useState(init.mo);
  const [year, setYear] = useState(init.y);

  useEffect(() => {
    const p = parse(value);
    if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      setDay(p.d);
      setMonth(p.mo);
      setYear(p.y);
    }
  }, [value]);

  function emit(d: string, mo: string, y: string) {
    if (d && y.length === 4) {
      const clamped = String(Math.min(31, Math.max(1, Number(d) || 1))).padStart(2, "0");
      onChange(`${y}-${mo}-${clamped}`);
    }
  }

  return (
    <div className="grid grid-cols-[44px_1fr_56px] gap-1.5">
      <input
        type="text"
        inputMode="numeric"
        maxLength={2}
        value={day}
        placeholder="DD"
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const clean = e.target.value.replace(/\D/g, "").slice(0, 2);
          setDay(clean);
          emit(clean, month, year);
        }}
        className="w-full text-center bg-black/55 border border-white/15 rounded-lg px-1 py-1.5 text-xs text-white"
      />
      <select
        value={month}
        onChange={(e) => {
          setMonth(e.target.value);
          emit(day, e.target.value, year);
        }}
        className="w-full bg-black/60 border border-white/15 rounded-lg px-1.5 py-1.5 text-xs text-white"
      >
        {MONTHS.map((m) => (
          <option key={m.v} value={m.v}>
            {m.l}
          </option>
        ))}
      </select>
      <input
        type="text"
        inputMode="numeric"
        maxLength={4}
        value={year}
        placeholder="YYYY"
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const clean = e.target.value.replace(/\D/g, "").slice(0, 4);
          setYear(clean);
          emit(day, month, clean);
        }}
        className="w-full text-center bg-black/55 border border-white/15 rounded-lg px-1 py-1.5 text-xs text-white"
      />
    </div>
  );
}

async function optimizeCouplePhoto(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const u = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(u);
      const maxDim = 1200;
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
        0.86
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(u);
      reject(new Error("Could not read photo"));
    };
    img.src = u;
  });
}

export function InvitationsAdmin({
  initialInvitations,
  initialRsvpMap,
  branding,
}: {
  initialInvitations: InvitationRecord[];
  initialRsvpMap: Record<string, InvitationRsvpEntry[]>;
  branding: FlipbookGlobalBranding;
}) {
  const [invitations, setInvitations] = useState<InvitationRecord[]>(initialInvitations);
  const [rsvpMap, setRsvpMap] = useState<Record<string, InvitationRsvpEntry[]>>(initialRsvpMap);
  const [editing, setEditing] = useState<InvitationRecord | null>(null);
  const [editorTab, setEditorTab] = useState<"details" | "events" | "rsvps">("details");

  const [createOpen, setCreateOpen] = useState(false);
  const [newGroom, setNewGroom] = useState("");
  const [newBride, setNewBride] = useState("");
  const [newDate, setNewDate] = useState(new Date().toISOString().slice(0, 10));
  const [newVenue, setNewVenue] = useState("");
  const [newTheme, setNewTheme] = useState<InvitationThemeId>("lavender-peacock");
  const [creating, setCreating] = useState(false);

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [qrPng, setQrPng] = useState("");
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [origin, setOrigin] = useState("https://suraj-studio-mohandra.vercel.app");
  const [toast, setToast] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      setOrigin(window.location.origin);
    }
  }, []);

  useEffect(() => {
    if (!editing) {
      setQrPng("");
      return;
    }
    let cancelled = false;
    generateLuxuryQrCard({
      url: `${origin}/invite/${editing.slug}`,
      coupleName: `${editing.groomName} WEDS ${editing.brideName}`,
      subtitle: "WEDDING INVITATION",
      footerTitle: "SCAN FOR INVITE",
      footerSubtitle: "EVENTS • MAPS • RSVP",
      studioName: branding.studioName || "Suraj Studio Mohandra",
      studioPhone: branding.studioPhone || "",
      logoDataUrl: branding.logoDataUrl || undefined,
    })
      .then((png) => {
        if (!cancelled) setQrPng(png);
      })
      .catch(() => {
        if (!cancelled) setQrPng("");
      });
    return () => {
      cancelled = true;
    };
  }, [editing?.slug, editing?.groomName, editing?.brideName, origin, branding, editing]);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newGroom.trim() || !newBride.trim()) return;
    setCreating(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groomName: newGroom.trim(),
          brideName: newBride.trim(),
          weddingDate: newDate,
          venueName: newVenue.trim() || "Wedding Garden, Mohandra",
          theme: newTheme,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Create failed");
      const created: InvitationRecord = data.invitation;
      setInvitations((prev) => [created, ...prev]);
      setRsvpMap((prev) => ({ ...prev, [created.id]: [] }));
      setEditing(created);
      setEditorTab("details");
      setCreateOpen(false);
      setNewGroom("");
      setNewBride("");
      setNewVenue("");
      notify("Digital Wedding Invitation created! Details customize karke publish karein.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Create failed");
    } finally {
      setCreating(false);
    }
  }

  async function handleSave(record: InvitationRecord, msg = "Wedding Invitation saved!") {
    setSaving(true);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/admin/invitations/${record.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      const saved: InvitationRecord = data.invitation;
      setEditing(saved);
      setInvitations((prev) => prev.map((x) => (x.id === saved.id ? saved : x)));
      notify(msg);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(inv: InvitationRecord) {
    if (!window.confirm(`Delete invitation for "${inv.groomName} & ${inv.brideName}"?`)) {
      return;
    }
    try {
      const res = await fetch(`/api/admin/invitations/${inv.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      setInvitations((prev) => prev.filter((x) => x.id !== inv.id));
      if (editing?.id === inv.id) setEditing(null);
      notify("Invitation deleted.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Delete failed");
    }
  }

  async function handleUploadAsset(file: File | undefined, kind: "photo" | "music") {
    if (!file || !editing) return;
    setErrorMsg("");
    setUploading(kind === "photo" ? "Uploading couple photo..." : "Uploading music...");
    try {
      let uploadFile: File = file;
      if (kind === "photo") {
        const blob = await optimizeCouplePhoto(file);
        uploadFile = new File([blob], "couple.webp", { type: "image/webp" });
      } else if (file.size > 4.2 * 1024 * 1024) {
        throw new Error("MP3 file 4MB se chhoti rakhein.");
      }

      const form = new FormData();
      form.append("file", uploadFile);
      form.append("inviteId", editing.id);
      form.append("kind", kind);
      const res = await fetch("/api/admin/invitations/upload", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");

      const next: InvitationRecord =
        kind === "photo"
          ? { ...editing, couplePhotoUrl: data.url }
          : { ...editing, musicUrl: data.url };
      setEditing(next);
      await handleSave(
        next,
        kind === "photo" ? "Couple photo uploaded!" : "Invitation music uploaded!"
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading("");
    }
  }

  function exportRsvpCsv(inv: InvitationRecord, entries: InvitationRsvpEntry[]) {
    const header = "Name,Phone,Attending,Guests,Side,Wishes,UpdatedAt";
    const rows = entries.map((e) =>
      [
        `"${(e.name || "").replace(/"/g, '""')}"`,
        `"${(e.phone || "").replace(/"/g, '""')}"`,
        e.attending,
        e.guests,
        e.side,
        `"${(e.message || "").replace(/"/g, '""')}"`,
        e.updatedAt,
      ].join(",")
    );
    const blob = new Blob([[header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `RSVP_${inv.slug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ============================================================================
  // VIEW 1: EDITOR VIEW
  // ============================================================================
  if (editing) {
    const inviteUrl = `${origin}/invite/${editing.slug}`;
    const rsvps = rsvpMap[editing.id] || [];
    const totalConfirmedGuests = rsvps
      .filter((r) => r.attending === "yes")
      .reduce((s, r) => s + Number(r.guests || 1), 0);

    const waShareText = encodeURIComponent(
      `${editing.headerMantra || "|| श्री गणेशाय नमः ||"}\n\nYou are cordially invited to the wedding celebration of *${editing.groomName} & ${editing.brideName}* on *${formatInviteDate(editing.weddingDate)}* at *${editing.venueName}*.\n\nOpen Digital Wedding Card (Maps + Events + RSVP):\n${inviteUrl}`
    );

    const moveEvent = (idx: number, dir: -1 | 1) => {
      const target = idx + dir;
      if (target < 0 || target >= editing.events.length) return;
      const copy = [...editing.events];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      setEditing({ ...editing, events: copy });
    };

    const updateEvent = (idx: number, patch: Partial<InvitationEventItem>) => {
      setEditing({
        ...editing,
        events: editing.events.map((ev, i) => (i === idx ? { ...ev, ...patch } : ev)),
      });
    };

    return (
      <div className="space-y-5">
        {/* Live Mobile Preview Modal */}
        {previewOpen && (
          <div className="fixed inset-0 z-50 bg-black/90 overflow-y-auto">
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="fixed top-4 right-4 z-[90] flex items-center gap-1 rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold px-3 py-2 text-xs shadow-lg"
            >
              <X className="w-4 h-4" /> Close Preview
            </button>
            <WeddingInviteClient
              invitation={{ ...editing, hasGuestPin: Boolean(editing.guestListPin) }}
              studioName={branding.studioName || "Suraj Studio Mohandra"}
              studioPhone={branding.studioPhone || ""}
              isPreview
            />
          </div>
        )}

        {/* Top Bar */}
        <div className="glass gold p-4 rounded-xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="flex items-center gap-1.5 rounded-lg border border-white/15 hover:border-amber-400/50 px-3 py-1.5 text-xs text-neutral-200"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> All Invitations
            </button>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white">
                {editing.groomName} & {editing.brideName}
              </h2>
              <div className="text-xs muted">
                /invite/{editing.slug} • {editing.views || 0} views • {totalConfirmedGuests}{" "}
                confirmed guests
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="flex items-center gap-1.5 rounded-lg border border-amber-400/50 text-amber-200 hover:bg-amber-500/10 px-3 py-1.5 text-xs font-semibold"
            >
              <Eye className="w-3.5 h-3.5" /> Mobile Preview
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave(editing)}
              className="flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold px-4 py-1.5 text-xs transition"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? "Saving..." : "Save & Publish"}
            </button>
          </div>
        </div>

        {toast && (
          <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
            <Check className="w-4 h-4" /> {toast}
          </div>
        )}
        {uploading && (
          <div className="p-3 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs">
            {uploading}
          </div>
        )}
        {errorMsg && (
          <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/40 text-red-300 text-xs">
            {errorMsg}
          </div>
        )}

        {/* Share + QR Card Bar */}
        <div className="glass gold p-4 rounded-xl flex flex-wrap items-center justify-between gap-4 border border-amber-500/30">
          <div className="space-y-2 flex-1 min-w-[240px]">
            <div className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
              Share Digital Wedding Invitation
            </div>
            <div className="text-xs bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-amber-200 truncate">
              {inviteUrl}
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={`https://wa.me/?text=${waShareText}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 text-xs font-semibold"
              >
                <MessageCircle className="w-3.5 h-3.5" /> Share on WhatsApp
              </a>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(inviteUrl);
                  setCopiedUrl(true);
                  setTimeout(() => setCopiedUrl(false), 1800);
                }}
                className="flex items-center gap-1 rounded-lg border border-white/15 hover:border-amber-400/50 px-3 py-1.5 text-xs text-neutral-200"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedUrl ? "Copied" : "Copy Link"}
              </button>
              <a
                href={inviteUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 rounded-lg border border-white/15 hover:border-amber-400/50 px-3 py-1.5 text-xs text-neutral-200"
              >
                Open Live <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {qrPng && (
            <div className="flex items-center gap-3 shrink-0">
              <img
                src={qrPng}
                alt="Invite QR Card"
                className="w-20 h-auto rounded-lg border border-amber-400/45"
              />
              <a
                href={qrPng}
                download={`Invite_QR_${editing.slug}.png`}
                className="flex items-center gap-1.5 rounded-lg border border-amber-400/50 text-amber-200 hover:bg-amber-500/10 px-3 py-2 text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" /> HD QR Card
              </a>
            </div>
          )}
        </div>

        {/* Sub-Tabs */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["details", "1. Couple, Theme & Venue"],
              ["events", `2. Wedding Events (${editing.events.length})`],
              ["rsvps", `3. Live RSVPs (${rsvps.length} / ${totalConfirmedGuests} Guests)`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setEditorTab(id)}
              className={`px-3.5 py-2 rounded-lg text-xs border transition ${
                editorTab === id
                  ? "bg-amber-500 text-black border-amber-400 font-semibold"
                  : "border-white/15 text-neutral-300 hover:border-amber-400/50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* TAB 1: DETAILS */}
        {editorTab === "details" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="glass gold p-4 rounded-xl space-y-3">
              <h3 className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
                Couple & Theme
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {(Object.keys(INVITATION_THEMES) as InvitationThemeId[]).map((tid) => {
                  const cfg = INVITATION_THEMES[tid];
                  const active = editing.theme === tid;
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => setEditing({ ...editing, theme: tid })}
                      className={`p-2 rounded-lg border text-left text-[11px] transition ${
                        active
                          ? "border-amber-400 ring-1 ring-amber-400 bg-amber-500/15 text-white font-semibold"
                          : "border-white/15 bg-black/40 text-neutral-300"
                      }`}
                    >
                      <div
                        className="h-5 w-full rounded mb-1.5 border border-white/20"
                        style={{ background: cfg.curtainBg }}
                      />
                      <div className="truncate">{cfg.name}</div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] muted block mb-1">Header Mantra / Blessing</label>
                  <input
                    type="text"
                    value={editing.headerMantra}
                    onChange={(e) => setEditing({ ...editing, headerMantra: e.target.value })}
                    className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] muted block mb-1">Custom URL Slug</label>
                  <input
                    type="text"
                    value={editing.slug}
                    onChange={(e) =>
                      setEditing({ ...editing, slug: slugifyInvite(e.target.value) })
                    }
                    className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-amber-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] muted block mb-1">Groom Name</label>
                  <input
                    type="text"
                    value={editing.groomName}
                    onChange={(e) => setEditing({ ...editing, groomName: e.target.value })}
                    className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] muted block mb-1">Groom Parents (Optional)</label>
                  <input
                    type="text"
                    value={editing.groomParents}
                    onChange={(e) => setEditing({ ...editing, groomParents: e.target.value })}
                    placeholder="S/o Shri ... & Smt ..."
                    className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] muted block mb-1">Bride Name</label>
                  <input
                    type="text"
                    value={editing.brideName}
                    onChange={(e) => setEditing({ ...editing, brideName: e.target.value })}
                    className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] muted block mb-1">Bride Parents (Optional)</label>
                  <input
                    type="text"
                    value={editing.brideParents}
                    onChange={(e) => setEditing({ ...editing, brideParents: e.target.value })}
                    placeholder="D/o Shri ... & Smt ..."
                    className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] muted block mb-1">Invitation Message</label>
                <textarea
                  rows={3}
                  value={editing.inviteMessage}
                  onChange={(e) => setEditing({ ...editing, inviteMessage: e.target.value })}
                  className="w-full bg-black/55 border border-white/15 rounded-lg p-2.5 text-xs text-white"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {editing.couplePhotoUrl && (
                  <img
                    src={editing.couplePhotoUrl}
                    alt="Couple"
                    className="w-12 h-14 rounded-lg object-cover border border-amber-400/50"
                  />
                )}
                <label className="cursor-pointer flex items-center gap-1.5 rounded-lg border border-amber-400/45 text-amber-200 hover:bg-amber-500/10 px-3 py-1.5 text-xs">
                  <Upload className="w-3.5 h-3.5" />
                  {editing.couplePhotoUrl ? "Change Couple Photo" : "Upload Couple Photo"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => void handleUploadAsset(e.target.files?.[0], "photo")}
                  />
                </label>

                <label className="cursor-pointer flex items-center gap-1.5 rounded-lg border border-white/20 text-neutral-200 hover:border-amber-400/50 px-3 py-1.5 text-xs">
                  <Music className="w-3.5 h-3.5" />
                  {editing.musicUrl ? "Change MP3" : "Add Music (MP3)"}
                  <input
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => void handleUploadAsset(e.target.files?.[0], "music")}
                  />
                </label>
              </div>
            </div>

            <div className="glass gold p-4 rounded-xl space-y-3">
              <h3 className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
                Date, Venue, Maps & RSVP Settings
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] muted block mb-1">
                    Wedding Date (DD/MM/YYYY)
                  </label>
                  <IndianDateField
                    value={editing.weddingDate}
                    onChange={(val) => setEditing({ ...editing, weddingDate: val })}
                  />
                </div>
                <div>
                  <label className="text-[11px] muted block mb-1">Wedding Time</label>
                  <input
                    type="text"
                    value={editing.weddingTime}
                    onChange={(e) => setEditing({ ...editing, weddingTime: e.target.value })}
                    placeholder="07:00 PM onwards"
                    className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] muted block mb-1">Venue Name</label>
                  <input
                    type="text"
                    value={editing.venueName}
                    onChange={(e) => setEditing({ ...editing, venueName: e.target.value })}
                    placeholder="Aannpoorna Garden, Mohandra"
                    className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] muted block mb-1">Host Family Line</label>
                  <input
                    type="text"
                    value={editing.hostFamily}
                    onChange={(e) => setEditing({ ...editing, hostFamily: e.target.value })}
                    className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] muted block mb-1">Venue Full Address</label>
                <input
                  type="text"
                  value={editing.venueAddress}
                  onChange={(e) => setEditing({ ...editing, venueAddress: e.target.value })}
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
              </div>

              <div>
                <label className="text-[11px] muted block mb-1">Google Maps Link</label>
                <input
                  type="text"
                  value={editing.mapsUrl}
                  onChange={(e) => setEditing({ ...editing, mapsUrl: e.target.value })}
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] muted block mb-1">
                    Host WhatsApp (for Guest RSVP Reply)
                  </label>
                  <input
                    type="text"
                    value={editing.whatsappNumber}
                    onChange={(e) => setEditing({ ...editing, whatsappNumber: e.target.value })}
                    placeholder="919131590791"
                    className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] muted block mb-1">
                    Host Guest List PIN
                  </label>
                  <input
                    type="text"
                    value={editing.guestListPin}
                    onChange={(e) => setEditing({ ...editing, guestListPin: e.target.value })}
                    placeholder="e.g. shivam2027"
                    className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-2 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.rsvpEnabled}
                    onChange={(e) => setEditing({ ...editing, rsvpEnabled: e.target.checked })}
                  />
                  Enable Guest RSVP Form
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.published}
                    onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
                  />
                  Live / Published
                </label>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: EVENTS */}
        {editorTab === "events" && (
          <div className="space-y-3">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() =>
                  setEditing({
                    ...editing,
                    events: [
                      ...editing.events,
                      {
                        id: `ev-${Date.now().toString(36)}`,
                        title: "Reception",
                        date: editing.weddingDate,
                        time: "07:30 PM onwards",
                        venue: editing.venueName,
                        note: "",
                      },
                    ],
                  })
                }
                className="flex items-center gap-1.5 rounded-lg border border-amber-400/50 text-amber-200 hover:bg-amber-500/10 px-3 py-2 text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Add Function / Ceremony
              </button>
            </div>

            {editing.events.map((ev, idx) => (
              <div
                key={ev.id}
                className="glass gold p-4 rounded-xl border border-white/10 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-amber-300">
                    Function #{idx + 1}: {ev.title}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveEvent(idx, -1)}
                      className="p-1 rounded border border-white/15 disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === editing.events.length - 1}
                      onClick={() => moveEvent(idx, 1)}
                      className="p-1 rounded border border-white/15 disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          events: editing.events.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-1 rounded text-red-400 hover:bg-red-500/20"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                  <div>
                    <label className="text-[11px] muted block mb-1">Ceremony Title</label>
                    <input
                      type="text"
                      value={ev.title}
                      onChange={(e) => updateEvent(idx, { title: e.target.value })}
                      className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] muted block mb-1">Date (DD/MM/YYYY)</label>
                    <IndianDateField
                      value={ev.date}
                      onChange={(val) => updateEvent(idx, { date: val })}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] muted block mb-1">Time</label>
                    <input
                      type="text"
                      value={ev.time}
                      onChange={(e) => updateEvent(idx, { time: e.target.value })}
                      className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] muted block mb-1">Venue / Lawn</label>
                    <input
                      type="text"
                      value={ev.venue}
                      onChange={(e) => updateEvent(idx, { venue: e.target.value })}
                      className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] muted block mb-1">Dress Code / Note (Optional)</label>
                  <input
                    type="text"
                    value={ev.note || ""}
                    onChange={(e) => updateEvent(idx, { note: e.target.value })}
                    placeholder="e.g. Yellow Traditional Wear"
                    className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 3: RSVPs */}
        {editorTab === "rsvps" && (
          <div className="glass gold p-4 rounded-xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Confirmed Headcount: {totalConfirmedGuests} Guests ({rsvps.length} Responses)
                </h3>
                <p className="text-xs muted">
                  Host PIN: <strong className="text-amber-300">{editing.guestListPin || "Not set"}</strong>
                </p>
              </div>
              {rsvps.length > 0 && (
                <button
                  type="button"
                  onClick={() => exportRsvpCsv(editing, rsvps)}
                  className="flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold px-3 py-1.5 text-xs"
                >
                  <Download className="w-3.5 h-3.5" /> Export Guest List CSV
                </button>
              )}
            </div>

            {rsvps.length === 0 ? (
              <div className="py-8 text-center text-xs muted">
                Abhi koi guest RSVP nahi aaya hai. WhatsApp par invite share karne ke baad responses
                yahan live dikhenge.
              </div>
            ) : (
              <div className="space-y-2">
                {rsvps.map((r) => (
                  <div
                    key={r.id}
                    className="p-3 rounded-lg bg-black/45 border border-white/10 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-xs font-semibold text-white">
                        {r.name} {r.phone ? `• ${r.phone}` : ""}
                      </div>
                      {r.message && (
                        <div className="text-[11px] text-amber-200/90 mt-0.5">
                          “{r.message}”
                        </div>
                      )}
                    </div>
                    <span
                      className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold ${
                        r.attending === "yes"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-red-500/20 text-red-300"
                      }`}
                    >
                      {r.attending === "yes" ? `Attending (${r.guests})` : "Declined"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // VIEW 2: ALL INVITATIONS DASHBOARD
  // ============================================================================
  const totalViews = invitations.reduce((s, i) => s + Number(i.views || 0), 0);
  const totalRsvpGuests = Object.values(rsvpMap)
    .flat()
    .filter((r) => r.attending === "yes")
    .reduce((s, r) => s + Number(r.guests || 1), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid grid-cols-3 gap-3 flex-1 max-w-xl">
          <div className="glass gold p-3.5 rounded-xl">
            <div className="text-[11px] uppercase tracking-wider muted">Invitations</div>
            <div className="text-xl font-semibold mt-0.5">{invitations.length}</div>
          </div>
          <div className="glass gold p-3.5 rounded-xl">
            <div className="text-[11px] uppercase tracking-wider muted">Total Views</div>
            <div className="text-xl font-semibold mt-0.5 text-amber-300">{totalViews}</div>
          </div>
          <div className="glass gold p-3.5 rounded-xl">
            <div className="text-[11px] uppercase tracking-wider muted">RSVP Guests</div>
            <div className="text-xl font-semibold mt-0.5 text-emerald-400">
              {totalRsvpGuests}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-semibold px-4 py-2.5 text-sm transition"
        >
          <Plus className="w-4 h-4" /> Create Wedding Invitation
        </button>
      </div>

      {toast && (
        <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs">
          {toast}
        </div>
      )}
      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/40 text-red-300 text-xs">
          {errorMsg}
        </div>
      )}

      {invitations.length === 0 ? (
        <div className="glass gold p-12 rounded-xl text-center space-y-3">
          <Sparkles className="w-10 h-10 mx-auto text-amber-400/70" />
          <h3 className="text-base font-semibold text-white">
            No Digital Wedding Invitations Yet
          </h3>
          <p className="text-xs muted max-w-md mx-auto">
            2 minute mein royal envelope animation, live countdown, Google Maps, aur live RSVP
            tracking ke saath mobile wedding invitation banayein aur WhatsApp par share karein.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {invitations.map((inv) => {
            const themeCfg = INVITATION_THEMES[inv.theme] || INVITATION_THEMES["royal-crimson"];
            const rsvps = rsvpMap[inv.id] || [];
            const guests = rsvps
              .filter((r) => r.attending === "yes")
              .reduce((s, r) => s + Number(r.guests || 1), 0);

            return (
              <div
                key={inv.id}
                className="glass gold rounded-xl overflow-hidden border border-white/10 hover:border-amber-400/45 transition flex flex-col"
              >
                <div
                  className="p-5 text-center relative"
                  style={{ background: themeCfg.envelopeBg }}
                >
                  <div className="text-[10px] tracking-[0.25em] uppercase text-amber-300/90">
                    {themeCfg.name}
                  </div>
                  <div className="text-lg font-bold text-white mt-1.5 flex items-center justify-center gap-1.5">
                    <span>{inv.groomName}</span>
                    <Heart className="w-4 h-4 text-amber-400 fill-amber-400" />
                    <span>{inv.brideName}</span>
                  </div>
                  <div className="text-xs text-amber-200/90 mt-1">
                    {formatInviteDate(inv.weddingDate)}
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="text-xs muted space-y-1">
                    <div>/invite/{inv.slug}</div>
                    <div className="flex items-center gap-3">
                      <span>{inv.views || 0} views</span>
                      <span className="text-emerald-400 flex items-center gap-1">
                        <Users className="w-3 h-3" /> {guests} RSVP guests
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(inv);
                        setEditorTab("details");
                      }}
                      className="flex-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold py-1.5 px-3 text-xs transition"
                    >
                      Edit Invitation
                    </button>

                    <a
                      href={`/invite/${inv.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2 rounded-lg border border-white/15 hover:border-amber-400/50 text-neutral-200"
                      title="Open live invitation"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>

                    <button
                      type="button"
                      onClick={() => void handleDelete(inv)}
                      className="p-2 rounded-lg border border-white/10 hover:bg-red-500/20 text-red-400"
                      title="Delete invitation"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="glass gold rounded-2xl w-full max-w-md p-5 space-y-4 border border-amber-500/40"
          >
            <div>
              <h3 className="text-base font-bold text-white">
                Create Digital Wedding Invitation
              </h3>
              <p className="text-xs muted mt-0.5">
                Couple details daalein — Haldi, Sangeet & Wedding functions apne-aap ready
                milenge.
              </p>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs muted block mb-1">Groom Name *</label>
                  <input
                    type="text"
                    required
                    value={newGroom}
                    onChange={(e) => setNewGroom(e.target.value)}
                    placeholder="e.g. Shivam"
                    className="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-xs muted block mb-1">Bride Name *</label>
                  <input
                    type="text"
                    required
                    value={newBride}
                    onChange={(e) => setNewBride(e.target.value)}
                    placeholder="e.g. Ragni"
                    className="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs muted block mb-1">Wedding Date (DD/MM/YYYY)</label>
                  <IndianDateField value={newDate} onChange={setNewDate} />
                </div>
                <div>
                  <label className="text-xs muted block mb-1">Theme Style</label>
                  <select
                    value={newTheme}
                    onChange={(e) => setNewTheme(e.target.value as InvitationThemeId)}
                    className="w-full bg-black/60 border border-white/15 rounded-lg px-2.5 py-2 text-xs text-white"
                  >
                    {(Object.keys(INVITATION_THEMES) as InvitationThemeId[]).map((k) => (
                      <option key={k} value={k}>
                        {INVITATION_THEMES[k].name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs muted block mb-1">Venue Name</label>
                <input
                  type="text"
                  value={newVenue}
                  onChange={(e) => setNewVenue(e.target.value)}
                  placeholder="e.g. Aannpoorna Garden, Mohandra"
                  className="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold text-xs"
              >
                {creating ? "Creating..." : "Create & Customize"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
"use client";

import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  Building2,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  GripVertical,
  Lock,
  MessageCircle,
  Music,
  Phone,
  Plus,
  QrCode,
  RefreshCw,
  Save,
  Shield,
  Trash2,
  Upload,
} from "lucide-react";
import {
  DEFAULT_STUDIO_BRANDING,
  FLIPBOOK_THEMES,
  slugifyFlipbook,
  type FlipbookFormat,
  type FlipbookGlobalBranding,
  type FlipbookRecord,
  type FlipbookSheet,
  type FlipbookSheetType,
  type FlipbookTheme,
} from "@/lib/flipbook-types";
import { generateLuxuryQrCard } from "@/lib/qr-card-generator";
import { FlipbookViewer3D } from "@/components/FlipbookViewer3D";

const MONTHS = [
  { v: "01", l: "Jan" }, { v: "02", l: "Feb" }, { v: "03", l: "Mar" },
  { v: "04", l: "Apr" }, { v: "05", l: "May" }, { v: "06", l: "Jun" },
  { v: "07", l: "Jul" }, { v: "08", l: "Aug" }, { v: "09", l: "Sep" },
  { v: "10", l: "Oct" }, { v: "11", l: "Nov" }, { v: "12", l: "Dec" },
];

function IndianDateInput({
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
    const currentCombined = `${year}-${month}-${day.padStart(2, "0")}`;
    if (value && value !== currentCombined && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      setDay(p.d);
      setMonth(p.mo);
      setYear(p.y);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  function emit(d: string, mo: string, y: string) {
    const numD = Math.min(31, Math.max(1, Number(d) || 1));
    if (d.length > 0 && y.length === 4) {
      onChange(`${y}-${mo}-${String(numD).padStart(2, "0")}`);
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
        title="Day (01-31)"
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const clean = e.target.value.replace(/\D/g, "").slice(0, 2);
          setDay(clean);
          emit(clean, month, year);
        }}
        onBlur={() => {
          const clamped = String(Math.min(31, Math.max(1, Number(day) || 1))).padStart(2, "0");
          setDay(clamped);
          emit(clamped, month, year);
        }}
        className="w-full text-center bg-black/55 border border-white/15 rounded-lg px-1 py-1.5 text-xs text-white"
      />
      <select
        value={month}
        title="Month"
        onChange={(e) => {
          const nextMo = e.target.value;
          setMonth(nextMo);
          emit(day, nextMo, year);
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
        title="Year"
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

async function optimizeLogoDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objUrl);
      const maxDim = 360;
      let w = img.naturalWidth;
      let h = img.naturalHeight;
      if (w > maxDim || h > maxDim) {
        const scale = maxDim / Math.max(w, h);
        w = Math.round(w * scale);
        h = Math.round(h * scale);
      }
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("Canvas unavailable"));
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      reject(new Error("Could not read logo image"));
    };
    img.src = objUrl;
  });
}

async function optimizeSheetForUpload(
  file: File
): Promise<{ blob: Blob; width: number; height: number; fileName: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 2400;
      let w = img.naturalWidth;
      let h = img.naturalHeight;
      if (w > maxDim || h > maxDim) {
        const scale = maxDim / Math.max(w, h);
        w = Math.round(w * scale);
        h = Math.round(h * scale);
      }
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas not available"));
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Image compression failed"));
            return;
          }
          const cleanName = file.name.replace(/\.[^/.]+$/, "") + ".webp";
          resolve({ blob, width: w, height: h, fileName: cleanName });
        },
        "image/webp",
        0.86
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Could not read ${file.name}`));
    };
    img.src = objectUrl;
  });
}

export function FlipbookBuilderAdmin({
  initialFlipbooks,
  initialBranding = DEFAULT_STUDIO_BRANDING,
}: {
  initialFlipbooks: FlipbookRecord[];
  initialBranding?: FlipbookGlobalBranding;
}) {
  const [flipbooks, setFlipbooks] = useState<FlipbookRecord[]>(initialFlipbooks);
  const [branding, setBranding] = useState<FlipbookGlobalBranding>(initialBranding);
  const [savingBranding, setSavingBranding] = useState(false);

  const [editing, setEditing] = useState<FlipbookRecord | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newCouple, setNewCouple] = useState("");
  const [newDate, setNewDate] = useState(new Date().toISOString().slice(0, 10));
  const [newFormat, setNewFormat] = useState<FlipbookFormat>("12x36");
  const [creating, setCreating] = useState(false);

  const [saving, setSaving] = useState(false);
  const [uploadingText, setUploadingText] = useState("");
  const [toast, setToast] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [origin, setOrigin] = useState("https://suraj-studio-mohandra.vercel.app");
  const [copiedSlug, setCopiedSlug] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [inputFocused, setInputFocused] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (window.location.origin) setOrigin(window.location.origin);
      if (!branding.logoDataUrl) {
        const localLogo = window.localStorage.getItem("suraj_studio_qr_logo");
        if (localLogo) {
          setBranding((prev) => ({ ...prev, logoDataUrl: localLogo }));
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!editing) {
      setQrDataUrl("");
      return;
    }
    let cancelled = false;
    const url = `${origin}/flipbook/${editing.slug}`;
    generateLuxuryQrCard({
      url,
      coupleName: editing.coupleName || editing.title,
      subtitle: "WEDDING ALBUM",
      footerTitle: "SCAN TO VIEW",
      footerSubtitle: "YOUR DIGITAL ALBUM",
      studioName: branding.studioName || editing.subtitle || "Suraj Studio Mohandra",
      studioPhone: branding.studioPhone || "",
      logoDataUrl: branding.logoDataUrl || undefined,
    })
      .then((png) => {
        if (!cancelled) setQrDataUrl(png);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl("");
      });
    return () => {
      cancelled = true;
    };
  }, [
    editing?.slug,
    editing?.coupleName,
    editing?.title,
    editing?.subtitle,
    origin,
    branding.studioName,
    branding.studioPhone,
    branding.logoDataUrl,
    editing,
  ]);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  }

  async function saveGlobalBranding(
    nextBranding: FlipbookGlobalBranding,
    msg = "Global Studio Branding sabhi flipbooks par save ho gaya!"
  ) {
    setSavingBranding(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/flipbooks/branding", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextBranding),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save studio branding");
      setBranding(data.branding);
      if (data.branding.logoDataUrl && typeof window !== "undefined") {
        window.localStorage.setItem("suraj_studio_qr_logo", data.branding.logoDataUrl);
      }
      notify(msg);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save branding");
    } finally {
      setSavingBranding(false);
    }
  }

  async function handleLogoFileChange(file: File | undefined) {
    if (!file) return;
    try {
      const dataUrl = await optimizeLogoDataUrl(file);
      const next = { ...branding, logoDataUrl: dataUrl };
      setBranding(next);
      await saveGlobalBranding(next, "Studio logo sabhi flipbooks aur QR cards mein save ho gaya!");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Logo upload failed");
    }
  }

  async function handleCreateFlipbook(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setCreating(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/flipbooks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          coupleName: (newCouple || newTitle).trim(),
          eventDate: newDate,
          format: newFormat,
          subtitle: branding.studioName || "Suraj Studio Mohandra",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create flipbook");
      const created: FlipbookRecord = data.flipbook;
      setFlipbooks((prev) => [created, ...prev]);
      setEditing(created);
      setShowCreateModal(false);
      setNewTitle("");
      setNewCouple("");
      notify("New E-Album created! Ab apni designed sheets upload karein.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Create failed");
    } finally {
      setCreating(false);
    }
  }

  async function saveFlipbook(record: FlipbookRecord, toastMsg = "Flipbook saved!") {
    setSaving(true);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/admin/flipbooks/${record.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      const saved: FlipbookRecord = data.flipbook;
      setEditing(saved);
      setFlipbooks((prev) => prev.map((f) => (f.id === saved.id ? saved : f)));
      if (toastMsg) notify(toastMsg);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function deleteFlipbook(fb: FlipbookRecord) {
    if (!window.confirm(`Delete Flipbook "${fb.coupleName}" permanently?`)) return;
    try {
      const res = await fetch(`/api/admin/flipbooks/${fb.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      setFlipbooks((prev) => prev.filter((x) => x.id !== fb.id));
      if (editing?.id === fb.id) setEditing(null);
      notify("Flipbook deleted.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Delete failed");
    }
  }

  async function handleUploadSheets(
    files: FileList | null,
    forcedType?: FlipbookSheetType
  ) {
    if (!files || files.length === 0 || !editing) return;
    setErrorMsg("");

    const sorted = Array.from(files).sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" })
    );

    const newlyAdded: FlipbookSheet[] = [];

    for (let i = 0; i < sorted.length; i++) {
      const f = sorted[i];
      setUploadingText(`Optimizing & uploading ${i + 1} / ${sorted.length}: ${f.name}`);
      try {
        const opt = await optimizeSheetForUpload(f);
        const form = new FormData();
        form.append("file", new File([opt.blob], opt.fileName, { type: "image/webp" }));
        form.append("flipbookId", editing.id);
        form.append("kind", "sheet");

        const res = await fetch("/api/admin/flipbooks/upload", {
          method: "POST",
          body: form,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `Upload failed for ${f.name}`);

        const autoType: FlipbookSheetType =
          forcedType || (opt.width / Math.max(1, opt.height) >= 1.45 ? "spread" : "single");

        newlyAdded.push({
          id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`,
          url: data.url,
          storagePath: data.storagePath,
          fileName: f.name,
          type: autoType,
          label: f.name.replace(/\.[^/.]+$/, ""),
          width: opt.width,
          height: opt.height,
        });
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : `Failed on ${f.name}`);
      }
    }

    setUploadingText("");
    if (newlyAdded.length > 0) {
      const nextSheets =
        forcedType === "front_cover"
          ? [...newlyAdded, ...editing.sheets]
          : [...editing.sheets, ...newlyAdded];
      const nextRecord = { ...editing, sheets: nextSheets };
      setEditing(nextRecord);
      await saveFlipbook(nextRecord, `Uploaded ${newlyAdded.length} sheet(s) & saved!`);
    }
  }

  async function handleUploadMusic(files: FileList | null) {
    if (!files || !files[0] || !editing) return;
    const f = files[0];
    if (f.size > 4.2 * 1024 * 1024) {
      setErrorMsg("MP3 file 4MB se chhoti rakhein (ya direct MP3 URL paste karein).");
      return;
    }
    setUploadingText(`Uploading background music: ${f.name}`);
    try {
      const form = new FormData();
      form.append("file", f);
      form.append("flipbookId", editing.id);
      form.append("kind", "music");
      const res = await fetch("/api/admin/flipbooks/upload", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Audio upload failed");
      const next = { ...editing, musicUrl: data.url };
      setEditing(next);
      await saveFlipbook(next, "Background music uploaded!");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Audio upload failed");
    } finally {
      setUploadingText("");
    }
  }

  function moveSheet(index: number, dir: -1 | 1) {
    if (!editing) return;
    const target = index + dir;
    if (target < 0 || target >= editing.sheets.length) return;
    const arr = [...editing.sheets];
    const [item] = arr.splice(index, 1);
    arr.splice(target, 0, item);
    setEditing({ ...editing, sheets: arr });
  }

  function updateSheet(index: number, patch: Partial<FlipbookSheet>) {
    if (!editing) return;
    const arr = editing.sheets.map((s, i) => (i === index ? { ...s, ...patch } : s));
    setEditing({ ...editing, sheets: arr });
  }

  function reorderSheet(fromIndex: number, toIndex: number) {
    if (!editing || fromIndex === toIndex) return;
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= editing.sheets.length ||
      toIndex >= editing.sheets.length
    ) {
      return;
    }
    const arr = [...editing.sheets];
    const [moved] = arr.splice(fromIndex, 1);
    arr.splice(toIndex, 0, moved);
    setEditing({ ...editing, sheets: arr });
  }

  function removeSheet(index: number) {
    if (!editing) return;
    const arr = editing.sheets.filter((_, i) => i !== index);
    setEditing({ ...editing, sheets: arr });
  }

  if (editing) {
    const publicUrl = `${origin}/flipbook/${editing.slug}`;
    const studioCredit = branding.studioName || editing.subtitle || "Suraj Studio Mohandra";
    const phoneLine = branding.studioPhone ? `\nContact: ${branding.studioPhone}` : "";
    const waShareText = encodeURIComponent(
      `Namaste! *${editing.coupleName}* ka 3D Digital Wedding E-Album ready ho gaya hai!\n\nOpen 3D Flipbook: ${publicUrl}${
        editing.pin ? `\nAlbum PIN: ${editing.pin}` : ""
      }\n\nBest viewed with sound ON.\nCrafted by *${studioCredit}*${phoneLine}`
    );

    return (
      <div className="space-y-5">
        {qrModalOpen && qrDataUrl && (
          <div
            className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
            onClick={() => setQrModalOpen(false)}
          >
            <div
              className="glass gold rounded-2xl p-5 max-w-sm w-full space-y-3 border border-amber-500/40 text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={qrDataUrl}
                alt="Luxury Wedding Album QR Card"
                className="w-full h-auto rounded-xl shadow-2xl"
              />
              <div className="flex items-center gap-2">
                <a
                  href={qrDataUrl}
                  download={`QR_Card_${editing.slug}.png`}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold py-2 text-xs"
                >
                  <Download className="w-4 h-4" /> Download Print-Ready PNG
                </a>
                <button
                  type="button"
                  onClick={() => setQrModalOpen(false)}
                  className="px-3 py-2 rounded-lg border border-white/15 text-xs text-neutral-300"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {previewOpen && (
          <FlipbookViewer3D
            initialFlipbook={editing}
            studioBranding={branding}
            isPreview
            onClosePreview={() => setPreviewOpen(false)}
          />
        )}

        <div className="glass gold p-4 rounded-xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="flex items-center gap-1.5 rounded-lg border border-white/15 hover:border-amber-400/50 px-3 py-1.5 text-xs text-neutral-200"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> All Flipbooks
            </button>
            <div>
              <h2 className="text-lg font-bold text-white">{editing.coupleName}</h2>
              <div className="text-xs muted">
                {editing.sheets.length} sheets • Format: {editing.format} • {editing.views || 0} views
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={editing.sheets.length === 0}
              onClick={() => setPreviewOpen(true)}
              className="flex items-center gap-1.5 rounded-lg border border-amber-400/50 text-amber-200 hover:bg-amber-500/10 px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
            >
              <Eye className="w-3.5 h-3.5" /> Live 3D Flipix Preview
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => void saveFlipbook(editing)}
              className="flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold px-4 py-1.5 text-xs transition"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? "Saving..." : "Save Flipbook"}
            </button>
          </div>
        </div>

        {toast && (
          <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
            <Check className="w-4 h-4" /> {toast}
          </div>
        )}
        {uploadingText && (
          <div className="p-3 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs flex items-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin" /> {uploadingText}
          </div>
        )}
        {errorMsg && (
          <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/40 text-red-300 text-xs">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <div className="glass gold p-4 rounded-xl space-y-3">
            <div className="text-xs uppercase tracking-wider muted">
              1. Album Details &amp; Format
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] muted block mb-1">Couple / Display Name</label>
                <input
                  type="text"
                  value={editing.coupleName}
                  onChange={(e) => setEditing({ ...editing, coupleName: e.target.value })}
                  className="w-full bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">Event Date (DD/MM/YYYY)</label>
                <IndianDateInput
                  value={editing.eventDate}
                  onChange={(val) => setEditing({ ...editing, eventDate: val })}
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] muted block mb-1">Custom URL Slug</label>
              <div className="flex items-center gap-1 bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs">
                <span className="muted">/flipbook/</span>
                <input
                  type="text"
                  value={editing.slug}
                  onChange={(e) =>
                    setEditing({ ...editing, slug: slugifyFlipbook(e.target.value) })
                  }
                  className="flex-1 bg-transparent text-amber-300 outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] muted block mb-1">Album Size Ratio</label>
                <select
                  value={editing.format}
                  onChange={(e) =>
                    setEditing({ ...editing, format: e.target.value as FlipbookFormat })
                  }
                  className="w-full bg-black/60 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="12x36">12x36 Karizma (Wide)</option>
                  <option value="12x24">12x24 Square (1:1)</option>
                  <option value="portrait">Portrait / Magazine</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">3D Backdrop Theme</label>
                <select
                  value={editing.theme}
                  onChange={(e) =>
                    setEditing({ ...editing, theme: e.target.value as FlipbookTheme })
                  }
                  className="w-full bg-black/60 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                >
                  {(Object.keys(FLIPBOOK_THEMES) as FlipbookTheme[]).map((k) => (
                    <option key={k} value={k}>
                      {FLIPBOOK_THEMES[k].name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="glass gold p-4 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs uppercase tracking-wider muted">
                2. Security, Sound &amp; Studio Info
              </div>
              <button
                type="button"
                disabled={savingBranding}
                onClick={() => void saveGlobalBranding(branding)}
                className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 hover:bg-amber-500/30"
              >
                {savingBranding ? "Saving..." : "Apply to All"}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] muted block mb-1">Studio Name (All Flipbooks)</label>
                <input
                  type="text"
                  value={branding.studioName}
                  onChange={(e) => setBranding({ ...branding, studioName: e.target.value })}
                  placeholder="Suraj Studio Mohandra"
                  className="w-full bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">Studio Mobile (All Flipbooks)</label>
                <input
                  type="text"
                  value={branding.studioPhone}
                  onChange={(e) => setBranding({ ...branding, studioPhone: e.target.value })}
                  placeholder="e.g. +91 98765 43210"
                  className="w-full bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] muted block mb-1">Client PIN Lock</label>
                <input
                  type="text"
                  value={editing.pin || ""}
                  onChange={(e) => setEditing({ ...editing, pin: e.target.value })}
                  placeholder="Blank = Open"
                  className="w-full bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">Background Music</label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={editing.musicUrl || ""}
                    onChange={(e) => setEditing({ ...editing, musicUrl: e.target.value })}
                    placeholder="MP3 URL"
                    className="w-full bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                  <label className="cursor-pointer flex items-center gap-1 rounded-lg border border-amber-400/40 text-amber-200 hover:bg-amber-500/10 px-2 py-1.5 text-xs shrink-0">
                    <Music className="w-3.5 h-3.5" />
                    <input
                      type="file"
                      accept="audio/mpeg,audio/mp3,audio/*"
                      className="hidden"
                      onChange={(e) => void handleUploadMusic(e.target.files)}
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-1 text-xs">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.soundEnabled}
                  onChange={(e) => setEditing({ ...editing, soundEnabled: e.target.checked })}
                />
                Flip Sound
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.protectImages}
                  onChange={(e) => setEditing({ ...editing, protectImages: e.target.checked })}
                />
                <Shield className="w-3.5 h-3.5 text-amber-300" /> Protect
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.published}
                  onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
                />
                Published
              </label>
            </div>
          </div>

          <div className="glass gold p-4 rounded-xl flex gap-3 items-center justify-between">
            <div className="space-y-2.5 flex-1 min-w-0">
              <div className="text-xs uppercase tracking-wider muted">
                3. Share &amp; Luxury QR Card
              </div>

              <div className="text-[11px] bg-black/50 border border-white/10 rounded-lg p-2 truncate text-amber-200">
                {publicUrl}
              </div>

              <div className="flex flex-wrap gap-1.5">
                <a
                  href={`https://wa.me/?text=${waShareText}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1.5 text-xs font-medium"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                </a>

                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(publicUrl);
                    setCopiedSlug(true);
                    setTimeout(() => setCopiedSlug(false), 1800);
                  }}
                  className="flex items-center gap-1 rounded-lg border border-white/15 hover:border-amber-400/50 px-2.5 py-1.5 text-xs text-neutral-200"
                >
                  {copiedSlug ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedSlug ? "Copied" : "Copy"}
                </button>

                <a
                  href={publicUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 rounded-lg border border-white/15 hover:border-amber-400/50 px-2.5 py-1.5 text-xs text-neutral-200"
                >
                  Open <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            {qrDataUrl && (
              <div className="shrink-0 flex flex-col items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setQrModalOpen(true)}
                  title="Click to zoom luxury QR card"
                  className="group relative rounded-xl overflow-hidden border border-amber-400/50 hover:border-amber-300 transition shadow-lg"
                >
                  <img
                    src={qrDataUrl}
                    alt="Luxury Flipbook QR Card"
                    className="w-28 h-auto block"
                  />
                </button>
                <div className="flex items-center gap-2 text-[10px]">
                  <a
                    href={qrDataUrl}
                    download={`QR_Card_${editing.slug}.png`}
                    className="inline-flex items-center gap-1 text-amber-300 hover:underline font-semibold"
                  >
                    <Download className="w-3 h-3" /> HD Card
                  </a>
                  <label className="cursor-pointer text-neutral-300 hover:text-amber-200 underline">
                    {branding.logoDataUrl ? "Change Logo" : "+ Logo"}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => void handleLogoFileChange(e.target.files?.[0])}
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="glass gold p-4 rounded-xl space-y-3 border border-amber-500/30">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Manual Album Sheets Manager ({editing.sheets.length} Sheets)
              </h3>
              <p className="text-xs muted">
                Apni designed 12x36 Karizma JPG/PNG sheets upload karein — wide sheets apne-aap 2-page 3D spread ban jayengi.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="cursor-pointer flex items-center gap-1.5 rounded-lg border border-amber-400/50 text-amber-200 hover:bg-amber-500/10 px-3 py-2 text-xs font-medium">
                <Upload className="w-3.5 h-3.5" /> + Front Cover
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => void handleUploadSheets(e.target.files, "front_cover")}
                />
              </label>

              <label className="cursor-pointer flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold px-3.5 py-2 text-xs">
                <Upload className="w-3.5 h-3.5" /> + Upload 12x36 Sheets (Multi)
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => void handleUploadSheets(e.target.files)}
                />
              </label>

              <label className="cursor-pointer flex items-center gap-1.5 rounded-lg border border-white/20 text-neutral-200 hover:border-amber-400/50 px-3 py-2 text-xs">
                <Upload className="w-3.5 h-3.5" /> + Back Cover
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => void handleUploadSheets(e.target.files, "back_cover")}
                />
              </label>
            </div>
          </div>

          {editing.sheets.length === 0 ? (
            <div className="border border-dashed border-amber-500/35 rounded-xl p-10 text-center space-y-2">
              <BookOpen className="w-8 h-8 mx-auto text-amber-400/60" />
              <div className="text-sm text-white font-medium">No sheets added yet</div>
              <p className="text-xs muted max-w-md mx-auto">
                Upar wale buttons se Front Cover, apni 12x36 inner sheets, aur Back Cover upload karein, order set karein aur Live 3D Flipix Preview dekhein.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {editing.sheets.map((sheet, idx) => (
                <div
                  key={sheet.id}
                  draggable={!inputFocused}
                  onDragStart={(e) => {
                    setDragIndex(idx);
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", String(idx));
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    if (dragOverIndex !== idx) setDragOverIndex(idx);
                  }}
                  onDragLeave={() => {
                    if (dragOverIndex === idx) setDragOverIndex(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const raw = e.dataTransfer.getData("text/plain");
                    const from = dragIndex !== null ? dragIndex : Number(raw);
                    if (!Number.isNaN(from)) reorderSheet(from, idx);
                    setDragIndex(null);
                    setDragOverIndex(null);
                  }}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setDragOverIndex(null);
                  }}
                  className={`rounded-xl overflow-hidden border bg-black/55 flex flex-col transition-all ${
                    dragIndex === idx
                      ? "opacity-45 scale-[0.98] border-amber-400/70"
                      : dragOverIndex === idx && dragIndex !== idx
                        ? "border-amber-400 ring-2 ring-amber-400/70 scale-[1.02]"
                        : "border-white/10 hover:border-amber-400/40"
                  }`}
                >
                  <div
                    className="relative h-36 bg-neutral-950 flex items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing"
                    title="Cursor se uthakar aage-peeche drop karein"
                  >
                    <img
                      src={sheet.url}
                      alt={sheet.fileName}
                      draggable={false}
                      className="w-full h-full object-contain pointer-events-none select-none"
                    />
                    {sheet.type === "spread" && (
                      <div className="absolute inset-y-0 left-1/2 w-px border-l border-dashed border-amber-400/70 pointer-events-none" />
                    )}
                    <span className="absolute top-1.5 left-1.5 bg-black/85 text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1">
                      <GripVertical className="w-3 h-3" /> #{idx + 1}
                    </span>
                    <span className="absolute top-1.5 right-1.5 bg-black/80 text-white text-[10px] uppercase px-2 py-0.5 rounded">
                      {sheet.type.replace("_", " ")}
                    </span>
                  </div>

                  <div className="p-2.5 space-y-2">
                    <input
                      type="text"
                      value={sheet.label || ""}
                      onFocus={() => setInputFocused(true)}
                      onBlur={() => setInputFocused(false)}
                      onChange={(e) => updateSheet(idx, { label: e.target.value })}
                      placeholder="Chapter / Sheet name (e.g. Haldi, Baraat)"
                      className="w-full bg-black/60 border border-white/10 rounded px-2 py-1 text-xs text-white"
                    />

                    <div className="flex items-center justify-between gap-2">
                      <select
                        value={sheet.type}
                        onChange={(e) =>
                          updateSheet(idx, {
                            type: e.target.value as FlipbookSheetType,
                          })
                        }
                        className="flex-1 bg-black/60 border border-white/15 rounded px-2 py-1 text-[11px] text-white"
                      >
                        <option value="front_cover">Front Cover (Hard)</option>
                        <option value="spread">12x36 Spread (2 Pages)</option>
                        <option value="single">Single Page</option>
                        <option value="back_cover">Back Cover (Hard)</option>
                      </select>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveSheet(idx, -1)}
                          title="Move up"
                          className="p-1 rounded border border-white/15 hover:bg-white/10 disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === editing.sheets.length - 1}
                          onClick={() => moveSheet(idx, 1)}
                          title="Move down"
                          className="p-1 rounded border border-white/15 hover:bg-white/10 disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSheet(idx)}
                          title="Remove sheet"
                          className="p-1 rounded border border-red-500/30 text-red-400 hover:bg-red-500/20"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="glass gold p-4 rounded-xl border border-amber-500/35 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-amber-400" />
              Global Studio Branding (Applies to All Flipbooks &amp; QR Cards)
            </h2>
            <p className="text-xs muted">
              Ek baar apna Studio Name, Mobile Number, aur Logo save kar dein — saari purani aur nayi flipbooks mein apne-aap aayega.
            </p>
          </div>
          <button
            type="button"
            disabled={savingBranding}
            onClick={() => void saveGlobalBranding(branding)}
            className="flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold px-3.5 py-2 text-xs transition"
          >
            <Save className="w-3.5 h-3.5" />
            {savingBranding ? "Saving..." : "Save for All Flipbooks"}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
          <div>
            <label className="text-[11px] muted block mb-1">Studio Name</label>
            <input
              type="text"
              value={branding.studioName}
              onChange={(e) => setBranding({ ...branding, studioName: e.target.value })}
              placeholder="Suraj Studio Mohandra"
              className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
            />
          </div>

          <div>
            <label className="text-[11px] muted block mb-1 flex items-center gap-1">
              <Phone className="w-3 h-3 text-amber-400" /> Studio Mobile Number
            </label>
            <input
              type="text"
              value={branding.studioPhone}
              onChange={(e) => setBranding({ ...branding, studioPhone: e.target.value })}
              placeholder="e.g. +91 98765 43210"
              className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="flex items-center gap-3">
            {branding.logoDataUrl ? (
              <img
                src={branding.logoDataUrl}
                alt="Studio Logo"
                className="w-10 h-10 rounded-lg object-contain bg-black border border-amber-400/50 p-1 shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-black/70 border border-amber-400/40 flex items-center justify-center text-xs font-bold text-amber-300 shrink-0">
                SS
              </div>
            )}
            <label className="cursor-pointer flex-1 text-center rounded-lg border border-amber-400/45 text-amber-200 hover:bg-amber-500/10 py-2 px-3 text-xs font-medium">
              {branding.logoDataUrl ? "Change Studio Logo" : "Upload Studio Logo (PNG)"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => void handleLogoFileChange(e.target.files?.[0])}
              />
            </label>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid grid-cols-3 gap-3 flex-1 max-w-xl">
          <div className="glass gold p-3.5 rounded-xl">
            <div className="text-[11px] uppercase tracking-wider muted">Total E-Albums</div>
            <div className="text-xl font-semibold mt-0.5">{flipbooks.length}</div>
          </div>
          <div className="glass gold p-3.5 rounded-xl">
            <div className="text-[11px] uppercase tracking-wider muted">Published</div>
            <div className="text-xl font-semibold mt-0.5 text-emerald-400">
              {flipbooks.filter((f) => f.published).length}
            </div>
          </div>
          <div className="glass gold p-3.5 rounded-xl">
            <div className="text-[11px] uppercase tracking-wider muted">Total Views</div>
            <div className="text-xl font-semibold mt-0.5 text-amber-300">
              {flipbooks.reduce((s, f) => s + (f.views || 0), 0)}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-semibold px-4 py-2.5 text-sm transition"
        >
          <Plus className="w-4 h-4" /> Create New 3D Flipbook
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

      {flipbooks.length === 0 ? (
        <div className="glass gold p-12 rounded-xl text-center space-y-3">
          <BookOpen className="w-10 h-10 mx-auto text-amber-400/70" />
          <h3 className="text-base font-semibold text-white">
            No 3D Flipbooks Created Yet
          </h3>
          <p className="text-xs muted max-w-md mx-auto">
            Upar &quot;Create New 3D Flipbook&quot; par click karein, apni designed 12x36 Karizma
            sheets upload karein, aur client ko Luxury QR Card / WhatsApp link bhejein.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {flipbooks.map((fb) => {
            const coverUrl = fb.sheets[0]?.url;
            return (
              <div
                key={fb.id}
                className="glass gold rounded-xl overflow-hidden border border-white/10 hover:border-amber-400/45 transition flex flex-col"
              >
                <div className="h-44 bg-neutral-950 relative overflow-hidden flex items-center justify-center">
                  {coverUrl ? (
                    <img
                      src={coverUrl}
                      alt={fb.coupleName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <BookOpen className="w-10 h-10 text-amber-400/40" />
                  )}
                  <div className="absolute top-2 left-2 flex gap-1.5">
                    <span className="bg-black/75 text-amber-300 text-[10px] font-semibold px-2 py-0.5 rounded">
                      {fb.format}
                    </span>
                    <span className="bg-black/75 text-white text-[10px] px-2 py-0.5 rounded">
                      {fb.sheets.length} Sheets
                    </span>
                  </div>
                  {fb.pin && (
                    <span className="absolute top-2 right-2 bg-purple-600/90 text-white text-[10px] px-2 py-0.5 rounded flex items-center gap-1">
                      <Lock className="w-3 h-3" /> PIN
                    </span>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-white">{fb.coupleName}</h3>
                    <div className="text-xs muted mt-0.5">
                      /flipbook/{fb.slug} • {fb.views || 0} views
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => setEditing(fb)}
                      className="flex-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold py-1.5 px-3 text-xs transition"
                    >
                      Open Studio Editor
                    </button>

                    <a
                      href={`/flipbook/${fb.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      title="Open Live 3D Flipbook"
                      className="p-2 rounded-lg border border-white/15 hover:border-amber-400/50 text-neutral-200"
                    >
                      <QrCode className="w-4 h-4" />
                    </a>

                    <button
                      type="button"
                      onClick={() => void deleteFlipbook(fb)}
                      title="Delete Flipbook"
                      className="p-2 rounded-lg border border-white/10 hover:bg-red-500/20 text-red-400"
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

      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateFlipbook}
            className="glass gold rounded-2xl w-full max-w-md p-5 space-y-4 border border-amber-500/40"
          >
            <div>
              <h3 className="text-base font-bold text-white">Create New 3D Flipbook</h3>
              <p className="text-xs muted mt-0.5">
                Manual E-Album setup — agle screen par aap apni designed sheets upload karenge.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs muted block mb-1">Album Title *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Rahul & Priya Wedding Album"
                  className="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="text-xs muted block mb-1">Couple Name (Cover Heading)</label>
                <input
                  type="text"
                  value={newCouple}
                  onChange={(e) => setNewCouple(e.target.value)}
                  placeholder="e.g. Rahul Weds Priya"
                  className="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs muted block mb-1">Wedding Date (DD/MM/YYYY)</label>
                  <IndianDateInput value={newDate} onChange={setNewDate} />
                </div>
                <div>
                  <label className="text-xs muted block mb-1">Sheet Size Format</label>
                  <select
                    value={newFormat}
                    onChange={(e) => setNewFormat(e.target.value as FlipbookFormat)}
                    className="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                  >
                    <option value="12x36">12x36 Karizma</option>
                    <option value="12x24">12x24 Square</option>
                    <option value="portrait">Portrait / Magazine</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold text-xs"
              >
                {creating ? "Creating..." : "Create & Upload Sheets"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { SendSelectionLinkPanel, type SendableEvent } from "@/components/SendSelectionLinkPanel";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FolderOpen,
  Image as ImageIcon,
  Lock,
  MessageCircle,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Star,
  Terminal,
  Trash2,
  Unlock,
  Wand2,
  X,
} from "lucide-react";

export interface SelectionEventInfo {
  id: string;
  event_name: string;
  event_code?: string | null;
  slug?: string | null;
  client_name?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  event_date?: string | null;
  location?: string | null;
  photo_count?: number | null;
  drive_folder_id?: string | null;
}

export interface SelectionMeta {
  locked?: boolean;
  packageLimit?: number;
  includedSheets?: number;
  extraPhotoRate?: number;
  albumType?: string;
  designerNotes?: string;
  tags?: Record<string, string[]>;
  photoNotes?: Record<string, string>;
}

export interface SelectionSummary {
  id: string;
  event_id: string;
  client_name: string;
  phone: string;
  photo_ids: string[];
  photo_count: number;
  status: string;
  created_at: string;
  updated_at?: string | null;
  event: SelectionEventInfo | null;
  meta: SelectionMeta;
}

interface PhotoRecord {
  id: string;
  event_id: string;
  public_photo_code: string;
  drive_file_id: string;
  file_name: string;
  mime_type?: string | null;
  category?: string | null;
  drive_path?: string[] | null;
  width?: number | null;
  height?: number | null;
  size?: number | null;
  active?: boolean;
}

const WORKFLOW_STAGES = [
  { id: "submitted", label: "Submitted", color: "bg-amber-500/20 text-amber-300 border-amber-500/40" },
  { id: "reviewing", label: "Reviewing", color: "bg-sky-500/20 text-sky-300 border-sky-500/40" },
  { id: "locked", label: "Locked", color: "bg-purple-500/20 text-purple-300 border-purple-500/40" },
  { id: "designing", label: "Designing", color: "bg-indigo-500/20 text-indigo-300 border-indigo-500/40" },
  { id: "proof_sent", label: "Proof Sent", color: "bg-cyan-500/20 text-cyan-300 border-cyan-500/40" },
  { id: "printing", label: "In Printing", color: "bg-orange-500/20 text-orange-300 border-orange-500/40" },
  { id: "delivered", label: "Delivered", color: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40" },
] as const;

const ALBUM_TYPES = [
  "Karizma Album (Glossy)",
  "Karizma Album (Matte / Velvet)",
  "Premium Acrylic Cover Album",
  "Flush Mount Layflat Album",
  "Mini Pocket + Main Album Combo",
];

function stripExt(name: string) {
  return name.replace(/\.[^/.]+$/, "");
}

function formatIst(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function stageBadgeClass(status: string) {
  const found = WORKFLOW_STAGES.find((s) => s.id === status);
  return found ? found.color : "bg-neutral-500/20 text-neutral-300 border-neutral-500/40";
}

function stageLabel(status: string) {
  const found = WORKFLOW_STAGES.find((s) => s.id === status);
  return found ? found.label : status;
}

function cleanWaPhone(phone: string) {
  const digits = (phone || "").replace(/\D/g, "");
  return digits.length === 10 ? `91${digits}` : digits;
}

export function AlbumSelectionsPro({
  initialSelections,
  initialEvents = [],
}: {
  initialSelections: SelectionSummary[];
  initialEvents?: SendableEvent[];
}) {
  const [selections, setSelections] = useState<SelectionSummary[]>(initialSelections);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Active workspace state
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const [activePhotos, setActivePhotos] = useState<PhotoRecord[]>([]);
  const [activeMeta, setActiveMeta] = useState<SelectionMeta>({
    locked: false,
    packageLimit: 200,
    includedSheets: 40,
    extraPhotoRate: 50,
    albumType: ALBUM_TYPES[0],
    designerNotes: "",
    tags: {},
    photoNotes: {},
  });

  // Photo grid filters inside workspace
  const [photoSearch, setPhotoSearch] = useState("");
  const [tagFilter, setTagFilter] = useState<"all" | "cover" | "highlight" | "retouch" | "noted">("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Lightbox
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  // Add photos drawer
  const [showAddModal, setShowAddModal] = useState(false);
  const [eventPhotos, setEventPhotos] = useState<PhotoRecord[]>([]);
  const [loadingEventPhotos, setLoadingEventPhotos] = useState(false);
  const [addSearch, setAddSearch] = useState("");

  const activeSelection = useMemo(
    () => selections.find((s) => s.id === activeId) || null,
    [selections, activeId]
  );

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  }

  // Open a selection workspace
  async function openWorkspace(sel: SelectionSummary) {
    setActiveId(sel.id);
    setLoadingDetail(true);
    setErrorMsg("");
    setPhotoSearch("");
    setTagFilter("all");
    setCategoryFilter("all");
    setLightboxIdx(null);
    setShowAddModal(false);
    setEventPhotos([]);

    try {
      const res = await fetch(`/api/admin/album-selections/${sel.id}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load selection");

      setActivePhotos(data.photos || []);
      setActiveMeta({
        locked: false,
        packageLimit: 200,
        includedSheets: 40,
        extraPhotoRate: 50,
        albumType: ALBUM_TYPES[0],
        designerNotes: "",
        tags: {},
        photoNotes: {},
        ...(data.meta || {}),
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not load photos");
    } finally {
      setLoadingDetail(false);
    }
  }

  async function persistChanges(opts: {
    status?: string;
    photoIds?: string[];
    meta?: SelectionMeta;
    toastText?: string;
  }) {
    if (!activeSelection) return;
    setSaving(true);
    setErrorMsg("");
    try {
      const nextMeta = opts.meta || activeMeta;
      const res = await fetch(`/api/admin/album-selections/${activeSelection.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: opts.status,
          photoIds: opts.photoIds,
          meta: nextMeta,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");

      setSelections((prev) =>
        prev.map((s) => {
          if (s.id !== activeSelection.id) return s;
          const nextPhotoIds = opts.photoIds ?? s.photo_ids;
          return {
            ...s,
            status: opts.status ?? s.status,
            photo_ids: nextPhotoIds,
            photo_count: nextPhotoIds.length,
            meta: nextMeta,
          };
        })
      );
      if (opts.meta) setActiveMeta(opts.meta);
      if (opts.toastText) showToast(opts.toastText);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not save changes");
    } finally {
      setSaving(false);
    }
  }

  async function deleteSelection(sel: SelectionSummary) {
    if (
      !window.confirm(
        `Delete album selection for "${sel.client_name}" (${sel.photo_count} photos)?`
      )
    ) {
      return;
    }
    try {
      const res = await fetch(`/api/admin/album-selections/${sel.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      setSelections((prev) => prev.filter((x) => x.id !== sel.id));
      if (activeId === sel.id) setActiveId(null);
      showToast("Selection deleted");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Delete failed");
    }
  }

  // Toggle tag (cover / highlight / retouch) on a photo
  function toggleTag(photoId: string, tag: "cover" | "highlight" | "retouch") {
    const currentTags = { ...(activeMeta.tags || {}) };
    const list = currentTags[photoId] || [];
    const exists = list.includes(tag);
    const updated = exists ? list.filter((t) => t !== tag) : [...list, tag];
    if (updated.length === 0) {
      delete currentTags[photoId];
    } else {
      currentTags[photoId] = updated;
    }
    const nextMeta: SelectionMeta = { ...activeMeta, tags: currentTags };
    setActiveMeta(nextMeta);
    void persistChanges({ meta: nextMeta });
  }

  function updatePhotoNote(photoId: string, note: string) {
    const currentNotes = { ...(activeMeta.photoNotes || {}) };
    if (note.trim()) {
      currentNotes[photoId] = note;
    } else {
      delete currentNotes[photoId];
    }
    setActiveMeta((prev) => ({ ...prev, photoNotes: currentNotes }));
  }

  async function removePhotoFromSelection(photoId: string) {
    if (!activeSelection) return;
    if (activeMeta.locked) {
      setErrorMsg("Selection is locked. Unlock first to add or remove photos.");
      return;
    }
    const nextPhotos = activePhotos.filter((p) => p.id !== photoId);
    const nextIds = nextPhotos.map((p) => p.id);
    setActivePhotos(nextPhotos);
    if (lightboxIdx !== null) setLightboxIdx(null);
    await persistChanges({
      photoIds: nextIds,
      toastText: "Photo removed from selection",
    });
  }

  async function openAddPhotosModal() {
    if (!activeSelection) return;
    if (activeMeta.locked) {
      setErrorMsg("Selection is locked. Unlock first to add photos.");
      return;
    }
    setShowAddModal(true);
    if (eventPhotos.length > 0) return;
    setLoadingEventPhotos(true);
    try {
      const res = await fetch(
        `/api/admin/album-selections/${activeSelection.id}?includeEventPhotos=1`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not load event photos");
      setEventPhotos(data.eventPhotos || []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load event photos");
    } finally {
      setLoadingEventPhotos(false);
    }
  }

  async function addPhotoToSelection(photo: PhotoRecord) {
    if (!activeSelection) return;
    if (activePhotos.some((p) => p.id === photo.id)) return;
    const nextPhotos = [...activePhotos, photo];
    setActivePhotos(nextPhotos);
    await persistChanges({
      photoIds: nextPhotos.map((p) => p.id),
      toastText: `Added ${photo.file_name}`,
    });
  }

  // Categories inside current selection
  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of activePhotos) {
      set.add((p.category || "Gallery").trim());
    }
    return Array.from(set).sort();
  }, [activePhotos]);

  const tagCounts = useMemo(() => {
    let cover = 0;
    let highlight = 0;
    let retouch = 0;
    let noted = 0;
    const tagsMap = activeMeta.tags || {};
    const notesMap = activeMeta.photoNotes || {};
    for (const p of activePhotos) {
      const t = tagsMap[p.id] || [];
      if (t.includes("cover")) cover++;
      if (t.includes("highlight")) highlight++;
      if (t.includes("retouch")) retouch++;
      if ((notesMap[p.id] || "").trim()) noted++;
    }
    return { cover, highlight, retouch, noted };
  }, [activePhotos, activeMeta]);

  const filteredPhotos = useMemo(() => {
    const q = photoSearch.trim().toLowerCase();
    const tagsMap = activeMeta.tags || {};
    const notesMap = activeMeta.photoNotes || {};
    return activePhotos.filter((p) => {
      if (categoryFilter !== "all" && (p.category || "Gallery") !== categoryFilter) {
        return false;
      }
      const pTags = tagsMap[p.id] || [];
      if (tagFilter === "cover" && !pTags.includes("cover")) return false;
      if (tagFilter === "highlight" && !pTags.includes("highlight")) return false;
      if (tagFilter === "retouch" && !pTags.includes("retouch")) return false;
      if (tagFilter === "noted" && !(notesMap[p.id] || "").trim()) return false;
      if (q) {
        const hay = `${p.file_name} ${p.public_photo_code} ${p.category || ""} ${notesMap[p.id] || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activePhotos, activeMeta, photoSearch, tagFilter, categoryFilter]);

  // Keyboard shortcuts in Lightbox
  useEffect(() => {
    if (lightboxIdx === null) return;
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
        return;
      }
      if (e.key === "Escape") setLightboxIdx(null);
      if (e.key === "ArrowRight") {
        setLightboxIdx((i) => (i === null ? null : Math.min(filteredPhotos.length - 1, i + 1)));
      }
      if (e.key === "ArrowLeft") {
        setLightboxIdx((i) => (i === null ? null : Math.max(0, i - 1)));
      }
      const current = lightboxIdx !== null ? filteredPhotos[lightboxIdx] : null;
      if (!current) return;
      if (e.key.toLowerCase() === "c") toggleTag(current.id, "cover");
      if (e.key.toLowerCase() === "h") toggleTag(current.id, "highlight");
      if (e.key.toLowerCase() === "r") toggleTag(current.id, "retouch");
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lightboxIdx, filteredPhotos, activeMeta]);

  // Export helpers
  async function copyText(key: string, text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      showToast(label);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setErrorMsg("Clipboard copy blocked by browser.");
    }
  }

  function handleCopyLightroom() {
    const names = activePhotos.map((p) => stripExt(p.file_name));
    void copyText(
      "lr",
      names.join(", "),
      `Copied ${names.length} filenames for Adobe Lightroom Filter!`
    );
  }

  function handleCopyWindowsSearch() {
    const names = activePhotos.map((p) => `"${stripExt(p.file_name)}"`);
    void copyText(
      "win",
      names.join(" OR "),
      `Copied ${names.length} filenames for Windows Explorer Search!`
    );
  }

  function handleDownloadBatScript() {
    if (!activeSelection) return;
    const safeTitle = (activeSelection.event?.event_name || activeSelection.client_name)
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .slice(0, 40);
    const tagsMap = activeMeta.tags || {};

    const lines: string[] = [
      "@echo off",
      "chcp 65001 >nul",
      `title Suraj Studio Auto-Copy - ${safeTitle}`,
      "echo ========================================================",
      `echo  SURAJ STUDIO MOHANDRA - ALBUM AUTO-COPY SCRIPT`,
      `echo  Client: ${activeSelection.client_name} (${activePhotos.length} Photos)`,
      "echo ========================================================",
      "echo.",
      "echo Is .bat file ko apne RAW/JPG Wedding folder ke andar rakhein.",
      "echo Saari selected photos apne-aap Album_Selected folder mein copy ho jayengi.",
      "echo.",
      "pause",
      `set "DEST=%~dp0Album_Selected_${safeTitle}"`,
      `if not exist "%DEST%" mkdir "%DEST%"`,
      `if not exist "%DEST%\\01_COVER" mkdir "%DEST%\\01_COVER"`,
      `if not exist "%DEST%\\02_RETOUCH" mkdir "%DEST%\\02_RETOUCH"`,
      "set /a COPIED=0",
      "",
    ];

    for (const p of activePhotos) {
      const base = stripExt(p.file_name).replace(/["%^&|<>]/g, "");
      const pTags = tagsMap[p.id] || [];
      lines.push(
        `for /r "%~dp0" %%F in ("${base}.*") do (`,
        `  if /i not "%%~dpF"=="%DEST%\\" (`,
        `    copy /y "%%F" "%DEST%\\" >nul && set /a COPIED+=1`
      );
      if (pTags.includes("cover")) {
        lines.push(`    copy /y "%%F" "%DEST%\\01_COVER\\" >nul`);
      }
      if (pTags.includes("retouch")) {
        lines.push(`    copy /y "%%F" "%DEST%\\02_RETOUCH\\" >nul`);
      }
      lines.push(`  )`, `)`);
    }

    lines.push(
      "",
      "echo.",
      "echo ========================================================",
      'echo  DONE! Total matched files copied: %COPIED%',
      'echo  Folder: %DEST%',
      "echo ========================================================",
      'explorer "%DEST%"',
      "pause"
    );

    const blob = new Blob([lines.join("\r\n")], { type: "application/bat;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `AutoCopy_${safeTitle}_${activePhotos.length}Photos.bat`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Auto-Copy .bat script downloaded! Wedding folder mein run karein.");
  }

  function handleDownloadCsv() {
    if (!activeSelection) return;
    const tagsMap = activeMeta.tags || {};
    const notesMap = activeMeta.photoNotes || {};
    const rows = [
      ["Sr No", "Photo Code", "File Name", "Base Name", "Category", "Tags", "Retouch / Designer Note", "Drive File ID"],
      ...activePhotos.map((p, idx) => [
        String(idx + 1),
        p.public_photo_code,
        p.file_name,
        stripExt(p.file_name),
        p.category || "Gallery",
        (tagsMap[p.id] || []).join(" | "),
        notesMap[p.id] || "",
        p.drive_file_id,
      ]),
    ];

    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Album_Selection_${activeSelection.client_name.replace(/\s+/g, "_")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("CSV sheet downloaded!");
  }

  function handlePrintJobSheet() {
    if (!activeSelection) return;
    const limit = activeMeta.packageLimit || 200;
    const extra = Math.max(0, activePhotos.length - limit);
    const extraCharge = extra * (activeMeta.extraPhotoRate || 50);
    const tagsMap = activeMeta.tags || {};
    const notesMap = activeMeta.photoNotes || {};

    const w = window.open("", "_blank", "width=900,height=700");
    if (!w) return;
    const rowsHtml = activePhotos
      .map(
        (p, i) => `
        <tr>
          <td>${i + 1}</td>
          <td><strong>${p.file_name}</strong></td>
          <td>${p.category || "Gallery"}</td>
          <td>${(tagsMap[p.id] || []).join(", ").toUpperCase() || "—"}</td>
          <td>${notesMap[p.id] || "—"}</td>
        </tr>`
      )
      .join("");

    w.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>Album Job Sheet - ${activeSelection.client_name}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; color: #111; }
            h1 { margin: 0 0 4px; font-size: 20px; }
            .meta { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 16px 0; padding: 12px; background: #f5f5f5; border-radius: 6px; font-size: 13px; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 12px; }
            th, td { border: 1px solid #ccc; padding: 6px 8px; text-align: left; }
            th { background: #111; color: #fff; }
          </style>
        </head>
        <body>
          <h1>SURAJ STUDIO MOHANDRA — ALBUM DESIGN JOB SHEET</h1>
          <div>Event: <strong>${activeSelection.event?.event_name || "—"}</strong> | Client: <strong>${activeSelection.client_name}</strong> (${activeSelection.phone})</div>
          <div class="meta">
            <div><strong>Album Type:</strong> ${activeMeta.albumType || "Standard"}</div>
            <div><strong>Selected Photos:</strong> ${activePhotos.length} / ${limit}</div>
            <div><strong>Sheets:</strong> ${activeMeta.includedSheets || 40} Sheets</div>
            <div><strong>Cover Photos:</strong> ${tagCounts.cover}</div>
            <div><strong>Retouch Needed:</strong> ${tagCounts.retouch}</div>
            <div><strong>Extra Photos / Charge:</strong> ${extra} (₹${extraCharge.toLocaleString("en-IN")})</div>
          </div>
          ${activeMeta.designerNotes ? `<p><strong>Designer Notes:</strong> ${activeMeta.designerNotes}</p>` : ""}
          <table>
            <thead><tr><th>#</th><th>File Name</th><th>Category</th><th>Tags</th><th>Note</th></tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
          <script>window.print();</script>
        </body>
      </html>
    `);
    w.document.close();
  }

  function waUrl(type: "confirm" | "extra" | "proof" | "ready") {
    if (!activeSelection) return "#";
    const phone = cleanWaPhone(activeSelection.phone || activeSelection.event?.whatsapp || "");
    const eventName = activeSelection.event?.event_name || "Wedding Album";
    const limit = activeMeta.packageLimit || 200;
    const extra = Math.max(0, activePhotos.length - limit);
    const rate = activeMeta.extraPhotoRate || 50;
    const extraAmt = extra * rate;

    const messages = {
      confirm: `Namaste ${activeSelection.client_name} ji! Suraj Studio Mohandra se. Aapki *${eventName}* ke liye *${activePhotos.length} photos* ki album selection mil gayi hai aur lock kar di gayi hai. Hum ab album designing start kar rahe hain!`,
      extra: `Namaste ${activeSelection.client_name} ji! Aapne *${eventName}* mein total *${activePhotos.length} photos* select ki hain (Package limit: ${limit} photos). Ismein *${extra} extra photos* hain (approx. ₹${extraAmt.toLocaleString("en-IN")}). Kripya confirm karein ki sabhi photos album mein rakhni hain ya kuch kam karni hain?`,
      proof: `Namaste ${activeSelection.client_name} ji! Aapke *${eventName}* album ka design proof ready ho gaya hai. Kripya studio aakar ya PDF check karke printing ke liye final approval de dein.`,
      ready: `Namaste ${activeSelection.client_name} ji! Badhai ho — aapka *${eventName}* album print hokar *Suraj Studio Mohandra* par ready hai. Aap jab chahein collect kar sakte hain!`,
    };
    return `https://wa.me/${phone}?text=${encodeURIComponent(messages[type])}`;
  }

  // Filtered overview list
  const filteredSelections = useMemo(() => {
    const q = search.trim().toLowerCase();
    return selections.filter((s) => {
      if (statusFilter !== "all" && s.status !== statusFilter) return false;
      if (q) {
        const hay = [
          s.client_name,
          s.phone,
          s.event?.event_name,
          s.event?.event_code,
          s.status,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [selections, search, statusFilter]);

  const stats = useMemo(() => {
    const pending = selections.filter((s) => s.status === "submitted" || s.status === "reviewing").length;
    const designing = selections.filter((s) =>
      ["locked", "designing", "proof_sent"].includes(s.status)
    ).length;
    const completed = selections.filter((s) =>
      ["printing", "delivered", "completed", "done"].includes(s.status)
    ).length;
    const totalPhotos = selections.reduce((sum, s) => sum + (s.photo_count || 0), 0);
    return { pending, designing, completed, totalPhotos };
  }, [selections]);

  // ============================================================================
  // VIEW 1: SELECTION PRO WORKSPACE (CAMTOM+ VIEW)
  // ============================================================================
  if (activeSelection) {
    const limit = activeMeta.packageLimit || 200;
    const extraPhotos = Math.max(0, activePhotos.length - limit);
    const extraCharge = extraPhotos * (activeMeta.extraPhotoRate || 50);
    const pct = Math.min(100, Math.round((activePhotos.length / Math.max(1, limit)) * 100));
    const currentLightbox = lightboxIdx !== null ? filteredPhotos[lightboxIdx] : null;
    const selectedIdSet = new Set(activePhotos.map((p) => p.id));

    return (
      <div className="space-y-5">
        {/* Top Bar */}
        <div className="glass gold p-4 rounded-xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveId(null)}
              className="flex items-center gap-1.5 rounded-lg border border-white/15 hover:border-amber-400/50 px-3 py-1.5 text-xs text-neutral-200"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> All Selections
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-white">
                  {activeSelection.event?.event_name || "Studio Event"}
                </h2>
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-full border ${stageBadgeClass(
                    activeSelection.status
                  )}`}
                >
                  {stageLabel(activeSelection.status)}
                </span>
                {activeMeta.locked && (
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Locked
                  </span>
                )}
              </div>
              <div className="text-xs muted mt-0.5">
                Client: <strong className="text-neutral-200">{activeSelection.client_name}</strong> •{" "}
                {activeSelection.phone} • Submitted {formatIst(activeSelection.created_at)}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                const nextLocked = !activeMeta.locked;
                void persistChanges({
                  status: nextLocked && activeSelection.status === "submitted" ? "locked" : undefined,
                  meta: { ...activeMeta, locked: nextLocked },
                  toastText: nextLocked ? "Selection Locked!" : "Selection Unlocked!",
                });
              }}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium border transition ${
                activeMeta.locked
                  ? "bg-purple-600/30 border-purple-400/50 text-purple-200"
                  : "border-white/15 hover:border-amber-400/50 text-neutral-200"
              }`}
            >
              {activeMeta.locked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              {activeMeta.locked ? "Unlock" : "Lock Final"}
            </button>

            <button
              type="button"
              onClick={openAddPhotosModal}
              disabled={activeMeta.locked}
              className="flex items-center gap-1.5 rounded-lg border border-amber-400/40 text-amber-200 hover:bg-amber-500/10 px-3 py-1.5 text-xs disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" /> Add Photos
            </button>

            {activeSelection.event?.slug && (
              <Link
                href={`/gallery/${activeSelection.event.slug}`}
                target="_blank"
                className="flex items-center gap-1.5 rounded-lg border border-white/15 hover:border-amber-400/50 px-3 py-1.5 text-xs text-neutral-300"
              >
                Gallery <ExternalLink className="w-3 h-3" />
              </Link>
            )}
          </div>
        </div>

        {/* Toast & Error */}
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

        {/* Workflow Pipeline + Quota + Export Panel */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          {/* Column 1: Workflow & Quota */}
          <div className="glass gold p-4 rounded-xl space-y-4">
            <div>
              <div className="text-xs uppercase tracking-wider muted mb-2">
                Album Workflow Stage
              </div>
              <div className="flex flex-wrap gap-1.5">
                {WORKFLOW_STAGES.map((st) => {
                  const active = activeSelection.status === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        void persistChanges({
                          status: st.id,
                          toastText: `Stage updated to ${st.label}`,
                        })
                      }
                      className={`px-2.5 py-1 rounded-lg text-xs border transition ${
                        active
                          ? st.color + " font-semibold"
                          : "border-white/10 text-neutral-400 hover:border-white/30"
                      }`}
                    >
                      {st.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 border-t border-white/10 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="muted">Selection Quota Progress</span>
                <span className={extraPhotos > 0 ? "text-amber-300 font-semibold" : "text-emerald-400 font-semibold"}>
                  {activePhotos.length} / {limit} Photos
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    extraPhotos > 0 ? "bg-amber-400" : "bg-emerald-400"
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              {extraPhotos > 0 ? (
                <div className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg p-2">
                  <strong>+{extraPhotos} Extra Photos</strong> selected — Approx Extra Charge:{" "}
                  <strong>₹{extraCharge.toLocaleString("en-IN")}</strong>
                </div>
              ) : (
                <div className="text-xs text-emerald-400">
                  Within package limit ({limit - activePhotos.length} slots remaining).
                </div>
              )}
            </div>
          </div>

          {/* Column 2: Album Settings & Designer Notes */}
          <div className="glass gold p-4 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs uppercase tracking-wider muted">
                Album Specs & Designer Notes
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  void persistChanges({
                    meta: activeMeta,
                    toastText: "Album specs & notes saved to Supabase!",
                  })
                }
                className="flex items-center gap-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold px-2.5 py-1 text-xs"
              >
                <Save className="w-3 h-3" /> {saving ? "Saving..." : "Save"}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] muted block mb-1">Max Photos</label>
                <input
                  type="number"
                  min={1}
                  value={activeMeta.packageLimit ?? 200}
                  onChange={(e) =>
                    setActiveMeta((m) => ({ ...m, packageLimit: Number(e.target.value) || 0 }))
                  }
                  className="w-full bg-black/50 border border-white/15 rounded-lg px-2 py-1 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">Sheets</label>
                <input
                  type="number"
                  min={1}
                  value={activeMeta.includedSheets ?? 40}
                  onChange={(e) =>
                    setActiveMeta((m) => ({ ...m, includedSheets: Number(e.target.value) || 0 }))
                  }
                  className="w-full bg-black/50 border border-white/15 rounded-lg px-2 py-1 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">₹ / Extra Photo</label>
                <input
                  type="number"
                  min={0}
                  value={activeMeta.extraPhotoRate ?? 50}
                  onChange={(e) =>
                    setActiveMeta((m) => ({ ...m, extraPhotoRate: Number(e.target.value) || 0 }))
                  }
                  className="w-full bg-black/50 border border-white/15 rounded-lg px-2 py-1 text-xs text-white"
                />
              </div>
            </div>

            <select
              value={activeMeta.albumType || ALBUM_TYPES[0]}
              onChange={(e) => setActiveMeta((m) => ({ ...m, albumType: e.target.value }))}
              className="w-full bg-black/50 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
            >
              {ALBUM_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <textarea
              rows={2}
              value={activeMeta.designerNotes || ""}
              onChange={(e) => setActiveMeta((m) => ({ ...m, designerNotes: e.target.value }))}
              placeholder="Album designer instructions (e.g. Acrylic photo cover, couple name in gold foil, soft skin retouch)..."
              className="w-full bg-black/50 border border-white/15 rounded-lg p-2 text-xs text-white placeholder:text-neutral-500"
            />
          </div>

          {/* Column 3: PC Auto-Copy & WhatsApp Toolkit */}
          <div className="glass gold p-4 rounded-xl space-y-3">
            <div className="text-xs uppercase tracking-wider muted">
              1-Click Shop PC & Lab Export
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleDownloadBatScript}
                className="col-span-2 flex items-center justify-center gap-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold py-2 px-3 text-xs transition"
              >
                <Terminal className="w-4 h-4" />
                Download PC Auto-Copy Script (.bat)
              </button>

              <button
                type="button"
                onClick={handleCopyLightroom}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-white/15 hover:border-amber-400/50 py-1.5 px-2 text-xs text-neutral-200"
              >
                {copiedKey === "lr" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                Lightroom Filter
              </button>

              <button
                type="button"
                onClick={handleCopyWindowsSearch}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-white/15 hover:border-amber-400/50 py-1.5 px-2 text-xs text-neutral-200"
              >
                {copiedKey === "win" ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <FolderOpen className="w-3.5 h-3.5" />}
                Windows Search
              </button>

              <button
                type="button"
                onClick={handleDownloadCsv}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-white/15 hover:border-amber-400/50 py-1.5 px-2 text-xs text-neutral-200"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> Export Excel/CSV
              </button>

              <button
                type="button"
                onClick={handlePrintJobSheet}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-white/15 hover:border-amber-400/50 py-1.5 px-2 text-xs text-neutral-200"
              >
                <Printer className="w-3.5 h-3.5" /> Print Lab Sheet
              </button>
            </div>

            <div className="pt-2 border-t border-white/10">
              <div className="text-[11px] muted mb-1.5">WhatsApp Quick Updates:</div>
              <div className="flex flex-wrap gap-1.5">
                <a
                  href={waUrl("confirm")}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 rounded bg-emerald-600/80 hover:bg-emerald-500 text-white px-2 py-1 text-[11px]"
                >
                  <MessageCircle className="w-3 h-3" /> Lock Confirm
                </a>
                {extraPhotos > 0 && (
                  <a
                    href={waUrl("extra")}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 rounded bg-amber-600/80 hover:bg-amber-500 text-white px-2 py-1 text-[11px]"
                  >
                    <MessageCircle className="w-3 h-3" /> Extra Alert
                  </a>
                )}
                <a
                  href={waUrl("proof")}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 rounded bg-sky-600/80 hover:bg-sky-500 text-white px-2 py-1 text-[11px]"
                >
                  <MessageCircle className="w-3 h-3" /> Proof Ready
                </a>
                <a
                  href={waUrl("ready")}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 rounded bg-purple-600/80 hover:bg-purple-500 text-white px-2 py-1 text-[11px]"
                >
                  <MessageCircle className="w-3 h-3" /> Album Ready
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Photo Filter Toolbar */}
        <div className="glass gold p-3 rounded-xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: `All (${activePhotos.length})` },
                { id: "cover", label: `Cover (${tagCounts.cover})` },
                { id: "highlight", label: `Highlight (${tagCounts.highlight})` },
                { id: "retouch", label: `Retouch (${tagCounts.retouch})` },
                { id: "noted", label: `With Notes (${tagCounts.noted})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTagFilter(tab.id)}
                className={`px-2.5 py-1 rounded-lg text-xs border transition ${
                  tagFilter === tab.id
                    ? "bg-amber-500/20 border-amber-400 text-amber-200 font-semibold"
                    : "border-white/10 text-neutral-400 hover:border-white/25"
                }`}
              >
                {tab.label}
              </button>
            ))}

            {categories.length > 1 && (
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="bg-black/50 border border-white/15 rounded-lg px-2.5 py-1 text-xs text-white ml-1"
              >
                <option value="all">All Folders / Categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="relative min-w-[200px] flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={photoSearch}
              onChange={(e) => setPhotoSearch(e.target.value)}
              placeholder="Search filename (DSC_...) or note..."
              className="w-full bg-black/50 border border-white/15 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white"
            />
          </div>
        </div>

        {/* Photos Grid */}
        {loadingDetail ? (
          <div className="glass gold p-12 rounded-xl text-center muted flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin" /> Loading selected photos...
          </div>
        ) : filteredPhotos.length === 0 ? (
          <div className="glass gold p-10 rounded-xl text-center muted">
            No photos match this filter.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
            {filteredPhotos.map((photo, idx) => {
              const pTags = activeMeta.tags?.[photo.id] || [];
              const note = activeMeta.photoNotes?.[photo.id] || "";
              const isCover = pTags.includes("cover");
              const isHighlight = pTags.includes("highlight");
              const isRetouch = pTags.includes("retouch");

              return (
                <div
                  key={photo.id}
                  className={`rounded-xl overflow-hidden border bg-black/50 flex flex-col ${
                    isCover
                      ? "border-amber-400/70"
                      : isRetouch
                        ? "border-pink-400/60"
                        : "border-white/10"
                  }`}
                >
                  {/* Thumbnail */}
                  <div
                    className="relative aspect-[4/3] bg-neutral-900 cursor-pointer group overflow-hidden"
                    onClick={() => setLightboxIdx(idx)}
                  >
                    <img
                      src={`/api/admin/photos/${photo.id}?thumb=1`}
                      alt={photo.file_name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                    <span className="absolute top-1.5 left-1.5 bg-black/75 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded">
                      #{idx + 1}
                    </span>

                    <div className="absolute top-1.5 right-1.5 flex gap-1">
                      {isCover && (
                        <span className="bg-amber-500 text-black text-[9px] font-bold px-1.5 py-0.5 rounded">
                          COVER
                        </span>
                      )}
                      {isRetouch && (
                        <span className="bg-pink-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                          RETOUCH
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="p-2.5 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <div
                        className="text-xs font-medium text-white truncate"
                        title={photo.file_name}
                      >
                        {photo.file_name}
                      </div>
                      <div className="text-[10px] muted truncate">
                        {photo.public_photo_code} • {photo.category || "Gallery"}
                      </div>
                      {note && (
                        <div className="text-[10px] text-amber-200 bg-amber-500/10 rounded px-1.5 py-0.5 mt-1 truncate">
                          Note: {note}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-1.5 border-t border-white/10">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          title="Mark as Cover Photo (Shortcut: C)"
                          onClick={() => toggleTag(photo.id, "cover")}
                          className={`p-1 rounded transition ${
                            isCover
                              ? "bg-amber-500 text-black"
                              : "text-neutral-400 hover:bg-white/10"
                          }`}
                        >
                          <Star className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Mark as Highlight (Shortcut: H)"
                          onClick={() => toggleTag(photo.id, "highlight")}
                          className={`p-1 rounded transition ${
                            isHighlight
                              ? "bg-sky-500 text-white"
                              : "text-neutral-400 hover:bg-white/10"
                          }`}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Needs Skin/Face Retouch (Shortcut: R)"
                          onClick={() => toggleTag(photo.id, "retouch")}
                          className={`p-1 rounded transition ${
                            isRetouch
                              ? "bg-pink-500 text-white"
                              : "text-neutral-400 hover:bg-white/10"
                          }`}
                        >
                          <Wand2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {!activeMeta.locked && (
                        <button
                          type="button"
                          title="Remove from album selection"
                          onClick={() => void removePhotoFromSelection(photo.id)}
                          className="p-1 rounded text-red-400 hover:bg-red-500/20"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Full-Screen Lightbox with Note & Tag Editor */}
        {currentLightbox && lightboxIdx !== null && (
          <div className="fixed inset-0 z-50 bg-black/95 flex flex-col">
            <div className="p-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm text-white">
                <span className="text-amber-300 font-semibold mr-2">
                  #{lightboxIdx + 1} / {filteredPhotos.length}
                </span>
                <strong>{currentLightbox.file_name}</strong>
                <span className="text-xs muted ml-2">
                  (Keys: ←/→ Next, C = Cover, H = Highlight, R = Retouch)
                </span>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={`/api/admin/photos/${currentLightbox.id}`}
                  download={currentLightbox.file_name}
                  className="flex items-center gap-1 rounded-lg border border-white/20 px-2.5 py-1 text-xs text-white hover:border-amber-400"
                >
                  <Download className="w-3.5 h-3.5" /> Download
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxIdx(null)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 relative flex items-center justify-center p-4 overflow-hidden">
              <button
                type="button"
                disabled={lightboxIdx === 0}
                onClick={() => setLightboxIdx((i) => (i !== null ? Math.max(0, i - 1) : null))}
                className="absolute left-3 p-2.5 rounded-full bg-black/70 border border-white/20 text-white disabled:opacity-30"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <img
                src={`/api/admin/photos/${currentLightbox.id}`}
                alt={currentLightbox.file_name}
                className="max-h-[72vh] max-w-[88vw] object-contain rounded-lg"
              />

              <button
                type="button"
                disabled={lightboxIdx >= filteredPhotos.length - 1}
                onClick={() =>
                  setLightboxIdx((i) =>
                    i !== null ? Math.min(filteredPhotos.length - 1, i + 1) : null
                  )
                }
                className="absolute right-3 p-2.5 rounded-full bg-black/70 border border-white/20 text-white disabled:opacity-30"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 border-t border-white/10 bg-black/80 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {(["cover", "highlight", "retouch"] as const).map((tag) => {
                  const active = (activeMeta.tags?.[currentLightbox.id] || []).includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(currentLightbox.id, tag)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border capitalize ${
                        active
                          ? "bg-amber-500 text-black border-amber-400"
                          : "border-white/20 text-neutral-300"
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 flex-1 max-w-xl">
                <input
                  type="text"
                  value={activeMeta.photoNotes?.[currentLightbox.id] || ""}
                  onChange={(e) => updatePhotoNote(currentLightbox.id, e.target.value)}
                  placeholder="Add retouch / cropping note for this photo..."
                  className="flex-1 bg-black/60 border border-white/20 rounded-lg px-3 py-1.5 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    void persistChanges({
                      meta: activeMeta,
                      toastText: "Photo note saved!",
                    })
                  }
                  className="rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold px-3 py-1.5 text-xs"
                >
                  Save Note
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Add Photos from Event Modal */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
            <div className="glass gold rounded-2xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden border border-amber-500/30">
              <div className="p-4 border-b border-white/10 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-white">
                    Add Photos from {activeSelection.event?.event_name}
                  </h3>
                  <p className="text-xs muted">
                    Click any unselected photo to include it in this client's album.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3 border-b border-white/10">
                <input
                  type="text"
                  value={addSearch}
                  onChange={(e) => setAddSearch(e.target.value)}
                  placeholder="Search filename (e.g. DSC_4821)..."
                  className="w-full bg-black/50 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="p-4 overflow-y-auto flex-1">
                {loadingEventPhotos ? (
                  <div className="text-center py-10 muted text-sm">Loading event photos...</div>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                    {eventPhotos
                      .filter((p) => !selectedIdSet.has(p.id))
                      .filter((p) =>
                        addSearch.trim()
                          ? `${p.file_name} ${p.public_photo_code}`
                              .toLowerCase()
                              .includes(addSearch.trim().toLowerCase())
                          : true
                      )
                      .slice(0, 100)
                      .map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => void addPhotoToSelection(p)}
                          className="rounded-lg overflow-hidden border border-white/10 hover:border-amber-400 text-left bg-black/40 group"
                        >
                          <div className="aspect-[4/3] bg-neutral-900 overflow-hidden">
                            <img
                              src={`/api/admin/photos/${p.id}?thumb=1`}
                              alt={p.file_name}
                              loading="lazy"
                              className="w-full h-full object-cover group-hover:scale-105 transition"
                            />
                          </div>
                          <div className="p-1.5 text-[10px] text-neutral-200 truncate">
                            + {p.file_name}
                          </div>
                        </button>
                      ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // VIEW 2: OVERVIEW DASHBOARD (ALL ALBUM SELECTIONS)
  // ============================================================================
  return (
    <div className="space-y-5">
      {/* Send Selection Link Panel */}
      <SendSelectionLinkPanel
        events={initialEvents}
        submittedEventIds={selections.map((s) => s.event_id)}
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="glass gold p-4 rounded-xl">
          <div className="text-xs uppercase tracking-wider muted">Total Submissions</div>
          <div className="text-2xl font-semibold mt-1">{selections.length}</div>
          <div className="text-[11px] muted mt-0.5">
            {stats.totalPhotos.toLocaleString("en-IN")} photos selected
          </div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-xs uppercase tracking-wider muted">Needs Review</div>
          <div className="text-2xl font-semibold mt-1 text-amber-300">{stats.pending}</div>
          <div className="text-[11px] muted mt-0.5">New client selections</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-xs uppercase tracking-wider muted">In Designing</div>
          <div className="text-2xl font-semibold mt-1 text-sky-400">{stats.designing}</div>
          <div className="text-[11px] muted mt-0.5">Locked / Designing / Proof</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-xs uppercase tracking-wider muted">Printing / Done</div>
          <div className="text-2xl font-semibold mt-1 text-emerald-400">{stats.completed}</div>
          <div className="text-[11px] muted mt-0.5">Lab & Delivered</div>
        </div>
      </div>

      {/* Filters */}
      <div className="glass gold p-4 rounded-xl flex flex-wrap items-center gap-3">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-black/50 border border-amber-500/30 rounded-lg px-3 py-2 text-sm text-white"
        >
          <option value="all">All Stages ({selections.length})</option>
          {WORKFLOW_STAGES.map((st) => (
            <option key={st.id} value={st.id}>
              {st.label}
            </option>
          ))}
        </select>

        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by client name, phone, or event..."
            className="w-full bg-black/50 border border-amber-500/30 rounded-lg pl-9 pr-3 py-2 text-sm text-white placeholder:text-neutral-500"
          />
        </div>
      </div>

      {toast && (
        <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs">
          {toast}
        </div>
      )}

      {/* Selections List */}
      {filteredSelections.length === 0 ? (
        <div className="glass gold p-12 rounded-xl text-center space-y-2">
          <ImageIcon className="w-8 h-8 mx-auto text-amber-400/60" />
          <p className="text-sm text-white font-medium">No album selections yet</p>
          <p className="text-xs muted max-w-md mx-auto">
            Jab bhi koi client apni Client Gallery se photos select karke "Submit Album Selection" karega,
            wo yahan Lightroom export aur PC Auto-Copy script ke saath dikhega.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredSelections.map((sel) => {
            const limit = sel.meta?.packageLimit || 200;
            const extra = Math.max(0, sel.photo_count - limit);
            const pct = Math.min(100, Math.round((sel.photo_count / Math.max(1, limit)) * 100));
            const coverCount = Object.values(sel.meta?.tags || {}).filter((t) =>
              t.includes("cover")
            ).length;
            const retouchCount = Object.values(sel.meta?.tags || {}).filter((t) =>
              t.includes("retouch")
            ).length;

            return (
              <div
                key={sel.id}
                className="glass gold p-4 rounded-xl border border-white/10 hover:border-amber-400/40 transition flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-semibold text-white">
                          {sel.event?.event_name || "Studio Event"}
                        </h3>
                        {sel.meta?.locked && (
                          <Lock className="w-3.5 h-3.5 text-purple-300" />
                        )}
                      </div>
                      <div className="text-xs muted mt-0.5">
                        <strong className="text-neutral-200">{sel.client_name}</strong> •{" "}
                        {sel.phone}
                      </div>
                    </div>

                    <span
                      className={`text-[11px] px-2.5 py-0.5 rounded-full border whitespace-nowrap ${stageBadgeClass(
                        sel.status
                      )}`}
                    >
                      {stageLabel(sel.status)}
                    </span>
                  </div>

                  {/* Progress */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-amber-300 font-medium">
                        {sel.photo_count} Selected{" "}
                        <span className="muted font-normal">/ {limit} Limit</span>
                      </span>
                      {extra > 0 && (
                        <span className="text-[11px] text-amber-300">
                          +{extra} Extra
                        </span>
                      )}
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className={`h-full ${extra > 0 ? "bg-amber-400" : "bg-emerald-400"}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] muted">
                    <span>Submitted: {formatIst(sel.created_at)}</span>
                    {coverCount > 0 && (
                      <span className="text-amber-300">• {coverCount} Cover</span>
                    )}
                    {retouchCount > 0 && (
                      <span className="text-pink-300">• {retouchCount} Retouch</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => void openWorkspace(sel)}
                    className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold py-2 px-3 text-xs transition"
                  >
                    Open Selection Workspace ({sel.photo_count} Photos)
                  </button>

                  <button
                    type="button"
                    title="Delete selection"
                    onClick={() => void deleteSelection(sel)}
                    className="p-2 rounded-lg border border-white/10 hover:bg-red-500/20 text-red-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
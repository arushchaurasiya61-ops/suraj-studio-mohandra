"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Camera,
  Check,
  Download,
  ExternalLink,
  MessageCircle,
  Pause,
  Play,
  QrCode,
  RefreshCw,
  Shield,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import {
  DEFAULT_AI_CONFIG,
  generateVenueStandeePng,
  type AiEventConfig,
  type AiGuestLead,
  type AiPrivacyMode,
} from "@/lib/ai-face-types";
import { extractAllFacesFromUrl, loadBrowserFaceAi } from "@/lib/ai-face-browser";

export interface LiveEventSummary {
  id: string;
  slug: string;
  eventCode: string;
  eventName: string;
  clientName: string;
  eventDate: string;
  photoCount: number;
  indexedPhotoCount: number;
  leadsCount: number;
  aiEnabled: boolean;
  privacyMode: AiPrivacyMode;
}

interface EventPhotoItem {
  id: string;
  fileName: string;
  isDirect: boolean;
  watermarkEnabled: boolean;
  createdAt: string;
}

async function optimizeLivePhoto(file: File): Promise<File> {
  if (file.size <= 3.6 * 1024 * 1024 && file.type === "image/jpeg") {
    return file;
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    const u = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(u);
      const maxDim = 2400;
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
        (blob) => {
          if (!blob) return reject(new Error("Compression failed"));
          const base = (file.name || "photo").replace(/\.[^.]+$/, "");
          resolve(new File([blob], `${base}.jpg`, { type: "image/jpeg" }));
        },
        "image/jpeg",
        0.9
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(u);
      reject(new Error(`Could not read ${file.name}`));
    };
    img.src = u;
  });
}

export function LiveUploadAiAdmin({
  events,
  studioName,
  studioPhone,
  logoDataUrl,
}: {
  events: LiveEventSummary[];
  studioName: string;
  studioPhone: string;
  logoDataUrl: string;
}) {
  const [tab, setTab] = useState<"upload" | "ai" | "leads" | "standee">("upload");
  const [selectedEventId, setSelectedEventId] = useState<string>(events[0]?.id || "");
  const [origin, setOrigin] = useState("https://suraj-studio-mohandra.vercel.app");

  // Loaded Event Data
  const [photos, setPhotos] = useState<EventPhotoItem[]>([]);
  const [loadingEvent, setLoadingEvent] = useState(false);
  const [aiConfig, setAiConfig] = useState<AiEventConfig>(DEFAULT_AI_CONFIG);
  const [indexedIds, setIndexedIds] = useState<Set<string>>(new Set());
  const [totalFaces, setTotalFaces] = useState(0);
  const [leads, setLeads] = useState<AiGuestLead[]>([]);

  // Direct Upload state
  const [watermarkOnUpload, setWatermarkOnUpload] = useState(false);
  const [autoIndexOnUpload, setAutoIndexOnUpload] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ done: 0, total: 0, label: "" });

  // Batch AI Face Indexer state
  const [indexing, setIndexing] = useState(false);
  const stopIndexRef = useRef(false);
  const [indexProgress, setIndexProgress] = useState({ done: 0, total: 0, facesFound: 0, status: "" });

  // Standee state
  const [standeePng, setStandeePng] = useState("");
  const [generatingStandee, setGeneratingStandee] = useState(false);

  const [toast, setToast] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.origin) {
      setOrigin(window.location.origin);
    }
  }, []);

  const selectedEvent = events.find((e) => e.id === selectedEventId) || events[0] || null;

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  }

  async function refreshEventDetails(eventId: string) {
    if (!eventId) return;
    setLoadingEvent(true);
    setErrorMsg("");
    try {
      const [photosRes, aiRes] = await Promise.all([
        fetch(`/api/admin/live-upload?eventId=${encodeURIComponent(eventId)}`, {
          cache: "no-store",
        }),
        fetch(`/api/admin/ai-faces?eventId=${encodeURIComponent(eventId)}`, {
          cache: "no-store",
        }),
      ]);
      const pData = await photosRes.json();
      const aData = await aiRes.json();

      if (photosRes.ok && Array.isArray(pData.photos)) {
        setPhotos(pData.photos);
      }
      if (aiRes.ok) {
        setAiConfig(aData.config || DEFAULT_AI_CONFIG);
        setIndexedIds(new Set(Array.isArray(aData.indexedPhotoIds) ? aData.indexedPhotoIds : []));
        setTotalFaces(Number(aData.totalFaces || 0));
        setLeads(Array.isArray(aData.leads) ? aData.leads : []);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not load event data.");
    } finally {
      setLoadingEvent(false);
    }
  }

  useEffect(() => {
    if (selectedEventId) {
      void refreshEventDetails(selectedEventId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedEventId]);

  // Generate Venue Standee preview whenever Standee tab or selectedEvent changes
  useEffect(() => {
    if (tab !== "standee" || !selectedEvent) return;
    let cancelled = false;
    setGeneratingStandee(true);
    generateVenueStandeePng({
      galleryUrl: `${origin}/gallery/${selectedEvent.slug}?selfie=1`,
      eventName: selectedEvent.eventName,
      eventCode: selectedEvent.eventCode,
      studioName,
      studioPhone,
      logoDataUrl: logoDataUrl || undefined,
    })
      .then((png) => {
        if (!cancelled) setStandeePng(png);
      })
      .catch(() => {
        if (!cancelled) setStandeePng("");
      })
      .finally(() => {
        if (!cancelled) setGeneratingStandee(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tab, selectedEvent, origin, studioName, studioPhone, logoDataUrl]);

  // ============================================================================
  // DIRECT MULTI-PHOTO UPLOAD (WITH OPTIONAL LIVE AI FACE INDEXING)
  // ============================================================================
  async function handleDirectFilesUpload(fileList: FileList | null) {
    if (!fileList || fileList.length === 0 || !selectedEvent) return;
    const files = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
    if (files.length === 0) return;

    setUploading(true);
    setErrorMsg("");
    setUploadProgress({ done: 0, total: files.length, label: "Preparing upload..." });

    if (autoIndexOnUpload) {
      try {
        await loadBrowserFaceAi((msg) =>
          setUploadProgress({ done: 0, total: files.length, label: msg })
        );
      } catch {
        // Continue upload even if AI models fail to load
      }
    }

    const newlyUploaded: EventPhotoItem[] = [];
    const faceBatch: Record<string, number[][]> = {};
    let uploadedCount = 0;

    try {
      for (let i = 0; i < files.length; i++) {
        const rawFile = files[i];
        setUploadProgress({
          done: i,
          total: files.length,
          label: `Optimizing & uploading ${i + 1}/${files.length}: ${rawFile.name}`,
        });

        const readyFile = await optimizeLivePhoto(rawFile);
        const form = new FormData();
        form.append("eventId", selectedEvent.id);
        form.append("file", readyFile);
        form.append("watermark", watermarkOnUpload ? "1" : "0");

        const res = await fetch("/api/admin/live-upload", {
          method: "POST",
          body: form,
        });
        const data = await res.json();
        if (!res.ok || !data.photo) {
          throw new Error(data.error || `Failed on ${rawFile.name}`);
        }

        const photoItem: EventPhotoItem = data.photo;
        newlyUploaded.unshift(photoItem);
        uploadedCount++;

        // Auto-index faces right on the spot!
        if (autoIndexOnUpload) {
          try {
            setUploadProgress({
              done: i + 1,
              total: files.length,
              label: `Scanning faces in ${rawFile.name}...`,
            });
            const blobUrl = URL.createObjectURL(readyFile);
            try {
              const descriptors = await extractAllFacesFromUrl(blobUrl);
              faceBatch[photoItem.id] = descriptors;
            } finally {
              URL.revokeObjectURL(blobUrl);
            }
          } catch {
            // Non-fatal
          }
        }

        // Flush face index every 10 photos
        if (Object.keys(faceBatch).length >= 10) {
          await fetch("/api/admin/ai-faces", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "append_index",
              eventId: selectedEvent.id,
              entries: faceBatch,
            }),
          });
          for (const k of Object.keys(faceBatch)) delete faceBatch[k];
        }
      }

      if (Object.keys(faceBatch).length > 0) {
        await fetch("/api/admin/ai-faces", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "append_index",
            eventId: selectedEvent.id,
            entries: faceBatch,
          }),
        });
      }

      setPhotos((prev) => [...newlyUploaded, ...prev]);
      notify(
        `${uploadedCount} photo(s) uploaded LIVE to "${selectedEvent.eventName}"!`
      );
      await refreshEventDetails(selectedEvent.id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      setUploadProgress({ done: 0, total: 0, label: "" });
    }
  }

  async function handleDeleteDirectPhoto(photo: EventPhotoItem) {
    if (!selectedEvent) return;
    if (!window.confirm(`Remove "${photo.fileName}" from gallery?`)) return;
    try {
      const res = await fetch(
        `/api/admin/live-upload?photoId=${encodeURIComponent(photo.id)}&eventId=${encodeURIComponent(selectedEvent.id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error("Delete failed");
      setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
      notify("Photo removed from gallery.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Delete failed");
    }
  }

  // ============================================================================
  // BATCH AI FACE INDEXER (PAUSABLE, WORKS ON GOOGLE DRIVE + DIRECT PHOTOS)
  // ============================================================================
  async function handleStartFaceIndexing() {
    if (!selectedEvent) return;
    const pending = photos.filter((p) => !indexedIds.has(p.id));
    if (pending.length === 0) {
      notify("All photos in this event are already AI indexed!");
      return;
    }

    stopIndexRef.current = false;
    setIndexing(true);
    setErrorMsg("");
    setIndexProgress({
      done: 0,
      total: pending.length,
      facesFound: 0,
      status: "Loading AI Face Models...",
    });

    try {
      await loadBrowserFaceAi((msg) =>
        setIndexProgress((p) => ({ ...p, status: msg }))
      );

      let batch: Record<string, number[][]> = {};
      let facesFound = 0;

      for (let i = 0; i < pending.length; i++) {
        if (stopIndexRef.current) {
          setIndexProgress((p) => ({ ...p, status: "Paused. Saving progress..." }));
          break;
        }

        const photo = pending[i];
        setIndexProgress({
          done: i,
          total: pending.length,
          facesFound,
          status: `Scanning ${i + 1}/${pending.length}: ${photo.fileName}`,
        });

        try {
          const descriptors = await extractAllFacesFromUrl(
            `/api/gallery/photos/${photo.id}?thumb=1`
          );
          batch[photo.id] = descriptors;
          facesFound += descriptors.length;
        } catch {
          batch[photo.id] = [];
        }

        if (Object.keys(batch).length >= 8 || i === pending.length - 1) {
          const res = await fetch("/api/admin/ai-faces", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "append_index",
              eventId: selectedEvent.id,
              entries: batch,
            }),
          });
          if (res.ok) {
            const flushedKeys = Object.keys(batch);
            setIndexedIds((prev) => {
              const next = new Set(prev);
              flushedKeys.forEach((k) => next.add(k));
              return next;
            });
          }
          batch = {};
        }
      }

      if (Object.keys(batch).length > 0) {
        await fetch("/api/admin/ai-faces", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "append_index",
            eventId: selectedEvent.id,
            entries: batch,
          }),
        });
      }

      await refreshEventDetails(selectedEvent.id);
      notify(
        stopIndexRef.current
          ? "AI Indexing paused & progress saved. Resume anytime!"
          : `AI Indexing Complete! ${facesFound} faces indexed.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "AI Indexing failed.");
    } finally {
      setIndexing(false);
    }
  }

  async function handleSaveAiConfig(nextCfg: AiEventConfig) {
    if (!selectedEvent) return;
    setAiConfig(nextCfg);
    try {
      const res = await fetch("/api/admin/ai-faces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_config",
          eventId: selectedEvent.id,
          enabled: nextCfg.enabled,
          privacyMode: nextCfg.privacyMode,
          requireLead: nextCfg.requireLead,
        }),
      });
      if (!res.ok) throw new Error("Save failed");
      notify("Kwikpic AI Privacy Settings saved!");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Save failed");
    }
  }

  function exportLeadsCsv() {
    if (!selectedEvent || leads.length === 0) return;
    const header = "Name,WhatsApp,Event,MatchedPhotos,Date";
    const rows = leads.map((l) =>
      [
        `"${(l.name || "").replace(/"/g, '""')}"`,
        `"${(l.phone || "").replace(/"/g, '""')}"`,
        `"${(l.eventName || "").replace(/"/g, '""')}"`,
        l.matchedCount,
        l.createdAt,
      ].join(",")
    );
    const blob = new Blob([[header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Guest_Leads_${selectedEvent.eventCode || selectedEvent.slug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const unindexedCount = photos.filter((p) => !indexedIds.has(p.id)).length;
  const directPhotosCount = photos.filter((p) => p.isDirect).length;

  return (
    <div className="space-y-5">
      {/* Event Selector Bar */}
      <div className="glass gold p-4 rounded-xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex-1 min-w-[240px]">
          <label className="text-[11px] text-amber-300 font-semibold block mb-1">
            Select Event Gallery (Direct Upload + AI Face Search)
          </label>
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="w-full bg-black/65 border border-amber-500/40 rounded-lg px-3 py-2 text-xs text-white font-semibold"
          >
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.eventName} ({ev.eventCode || ev.slug}) — {ev.photoCount} photos
              </option>
            ))}
          </select>
        </div>

        {selectedEvent && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void refreshEventDetails(selectedEvent.id)}
              className="flex items-center gap-1 rounded-lg border border-white/15 hover:border-amber-400/50 px-3 py-2 text-xs text-neutral-200"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingEvent ? "animate-spin" : ""}`} /> Refresh
            </button>
            <Link
              href={`/gallery/${selectedEvent.slug}?selfie=1`}
              target="_blank"
              className="flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold px-3.5 py-2 text-xs"
            >
              Open Live Gallery (Selfie Mode) <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">Total Event Photos</div>
          <div className="text-2xl font-semibold mt-1">{photos.length}</div>
          <div className="text-[10px] muted mt-0.5">{directPhotosCount} direct uploaded</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">AI Indexed Photos</div>
          <div className="text-2xl font-semibold mt-1 text-amber-300">
            {indexedIds.size} / {photos.length}
          </div>
          <div className="text-[10px] muted mt-0.5">{totalFaces} faces detected</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">Privacy Mode</div>
          <div className="text-base font-bold mt-2 text-sky-300">
            {!aiConfig.enabled
              ? "AI Search Off"
              : aiConfig.privacyMode === "selfie_only"
                ? "Private Selfie-Only"
                : "Full + Selfie Filter"}
          </div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">Guest Leads Captured</div>
          <div className="text-2xl font-semibold mt-1 text-emerald-400">{leads.length}</div>
        </div>
      </div>

      {/* 4 Mode Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["upload", "1. Direct Live Photo Upload"],
            ["ai", `2. AI Face Indexer (${unindexedCount} pending)`],
            ["leads", `3. Captured Guest Leads (${leads.length})`],
            ["standee", "4. Venue QR Standee"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3.5 py-2 rounded-lg text-xs border transition ${
              tab === id
                ? "bg-amber-500 text-black border-amber-400 font-semibold"
                : "border-white/15 text-neutral-300 hover:border-amber-400/50"
            }`}
          >
            {label}
          </button>
        ))}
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

      {/* ====================================================================
          TAB 1: DIRECT LIVE PHOTO UPLOAD (NO GOOGLE DRIVE REQUIRED)
      ==================================================================== */}
      {tab === "upload" && selectedEvent && (
        <div className="space-y-4">
          <div className="glass gold p-5 rounded-xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                  <Camera className="w-4 h-4 text-amber-400" />
                  Direct Live Camera / Phone / PC Upload
                </h2>
                <p className="text-xs muted mt-0.5">
                  Phone (USB OTG / Sony / Canon Wi-Fi folder) ya Laptop se seedha photos choose
                  karein — turant live gallery mein dikhengi.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoIndexOnUpload}
                    onChange={(e) => setAutoIndexOnUpload(e.target.checked)}
                  />
                  Auto-Index AI Faces while uploading
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={watermarkOnUpload}
                    onChange={(e) => setWatermarkOnUpload(e.target.checked)}
                  />
                  Apply Studio Watermark
                </label>
              </div>
            </div>

            <label
              className={`block border-2 border-dashed rounded-2xl p-8 text-center transition ${
                uploading
                  ? "border-amber-400 bg-amber-500/10 cursor-wait"
                  : "border-amber-500/50 bg-black/40 hover:bg-amber-500/10 cursor-pointer"
              }`}
            >
              <Upload className="w-9 h-9 mx-auto text-amber-400 mb-2" />
              <div className="text-sm font-bold text-white">
                {uploading
                  ? uploadProgress.label
                  : "Tap or Drop Multiple Shoot Photos Here (Direct Live Upload)"}
              </div>
              <div className="text-xs muted mt-1">
                Auto-optimizes large camera JPEGs (2400px HD) for fast 4G/5G wedding uploads
              </div>
              <input
                type="file"
                accept="image/*"
                multiple
                disabled={uploading}
                className="hidden"
                onChange={(e) => {
                  void handleDirectFilesUpload(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>

            {uploading && uploadProgress.total > 0 && (
              <div className="space-y-1.5">
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all"
                    style={{
                      width: `${Math.round((uploadProgress.done / uploadProgress.total) * 100)}%`,
                    }}
                  />
                </div>
                <div className="text-xs text-amber-200">
                  {uploadProgress.done} / {uploadProgress.total} completed
                </div>
              </div>
            )}

            {/* Quick Live Camera Venue Checklist */}
            <div className="p-3.5 rounded-xl bg-black/45 border border-white/10 text-xs space-y-1.5">
              <div className="font-bold text-amber-300">
                Live Wedding Venue Camera-to-Website Tip:
              </div>
              <div className="muted">
                1. Camera mein <strong>RAW + Small JPEG</strong> set karein. 2. USB OTG cable ya
                Sony/Canon app se JPEGs phone folder mein laayein. 3. Isi page ko phone browser par
                kholkar us folder se 20-50 photos select karke direct upload kar dein — guests
                venue QR scan karke turant selfie se apni photos download kar sakenge!
              </div>
            </div>
          </div>

          {/* Recent Uploaded Photos Grid */}
          <div className="glass gold p-4 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <strong className="text-xs text-white">
                Recent Photos in "{selectedEvent.eventName}" ({photos.length})
              </strong>
              <span className="text-[11px] muted">Showing latest 24</span>
            </div>

            {photos.length === 0 ? (
              <div className="py-8 text-center text-xs muted">
                Is event mein abhi koi photo nahi hai. Upar se photos upload karein!
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-8 gap-2">
                {photos.slice(0, 24).map((p) => (
                  <div
                    key={p.id}
                    className="relative aspect-square rounded-lg overflow-hidden border border-white/15 bg-black group"
                  >
                    <img
                      src={`/api/gallery/photos/${p.id}?thumb=1`}
                      alt={p.fileName}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                    {indexedIds.has(p.id) && (
                      <span
                        title="AI Face Indexed"
                        className="absolute top-1 left-1 text-[9px] px-1.5 py-0.5 rounded bg-emerald-600/90 text-white font-bold"
                      >
                        AI
                      </span>
                    )}
                    {p.isDirect && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteDirectPhoto(p)}
                        className="absolute top-1 right-1 p-1 rounded bg-red-600/85 text-white opacity-0 group-hover:opacity-100 transition"
                        title="Remove photo"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 2: KWIKPIC AI FACE INDEXER & PRIVACY CONTROLS
      ==================================================================== */}
      {tab === "ai" && selectedEvent && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left: Privacy & Access Settings */}
          <div className="lg:col-span-5 glass gold p-4 rounded-xl space-y-4 text-xs">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-amber-400" />
              Kwikpic Privacy & Selfie Settings
            </h3>

            <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-black/45 border border-white/10 cursor-pointer">
              <div>
                <div className="font-semibold text-white">Enable AI Selfie Search Button</div>
                <div className="text-[11px] muted">
                  Gallery mein "Find My Photos (AI Selfie)" button dikhayein
                </div>
              </div>
              <input
                type="checkbox"
                checked={aiConfig.enabled}
                onChange={(e) =>
                  void handleSaveAiConfig({ ...aiConfig, enabled: e.target.checked })
                }
                className="w-4 h-4"
              />
            </label>

            <div className="space-y-2">
              <div className="text-[11px] text-amber-300 font-semibold">
                Gallery Access Privacy Mode
              </div>
              <button
                type="button"
                onClick={() =>
                  void handleSaveAiConfig({ ...aiConfig, privacyMode: "full", enabled: true })
                }
                className={`w-full text-left p-3 rounded-xl border transition ${
                  aiConfig.privacyMode === "full"
                    ? "border-amber-400 bg-amber-500/15"
                    : "border-white/10 bg-black/40"
                }`}
              >
                <div className="font-bold text-white">Full Access + AI Selfie Filter</div>
                <div className="text-[11px] muted mt-0.5">
                  Guests poori wedding gallery bhi dekh sakte hain aur selfie se apni photos
                  alag filter kar sakte hain.
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  void handleSaveAiConfig({
                    ...aiConfig,
                    privacyMode: "selfie_only",
                    enabled: true,
                  })
                }
                className={`w-full text-left p-3 rounded-xl border transition ${
                  aiConfig.privacyMode === "selfie_only"
                    ? "border-amber-400 bg-amber-500/15"
                    : "border-white/10 bg-black/40"
                }`}
              >
                <div className="font-bold text-amber-200">
                  Private Selfie-Only Mode (Kwikpic Partial Access)
                </div>
                <div className="text-[11px] muted mt-0.5">
                  Poori gallery hidden rahegi — har guest sirf wahi photos dekh sakega jismein
                  uska khud ka chehra hai!
                </div>
              </button>
            </div>

            <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-black/45 border border-white/10 cursor-pointer">
              <div>
                <div className="font-semibold text-white">Capture Guest Name & WhatsApp</div>
                <div className="text-[11px] muted">
                  Selfie search se pehle guest mobile capture karein (Free studio leads!)
                </div>
              </div>
              <input
                type="checkbox"
                checked={aiConfig.requireLead}
                onChange={(e) =>
                  void handleSaveAiConfig({ ...aiConfig, requireLead: e.target.checked })
                }
                className="w-4 h-4"
              />
            </label>
          </div>

          {/* Right: Batch Face Indexer */}
          <div className="lg:col-span-7 glass gold p-5 rounded-xl space-y-4">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                Free Browser AI Face Indexer (₹0 API Cost)
              </h3>
              <p className="text-xs muted mt-1">
                Yeh aapke Google Drive aur Direct Uploaded dono photos ke faces scan karke
                Supabase mein compact mathematical vectors save karta hai. Ek baar index hone ke
                baad har guest ko selfie result 2 second mein milta hai.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-black/45 border border-white/10">
                <div className="text-xl font-bold text-white">{indexedIds.size}</div>
                <div className="text-[10px] muted">Indexed Photos</div>
              </div>
              <div className="p-3 rounded-xl bg-black/45 border border-white/10">
                <div className="text-xl font-bold text-amber-300">{unindexedCount}</div>
                <div className="text-[10px] muted">Remaining</div>
              </div>
              <div className="p-3 rounded-xl bg-black/45 border border-white/10">
                <div className="text-xl font-bold text-emerald-400">{totalFaces}</div>
                <div className="text-[10px] muted">Faces Stored</div>
              </div>
            </div>

            {indexing && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/35 space-y-2 text-xs">
                <div className="flex items-center justify-between text-amber-200 font-semibold">
                  <span>{indexProgress.status}</span>
                  <span>
                    {indexProgress.done} / {indexProgress.total}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-black/50 overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all"
                    style={{
                      width: `${Math.round(
                        (indexProgress.done / Math.max(1, indexProgress.total)) * 100
                      )}%`,
                    }}
                  />
                </div>
                <div className="text-[11px] muted">
                  Faces found in this session: {indexProgress.facesFound}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2.5">
              {!indexing ? (
                <button
                  type="button"
                  disabled={unindexedCount === 0}
                  onClick={() => void handleStartFaceIndexing()}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-black font-bold py-2.5 px-4 text-xs"
                >
                  <Play className="w-4 h-4" />
                  {unindexedCount === 0
                    ? "All Photos Indexed!"
                    : `Scan & Index ${unindexedCount} Photo(s)`}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    stopIndexRef.current = true;
                  }}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold py-2.5 px-4 text-xs"
                >
                  <Pause className="w-4 h-4" /> Pause & Save Progress
                </button>
              )}

              {indexedIds.size > 0 && !indexing && (
                <button
                  type="button"
                  onClick={async () => {
                    if (!window.confirm("Clear AI face index for this event and re-scan?")) return;
                    await fetch("/api/admin/ai-faces", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ action: "clear_index", eventId: selectedEvent.id }),
                    });
                    await refreshEventDetails(selectedEvent.id);
                    notify("AI Face Index cleared.");
                  }}
                  className="rounded-xl border border-red-500/40 text-red-400 hover:bg-red-500/15 px-3.5 py-2 text-xs"
                >
                  Reset Index
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 3: CAPTURED GUEST LEADS (FREE WEDDING MARKETING CRM)
      ==================================================================== */}
      {tab === "leads" && selectedEvent && (
        <div className="glass gold p-4 rounded-xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-400" />
                Captured Wedding Guest Leads ({leads.length})
              </h3>
              <p className="text-xs muted">
                Jo guests selfie search use karenge unka Naam aur WhatsApp number yahan auto-save
                hoga.
              </p>
            </div>
            {leads.length > 0 && (
              <button
                type="button"
                onClick={exportLeadsCsv}
                className="flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold px-3 py-1.5 text-xs"
              >
                <Download className="w-3.5 h-3.5" /> Export Leads CSV
              </button>
            )}
          </div>

          {leads.length === 0 ? (
            <div className="py-10 text-center text-xs muted">
              Abhi is event mein kisi guest ne selfie search nahi kiya hai.
            </div>
          ) : (
            <div className="space-y-2">
              {leads.map((l) => {
                const digits = l.phone.replace(/\D/g, "");
                const waNum = digits.length === 10 ? `91${digits}` : digits;
                const waText = `Namaste *${l.name}* ji! *${studioName}* se aapki *${selectedEvent.eventName}* photos dekhi hongi — umeed hai pasand aayi! Kisi bhi wedding, pre-wedding ya photo frame ke liye humein zaroor yaad rakhein.`;
                return (
                  <div
                    key={l.id}
                    className="p-3 rounded-xl bg-black/45 border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <strong className="text-white">{l.name}</strong>{" "}
                      <span className="muted">({l.phone})</span>
                      <div className="text-[11px] text-amber-300 mt-0.5">
                        {l.matchedCount} photos matched
                      </div>
                    </div>
                    {waNum && (
                      <a
                        href={`https://wa.me/${waNum}?text=${encodeURIComponent(waText)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 text-[11px] font-semibold"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Guest
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          TAB 4: PRINTABLE VENUE QR STANDEE (KWIKPIC STYLE)
      ==================================================================== */}
      {tab === "standee" && selectedEvent && (
        <div className="glass gold p-5 rounded-xl grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          <div className="md:col-span-5 flex justify-center">
            {generatingStandee ? (
              <div className="py-16 text-xs muted">Generating HD Venue QR Standee...</div>
            ) : standeePng ? (
              <img
                src={standeePng}
                alt="Venue QR Standee"
                className="w-full max-w-[300px] rounded-xl border border-amber-400/50 shadow-2xl"
              />
            ) : (
              <div className="py-16 text-xs muted">Could not generate preview.</div>
            )}
          </div>

          <div className="md:col-span-7 space-y-3 text-xs">
            <div className="text-amber-300 font-bold uppercase tracking-wider flex items-center gap-1.5">
              <QrCode className="w-4 h-4" /> Printable Wedding Venue Standee
            </div>
            <h3 className="text-lg font-bold text-white">{selectedEvent.eventName}</h3>
            <p className="muted leading-relaxed">
              Is HD poster ko 4x6, 8x12 ya A4 size mein print karke shaadi ke entry gate, stage ya
              dinner tables par rakh dein. Guests camera se QR scan karte hi seedha{" "}
              <strong>AI Selfie Photo Finder</strong> par pahunch jayenge!
            </p>
            <div className="p-2.5 rounded-lg bg-black/50 border border-white/10 text-amber-200 break-all">
              {origin}/gallery/{selectedEvent.slug}?selfie=1
            </div>
            {standeePng && (
              <div className="flex flex-wrap gap-2 pt-1">
                <a
                  href={standeePng}
                  download={`Venue_QR_Standee_${selectedEvent.eventCode || selectedEvent.slug}.png`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold px-4 py-2.5 text-xs"
                >
                  <Download className="w-4 h-4" /> Download HD Print Standee (.PNG)
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
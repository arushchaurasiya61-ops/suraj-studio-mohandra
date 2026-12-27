"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckSquare,
  Eye,
  EyeOff,
  Search,
  Shield,
  ShieldOff,
  Square,
  Trash2,
  X,
  ZoomIn,
} from "lucide-react";

export interface AdminPhotoItem {
  id: string;
  event_id: string;
  drive_file_id: string | null;
  file_name: string | null;
  mime_type: string | null;
  active: boolean;
  watermark_enabled: boolean;
  created_at?: string | null;
}

export interface AdminEventOption {
  id: string;
  event_name: string;
  event_code: string | null;
  slug: string | null;
  photo_count: number | null;
}

export function PhotosAdmin({
  initialPhotos,
  events,
}: {
  initialPhotos: AdminPhotoItem[];
  events: AdminEventOption[];
}) {
  const [photos, setPhotos] = useState<AdminPhotoItem[]>(initialPhotos);
  const [selectedEventId, setSelectedEventId] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "hidden">(
    "all"
  );
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleteFromDrive, setDeleteFromDrive] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lightboxPhoto, setLightboxPhoto] = useState<AdminPhotoItem | null>(
    null
  );

  const eventMap = useMemo(() => {
    const map = new Map<string, AdminEventOption>();
    for (const ev of events) map.set(ev.id, ev);
    return map;
  }, [events]);

  const filteredPhotos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return photos.filter((photo) => {
      if (selectedEventId !== "all" && photo.event_id !== selectedEventId) {
        return false;
      }
      if (statusFilter === "active" && !photo.active) return false;
      if (statusFilter === "hidden" && photo.active) return false;
      if (q) {
        const name = (photo.file_name || "").toLowerCase();
        const evName = (
          eventMap.get(photo.event_id)?.event_name || ""
        ).toLowerCase();
        if (!name.includes(q) && !evName.includes(q)) return false;
      }
      return true;
    });
  }, [photos, selectedEventId, statusFilter, search, eventMap]);

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAllFiltered() {
    if (selectedIds.size === filteredPhotos.length && filteredPhotos.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredPhotos.map((p) => p.id)));
    }
  }

  async function toggleField(
    photo: AdminPhotoItem,
    field: "active" | "watermark_enabled"
  ) {
    setBusyId(photo.id);
    setError(null);
    setMessage(null);
    try {
      const nextVal = !photo[field];
      const res = await fetch(`/api/admin/photos/${photo.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: nextVal }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Update failed.");

      setPhotos((prev) =>
        prev.map((p) => (p.id === photo.id ? { ...p, [field]: nextVal } : p))
      );
      if (lightboxPhoto?.id === photo.id) {
        setLightboxPhoto({ ...lightboxPhoto, [field]: nextVal });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteSingle(photo: AdminPhotoItem) {
    const confirmMsg = deleteFromDrive
      ? `Delete "${photo.file_name || "this photo"}" from database AND Google Drive?`
      : `Remove "${photo.file_name || "this photo"}" from database? (Google Drive file stays safe)`;
    if (!window.confirm(confirmMsg)) return;

    setBusyId(photo.id);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(
        `/api/admin/photos/${photo.id}?deleteDrive=${deleteFromDrive}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Delete failed.");

      setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(photo.id);
        return next;
      });
      if (lightboxPhoto?.id === photo.id) setLightboxPhoto(null);
      setMessage(
        json.driveWarning
          ? `Removed from DB. Drive warning: ${json.driveWarning}`
          : "Photo deleted."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setBusyId(null);
    }
  }

  async function runBulk(
    action: "delete" | "set_active" | "set_watermark",
    value?: boolean
  ) {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;

    if (action === "delete") {
      const msg = deleteFromDrive
        ? `Delete ${ids.length} selected photo(s) from database AND Google Drive?`
        : `Remove ${ids.length} selected photo(s) from database?`;
      if (!window.confirm(msg)) return;
    }

    setBulkBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/photos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          ids,
          value,
          deleteDrive: deleteFromDrive,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Bulk action failed.");

      if (action === "delete") {
        setPhotos((prev) => prev.filter((p) => !selectedIds.has(p.id)));
        setSelectedIds(new Set());
        setMessage(`${ids.length} photo(s) deleted.`);
      } else if (action === "set_active") {
        setPhotos((prev) =>
          prev.map((p) =>
            selectedIds.has(p.id) ? { ...p, active: Boolean(value) } : p
          )
        );
        setMessage(
          `${ids.length} photo(s) marked ${value ? "visible" : "hidden"}.`
        );
      } else if (action === "set_watermark") {
        setPhotos((prev) =>
          prev.map((p) =>
            selectedIds.has(p.id)
              ? { ...p, watermark_enabled: Boolean(value) }
              : p
          )
        );
        setMessage(
          `Watermark ${value ? "enabled" : "disabled"} on ${ids.length} photo(s).`
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bulk action failed.");
    } finally {
      setBulkBusy(false);
    }
  }

  const totalActive = photos.filter((p) => p.active).length;
  const totalWatermarked = photos.filter((p) => p.watermark_enabled).length;

  return (
    <div className="space-y-5">
      {/* Stats Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="glass gold p-4 rounded-xl">
          <div className="text-xs uppercase tracking-wider muted">
            Loaded Photos
          </div>
          <div className="text-2xl font-semibold mt-1">{photos.length}</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-xs uppercase tracking-wider muted">Visible</div>
          <div className="text-2xl font-semibold mt-1 text-emerald-400">
            {totalActive}
          </div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-xs uppercase tracking-wider muted">
            Watermarked
          </div>
          <div className="text-2xl font-semibold mt-1 text-amber-300">
            {totalWatermarked}
          </div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-xs uppercase tracking-wider muted">Selected</div>
          <div className="text-2xl font-semibold mt-1">{selectedIds.size}</div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="glass gold p-4 rounded-xl flex flex-wrap items-center gap-3">
        <select
          value={selectedEventId}
          onChange={(e) => {
            setSelectedEventId(e.target.value);
            setSelectedIds(new Set());
          }}
          className="bg-black/50 border border-amber-500/30 rounded-lg px-3 py-2 text-sm text-white min-w-[200px]"
        >
          <option value="all">All Events ({photos.length})</option>
          {events.map((ev) => (
            <option key={ev.id} value={ev.id}>
              {ev.event_name} ({ev.photo_count ?? 0})
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as "all" | "active" | "hidden")
          }
          className="bg-black/50 border border-amber-500/30 rounded-lg px-3 py-2 text-sm text-white"
        >
          <option value="all">All Status</option>
          <option value="active">Visible Only</option>
          <option value="hidden">Hidden Only</option>
        </select>

        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by filename or event..."
            className="w-full bg-black/50 border border-amber-500/30 rounded-lg pl-9 pr-3 py-2 text-sm text-white placeholder:text-neutral-500"
          />
        </div>

        <button
          type="button"
          onClick={selectAllFiltered}
          className="btn text-sm px-3 py-2 flex items-center gap-2"
        >
          {selectedIds.size === filteredPhotos.length &&
          filteredPhotos.length > 0 ? (
            <CheckSquare className="w-4 h-4 text-amber-400" />
          ) : (
            <Square className="w-4 h-4" />
          )}
          {selectedIds.size === filteredPhotos.length &&
          filteredPhotos.length > 0
            ? "Unselect All"
            : "Select All"}
        </button>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="glass gold p-3 rounded-xl flex flex-wrap items-center justify-between gap-3 border border-amber-400/40">
          <div className="text-sm font-medium text-amber-200">
            {selectedIds.size} photo(s) selected
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => runBulk("set_watermark", true)}
              className="btn text-xs px-3 py-1.5"
            >
              Watermark ON
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => runBulk("set_watermark", false)}
              className="btn text-xs px-3 py-1.5"
            >
              Watermark OFF
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => runBulk("set_active", true)}
              className="btn text-xs px-3 py-1.5"
            >
              Show
            </button>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => runBulk("set_active", false)}
              className="btn text-xs px-3 py-1.5"
            >
              Hide
            </button>
            <label className="flex items-center gap-1.5 text-xs text-neutral-300 px-2">
              <input
                type="checkbox"
                checked={deleteFromDrive}
                onChange={(e) => setDeleteFromDrive(e.target.checked)}
              />
              Also delete from Drive
            </label>
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => runBulk("delete")}
              className="btn text-xs px-3 py-1.5 text-red-400 border-red-500/40"
            >
              Delete Selected
            </button>
          </div>
        </div>
      )}

      {message && (
        <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-sm">
          {message}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/40 text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Photo Grid */}
      {filteredPhotos.length === 0 ? (
        <div className="glass gold p-10 rounded-xl text-center space-y-3">
          <p className="muted">No photos found matching your filter.</p>
          <Link href="/admin/events" className="btn btn-primary inline-block">
            Go to Events to Sync Google Drive Photos
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filteredPhotos.map((photo) => {
            const isSelected = selectedIds.has(photo.id);
            const ev = eventMap.get(photo.event_id);
            const isBusy = busyId === photo.id;

            return (
              <div
                key={photo.id}
                className={`glass gold rounded-xl overflow-hidden flex flex-col transition border ${
                  isSelected ? "border-amber-400 ring-1 ring-amber-400" : "border-white/10"
                } ${!photo.active ? "opacity-60" : ""}`}
              >
                {/* Thumbnail */}
                <div className="relative aspect-[4/3] bg-black/60 overflow-hidden group">
                  <img
                    src={`/api/admin/photos/${photo.id}?thumb=1`}
                    alt={photo.file_name || "Event photo"}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 cursor-pointer"
                    onClick={() => setLightboxPhoto(photo)}
                  />

                  {/* Select checkbox */}
                  <button
                    type="button"
                    onClick={() => toggleSelect(photo.id)}
                    aria-label="Select photo"
                    className="absolute top-2 left-2 p-1 rounded bg-black/70 text-white hover:text-amber-300"
                  >
                    {isSelected ? (
                      <CheckSquare className="w-4 h-4 text-amber-400" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>

                  {/* Zoom button */}
                  <button
                    type="button"
                    onClick={() => setLightboxPhoto(photo)}
                    aria-label="Preview photo"
                    className="absolute top-2 right-2 p-1.5 rounded bg-black/70 text-white opacity-0 group-hover:opacity-100 transition"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>

                  {/* Badges */}
                  <div className="absolute bottom-2 left-2 flex gap-1.5">
                    {!photo.active && (
                      <span className="px-2 py-0.5 text-[10px] rounded bg-red-500/80 text-white font-medium">
                        Hidden
                      </span>
                    )}
                    {photo.watermark_enabled && (
                      <span className="px-2 py-0.5 text-[10px] rounded bg-amber-500/80 text-black font-semibold">
                        WM
                      </span>
                    )}
                  </div>
                </div>

                {/* Metadata & Actions */}
                <div className="p-3 flex flex-col gap-2 flex-1 justify-between">
                  <div>
                    <div
                      className="text-xs font-medium text-white truncate"
                      title={photo.file_name || photo.id}
                    >
                      {photo.file_name || "Untitled photo"}
                    </div>
                    <div className="text-[11px] muted truncate mt-0.5">
                      {ev?.event_name || "Unknown Event"}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/10">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => toggleField(photo, "active")}
                        title={photo.active ? "Hide from gallery" : "Show in gallery"}
                        className="p-1.5 rounded hover:bg-white/10 text-neutral-300 hover:text-white"
                      >
                        {photo.active ? (
                          <Eye className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <EyeOff className="w-4 h-4 text-neutral-500" />
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => toggleField(photo, "watermark_enabled")}
                        title={
                          photo.watermark_enabled
                            ? "Disable watermark"
                            : "Enable watermark"
                        }
                        className="p-1.5 rounded hover:bg-white/10 text-neutral-300 hover:text-white"
                      >
                        {photo.watermark_enabled ? (
                          <Shield className="w-4 h-4 text-amber-400" />
                        ) : (
                          <ShieldOff className="w-4 h-4 text-neutral-500" />
                        )}
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => deleteSingle(photo)}
                      title="Delete photo"
                      className="p-1.5 rounded hover:bg-red-500/20 text-red-400"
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

      {/* Lightbox Modal */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="glass gold rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <div className="min-w-0">
                <div className="text-sm font-medium text-white truncate">
                  {lightboxPhoto.file_name || "Photo Preview"}
                </div>
                <div className="text-xs muted">
                  {eventMap.get(lightboxPhoto.event_id)?.event_name || ""}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="p-1.5 rounded hover:bg-white/10 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 bg-black flex items-center justify-center overflow-auto p-2">
              <img
                src={`/api/admin/photos/${lightboxPhoto.id}`}
                alt={lightboxPhoto.file_name || "Full preview"}
                className="max-h-[70vh] w-auto object-contain rounded"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-white/10">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleField(lightboxPhoto, "active")}
                  className="btn text-xs px-3 py-1.5"
                >
                  {lightboxPhoto.active ? "Hide Photo" : "Show Photo"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    toggleField(lightboxPhoto, "watermark_enabled")
                  }
                  className="btn text-xs px-3 py-1.5"
                >
                  {lightboxPhoto.watermark_enabled
                    ? "Disable Watermark"
                    : "Enable Watermark"}
                </button>
              </div>
              <button
                type="button"
                onClick={() => deleteSingle(lightboxPhoto)}
                className="btn text-xs px-3 py-1.5 text-red-400 border-red-500/40"
              >
                Delete Photo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
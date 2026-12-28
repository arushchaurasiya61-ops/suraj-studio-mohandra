"use client";

import { SelfieSearchModal } from "@/components/SelfieSearchModal";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type P = {
  id: string;
  publicPhotoCode: string;
  fileName: string;
};

type E = {
  id: string;
  eventName: string;
  eventCode: string;
  brideName: string;
  groomName: string;
  clientName: string;
  eventDate: string;
  eventType: string;
  location: string;
  description: string;
  allowPhotoSharing: boolean;
  allowGallerySharing: boolean;
  allowOptimizedDownload: boolean;
  passwordProtected: boolean;
  quotaLimit?: number;
  extraPhotoRate?: number;
  studioName?: string;
  studioWhatsapp?: string;
  aiFaceEnabled?: boolean;
  aiPrivacyMode?: "full" | "selfie_only";
  aiRequireLead?: boolean;
  autoOpenSelfie?: boolean;
};

type FilterMode = "all" | "selected" | "unselected" | "favorites";

const QUICK_PHOTO_NOTES = [
  "Front Cover",
  "Back Cover",
  "Extra Retouching",
  "Remove Background Object",
  "8x12 Frame Print",
  "12x18 Print",
];

const INITIAL_BATCH_SIZE = 24;
const LOAD_MORE_STEP = 24;

export function GalleryClient({
  event,
  photos,
}: {
  event: E;
  photos: P[];
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [clientKey, setClientKey] = useState("");
  const [message, setMessage] = useState("");
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  // Ek saath 1148 photos render karne ke bajaye 24-24 ke batch mein dikhane ke liye state
  const [renderedCount, setRenderedCount] = useState<number>(INITIAL_BATCH_SIZE);
  const [loadedPhotos, setLoadedPhotos] = useState<Record<string, boolean>>({});
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selfieMatchIds, setSelfieMatchIds] = useState<string[] | null>(null);
  const [selfieGuestLabel, setSelfieGuestLabel] = useState("");
  const isPrivateSelfieMode = Boolean(event.aiFaceEnabled && event.aiPrivacyMode === "selfie_only");
  const [showSelfieModal, setShowSelfieModal] = useState<boolean>(
    Boolean(event.aiFaceEnabled && (event.autoOpenSelfie || event.aiPrivacyMode === "selfie_only"))
  );
  const [coverIds, setCoverIds] = useState<string[]>([]);
  const [photoNotes, setPhotoNotes] = useState<Record<string, string>>({});
  const [clientRemarks, setClientRemarks] = useState("");
  const [draftHydrated, setDraftHydrated] = useState(false);
  const [lastSavedLabel, setLastSavedLabel] = useState("");
  const [noteModalPhoto, setNoteModalPhoto] = useState<P | null>(null);
  const [noteDraftText, setNoteDraftText] = useState("");
  const [submittedReceipt, setSubmittedReceipt] = useState<{
    id: string;
    count: number;
    covers: number;
    notesCount: number;
    extraCount: number;
  } | null>(null);
  const showFavoritesOnly = filterMode === "favorites";
  const [showGalleryInfo, setShowGalleryInfo] = useState(false);
  const [slideshowActive, setSlideshowActive] = useState(false);
  const [showAlbumSelection, setShowAlbumSelection] = useState(false);
  const [albumClientName, setAlbumClientName] = useState(event.clientName || "");
  const [albumPhone, setAlbumPhone] = useState("");
  const [albumSubmitting, setAlbumSubmitting] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [qrUrl, setQrUrl] = useState("");
  const [qrTitle, setQrTitle] = useState("");

  const touchStartX = useRef<number | null>(null);

  const count = selected.length;

  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);

  // Fast O(1) index lookup map taaki 1148 photos mein baar-baar findIndex na chalana pade
  const photoIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    photos.forEach((p, idx) => map.set(p.id, idx));
    return map;
  }, [photos]);

  const coverSet = useMemo(() => new Set(coverIds), [coverIds]);
  const quotaLimit = event.quotaLimit && event.quotaLimit > 0 ? event.quotaLimit : 200;
  const extraPhotoRate = typeof event.extraPhotoRate === "number" ? event.extraPhotoRate : 50;
  const extraCount = Math.max(0, count - quotaLimit);
  const extraCharge = extraCount * extraPhotoRate;
  const quotaPercent = Math.min(100, Math.round((count / Math.max(1, quotaLimit)) * 100));
  const notesCount = useMemo(
    () => Object.values(photoNotes).filter((v) => v && v.trim().length > 0).length,
    [photoNotes]
  );

  // Restore saved draft automatically on mount
  useEffect(() => {
    const draftKey = `ssm_album_draft_${event.id}`;
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          selected?: string[];
          coverIds?: string[];
          photoNotes?: Record<string, string>;
          albumClientName?: string;
          albumPhone?: string;
          clientRemarks?: string;
          savedAt?: string;
        };
        const validIds = new Set(photos.map((p) => p.id));
        const restoredSelected = Array.isArray(parsed.selected)
          ? parsed.selected.filter((id) => validIds.has(id))
          : [];
        const restoredCovers = Array.isArray(parsed.coverIds)
          ? parsed.coverIds.filter((id) => validIds.has(id))
          : [];
        const restoredNotes: Record<string, string> = {};
        if (parsed.photoNotes && typeof parsed.photoNotes === "object") {
          for (const [k, v] of Object.entries(parsed.photoNotes)) {
            if (validIds.has(k) && typeof v === "string" && v.trim()) {
              restoredNotes[k] = v;
            }
          }
        }
        if (restoredSelected.length > 0) setSelected(restoredSelected);
        if (restoredCovers.length > 0) setCoverIds(restoredCovers);
        if (Object.keys(restoredNotes).length > 0) setPhotoNotes(restoredNotes);
        if (parsed.albumClientName) setAlbumClientName(parsed.albumClientName);
        if (parsed.albumPhone) setAlbumPhone(parsed.albumPhone);
        if (parsed.clientRemarks) setClientRemarks(parsed.clientRemarks);
        if (restoredSelected.length > 0) {
          setLastSavedLabel("Restored");
          setMessage(`Draft restored: ${restoredSelected.length} photo(s) safe hain.`);
        }
      }
    } catch {
      // ignore corrupted draft
    } finally {
      setDraftHydrated(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event.id]);

  // Auto-save draft whenever selection, covers, notes, or form inputs change
  useEffect(() => {
    if (!draftHydrated) return;
    const draftKey = `ssm_album_draft_${event.id}`;
    try {
      const payload = {
        selected,
        coverIds,
        photoNotes,
        albumClientName,
        albumPhone,
        clientRemarks,
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(draftKey, JSON.stringify(payload));
      if (selected.length > 0 || coverIds.length > 0 || Object.keys(photoNotes).length > 0) {
        const nowTime = new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
        });
        setLastSavedLabel(`Saved ${nowTime}`);
      } else {
        setLastSavedLabel("");
      }
    } catch {
      // ignore storage quota errors
    }
  }, [
    draftHydrated,
    event.id,
    selected,
    coverIds,
    photoNotes,
    albumClientName,
    albumPhone,
    clientRemarks,
  ]);

  function toggleCover(photoId: string) {
    setCoverIds((prev) => {
      const exists = prev.includes(photoId);
      if (exists) return prev.filter((id) => id !== photoId);
      return [...prev, photoId];
    });
    // Ensure cover-tagged photo is also selected
    setSelected((prev) => (prev.includes(photoId) ? prev : [...prev, photoId]));
  }

  function openPhotoNoteModal(photo: P) {
    setNoteModalPhoto(photo);
    setNoteDraftText(photoNotes[photo.id] || "");
  }

  function savePhotoNoteModal() {
    if (!noteModalPhoto) return;
    const trimmed = noteDraftText.trim();
    setPhotoNotes((prev) => {
      const next = { ...prev };
      if (trimmed) {
        next[noteModalPhoto.id] = trimmed;
      } else {
        delete next[noteModalPhoto.id];
      }
      return next;
    });
    if (trimmed) {
      setSelected((prev) =>
        prev.includes(noteModalPhoto.id) ? prev : [...prev, noteModalPhoto.id]
      );
      setMessage(`Note saved for ${noteModalPhoto.fileName}`);
    }
    setNoteModalPhoto(null);
  }

  const visiblePhotos = useMemo(() => {
    if (isPrivateSelfieMode && selfieMatchIds === null) return [];
    const baseList = selfieMatchIds !== null
      ? selfieMatchIds
          .map((id) => photos[photoIndexMap.get(id) ?? -1])
          .filter((p): p is P => Boolean(p))
      : photos;
    const q = searchQuery.trim().toLowerCase();
    return baseList.filter((photo, idx) => {
      if (filterMode === "favorites" && !favoriteSet.has(photo.id)) return false;
      if (filterMode === "selected" && !selectedSet.has(photo.id)) return false;
      if (filterMode === "unselected" && selectedSet.has(photo.id)) return false;
      if (q) {
        const numTag = `#${idx + 1}`;
        const matchesName = photo.fileName.toLowerCase().includes(q);
        const matchesNum = numTag.includes(q) || String(idx + 1) === q;
        if (!matchesName && !matchesNum) return false;
      }
      return true;
    });
  }, [photos, photoIndexMap, favoriteSet, selectedSet, filterMode, searchQuery, selfieMatchIds, isPrivateSelfieMode]);

  // Jab filter ya search badle toh batch count wapas 24 par reset karein
  useEffect(() => {
    setRenderedCount(INITIAL_BATCH_SIZE);
  }, [filterMode, searchQuery, event.id]);

  // Sirf utni hi photos DOM mein banayein jitni abhi tak scroll hui hain
  const displayedPhotos = useMemo(
    () => visiblePhotos.slice(0, renderedCount),
    [visiblePhotos, renderedCount]
  );

  // Automatic Infinite Scroll: Jaise hi customer neeche scroll kare, agli 24 photos load hon
  const handleIntersect = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const first = entries[0];
      if (first?.isIntersecting && renderedCount < visiblePhotos.length) {
        setRenderedCount((prev) =>
          Math.min(prev + LOAD_MORE_STEP, visiblePhotos.length)
        );
      }
    },
    [renderedCount, visiblePhotos.length]
  );

  useEffect(() => {
    const node = loadMoreRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(handleIntersect, {
      root: null,
      rootMargin: "450px",
      threshold: 0.05,
    });

    observer.observe(node);
    return () => observer.disconnect();
  }, [handleIntersect]);

  useEffect(() => {
    if (
      !slideshowActive ||
      viewerIndex === null ||
      visiblePhotos.length === 0
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setViewerIndex((current) => {
        if (current === null) return current;
        const currentPhoto = photos[current];
        const visibleIndex = visiblePhotos.findIndex(
          (photo) => photo.id === currentPhoto?.id
        );

        const nextVisibleIndex =
          visibleIndex < 0 || visibleIndex === visiblePhotos.length - 1
            ? 0
            : visibleIndex + 1;

        const nextPhoto = visiblePhotos[nextVisibleIndex];
        if (!nextPhoto) return current;

        const nextIndex = photoIndexMap.get(nextPhoto.id) ?? -1;
        return nextIndex >= 0 ? nextIndex : current;
      });
    }, 3500);

    return () => window.clearInterval(timer);
  }, [slideshowActive, viewerIndex, photos, visiblePhotos, photoIndexMap]);

  const viewerPhoto = viewerIndex !== null ? photos[viewerIndex] : null;

  useEffect(() => {
    let key = localStorage.getItem("ssm_gallery_client_key");

    if (!key) {
      key =
        globalThis.crypto?.randomUUID?.() ||
        `ssm-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem("ssm_gallery_client_key", key);
    }

    setClientKey(key);
    let cancelled = false;

    async function loadFavorites() {
      try {
        const params = new URLSearchParams({
          eventId: event.id,
          clientKey: key!,
        });

        const response = await fetch(`/api/favorites?${params.toString()}`, {
          cache: "no-store",
        });

        const text = await response.text();
        let data: any = {};

        try {
          data = text ? JSON.parse(text) : {};
        } catch {
          throw new Error(
            `Favorites API returned invalid response (${response.status})`
          );
        }

        if (!response.ok) {
          throw new Error(data.error || "Could not load favorites.");
        }

        if (!cancelled && Array.isArray(data.favorites)) {
          setFavorites(
            data.favorites.filter(
              (value: unknown) => typeof value === "string"
            )
          );
        }
      } catch (error) {
        if (!cancelled) {
          setMessage(
            error instanceof Error
              ? error.message
              : "Could not load favorites."
          );
        }
      }
    }

    void loadFavorites();

    return () => {
      cancelled = true;
    };
  }, [event.id]);

  useEffect(() => {
    if (viewerIndex === null) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setSlideshowActive(false);
        setViewerIndex(null);
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        previousPhoto();
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        nextPhoto();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [viewerIndex, photos, visiblePhotos]);

  function toggle(id: string) {
    setSelected((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id]
    );
  }

  function selectAll() {
    setSelected(visiblePhotos.map((photo) => photo.id));
  }

  function openViewer(index: number) {
    setViewerIndex(index);
  }

  function closeViewer() {
    setSlideshowActive(false);
    setViewerIndex(null);
  }

  function startSlideshow() {
    if (visiblePhotos.length === 0) {
      setMessage("No photos available for slideshow.");
      return;
    }

    const firstIndex = photoIndexMap.get(visiblePhotos[0].id) ?? -1;
    if (firstIndex < 0) return;

    setViewerIndex(firstIndex);
    setSlideshowActive(true);
  }

  function stopSlideshow() {
    setSlideshowActive(false);
  }

  function previousPhoto() {
    setViewerIndex((current) => {
      if (current === null || visiblePhotos.length === 0) return current;
      const currentPhoto = photos[current];
      const visibleIndex = visiblePhotos.findIndex(
        (photo) => photo.id === currentPhoto?.id
      );

      const previousVisibleIndex =
        visibleIndex <= 0 ? visiblePhotos.length - 1 : visibleIndex - 1;
      const previousVisiblePhoto = visiblePhotos[previousVisibleIndex];
      if (!previousVisiblePhoto) return current;

      const previousIndex = photoIndexMap.get(previousVisiblePhoto.id) ?? -1;
      return previousIndex >= 0 ? previousIndex : current;
    });
  }

  function nextPhoto() {
    setViewerIndex((current) => {
      if (current === null || visiblePhotos.length === 0) return current;
      const currentPhoto = photos[current];
      const visibleIndex = visiblePhotos.findIndex(
        (photo) => photo.id === currentPhoto?.id
      );

      const nextVisibleIndex =
        visibleIndex < 0 || visibleIndex === visiblePhotos.length - 1
          ? 0
          : visibleIndex + 1;
      const nextVisiblePhoto = visiblePhotos[nextVisibleIndex];
      if (!nextVisiblePhoto) return current;

      const nextIndex = photoIndexMap.get(nextVisiblePhoto.id) ?? -1;
      return nextIndex >= 0 ? nextIndex : current;
    });
  }

  async function toggleFavorite(photoId: string) {
    if (!clientKey) {
      setMessage("Favorites are still loading. Please try again.");
      return;
    }

    const wasFavorite = favoriteSet.has(photoId);
    const nextFavorite = !wasFavorite;

    setFavorites((current) => {
      if (nextFavorite) {
        return current.includes(photoId) ? current : [...current, photoId];
      }
      return current.filter((id) => id !== photoId);
    });

    try {
      const response = await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: event.id,
          photoId,
          clientKey,
          favorite: nextFavorite,
        }),
      });

      const text = await response.text();
      let data: any = {};

      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        throw new Error(
          `Favorites API returned invalid response (${response.status})`
        );
      }

      if (!response.ok) {
        throw new Error(data.error || "Favorite update failed.");
      }

      setMessage(
        nextFavorite ? "Added to favorites." : "Removed from favorites."
      );
    } catch (error) {
      setFavorites((current) => {
        if (wasFavorite) {
          return current.includes(photoId) ? current : [...current, photoId];
        }
        return current.filter((id) => id !== photoId);
      });

      setMessage(
        error instanceof Error ? error.message : "Favorite failed."
      );
    }
  }

  async function submitAlbumSelection() {
    if (selected.length === 0) {
      setMessage("Please select at least 1 photo before submitting.");
      return;
    }
    if (albumClientName.trim().length < 2) {
      setMessage("Please enter your name.");
      return;
    }
    if (albumPhone.trim().length < 8) {
      setMessage("Please enter a valid phone number.");
      return;
    }

    setAlbumSubmitting(true);
    try {
      const response = await fetch("/api/album-selections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: event.id,
          clientName: albumClientName.trim(),
          phone: albumPhone.trim(),
          photoIds: selected,
          coverIds,
          photoNotes,
          clientRemarks: clientRemarks.trim(),
          quotaLimit,
          extraPhotoRate,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        id?: string;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error || "Unable to submit album selection.");
      }

      setSubmittedReceipt({
        id: String(data.id || ""),
        count: selected.length,
        covers: coverIds.filter((id) => selected.includes(id)).length,
        notesCount: Object.entries(photoNotes).filter(
          ([pid, val]) => selected.includes(pid) && val.trim().length > 0
        ).length,
        extraCount: Math.max(0, selected.length - quotaLimit),
      });
      setMessage(`Album selection submitted (${selected.length} photos)!`);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not submit album selection."
      );
    } finally {
      setAlbumSubmitting(false);
    }
  }

  function getPublicOrigin() {
    const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
    return configured ? configured.replace(/\/$/, "") : location.origin;
  }

  function getGalleryPublicUrl() {
    return getPublicOrigin() + location.pathname + location.search;
  }

  async function createShareUrl(photoIds: string[]) {
    const response = await fetch("/api/share-collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventId: event.id,
        photoIds,
      }),
    });

    const text = await response.text();
    let data: any = {};

    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      throw new Error(
        `Share API returned invalid response (${response.status})`
      );
    }

    if (!response.ok) {
      throw new Error(data.error || "Could not create share link.");
    }

    if (!data.code) {
      throw new Error("Share API did not return a share code.");
    }

    return getPublicOrigin() + "/share/" + data.code;
  }

  async function copyGalleryLink() {
    try {
      await navigator.clipboard.writeText(getGalleryPublicUrl());
      setMessage("Gallery link copied.");
    } catch {
      setMessage("Could not copy gallery link.");
    }
  }

  function openGalleryQr() {
    setQrTitle(event.eventName);
    setQrUrl(getGalleryPublicUrl());
    setShowQr(true);
  }

  async function openPhotoQr(photo: P) {
    if (!event.allowPhotoSharing) {
      setMessage("Photo sharing is disabled for this gallery.");
      return;
    }

    setSlideshowActive(false);
    setMessage("Creating photo QR link...");

    try {
      const url = await createShareUrl([photo.id]);
      setQrTitle(photo.fileName || event.eventName);
      setQrUrl(url);
      setShowQr(true);
      setMessage("");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not create photo QR."
      );
    }
  }

  async function copyQrLink() {
    if (!qrUrl) return;
    try {
      await navigator.clipboard.writeText(qrUrl);
      setMessage("Link copied.");
    } catch {
      setMessage("Could not copy link.");
    }
  }

  async function shareGallery() {
    try {
      const url = getGalleryPublicUrl();
      if (navigator.share) {
        await navigator.share({ title: event.eventName, url });
        setMessage("Gallery shared.");
      } else {
        await navigator.clipboard.writeText(url);
        setMessage("Gallery link copied.");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      setMessage("Gallery sharing failed.");
    }
  }

  async function sharePhoto(photo: P) {
    if (!event.allowPhotoSharing) {
      setMessage("Photo sharing is disabled for this gallery.");
      return;
    }

    setSlideshowActive(false);
    setMessage("Creating photo share link...");

    try {
      const url = await createShareUrl([photo.id]);
      if (navigator.share) {
        await navigator.share({
          title: photo.fileName || event.eventName,
          text: event.eventName,
          url,
        });
        setMessage("Photo shared.");
      } else {
        await navigator.clipboard.writeText(url);
        setMessage("Photo link copied.");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        setMessage("");
        return;
      }
      setMessage(
        error instanceof Error ? error.message : "Photo sharing failed."
      );
    }
  }

  async function downloadPhoto(photo: P) {
    if (!event.allowOptimizedDownload) {
      setMessage("Photo download is disabled for this gallery.");
      return;
    }

    setSlideshowActive(false);
    setMessage("Preparing download...");

    try {
      const response = await fetch(
        `/api/gallery/photos/${photo.id}?download=1`,
        { cache: "no-store" }
      );

      if (!response.ok) {
        const text = await response.text();
        let data: any = {};
        try {
          data = text ? JSON.parse(text) : {};
        } catch {
          // fallback below
        }
        throw new Error(data.error || `Download failed (${response.status}).`);
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = photo.fileName || "photo";
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      setMessage("Download started.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Download failed.");
    }
  }

  async function shareSelected() {
    if (!selected.length) return;
    setMessage("Creating share link...");

    try {
      const url = await createShareUrl(selected);
      if (navigator.share) {
        await navigator.share({ title: event.eventName, url });
        setMessage("Selected photos shared.");
      } else {
        await navigator.clipboard.writeText(url);
        setMessage("Selected photo link copied.");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        setMessage("");
        return;
      }
      setMessage(error instanceof Error ? error.message : "Share failed.");
    }
  }

  return (
    <main className="section">
      <div className="container">
        <header
          className="glass gold card"
          style={{ padding: 26, marginBottom: 24 }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              gap: 18,
              flexWrap: "wrap",
            }}
          >
            <div style={{ flex: "1 1 420px" }}>
              <p
                className="gold-text"
                style={{
                  marginBottom: 8,
                  fontSize: 13,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                }}
              >
                {event.eventType || "Client Gallery"}
                {event.eventCode ? ` • ${event.eventCode}` : ""}
              </p>

              <h1 style={{ margin: 0, marginBottom: 10 }}>{event.eventName}</h1>

              {event.description && (
                <p
                  className="muted"
                  style={{ maxWidth: 720, marginBottom: 0 }}
                >
                  {event.description}
                </p>
              )}
            </div>

            <div
              className="glass"
              style={{
                padding: "10px 16px",
                borderRadius: 999,
                display: "flex",
                gap: 8,
                alignItems: "center",
                flexWrap: "wrap",
              }}
            >
              <strong>{photos.length}</strong>
              <span className="muted">
                Photo{photos.length !== 1 ? "s" : ""}
              </span>
              <span className="muted">•</span>
              <strong>{favorites.length}</strong>
              <span className="muted">
                Favorite{favorites.length !== 1 ? "s" : ""}
              </span>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
              gap: 12,
              marginTop: 22,
            }}
          >
            {event.brideName && (
              <div className="glass" style={{ padding: 14 }}>
                <small className="muted">Bride</small>
                <div>{event.brideName}</div>
              </div>
            )}

            {event.groomName && (
              <div className="glass" style={{ padding: 14 }}>
                <small className="muted">Groom</small>
                <div>{event.groomName}</div>
              </div>
            )}

            {event.clientName && (
              <div className="glass" style={{ padding: 14 }}>
                <small className="muted">Client</small>
                <div>{event.clientName}</div>
              </div>
            )}

            {event.eventDate && (
              <div className="glass" style={{ padding: 14 }}>
                <small className="muted">Event Date</small>
                <div>
                  {new Date(event.eventDate).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </div>
              </div>
            )}

            {event.location && (
              <div className="glass" style={{ padding: 14 }}>
                <small className="muted">Location</small>
                <div>{event.location}</div>
              </div>
            )}
          </div>
        </header>

        {/* GALLERY FILTER & CAMTOM QUOTA STICKY BAR */}
        {photos.length > 0 && (
          <div
            className="glass gold card"
            style={{
              position: "sticky",
              top: 10,
              zIndex: 400,
              padding: "12px 14px",
              marginBottom: 18,
              display: "grid",
              gap: 10,
              backdropFilter: "blur(18px)",
              background: "rgba(12, 10, 7, 0.88)",
            }}
          >
            {/* Top Row: Quota Progress + Auto-Save Status */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <strong style={{ color: extraCount > 0 ? "#fbbf24" : "#fff" }}>
                  Selected: {count} / {quotaLimit}
                </strong>

                {extraCount > 0 ? (
                  <span
                    style={{
                      fontSize: 12,
                      padding: "2px 9px",
                      borderRadius: 999,
                      background: "rgba(245,158,11,0.22)",
                      border: "1px solid rgba(245,158,11,0.55)",
                      color: "#fde68a",
                      fontWeight: 600,
                    }}
                  >
                    +{extraCount} Extra{extraPhotoRate > 0 ? ` (Est. \u20B9${extraCharge.toLocaleString("en-IN")})` : ""}
                  </span>
                ) : (
                  <span className="muted" style={{ fontSize: 12 }}>
                    {Math.max(0, quotaLimit - count)} remaining in package
                  </span>
                )}

                {coverIds.length > 0 && (
                  <span
                    style={{
                      fontSize: 11,
                      padding: "2px 8px",
                      borderRadius: 999,
                      background: "rgba(212,175,55,0.2)",
                      color: "#facc15",
                    }}
                  >
                    {"\u2605"} {coverIds.length} Cover
                  </span>
                )}

                {notesCount > 0 && (
                  <span
                    style={{
                      fontSize: 11,
                      padding: "2px 8px",
                      borderRadius: 999,
                      background: "rgba(56,189,248,0.18)",
                      color: "#7dd3fc",
                    }}
                  >
                    {notesCount} Note{notesCount !== 1 ? "s" : ""}
                  </span>
                )}
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                {event.aiFaceEnabled && (
                  <button
                    type="button"
                    className={selfieMatchIds !== null ? "btn btn-primary" : "btn btn-ghost"}
                    onClick={() => setShowSelfieModal(true)}
                    style={{ padding: "7px 13px", fontSize: 12, borderColor: "#facc15", color: selfieMatchIds !== null ? "#000" : "#fde68a" }}
                  >
                    {selfieMatchIds !== null ? `My Photos (${selfieMatchIds.length})` : "Find My Photos (Selfie)"}
                  </button>
                )}
                {selfieMatchIds !== null && !isPrivateSelfieMode && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setSelfieMatchIds(null)}
                    style={{ padding: "7px 11px", fontSize: 12 }}
                  >
                    Show All
                  </button>
                )}
                {lastSavedLabel && (
                  <span style={{ fontSize: 11, color: "#4ade80" }}>
                    {"\u2713"} Draft {lastSavedLabel}
                  </span>
                )}
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={count === 0}
                  onClick={() => {
                    setSubmittedReceipt(null);
                    setShowAlbumSelection(true);
                  }}
                  style={{ padding: "7px 14px", fontSize: 13 }}
                >
                  Submit Selection ({count})
                </button>
              </div>
            </div>

            {/* Quota Progress Track */}
            <div
              style={{
                height: 6,
                borderRadius: 999,
                background: "rgba(255,255,255,0.10)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${quotaPercent}%`,
                  height: "100%",
                  background:
                    extraCount > 0
                      ? "linear-gradient(90deg, #f59e0b, #ef4444)"
                      : count >= quotaLimit
                        ? "linear-gradient(90deg, #10b981, #34d399)"
                        : "linear-gradient(90deg, #ca8a04, #facc15)",
                  transition: "width 0.25s ease",
                }}
              />
            </div>

            {/* Bottom Row: 4 Filter Tabs + Search Input */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {(
                  [
                    ["all", `All (${photos.length})`],
                    ["selected", `Selected (${count})`],
                    ["unselected", `Unselected (${Math.max(0, photos.length - count)})`],
                    ["favorites", `Favorites (${favorites.length})`],
                  ] as [FilterMode, string][]
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    className={filterMode === mode ? "btn btn-primary" : "btn btn-ghost"}
                    onClick={() => setFilterMode(mode)}
                    style={{ padding: "6px 12px", fontSize: 12 }}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search #number or filename..."
                style={{
                  minWidth: 180,
                  maxWidth: 240,
                  flex: "1 1 180px",
                  padding: "6px 10px",
                  borderRadius: 10,
                  border: "1px solid rgba(255,255,255,0.16)",
                  background: "rgba(0,0,0,0.45)",
                  color: "#fff",
                  fontSize: 12,
                }}
              />
            </div>
          </div>
        )}

        {photos.length === 0 ? (
          <div className="glass gold card" style={{ padding: 24 }}>
            <p className="muted">No photos are available in this gallery yet.</p>
          </div>
        ) : visiblePhotos.length === 0 ? (
          <div
            className="glass gold card"
            style={{ padding: 24, marginBottom: 18 }}
          >
            <p className="muted" style={{ marginBottom: 10 }}>
              No photos match this filter.
            </p>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setFilterMode("all");
                setSearchQuery("");
              }}
            >
              Show All Photos
            </button>
          </div>
        ) : (
          <>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                gap: 14,
                paddingBottom: 24,
              }}
            >
              {displayedPhotos.map((photo, index) => {
                const active = selectedSet.has(photo.id);
                const favorite = favoriteSet.has(photo.id);
                const isLoaded = Boolean(loadedPhotos[photo.id]);
                const originalIndex = photoIndexMap.get(photo.id) ?? index;

                return (
                  <article
                    key={photo.id}
                    className="glass"
                    style={{
                      position: "relative",
                      border: active
                        ? "2px solid #d4af37"
                        : "1px solid rgba(255,255,255,0.10)",
                      borderRadius: 18,
                      overflow: "hidden",
                      background: "#0d0d0d",
                      aspectRatio: "4 / 5",
                    }}
                  >
                    {/* Skeleton Shimmer jab tak image load ho rahi hai */}
                    {!isLoaded && (
                      <div
                        style={{
                          position: "absolute",
                          inset: 0,
                          background:
                            "linear-gradient(135deg, #111111 0%, #1d1a10 50%, #0d0d0d 100%)",
                        }}
                      />
                    )}

                    <button
                      type="button"
                      onClick={() => openViewer(originalIndex)}
                      aria-label={`Open ${photo.fileName}`}
                      style={{
                        width: "100%",
                        height: "100%",
                        padding: 0,
                        border: 0,
                        background: "transparent",
                        cursor: "zoom-in",
                      }}
                    >
                      <img
                        src={`/api/gallery/photos/${photo.id}?thumb=1`}
                        alt={photo.fileName || `Photo ${originalIndex + 1}`}
                        loading={index < 8 ? "eager" : "lazy"}
                        decoding="async"
                        onLoad={() =>
                          setLoadedPhotos((prev) => ({
                            ...prev,
                            [photo.id]: true,
                          }))
                        }
                        onError={(e) => {
                          // Agar ek saath kai requests ki wajah se photo fail ho toh 3 baar auto-retry kare
                          const img = e.currentTarget;
                          const retries = Number(img.dataset.retries || "0");
                          if (retries < 3) {
                            img.dataset.retries = String(retries + 1);
                            window.setTimeout(() => {
                              img.src = `/api/gallery/photos/${photo.id}?thumb=1&r=${retries + 1}`;
                            }, 1200 * (retries + 1));
                          }
                        }}
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          display: "block",
                          opacity: isLoaded ? 1 : 0,
                          transition: "opacity 0.35s ease",
                        }}
                      />
                    </button>

                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        background:
                          "linear-gradient(to top, rgba(0,0,0,.70), transparent 45%)",
                        pointerEvents: "none",
                      }}
                    />

                    <div
                      style={{
                        position: "absolute",
                        left: 12,
                        right: 12,
                        bottom: 10,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8,
                        pointerEvents: "none",
                      }}
                    >
                      <small
                        style={{
                          color: "#fff",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {photo.fileName}
                      </small>

                      <small style={{ color: "#d4af37" }}>
                        #{originalIndex + 1}
                      </small>
                    </div>

                    <button
                      type="button"
                      aria-label={
                        favorite
                          ? "Remove from favorites"
                          : "Add to favorites"
                      }
                      onClick={() => void toggleFavorite(photo.id)}
                      style={{
                        position: "absolute",
                        top: 10,
                        left: 10,
                        width: 36,
                        height: 36,
                        borderRadius: "50%",
                        border: "1px solid rgba(255,255,255,.55)",
                        background: favorite
                          ? "#d4af37"
                          : "rgba(0,0,0,.58)",
                        color: favorite ? "#000" : "#fff",
                        display: "grid",
                        placeItems: "center",
                        cursor: "pointer",
                        zIndex: 5,
                        backdropFilter: "blur(12px)",
                        fontSize: 18,
                      }}
                    >
                      {favorite ? "♥" : "♡"}
                    </button>

                    <button
                      type="button"
                      aria-label={
                        active
                          ? "Remove photo from selection"
                          : "Select photo"
                      }
                      onClick={() => toggle(photo.id)}
                      style={{
                        position: "absolute",
                        top: 10,
                        right: 10,
                        width: 36,
                        height: 36,
                        borderRadius: "50%",
                        border: active
                          ? "1px solid #d4af37"
                          : "1px solid rgba(255,255,255,.55)",
                        background: active
                          ? "#d4af37"
                          : "rgba(0,0,0,.58)",
                        color: active ? "#000" : "#fff",
                        display: "grid",
                        placeItems: "center",
                        cursor: "pointer",
                        fontWeight: 800,
                        zIndex: 5,
                        backdropFilter: "blur(12px)",
                      }}
                    >
                      {active ? "\u2713" : "+"}
                    </button>

                    {/* Cover Star & Note Action Chips */}
                    <div
                      style={{
                        position: "absolute",
                        left: 10,
                        bottom: 34,
                        display: "flex",
                        gap: 6,
                        zIndex: 5,
                      }}
                    >
                      <button
                        type="button"
                        title="Mark as Album Cover Photo"
                        onClick={() => toggleCover(photo.id)}
                        style={{
                          padding: "3px 8px",
                          borderRadius: 999,
                          border: coverSet.has(photo.id)
                            ? "1px solid #facc15"
                            : "1px solid rgba(255,255,255,0.28)",
                          background: coverSet.has(photo.id)
                            ? "#facc15"
                            : "rgba(0,0,0,0.62)",
                          color: coverSet.has(photo.id) ? "#000" : "#fff",
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        {coverSet.has(photo.id) ? "\u2605 Cover" : "\u2606 Cover"}
                      </button>

                      <button
                        type="button"
                        title={photoNotes[photo.id] || "Add note for studio"}
                        onClick={() => openPhotoNoteModal(photo)}
                        style={{
                          padding: "3px 8px",
                          borderRadius: 999,
                          border: photoNotes[photo.id]
                            ? "1px solid #38bdf8"
                            : "1px solid rgba(255,255,255,0.28)",
                          background: photoNotes[photo.id]
                            ? "rgba(14,165,233,0.85)"
                            : "rgba(0,0,0,0.62)",
                          color: "#fff",
                          fontSize: 11,
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        {photoNotes[photo.id] ? "Note \u2713" : "+ Note"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Infinite Scroll Trigger + Load More Button */}
            {renderedCount < visiblePhotos.length ? (
              <div
                ref={loadMoreRef}
                style={{
                  textAlign: "center",
                  padding: "24px 0 120px",
                }}
              >
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() =>
                    setRenderedCount((prev) =>
                      Math.min(prev + LOAD_MORE_STEP * 2, visiblePhotos.length)
                    )
                  }
                >
                  Load More Photos ({visiblePhotos.length - renderedCount}{" "}
                  remaining)
                </button>
              </div>
            ) : (
              <div style={{ paddingBottom: 110 }} />
            )}
          </>
        )}

        {viewerPhoto && viewerIndex !== null && (
          <div
            role="dialog"
            aria-modal="true"
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null) return;
              const endX = e.changedTouches[0]?.clientX;
              if (endX === undefined) {
                touchStartX.current = null;
                return;
              }
              const difference = endX - touchStartX.current;
              if (Math.abs(difference) > 50) {
                if (difference > 0) {
                  previousPhoto();
                } else {
                  nextPhoto();
                }
              }
              touchStartX.current = null;
            }}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 5000,
              background: "rgba(0,0,0,.94)",
              backdropFilter: "blur(18px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 20,
              touchAction: "pan-y",
            }}
          >
            <button
              type="button"
              onClick={closeViewer}
              className="btn btn-ghost"
              aria-label="Close viewer"
              style={{
                position: "absolute",
                top: 18,
                right: 18,
                zIndex: 10,
              }}
            >
              ✕ Close
            </button>

            {photos.length > 1 && (
              <button
                type="button"
                onClick={previousPhoto}
                className="btn btn-ghost"
                aria-label="Previous photo"
                style={{
                  position: "absolute",
                  left: 18,
                  top: "50%",
                  transform: "translateY(-50%)",
                  zIndex: 10,
                  fontSize: 26,
                }}
              >
                ‹
              </button>
            )}

            <div
              style={{
                width: "100%",
                height: "100%",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 12,
              }}
            >
              <img
                src={`/api/gallery/photos/${viewerPhoto.id}`}
                alt={viewerPhoto.fileName}
                draggable={false}
                style={{
                  maxWidth: "100%",
                  maxHeight: "calc(100vh - 220px)",
                  objectFit: "contain",
                  borderRadius: 12,
                  userSelect: "none",
                }}
              />

              <div
                style={{
                  display: "flex",
                  gap: 8,
                  flexWrap: "wrap",
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <div
                  className="glass"
                  style={{
                    padding: "8px 14px",
                    borderRadius: 999,
                    maxWidth: "calc(100vw - 40px)",
                    display: "flex",
                    gap: 10,
                    alignItems: "center",
                  }}
                >
                  <span
                    style={{
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {viewerPhoto.fileName}
                  </span>

                  <span className="muted">
                    {viewerIndex + 1} / {photos.length}
                  </span>
                </div>

                <button
                  type="button"
                  className={selectedSet.has(viewerPhoto.id) ? "btn btn-primary" : "btn btn-ghost"}
                  onClick={() => toggle(viewerPhoto.id)}
                >
                  {selectedSet.has(viewerPhoto.id) ? "\u2713 Selected" : "+ Select"}
                </button>

                <button
                  type="button"
                  className={coverSet.has(viewerPhoto.id) ? "btn btn-primary" : "btn btn-ghost"}
                  onClick={() => toggleCover(viewerPhoto.id)}
                >
                  {coverSet.has(viewerPhoto.id) ? "\u2605 Cover" : "\u2606 Cover"}
                </button>

                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => openPhotoNoteModal(viewerPhoto)}
                >
                  {photoNotes[viewerPhoto.id] ? "Edit Note" : "+ Note"}
                </button>

                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => void toggleFavorite(viewerPhoto.id)}
                >
                  {favoriteSet.has(viewerPhoto.id)
                    ? "♥ Favorited"
                    : "♡ Favorite"}
                </button>

                {event.allowPhotoSharing && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => void sharePhoto(viewerPhoto)}
                  >
                    📤 Share Photo
                  </button>
                )}

                {event.allowPhotoSharing && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => void openPhotoQr(viewerPhoto)}
                  >
                    ▦ QR
                  </button>
                )}

                {event.allowOptimizedDownload && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => void downloadPhoto(viewerPhoto)}
                  >
                    ⬇ Download
                  </button>
                )}

                <button
                  type="button"
                  className={
                    slideshowActive ? "btn btn-primary" : "btn btn-ghost"
                  }
                  onClick={() => {
                    if (slideshowActive) {
                      stopSlideshow();
                    } else {
                      setSlideshowActive(true);
                    }
                  }}
                >
                  {slideshowActive ? "⏸ Pause" : "▶ Play"}
                </button>
              </div>
            </div>

            {photos.length > 1 && (
              <button
                type="button"
                onClick={nextPhoto}
                className="btn btn-ghost"
                aria-label="Next photo"
                style={{
                  position: "absolute",
                  right: 18,
                  top: "50%",
                  transform: "translateY(-50%)",
                  zIndex: 10,
                  fontSize: 26,
                }}
              >
                ›
              </button>
            )}
          </div>
        )}

        {photos.length > 0 && (
          <div
            className="toolbar glass gold"
            style={{
              position: "fixed",
              left: "50%",
              transform: "translateX(-50%)",
              bottom: 18,
              zIndex: 1000,
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "center",
              gap: 8,
              maxWidth: "calc(100vw - 24px)",
            }}
          >
            <button type="button" className="btn btn-ghost" onClick={selectAll}>
              Select All
            </button>

            <button
              type="button"
              className="btn btn-ghost"
              disabled={!count}
              onClick={() => { if (window.confirm(`Clear all ${count} selected photos?`)) { setSelected([]); setCoverIds([]); setPhotoNotes({}); } }}
            >
              Clear ({count})
            </button>

            <button
              type="button"
              className="btn btn-ghost"
              disabled={!count}
              onClick={() => setShowAlbumSelection(true)}
            >
              📖 Album Selection{count ? ` (${count})` : ""}
            </button>

            <button
              type="button"
              className="btn btn-ghost"
              disabled={visiblePhotos.length === 0}
              onClick={startSlideshow}
            >
              ▶ Slideshow
            </button>

            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setShowGalleryInfo(true)}
            >
              Gallery Info
            </button>

            {event.allowGallerySharing && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => void copyGalleryLink()}
              >
                🔗 Copy Link
              </button>
            )}

            {event.allowGallerySharing && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={openGalleryQr}
              >
                ▦ QR Code
              </button>
            )}

            {event.allowGallerySharing && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={shareGallery}
              >
                Share Gallery
              </button>
            )}

            {event.allowPhotoSharing && (
              <button
                type="button"
                className="btn btn-primary"
                disabled={!count}
                onClick={shareSelected}
              >
                Share Selected{count ? ` (${count})` : ""}
              </button>
            )}
          </div>
        )}

        {/* QR SHARING */}
        {showQr && qrUrl && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="QR sharing"
            onClick={() => setShowQr(false)}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 6000,
              background: "rgba(0,0,0,.86)",
              backdropFilter: "blur(18px)",
              display: "grid",
              placeItems: "center",
              padding: 20,
            }}
          >
            <div
              className="glass gold card"
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "min(520px, 100%)",
                maxHeight: "calc(100vh - 40px)",
                overflowY: "auto",
                padding: 24,
                textAlign: "center",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: 12,
                  marginBottom: 18,
                  textAlign: "left",
                }}
              >
                <div>
                  <p className="gold-text" style={{ marginBottom: 6 }}>
                    QR Sharing
                  </p>
                  <h2 style={{ margin: 0 }}>{qrTitle || "Share Link"}</h2>
                </div>

                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setShowQr(false)}
                >
                  ✕ Close
                </button>
              </div>

              <div
                style={{
                  display: "grid",
                  placeItems: "center",
                  background: "#fff",
                  borderRadius: 18,
                  padding: 16,
                  margin: "0 auto 16px",
                  width: "min(340px, 100%)",
                }}
              >
                <img
                  src={`/api/gallery/qr?url=${encodeURIComponent(qrUrl)}`}
                  alt={`QR code for ${qrTitle || "shared link"}`}
                  style={{ width: "100%", height: "auto", display: "block" }}
                />
              </div>

              <div
                className="glass"
                style={{
                  padding: 12,
                  borderRadius: 14,
                  marginBottom: 16,
                  textAlign: "left",
                  overflowWrap: "anywhere",
                }}
              >
                <small className="muted">Share Link</small>
                <div style={{ marginTop: 4, fontSize: 13 }}>{qrUrl}</div>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  gap: 8,
                  flexWrap: "wrap",
                }}
              >
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => void copyQrLink()}
                >
                  🔗 Copy Link
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setShowQr(false)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ALBUM SELECTION */}
        {showAlbumSelection && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Submit album selection"
            onClick={() => {
              if (!albumSubmitting) setShowAlbumSelection(false);
            }}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 4600,
              background: "rgba(0,0,0,.84)",
              backdropFilter: "blur(16px)",
              display: "grid",
              placeItems: "center",
              padding: 20,
            }}
          >
            <div
              className="glass gold card"
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "min(620px, 100%)",
                maxHeight: "calc(100vh - 40px)",
                overflowY: "auto",
                padding: 24,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  marginBottom: 18,
                }}
              >
                <div>
                  <p className="gold-text" style={{ marginBottom: 6 }}>
                    Album Selection
                  </p>
                  <h2 style={{ margin: 0 }}>
                    {submittedReceipt ? "Selection Submitted!" : "Submit Selected Photos"}
                  </h2>
                </div>

                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={albumSubmitting}
                  onClick={() => setShowAlbumSelection(false)}
                >
                  {"\u2715"} Close
                </button>
              </div>

              {submittedReceipt ? (
                <div style={{ display: "grid", gap: 14 }}>
                  <div
                    className="glass"
                    style={{
                      padding: 16,
                      borderRadius: 14,
                      border: "1px solid rgba(52,211,153,0.45)",
                      background: "rgba(16,185,129,0.12)",
                    }}
                  >
                    <strong style={{ color: "#6ee7b7", fontSize: 16 }}>
                      {"\u2713"} Thank you, {albumClientName}!
                    </strong>
                    <p className="muted" style={{ margin: "8px 0 0", fontSize: 13 }}>
                      Aapki <strong>{submittedReceipt.count} photos</strong> (
                      {submittedReceipt.covers} Cover, {submittedReceipt.notesCount} Photo Notes)
                      studio ko successfully bhej di gayi hain.
                    </p>
                  </div>

                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    <a
                      className="btn btn-primary"
                      target="_blank"
                      rel="noreferrer"
                      href={`https://wa.me/${(event.studioWhatsapp || "919752579532").replace(/\D/g, "")}?text=${encodeURIComponent(
                        `Namaste ${event.studioName || "Suraj Studio Mohandra"}! Maine *${event.eventName}* ke liye *${submittedReceipt.count} photos* (${submittedReceipt.covers} cover) album selection mein submit kar di hain.\nName: ${albumClientName}\nPhone: ${albumPhone}${
                          clientRemarks.trim() ? `\nNote: ${clientRemarks.trim()}` : ""
                        }`
                      )}`}
                    >
                      Notify Studio on WhatsApp
                    </a>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => setShowAlbumSelection(false)}
                    >
                      Back to Gallery
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Quota & Tags Summary */}
                  <div
                    className="glass"
                    style={{
                      padding: 14,
                      marginBottom: 14,
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
                      gap: 10,
                    }}
                  >
                    <div>
                      <small className="muted">Selected</small>
                      <div style={{ fontSize: 18, fontWeight: 800 }}>
                        {selected.length} / {quotaLimit}
                      </div>
                    </div>
                    <div>
                      <small className="muted">Cover Tagged</small>
                      <div style={{ fontSize: 18, fontWeight: 700, color: "#facc15" }}>
                        {coverIds.filter((id) => selectedSet.has(id)).length}
                      </div>
                    </div>
                    <div>
                      <small className="muted">Photo Notes</small>
                      <div style={{ fontSize: 18, fontWeight: 700, color: "#7dd3fc" }}>
                        {notesCount}
                      </div>
                    </div>
                    {extraCount > 0 && (
                      <div>
                        <small className="muted">Extra Estimate</small>
                        <div style={{ fontSize: 16, fontWeight: 700, color: "#fbbf24" }}>
                          +{extraCount} (\u20B9{extraCharge.toLocaleString("en-IN")})
                        </div>
                      </div>
                    )}
                  </div>

                  <div style={{ display: "grid", gap: 14 }}>
                    <label style={{ display: "grid", gap: 7 }}>
                      <span>Client Name *</span>
                      <input
                        type="text"
                        value={albumClientName}
                        disabled={albumSubmitting}
                        maxLength={120}
                        autoComplete="name"
                        onChange={(e) => setAlbumClientName(e.target.value)}
                        placeholder="Enter client name"
                        className="glass"
                        style={{
                          width: "100%",
                          minHeight: 44,
                          border: "1px solid rgba(255,255,255,.14)",
                          borderRadius: 12,
                          padding: "10px 12px",
                          color: "inherit",
                        }}
                      />
                    </label>

                    <label style={{ display: "grid", gap: 7 }}>
                      <span>WhatsApp / Phone Number *</span>
                      <input
                        type="tel"
                        value={albumPhone}
                        disabled={albumSubmitting}
                        maxLength={20}
                        autoComplete="tel"
                        inputMode="tel"
                        onChange={(e) => setAlbumPhone(e.target.value)}
                        placeholder="Enter 10-digit mobile number"
                        className="glass"
                        style={{
                          width: "100%",
                          minHeight: 44,
                          border: "1px solid rgba(255,255,255,.14)",
                          borderRadius: 12,
                          padding: "10px 12px",
                          color: "inherit",
                        }}
                      />
                    </label>

                    <label style={{ display: "grid", gap: 7 }}>
                      <span>Overall Album Note / Instructions (Optional)</span>
                      <textarea
                        rows={3}
                        value={clientRemarks}
                        disabled={albumSubmitting}
                        maxLength={1000}
                        onChange={(e) => setClientRemarks(e.target.value)}
                        placeholder="e.g. Front cover par couple name spelling, glossy sheets, ya koi special instruction..."
                        className="glass"
                        style={{
                          width: "100%",
                          border: "1px solid rgba(255,255,255,.14)",
                          borderRadius: 12,
                          padding: "10px 12px",
                          color: "inherit",
                        }}
                      />
                    </label>
                  </div>

                  <p className="muted" style={{ marginTop: 12, marginBottom: 16, fontSize: 13 }}>
                    Aapki selection, Cover photos aur saare photo notes seedha studio dashboard par
                    album designing ke liye chale jayenge.
                  </p>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "flex-end",
                      gap: 8,
                      flexWrap: "wrap",
                    }}
                  >
                    <button
                      type="button"
                      className="btn btn-ghost"
                      disabled={albumSubmitting}
                      onClick={() => setShowAlbumSelection(false)}
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={albumSubmitting || selected.length === 0}
                      onClick={() => void submitAlbumSelection()}
                    >
                      {albumSubmitting
                        ? "Submitting..."
                        : `Submit ${selected.length} Photo${
                            selected.length !== 1 ? "s" : ""
                          }`}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* PER-PHOTO NOTE & COVER MODAL */}
        {noteModalPhoto && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Photo note"
            onClick={() => setNoteModalPhoto(null)}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 5500,
              background: "rgba(0,0,0,.85)",
              backdropFilter: "blur(14px)",
              display: "grid",
              placeItems: "center",
              padding: 20,
            }}
          >
            <div
              className="glass gold card"
              onClick={(e) => e.stopPropagation()}
              style={{ width: "min(480px, 100%)", padding: 20, display: "grid", gap: 12 }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <p className="gold-text" style={{ margin: 0, fontSize: 12 }}>
                    Photo Note / Retouch Request
                  </p>
                  <strong style={{ fontSize: 14 }}>{noteModalPhoto.fileName}</strong>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setNoteModalPhoto(null)}
                >
                  {"\u2715"}
                </button>
              </div>

              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {QUICK_PHOTO_NOTES.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    className="btn btn-ghost"
                    style={{ padding: "4px 10px", fontSize: 11 }}
                    onClick={() =>
                      setNoteDraftText((prev) =>
                        prev.trim() ? `${prev.trim()}, ${chip}` : chip
                      )
                    }
                  >
                    + {chip}
                  </button>
                ))}
              </div>

              <textarea
                rows={3}
                value={noteDraftText}
                maxLength={300}
                onChange={(e) => setNoteDraftText(e.target.value)}
                placeholder="Is photo ke liye koi note likhein (e.g. Front cover, background clean karna hai)..."
                className="glass"
                style={{
                  width: "100%",
                  border: "1px solid rgba(255,255,255,.18)",
                  borderRadius: 12,
                  padding: 10,
                  color: "inherit",
                  fontSize: 13,
                }}
              />

              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <button
                  type="button"
                  className={coverSet.has(noteModalPhoto.id) ? "btn btn-primary" : "btn btn-ghost"}
                  onClick={() => toggleCover(noteModalPhoto.id)}
                  style={{ fontSize: 12 }}
                >
                  {coverSet.has(noteModalPhoto.id) ? "\u2605 Marked as Cover" : "\u2606 Mark as Cover"}
                </button>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => setNoteModalPhoto(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={savePhotoNoteModal}
                  >
                    Save Note
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* GALLERY INFO */}
        {showGalleryInfo && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Gallery information"
            onClick={() => setShowGalleryInfo(false)}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 4500,
              background: "rgba(0,0,0,.78)",
              backdropFilter: "blur(16px)",
              display: "grid",
              placeItems: "center",
              padding: 20,
            }}
          >
            <div
              className="glass gold card"
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "min(680px, 100%)",
                maxHeight: "calc(100vh - 40px)",
                overflowY: "auto",
                padding: 24,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                  marginBottom: 20,
                }}
              >
                <div>
                  <p className="gold-text" style={{ marginBottom: 6 }}>
                    Gallery Information
                  </p>
                  <h2 style={{ margin: 0 }}>{event.eventName}</h2>
                </div>

                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setShowGalleryInfo(false)}
                >
                  ✕ Close
                </button>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                  gap: 12,
                }}
              >
                {event.eventCode && (
                  <div className="glass" style={{ padding: 14 }}>
                    <small className="muted">Event Code</small>
                    <div>{event.eventCode}</div>
                  </div>
                )}
                {event.eventType && (
                  <div className="glass" style={{ padding: 14 }}>
                    <small className="muted">Event Type</small>
                    <div>{event.eventType}</div>
                  </div>
                )}
                {event.brideName && (
                  <div className="glass" style={{ padding: 14 }}>
                    <small className="muted">Bride</small>
                    <div>{event.brideName}</div>
                  </div>
                )}
                {event.groomName && (
                  <div className="glass" style={{ padding: 14 }}>
                    <small className="muted">Groom</small>
                    <div>{event.groomName}</div>
                  </div>
                )}
                {event.clientName && (
                  <div className="glass" style={{ padding: 14 }}>
                    <small className="muted">Client</small>
                    <div>{event.clientName}</div>
                  </div>
                )}
                {event.eventDate && (
                  <div className="glass" style={{ padding: 14 }}>
                    <small className="muted">Event Date</small>
                    <div>
                      {new Date(event.eventDate).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </div>
                  </div>
                )}
                {event.location && (
                  <div className="glass" style={{ padding: 14 }}>
                    <small className="muted">Location</small>
                    <div>{event.location}</div>
                  </div>
                )}
                <div className="glass" style={{ padding: 14 }}>
                  <small className="muted">Photos</small>
                  <div>{photos.length}</div>
                </div>
                <div className="glass" style={{ padding: 14 }}>
                  <small className="muted">Favorites</small>
                  <div>{favorites.length}</div>
                </div>
                <div className="glass" style={{ padding: 14 }}>
                  <small className="muted">Selected</small>
                  <div>{count}</div>
                </div>
              </div>

              {event.description && (
                <div className="glass" style={{ padding: 16, marginTop: 14 }}>
                  <small className="muted">Description</small>
                  <p style={{ marginBottom: 0 }}>{event.description}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {message && (
          <div
            className="glass gold card"
            style={{
              position: "fixed",
              right: 18,
              bottom: 100,
              zIndex: 1100,
              padding: "12px 16px",
              maxWidth: 340,
            }}
          >
            <small>{message}</small>
          </div>
        )}
        {isPrivateSelfieMode && selfieMatchIds === null && (
          <div className="glass gold card" style={{ padding: 28, textAlign: "center", marginBottom: 20 }}>
            <h2 style={{ marginTop: 0 }}>Private AI Selfie Gallery</h2>
            <p className="muted">Privacy ke liye sirf aapki photos dikhayi jayengi. Apni ek selfie lekar turant apni photos dekhein.</p>
            <button type="button" className="btn btn-primary" onClick={() => setShowSelfieModal(true)}>
              Take Selfie & Find My Photos
            </button>
          </div>
        )}

        <SelfieSearchModal
          open={showSelfieModal}
          onClose={() => setShowSelfieModal(false)}
          eventId={event.id}
          eventName={event.eventName}
          requireLead={event.aiRequireLead !== false}
          canDismiss={!isPrivateSelfieMode || selfieMatchIds !== null}
          onMatchResult={(ids, name) => {
            setSelfieMatchIds(ids);
            setSelfieGuestLabel(name);
            setFilterMode("all");
            setMessage(`AI found ${ids.length} photo(s) for ${name}!`);
          }}
        />
      </div>
    </main>
  );
}
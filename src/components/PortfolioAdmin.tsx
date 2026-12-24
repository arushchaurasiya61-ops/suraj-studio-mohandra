"use client";

import { useState } from "react";

export type AdminPortfolioItem = {
  id: string;
  title: string;
  category: string;
  imageUrl: string;
  active: boolean;
  sortOrder: number;
};

export type GalleryPhotoOption = {
  id: string;
  fileName: string;
  category: string;
  eventName: string;
};

const CATEGORY_OPTIONS = [
  "Wedding",
  "Pre-Wedding",
  "Engagement",
  "Haldi",
  "Mehndi",
  "Reception",
  "Bridal",
  "Groom",
  "Couple",
  "Birthday",
  "Baby",
  "Portrait",
  "Outdoor",
  "Studio",
  "Drone",
  "Films",
];

export function PortfolioAdmin({
  initialItems,
  galleryPhotos,
}: {
  initialItems: AdminPortfolioItem[];
  galleryPhotos: GalleryPhotoOption[];
}) {
  const [items, setItems] = useState<AdminPortfolioItem[]>(initialItems);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(CATEGORY_OPTIONS[0]);
  const [imageUrl, setImageUrl] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [saving, setSaving] = useState(false);

  function addItemToState(item: AdminPortfolioItem) {
    setItems((prev) => [item, ...prev]);
  }

  async function createItem(payload: { title: string; category: string; imageUrl: string }) {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/portfolio", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to add portfolio item.");
      addItemToState(data.item);
      setMessage(`Added "${data.item.title}" to the public portfolio.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to add portfolio item.");
    } finally {
      setSaving(false);
    }
  }

  async function submitForm(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await createItem({
      title: title.trim(),
      category: category.trim(),
      imageUrl: imageUrl.trim(),
    });
    setTitle("");
    setImageUrl("");
  }

  async function toggleActive(item: AdminPortfolioItem) {
    setBusyId(item.id);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/portfolio/${item.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ active: !item.active }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update item.");
      setItems((prev) => prev.map((row) => (row.id === item.id ? data.item : row)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update item.");
    } finally {
      setBusyId("");
    }
  }

  async function removeItem(item: AdminPortfolioItem) {
    if (!window.confirm(`Remove "${item.title}" from the portfolio?`)) return;
    setBusyId(item.id);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/portfolio/${item.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to delete item.");
      setItems((prev) => prev.filter((row) => row.id !== item.id));
      setMessage(`Removed "${item.title}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete item.");
    } finally {
      setBusyId("");
    }
  }

  const usedPhotos = new Set(items.map((item) => item.imageUrl));

  return (
    <>
      {message && <div className="notice success-notice">{message}</div>}
      {error && <div className="notice error-notice">{error}</div>}

      <div className="glass gold card" style={{ padding: 22, marginBottom: 24 }}>
        <h3 style={{ marginTop: 0 }}>Add a portfolio item</h3>
        <form className="form" onSubmit={submitForm}>
          <div className="form-grid two-col">
            <label>
              Title
              <input
                className="input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Wedding Stories"
                required
              />
            </label>
            <label>
              Category
              <input
                className="input"
                list="portfolio-category-options"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Wedding"
                required
              />
              <datalist id="portfolio-category-options">
                {CATEGORY_OPTIONS.map((option) => (
                  <option key={option} value={option} />
                ))}
              </datalist>
            </label>
          </div>
          <label>
            Image URL
            <input
              className="input"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="/api/gallery/photos/... or https://..."
              required
            />
          </label>
          <div>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? "Saving…" : "Add to Portfolio"}
            </button>
          </div>
        </form>
      </div>

      <h3>Current portfolio ({items.length})</h3>
      {items.length === 0 ? (
        <div className="glass gold card" style={{ padding: 22 }}>
          <p className="muted" style={{ margin: 0 }}>
            No curated portfolio items yet. The public Portfolio page currently shows the latest photos from public
            galleries.
          </p>
        </div>
      ) : (
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", marginBottom: 28 }}>
          {items.map((item) => (
            <div className="glass gold card" key={item.id} style={{ padding: 14, opacity: item.active ? 1 : 0.55 }}>
              <div
                style={{
                  position: "relative",
                  aspectRatio: "4 / 3",
                  borderRadius: 14,
                  overflow: "hidden",
                  background: "#111",
                  marginBottom: 10,
                }}
              >
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                />
              </div>
              <strong>{item.title}</strong>
              <div className="muted tiny" style={{ marginBottom: 10 }}>
                {item.category} • {item.active ? "Active" : "Hidden"}
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn btn-ghost small-btn"
                  onClick={() => toggleActive(item)}
                  disabled={busyId === item.id}
                >
                  {item.active ? "Hide" : "Show"}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost small-btn"
                  onClick={() => removeItem(item)}
                  disabled={busyId === item.id}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <h3>Pick from public gallery photos ({galleryPhotos.length})</h3>
      {galleryPhotos.length === 0 ? (
        <div className="glass gold card" style={{ padding: 22 }}>
          <p className="muted" style={{ margin: 0 }}>
            No public gallery photos found yet.
          </p>
        </div>
      ) : (
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
          {galleryPhotos.map((photo) => {
            const imageUrl = `/api/gallery/photos/${encodeURIComponent(photo.id)}`;
            const added = usedPhotos.has(imageUrl);

            return (
              <div className="glass gold card" key={photo.id} style={{ padding: 10 }}>
                <div
                  style={{
                    position: "relative",
                    aspectRatio: "1 / 1",
                    borderRadius: 12,
                    overflow: "hidden",
                    background: "#111",
                    marginBottom: 8,
                  }}
                >
                  <img
                    src={`${imageUrl}?thumb=1`}
                    alt={photo.fileName}
                    loading="lazy"
                    style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                  />
                </div>
                <div className="tiny muted" style={{ marginBottom: 8 }}>
                  {photo.fileName} • {photo.category}
                  {photo.eventName ? ` • ${photo.eventName}` : ""}
                </div>
                <button
                  type="button"
                  className="btn btn-ghost small-btn"
                  disabled={saving || added}
                  onClick={() =>
                    createItem({
                      title: photo.fileName,
                      category: photo.category,
                      imageUrl,
                    })
                  }
                >
                  {added ? "In portfolio" : "Add to Portfolio"}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

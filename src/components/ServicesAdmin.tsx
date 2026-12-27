"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Database,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  GripVertical,
  Phone,
  Plus,
  Save,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  SERVICE_CATEGORIES,
  type StudioServiceItem,
} from "@/lib/default-services";

interface EditorDraft {
  id?: string;
  name: string;
  category: string;
  priceLabel: string;
  description: string;
  active: boolean;
  featured: boolean;
}

const EMPTY_DRAFT: EditorDraft = {
  name: "",
  category: "Wedding & Events",
  priceLabel: "",
  description:
    "Professional studio service with enquiry, booking and delivery support.",
  active: true,
  featured: false,
};

export function ServicesAdmin({
  initialServices,
  initialWhatsapp,
}: {
  initialServices: StudioServiceItem[];
  initialWhatsapp: string;
}) {
  const [services, setServices] = useState<StudioServiceItem[]>(initialServices);
  const [whatsapp, setWhatsapp] = useState(initialWhatsapp);
  const [savingWa, setSavingWa] = useState(false);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "hidden" | "featured">("all");

  const [seeding, setSeeding] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [orderDirty, setOrderDirty] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<EditorDraft>(EMPTY_DRAFT);
  const [savingDraft, setSavingDraft] = useState(false);

  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const [toast, setToast] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((s) => {
      if (categoryFilter !== "all" && s.category !== categoryFilter) return false;
      if (statusFilter === "active" && !s.active) return false;
      if (statusFilter === "hidden" && s.active) return false;
      if (statusFilter === "featured" && !s.featured) return false;
      if (q) {
        const hay = `${s.name} ${s.category} ${s.description} ${s.priceLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [services, search, categoryFilter, statusFilter]);

  const canDrag =
    !search.trim() && categoryFilter === "all" && statusFilter === "all";

  async function handleSeedDefaults() {
    setSeeding(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "seed_defaults" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Import failed");
      setServices(data.services || []);
      notify(
        data.insertedCount > 0
          ? `${data.insertedCount} default studio services Supabase mein import ho gayin!`
          : "Saari default services pehle se database mein maujood hain."
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Import failed");
    } finally {
      setSeeding(false);
    }
  }

  async function handleSaveWhatsapp() {
    setSavingWa(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/services", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ whatsappNumber: whatsapp }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save WhatsApp number");
      notify("Services page WhatsApp number update ho gaya!");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save WhatsApp");
    } finally {
      setSavingWa(false);
    }
  }

  function openAddModal() {
    setDraft(EMPTY_DRAFT);
    setModalOpen(true);
  }

  function openEditModal(svc: StudioServiceItem) {
    setDraft({
      id: svc.id,
      name: svc.name,
      category: svc.category || "Wedding & Events",
      priceLabel: svc.priceLabel || "",
      description: svc.description || "",
      active: svc.active,
      featured: svc.featured,
    });
    setModalOpen(true);
  }

  async function handleSaveDraft(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.name.trim()) return;
    setSavingDraft(true);
    setErrorMsg("");

    try {
      if (draft.id) {
        const res = await fetch(`/api/admin/services/${draft.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: draft.name,
            category: draft.category,
            priceLabel: draft.priceLabel,
            description: draft.description,
            active: draft.active,
            featured: draft.featured,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Update failed");
        setServices((prev) =>
          prev.map((s) =>
            s.id === draft.id
              ? {
                  ...s,
                  name: draft.name.trim(),
                  category: draft.category,
                  priceLabel: draft.priceLabel.trim(),
                  description: draft.description.trim(),
                  active: draft.active,
                  featured: draft.featured,
                }
              : s
          )
        );
        notify(`Updated "${draft.name.trim()}"`);
      } else {
        const res = await fetch("/api/admin/services", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: draft.name,
            category: draft.category,
            priceLabel: draft.priceLabel,
            description: draft.description,
            active: draft.active,
            featured: draft.featured,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Create failed");
        setServices((prev) => [...prev, data.service]);
        notify(`Added new service "${draft.name.trim()}"`);
      }
      setModalOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not save service");
    } finally {
      setSavingDraft(false);
    }
  }

  async function toggleField(
    svc: StudioServiceItem,
    field: "active" | "featured"
  ) {
    setBusyId(svc.id);
    setErrorMsg("");
    const nextVal = !svc[field];
    try {
      const res = await fetch(`/api/admin/services/${svc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: nextVal }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Toggle failed");
      setServices((prev) =>
        prev.map((s) => (s.id === svc.id ? { ...s, [field]: nextVal } : s))
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusyId(null);
    }
  }

  async function deleteService(svc: StudioServiceItem) {
    if (!window.confirm(`Delete service "${svc.name}" permanently?`)) return;
    setBusyId(svc.id);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/admin/services/${svc.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      setServices((prev) => prev.filter((s) => s.id !== svc.id));
      notify(`Deleted "${svc.name}"`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setBusyId(null);
    }
  }

  function handleDropReorder(fromId: string, toId: string) {
    if (fromId === toId) return;
    const fromIdx = services.findIndex((s) => s.id === fromId);
    const toIdx = services.findIndex((s) => s.id === toId);
    if (fromIdx < 0 || toIdx < 0) return;
    const copy = [...services];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    setServices(copy);
    setOrderDirty(true);
  }

  async function handleSaveOrder() {
    setSavingOrder(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/services", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: services.map((s) => s.id) }),
      });
      if (!res.ok) throw new Error("Could not save order");
      setOrderDirty(false);
      notify("Services ka naya order live website par save ho gaya!");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Order save failed");
    } finally {
      setSavingOrder(false);
    }
  }

  const activeCount = services.filter((s) => s.active).length;
  const hiddenCount = services.length - activeCount;
  const featuredCount = services.filter((s) => s.featured).length;

  return (
    <div className="space-y-5">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="glass gold p-4 rounded-xl">
          <div className="text-xs uppercase tracking-wider muted">Total Services</div>
          <div className="text-2xl font-semibold mt-1">{services.length}</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-xs uppercase tracking-wider muted">Live on Website</div>
          <div className="text-2xl font-semibold mt-1 text-emerald-400">{activeCount}</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-xs uppercase tracking-wider muted">Hidden</div>
          <div className="text-2xl font-semibold mt-1 text-neutral-400">{hiddenCount}</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-xs uppercase tracking-wider muted">Featured</div>
          <div className="text-2xl font-semibold mt-1 text-amber-300">{featuredCount}</div>
        </div>
      </div>

      {/* Top Action Bar: Add + Seed + WhatsApp Number */}
      <div className="glass gold p-4 rounded-xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openAddModal}
            className="flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold px-3.5 py-2 text-xs transition"
          >
            <Plus className="w-4 h-4" /> Add New Service
          </button>

          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleSeedDefaults()}
            className="flex items-center gap-1.5 rounded-lg border border-amber-400/45 text-amber-200 hover:bg-amber-500/10 px-3 py-2 text-xs transition"
          >
            <Database className="w-3.5 h-3.5" />
            {seeding ? "Importing..." : "Import Default 51 Services"}
          </button>

          {orderDirty && (
            <button
              type="button"
              disabled={savingOrder}
              onClick={() => void handleSaveOrder()}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-3.5 py-2 text-xs transition"
            >
              <Save className="w-3.5 h-3.5" />
              {savingOrder ? "Saving Order..." : "Save Drag Order"}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs">
            <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="muted">WA:</span>
            <input
              type="text"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="919752579532"
              className="w-28 bg-transparent text-white outline-none"
            />
          </div>
          <button
            type="button"
            disabled={savingWa}
            onClick={() => void handleSaveWhatsapp()}
            className="rounded-lg border border-white/15 hover:border-amber-400/50 px-2.5 py-1.5 text-xs text-neutral-200"
          >
            {savingWa ? "Saving..." : "Save WA"}
          </button>
          <Link
            href="/services"
            target="_blank"
            className="flex items-center gap-1 rounded-lg border border-white/15 hover:border-amber-400/50 px-2.5 py-1.5 text-xs text-neutral-200"
          >
            Live Page <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="glass gold p-3.5 rounded-xl flex flex-wrap items-center gap-3">
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="bg-black/60 border border-amber-500/30 rounded-lg px-3 py-2 text-xs text-white"
        >
          <option value="all">All Categories</option>
          {SERVICE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as "all" | "active" | "hidden" | "featured")
          }
          className="bg-black/60 border border-amber-500/30 rounded-lg px-3 py-2 text-xs text-white"
        >
          <option value="all">All Status</option>
          <option value="active">Active Only</option>
          <option value="hidden">Hidden Only</option>
          <option value="featured">Featured Only</option>
        </select>

        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search service name, category, or rate..."
            className="w-full bg-black/50 border border-amber-500/30 rounded-lg pl-8 pr-3 py-2 text-xs text-white"
          />
        </div>

        {canDrag && services.length > 1 && (
          <span className="text-[11px] muted">
            Tip: Cursor se drag karke order badal sakte hain.
          </span>
        )}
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

      {/* Services List */}
      {services.length === 0 ? (
        <div className="glass gold p-10 rounded-xl text-center space-y-3">
          <Sparkles className="w-9 h-9 mx-auto text-amber-400/70" />
          <h3 className="text-base font-semibold text-white">
            Supabase Services Table Abhi Khaali Hai
          </h3>
          <p className="text-xs muted max-w-md mx-auto">
            Public website abhi default 51 services dikha rahi hai. Unhe edit, price add, ya hide
            karne ke liye neeche click karke 1 second mein database mein import kar lein.
          </p>
          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleSeedDefaults()}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-semibold px-4 py-2.5 text-xs transition"
          >
            <Database className="w-4 h-4" />
            {seeding ? "Importing 51 Services..." : "Import Default 51 Services Now"}
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass gold p-8 rounded-xl text-center muted text-sm">
          No services match your filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {filtered.map((svc, idx) => {
            const isBusy = busyId === svc.id;
            return (
              <div
                key={svc.id}
                draggable={canDrag}
                onDragStart={(e) => {
                  if (!canDrag) return;
                  setDragId(svc.id);
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", svc.id);
                }}
                onDragOver={(e) => {
                  if (!canDrag) return;
                  e.preventDefault();
                  if (dragOverId !== svc.id) setDragOverId(svc.id);
                }}
                onDragLeave={() => {
                  if (dragOverId === svc.id) setDragOverId(null);
                }}
                onDrop={(e) => {
                  if (!canDrag) return;
                  e.preventDefault();
                  const fromId = dragId || e.dataTransfer.getData("text/plain");
                  if (fromId) handleDropReorder(fromId, svc.id);
                  setDragId(null);
                  setDragOverId(null);
                }}
                onDragEnd={() => {
                  setDragId(null);
                  setDragOverId(null);
                }}
                className={`glass gold p-4 rounded-xl border flex flex-col justify-between gap-3 transition-all ${
                  !svc.active ? "opacity-55 border-white/5" : "border-white/10"
                } ${
                  dragId === svc.id
                    ? "opacity-40 scale-[0.98]"
                    : dragOverId === svc.id && dragId !== svc.id
                      ? "border-amber-400 ring-2 ring-amber-400/70"
                      : "hover:border-amber-400/40"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      {canDrag && (
                        <span
                          title="Drag to reorder"
                          className="mt-0.5 text-neutral-500 hover:text-amber-300 cursor-grab active:cursor-grabbing shrink-0"
                        >
                          <GripVertical className="w-4 h-4" />
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] text-neutral-500">#{idx + 1}</span>
                          <h3 className="text-sm font-semibold text-white truncate">
                            {svc.name}
                          </h3>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap mt-1">
                          <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-neutral-300">
                            {svc.category}
                          </span>
                          {svc.priceLabel && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
                              {svc.priceLabel}
                            </span>
                          )}
                          {svc.featured && (
                            <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500 text-black font-bold">
                              FEATURED
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full shrink-0 ${
                        svc.active
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                          : "bg-neutral-500/20 text-neutral-400 border border-neutral-500/30"
                      }`}
                    >
                      {svc.active ? "Live" : "Hidden"}
                    </span>
                  </div>

                  <p className="text-xs text-neutral-300 line-clamp-2">
                    {svc.description}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openEditModal(svc)}
                      className="flex items-center gap-1 rounded-lg border border-white/15 hover:border-amber-400/50 px-2.5 py-1 text-[11px] text-neutral-200"
                    >
                      <Edit3 className="w-3 h-3" /> Edit
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void toggleField(svc, "active")}
                      title={svc.active ? "Hide from website" : "Show on website"}
                      className="flex items-center gap-1 rounded-lg border border-white/15 hover:border-amber-400/50 px-2 py-1 text-[11px] text-neutral-200"
                    >
                      {svc.active ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      {svc.active ? "Hide" : "Show"}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void toggleField(svc, "featured")}
                      title="Toggle Featured highlight"
                      className={`p-1.5 rounded-lg border transition ${
                        svc.featured
                          ? "bg-amber-500/25 border-amber-400 text-amber-300"
                          : "border-white/15 text-neutral-400 hover:border-white/30"
                      }`}
                    >
                      <Star className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void deleteService(svc)}
                    title="Delete service"
                    className="p-1.5 rounded-lg hover:bg-red-500/20 text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Service Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveDraft}
            className="glass gold rounded-2xl w-full max-w-lg p-5 space-y-4 border border-amber-500/40"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                {draft.id ? "Edit Studio Service" : "Add New Studio Service"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-neutral-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs muted block mb-1">Service Name *</label>
                <input
                  type="text"
                  required
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="e.g. 3D Wedding Flipbook / Drone Coverage"
                  className="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs muted block mb-1">Category</label>
                  <select
                    value={draft.category}
                    onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                    className="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                  >
                    {SERVICE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs muted block mb-1">
                    Starting Price / Rate (Optional)
                  </label>
                  <input
                    type="text"
                    value={draft.priceLabel}
                    onChange={(e) => setDraft({ ...draft, priceLabel: e.target.value })}
                    placeholder="e.g. Starting ₹15,000"
                    className="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs muted block mb-1">Description</label>
                <textarea
                  rows={3}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  placeholder="Short details shown on your website..."
                  className="w-full bg-black/60 border border-white/15 rounded-lg p-2.5 text-xs text-white"
                />
              </div>

              <div className="flex flex-wrap gap-4 pt-1 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.active}
                    onChange={(e) => setDraft({ ...draft, active: e.target.checked })}
                  />
                  Show on Public Website
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.featured}
                    onChange={(e) => setDraft({ ...draft, featured: e.target.checked })}
                  />
                  Mark as Featured
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingDraft}
                className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold text-xs"
              >
                {savingDraft ? "Saving..." : draft.id ? "Save Changes" : "Add Service"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Building2,
  Check,
  Database,
  Download,
  ExternalLink,
  HardDrive,
  Image as ImageIcon,
  RotateCcw,
  Save,
  Shield,
  Sliders,
  Upload,
  Wallet,
} from "lucide-react";
import type {
  StudioSettingsData,
  SystemHealthStats,
} from "@/lib/studio-settings";

type TabKey = "profile" | "gallery" | "billing" | "system";

async function optimizeLogoPng(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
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
      URL.revokeObjectURL(url);
      reject(new Error("Could not read logo file"));
    };
    img.src = url;
  });
}

export function SettingsAdmin({
  initialSettings,
  stats,
}: {
  initialSettings: StudioSettingsData;
  stats: SystemHealthStats;
}) {
  const [tab, setTab] = useState<TabKey>("profile");
  const [settings, setSettings] = useState<StudioSettingsData>(initialSettings);
  const [syncAllModules, setSyncAllModules] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  }

  async function handleSave(nextSettings: StudioSettingsData = settings) {
    setSaving(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settings: nextSettings,
          syncAllModules,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setSettings(data.settings);
      if (data.settings.profile.logoDataUrl && typeof window !== "undefined") {
        window.localStorage.setItem(
          "suraj_studio_qr_logo",
          data.settings.profile.logoDataUrl
        );
      }
      notify(
        syncAllModules
          ? "Settings save ho gayi & Flipbooks, Services aur Contact page par sync ho gayi!"
          : "Studio settings save ho gayi!"
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not save settings");
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    if (!window.confirm("Saari Studio Settings ko default values par reset karein?")) {
      return;
    }
    setSaving(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reset: true, syncAllModules: false }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Reset failed");
      setSettings(data.settings);
      notify("Default settings restored.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Reset failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogoUpload(file: File | undefined) {
    if (!file) return;
    setErrorMsg("");
    try {
      const dataUrl = await optimizeLogoPng(file);
      const next: StudioSettingsData = {
        ...settings,
        profile: { ...settings.profile, logoDataUrl: dataUrl },
      };
      setSettings(next);
      await handleSave(next);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Logo upload failed");
    }
  }

  const tabs: { id: TabKey; label: string; icon: React.ReactNode }[] = [
    { id: "profile", label: "Studio Profile & Sync", icon: <Building2 className="w-3.5 h-3.5" /> },
    { id: "gallery", label: "Gallery & Album Defaults", icon: <Sliders className="w-3.5 h-3.5" /> },
    { id: "billing", label: "Billing, UPI & GST", icon: <Wallet className="w-3.5 h-3.5" /> },
    { id: "system", label: "System Health & Backup", icon: <Database className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="space-y-5">
      {/* Tabs + Save Bar */}
      <div className="glass gold p-3.5 rounded-xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs border transition ${
                tab === t.id
                  ? "bg-amber-500 text-black border-amber-400 font-semibold"
                  : "border-white/10 text-neutral-300 hover:border-amber-400/50"
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {tab !== "system" && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleReset()}
              className="flex items-center gap-1 rounded-lg border border-white/15 hover:border-red-400/50 px-2.5 py-2 text-xs text-neutral-300"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold px-4 py-2 text-xs transition"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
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

      {/* ====================================================================
          TAB 1: STUDIO PROFILE & GLOBAL SYNC
      ==================================================================== */}
      {tab === "profile" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 glass gold p-5 rounded-xl space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-amber-300 uppercase tracking-wider">
                Master Studio Identity
              </h2>
              <label className="flex items-center gap-2 text-xs text-emerald-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={syncAllModules}
                  onChange={(e) => setSyncAllModules(e.target.checked)}
                />
                Auto-sync to Flipbooks, Services & Contact Page
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] muted block mb-1">Studio Name</label>
                <input
                  type="text"
                  value={settings.profile.studioName}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      profile: { ...s.profile, studioName: e.target.value },
                    }))
                  }
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">Owner / Contact Person</label>
                <input
                  type="text"
                  value={settings.profile.ownerName}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      profile: { ...s.profile, ownerName: e.target.value },
                    }))
                  }
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] muted block mb-1">Studio Tagline</label>
              <input
                type="text"
                value={settings.profile.tagline}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    profile: { ...s.profile, tagline: e.target.value },
                  }))
                }
                className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] muted block mb-1">Primary Phone</label>
                <input
                  type="text"
                  value={settings.profile.phone1}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      profile: { ...s.profile, phone1: e.target.value },
                    }))
                  }
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">Secondary Phone</label>
                <input
                  type="text"
                  value={settings.profile.phone2}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      profile: { ...s.profile, phone2: e.target.value },
                    }))
                  }
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">WhatsApp (with 91)</label>
                <input
                  type="text"
                  value={settings.profile.whatsapp}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      profile: { ...s.profile, whatsapp: e.target.value },
                    }))
                  }
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] muted block mb-1">Studio Email (Optional)</label>
                <input
                  type="email"
                  value={settings.profile.email}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      profile: { ...s.profile, email: e.target.value },
                    }))
                  }
                  placeholder="surajstudio@example.com"
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">Shop Opening Hours</label>
                <input
                  type="text"
                  value={settings.profile.openingHours}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      profile: { ...s.profile, openingHours: e.target.value },
                    }))
                  }
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] muted block mb-1">Shop Address</label>
                <input
                  type="text"
                  value={settings.profile.address}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      profile: { ...s.profile, address: e.target.value },
                    }))
                  }
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">Google Maps Directions Link</label>
                <input
                  type="text"
                  value={settings.profile.mapsUrl}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      profile: { ...s.profile, mapsUrl: e.target.value },
                    }))
                  }
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
            </div>
          </div>

          {/* Right Card: Studio Logo */}
          <div className="glass gold p-5 rounded-xl flex flex-col items-center justify-between gap-4 text-center">
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-amber-300 uppercase tracking-wider">
                Master Studio Logo
              </h2>
              <p className="text-xs muted">
                Yeh logo aapke Flipbooks aur Luxury Gold QR Cards mein automatically use hoga.
              </p>
            </div>

            <div className="w-36 h-36 rounded-2xl bg-black/70 border border-amber-400/45 flex items-center justify-center p-3 overflow-hidden">
              {settings.profile.logoDataUrl ? (
                <img
                  src={settings.profile.logoDataUrl}
                  alt="Studio Logo"
                  className="max-w-full max-h-full object-contain"
                />
              ) : (
                <div className="text-center space-y-1">
                  <ImageIcon className="w-8 h-8 mx-auto text-amber-400/50" />
                  <div className="text-[11px] muted">No Logo Uploaded</div>
                </div>
              )}
            </div>

            <div className="w-full space-y-2">
              <label className="cursor-pointer w-full flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold py-2 px-3 text-xs transition">
                <Upload className="w-3.5 h-3.5" />
                {settings.profile.logoDataUrl ? "Change Studio Logo" : "Upload Logo (PNG)"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => void handleLogoUpload(e.target.files?.[0])}
                />
              </label>

              {settings.profile.logoDataUrl && (
                <button
                  type="button"
                  onClick={() =>
                    setSettings((s) => ({
                      ...s,
                      profile: { ...s.profile, logoDataUrl: "" },
                    }))
                  }
                  className="w-full rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/15 py-1.5 text-xs"
                >
                  Remove Logo
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 2: GALLERY & ALBUM DEFAULTS
      ==================================================================== */}
      {tab === "gallery" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="glass gold p-5 rounded-xl space-y-3.5">
            <h2 className="text-sm font-semibold text-amber-300 uppercase tracking-wider flex items-center gap-2">
              <Shield className="w-4 h-4" /> Watermark & Privacy Defaults
            </h2>

            <div>
              <label className="text-[11px] muted block mb-1">Default Watermark Text</label>
              <input
                type="text"
                value={settings.galleryDefaults.watermarkText}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    galleryDefaults: {
                      ...s.galleryDefaults,
                      watermarkText: e.target.value,
                    },
                  }))
                }
                className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] muted block mb-1">Default Event Visibility</label>
                <select
                  value={settings.galleryDefaults.defaultVisibility}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      galleryDefaults: {
                        ...s.galleryDefaults,
                        defaultVisibility: e.target.value as
                          | "unlisted"
                          | "password"
                          | "public"
                          | "private",
                      },
                    }))
                  }
                  className="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                >
                  <option value="unlisted">Unlisted (Direct Link Only)</option>
                  <option value="password">Password Protected</option>
                  <option value="public">Public (Searchable)</option>
                  <option value="private">Private (Admin Only)</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] muted block mb-1">Gallery Expiry (Days)</label>
                <input
                  type="number"
                  min={7}
                  max={3650}
                  value={settings.galleryDefaults.defaultExpiryDays}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      galleryDefaults: {
                        ...s.galleryDefaults,
                        defaultExpiryDays: Number(e.target.value) || 90,
                      },
                    }))
                  }
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="space-y-2 pt-2 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.galleryDefaults.watermarkEnabled}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      galleryDefaults: {
                        ...s.galleryDefaults,
                        watermarkEnabled: e.target.checked,
                      },
                    }))
                  }
                />
                Enable Watermark ON by default for new galleries
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.galleryDefaults.allowOptimizedDownload}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      galleryDefaults: {
                        ...s.galleryDefaults,
                        allowOptimizedDownload: e.target.checked,
                      },
                    }))
                  }
                />
                Allow optimized (web-quality) photo downloads
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.galleryDefaults.allowOriginalDownload}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      galleryDefaults: {
                        ...s.galleryDefaults,
                        allowOriginalDownload: e.target.checked,
                      },
                    }))
                  }
                />
                Allow full-resolution original downloads (recommended OFF before final payment)
              </label>
            </div>
          </div>

          <div className="glass gold p-5 rounded-xl space-y-3.5">
            <h2 className="text-sm font-semibold text-amber-300 uppercase tracking-wider">
              Album Selection Rules
            </h2>
            <p className="text-xs muted">
              Default limits for Album Selections Pro quota & extra photo calculation.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] muted block mb-1">
                  Default Included Photos Limit
                </label>
                <input
                  type="number"
                  min={10}
                  value={settings.galleryDefaults.defaultAlbumLimit}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      galleryDefaults: {
                        ...s.galleryDefaults,
                        defaultAlbumLimit: Number(e.target.value) || 200,
                      },
                    }))
                  }
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="text-[11px] muted block mb-1">
                  Extra Photo Charge (INR / Photo)
                </label>
                <input
                  type="number"
                  min={0}
                  value={settings.galleryDefaults.defaultExtraPhotoRate}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      galleryDefaults: {
                        ...s.galleryDefaults,
                        defaultExtraPhotoRate: Number(e.target.value) || 50,
                      },
                    }))
                  }
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 3: BILLING, UPI & GST
      ==================================================================== */}
      {tab === "billing" && (
        <div className="glass gold p-5 rounded-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-amber-300 uppercase tracking-wider">
                Invoice, Payment & UPI Details
              </h2>
              <p className="text-xs muted">
                Stored securely in Supabase for studio billing & client quotations.
              </p>
            </div>
            <Link
              href="/admin/billing"
              className="flex items-center gap-1 rounded-lg border border-amber-400/45 text-amber-200 hover:bg-amber-500/10 px-3 py-1.5 text-xs"
            >
              Open Billing ERP <ExternalLink className="w-3 h-3" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] muted block mb-1">Invoice Number Prefix</label>
              <input
                type="text"
                value={settings.billing.invoicePrefix}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    billing: { ...s.billing, invoicePrefix: e.target.value },
                  }))
                }
                placeholder="SSM-"
                className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-[11px] muted block mb-1">Studio UPI ID</label>
              <input
                type="text"
                value={settings.billing.upiId}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    billing: { ...s.billing, upiId: e.target.value },
                  }))
                }
                placeholder="e.g. surajstudio@upi"
                className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-[11px] muted block mb-1">GSTIN (Optional)</label>
              <input
                type="text"
                value={settings.billing.gstin}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    billing: { ...s.billing, gstin: e.target.value },
                  }))
                }
                placeholder="Leave blank if unregistered"
                className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] muted block mb-1">Bank Name</label>
              <input
                type="text"
                value={settings.billing.bankName}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    billing: { ...s.billing, bankName: e.target.value },
                  }))
                }
                placeholder="e.g. State Bank of India"
                className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[11px] muted block mb-1">Account Number</label>
              <input
                type="text"
                value={settings.billing.accountNumber}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    billing: { ...s.billing, accountNumber: e.target.value },
                  }))
                }
                className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[11px] muted block mb-1">IFSC Code</label>
              <input
                type="text"
                value={settings.billing.ifscCode}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    billing: { ...s.billing, ifscCode: e.target.value },
                  }))
                }
                className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] muted block mb-1">
              Default Quotation / Invoice Terms & Conditions
            </label>
            <textarea
              rows={3}
              value={settings.billing.terms}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  billing: { ...s.billing, terms: e.target.value },
                }))
              }
              className="w-full bg-black/55 border border-white/15 rounded-lg p-2.5 text-xs text-white"
            />
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 4: SYSTEM HEALTH & 1-CLICK BACKUP
      ==================================================================== */}
      {tab === "system" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="glass gold p-4 rounded-xl">
              <div className="text-[11px] uppercase tracking-wider muted">Events</div>
              <div className="text-2xl font-semibold mt-1">{stats.events}</div>
            </div>
            <div className="glass gold p-4 rounded-xl">
              <div className="text-[11px] uppercase tracking-wider muted">Synced Photos</div>
              <div className="text-2xl font-semibold mt-1 text-amber-300">
                {stats.photos.toLocaleString("en-IN")}
              </div>
            </div>
            <div className="glass gold p-4 rounded-xl">
              <div className="text-[11px] uppercase tracking-wider muted">Enquiries / Bookings</div>
              <div className="text-2xl font-semibold mt-1 text-sky-400">{stats.bookings}</div>
            </div>
            <div className="glass gold p-4 rounded-xl">
              <div className="text-[11px] uppercase tracking-wider muted">Album Selections</div>
              <div className="text-2xl font-semibold mt-1 text-emerald-400">
                {stats.albumSelections}
              </div>
            </div>
            <div className="glass gold p-4 rounded-xl">
              <div className="text-[11px] uppercase tracking-wider muted">3D Flipbooks</div>
              <div className="text-2xl font-semibold mt-1 text-amber-300">{stats.flipbooks}</div>
            </div>
            <div className="glass gold p-4 rounded-xl">
              <div className="text-[11px] uppercase tracking-wider muted">Studio Services</div>
              <div className="text-2xl font-semibold mt-1">{stats.services}</div>
            </div>
            <div className="glass gold p-4 rounded-xl">
              <div className="text-[11px] uppercase tracking-wider muted">Client Reviews</div>
              <div className="text-2xl font-semibold mt-1">{stats.testimonials}</div>
            </div>
            <div className="glass gold p-4 rounded-xl">
              <div className="text-[11px] uppercase tracking-wider muted">Google Drive</div>
              <div
                className={`text-sm font-semibold mt-2 ${
                  stats.driveConnected ? "text-emerald-400" : "text-red-400"
                }`}
              >
                {stats.driveConnected ? "Connected" : "Not Connected"}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="glass gold p-5 rounded-xl space-y-3">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Download className="w-4 h-4 text-amber-400" />
                1-Click Full Studio Data Backup
              </h3>
              <p className="text-xs muted">
                Apne PC par saare Events, Bookings, Album Selections, Services, Reviews, Flipbook
                configs, aur Settings ka JSON backup download karke safe rakhein.
              </p>
              <a
                href="/api/admin/settings/backup"
                className="inline-flex items-center gap-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold px-4 py-2 text-xs transition"
              >
                <Download className="w-4 h-4" /> Download Studio Backup (.json)
              </a>
            </div>

            <div className="glass gold p-5 rounded-xl space-y-3">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-amber-400" />
                Connected Integrations & Shortcuts
              </h3>
              <p className="text-xs muted">
                Manage Google Drive OAuth sync, Website CMS content, and 3D Flipbooks directly.
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/admin/google-drive"
                  className="rounded-lg border border-white/15 hover:border-amber-400/50 px-3 py-1.5 text-xs text-neutral-200"
                >
                  Google Drive Setup
                </Link>
                <Link
                  href="/admin/website-content"
                  className="rounded-lg border border-white/15 hover:border-amber-400/50 px-3 py-1.5 text-xs text-neutral-200"
                >
                  Website Content CMS
                </Link>
                <Link
                  href="/admin/flipbooks"
                  className="rounded-lg border border-white/15 hover:border-amber-400/50 px-3 py-1.5 text-xs text-neutral-200"
                >
                  3D Flipbook Studio
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
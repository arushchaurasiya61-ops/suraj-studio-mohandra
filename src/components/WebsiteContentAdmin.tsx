"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Home,
  MessageSquareQuote,
  Package,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Star,
  Trash2,
} from "lucide-react";
import {
  formatInr,
  type TestimonialItem,
  type WebsiteContentData,
} from "@/lib/website-content-types";
import type { StudioPackage } from "@/lib/packages";

type TabKey = "home" | "packages" | "about" | "contact" | "reviews";

export function WebsiteContentAdmin({
  initialContent,
  initialTestimonials,
}: {
  initialContent: WebsiteContentData;
  initialTestimonials: TestimonialItem[];
}) {
  const [tab, setTab] = useState<TabKey>("home");
  const [content, setContent] = useState<WebsiteContentData>(initialContent);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>(initialTestimonials);

  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // New testimonial form
  const [revName, setRevName] = useState("");
  const [revEvent, setRevEvent] = useState("");
  const [revRating, setRevRating] = useState(5);
  const [revText, setRevText] = useState("");
  const [addingRev, setAddingRev] = useState(false);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  }

  async function handleSaveAll() {
    setSaving(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/website-content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setContent(data.content);
      notify("Website content live database mein save ho gaya!");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not save content");
    } finally {
      setSaving(false);
    }
  }

  async function handleResetDefaults() {
    if (
      !window.confirm(
        "Saare Home, Packages, About aur Contact text default par reset karein?"
      )
    ) {
      return;
    }
    setSaving(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/website-content", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reset: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Reset failed");
      setContent(data.content);
      notify("Default website content restore ho gaya!");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Reset failed");
    } finally {
      setSaving(false);
    }
  }

  // Package helpers
  function updatePackage(idx: number, patch: Partial<StudioPackage>) {
    setContent((prev) => ({
      ...prev,
      packages: prev.packages.map((p, i) => (i === idx ? { ...p, ...patch } : p)),
    }));
  }

  function addPackage() {
    const newPkg: StudioPackage = {
      id: `pkg-${Date.now().toString(36)}`,
      name: "New Studio Package",
      tagline: "Custom Wedding / Event Coverage",
      price: 35000,
      features: [
        "Photography & Videography coverage",
        "Premium printed Karizma album",
        "Private online client gallery",
      ],
      featured: false,
    };
    setContent((prev) => ({ ...prev, packages: [...prev.packages, newPkg] }));
  }

  function removePackage(idx: number) {
    if (content.packages.length <= 1) return;
    setContent((prev) => ({
      ...prev,
      packages: prev.packages.filter((_, i) => i !== idx),
    }));
  }

  function movePackage(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= content.packages.length) return;
    const copy = [...content.packages];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    setContent((prev) => ({ ...prev, packages: copy }));
  }

  // Testimonial helpers
  async function handleAddReview(e: React.FormEvent) {
    e.preventDefault();
    if (!revName.trim() || !revText.trim()) return;
    setAddingRev(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/testimonials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: revName,
          event: revEvent,
          rating: revRating,
          review: revText,
          active: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not add review");
      setTestimonials((prev) => [data.testimonial, ...prev]);
      setRevName("");
      setRevEvent("");
      setRevRating(5);
      setRevText("");
      notify("Client review website par live add ho gaya!");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not add review");
    } finally {
      setAddingRev(false);
    }
  }

  async function toggleReviewActive(item: TestimonialItem) {
    const next = !item.active;
    try {
      const res = await fetch(`/api/admin/testimonials/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: next }),
      });
      if (!res.ok) throw new Error("Toggle failed");
      setTestimonials((prev) =>
        prev.map((t) => (t.id === item.id ? { ...t, active: next } : t))
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Update failed");
    }
  }

  async function deleteReview(item: TestimonialItem) {
    if (!window.confirm(`Delete review by "${item.name}"?`)) return;
    try {
      const res = await fetch(`/api/admin/testimonials/${item.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      setTestimonials((prev) => prev.filter((t) => t.id !== item.id));
      notify("Review deleted.");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Delete failed");
    }
  }

  const tabs: { id: TabKey; label: string; icon: React.ReactNode; livePath: string }[] = [
    { id: "home", label: "Home & Hero", icon: <Home className="w-3.5 h-3.5" />, livePath: "/" },
    { id: "packages", label: `Packages (${content.packages.length})`, icon: <Package className="w-3.5 h-3.5" />, livePath: "/packages" },
    { id: "about", label: "About Us", icon: <FileText className="w-3.5 h-3.5" />, livePath: "/about" },
    { id: "contact", label: "Contact & FAQs", icon: <Phone className="w-3.5 h-3.5" />, livePath: "/contact" },
    { id: "reviews", label: `Reviews (${testimonials.length})`, icon: <MessageSquareQuote className="w-3.5 h-3.5" />, livePath: "/" },
  ];

  const activeTabMeta = tabs.find((t) => t.id === tab) || tabs[0];

  return (
    <div className="space-y-5">
      {/* Top Tabs & Save Bar */}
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

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={activeTabMeta.livePath}
            target="_blank"
            className="flex items-center gap-1 rounded-lg border border-white/15 hover:border-amber-400/50 px-3 py-2 text-xs text-neutral-200"
          >
            View Live <ExternalLink className="w-3 h-3" />
          </Link>

          {tab !== "reviews" && (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleResetDefaults()}
                title="Reset all text to default"
                className="flex items-center gap-1 rounded-lg border border-white/15 hover:border-red-400/50 px-2.5 py-2 text-xs text-neutral-300"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveAll()}
                className="flex items-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold px-4 py-2 text-xs transition"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? "Saving..." : "Save & Publish"}
              </button>
            </>
          )}
        </div>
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
          TAB 1: HOME & HERO
      ==================================================================== */}
      {tab === "home" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="glass gold p-5 rounded-xl space-y-3">
            <h2 className="text-sm font-semibold text-amber-300 uppercase tracking-wider">
              Hero Banner Text
            </h2>

            <div>
              <label className="text-[11px] muted block mb-1">Top Pill Badge</label>
              <input
                type="text"
                value={content.home.pillText}
                onChange={(e) =>
                  setContent((c) => ({ ...c, home: { ...c.home, pillText: e.target.value } }))
                }
                className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] muted block mb-1">Heading Line 1</label>
                <input
                  type="text"
                  value={content.home.heroLine1}
                  onChange={(e) =>
                    setContent((c) => ({ ...c, home: { ...c.home, heroLine1: e.target.value } }))
                  }
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">Heading Line 2</label>
                <input
                  type="text"
                  value={content.home.heroLine2}
                  onChange={(e) =>
                    setContent((c) => ({ ...c, home: { ...c.home, heroLine2: e.target.value } }))
                  }
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">Gold Highlight Line</label>
                <input
                  type="text"
                  value={content.home.heroGoldLine}
                  onChange={(e) =>
                    setContent((c) => ({ ...c, home: { ...c.home, heroGoldLine: e.target.value } }))
                  }
                  className="w-full bg-black/55 border border-amber-500/40 rounded-lg px-2.5 py-2 text-xs text-amber-300 font-semibold"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] muted block mb-1">Tagline (Line 1)</label>
              <input
                type="text"
                value={content.home.heroTagline}
                onChange={(e) =>
                  setContent((c) => ({ ...c, home: { ...c.home, heroTagline: e.target.value } }))
                }
                className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-[11px] muted block mb-1">Subtitle (Line 2)</label>
              <textarea
                rows={2}
                value={content.home.heroSubtext}
                onChange={(e) =>
                  setContent((c) => ({ ...c, home: { ...c.home, heroSubtext: e.target.value } }))
                }
                className="w-full bg-black/55 border border-white/15 rounded-lg p-2.5 text-xs text-white"
              />
            </div>

            <div>
              <label className="text-[11px] muted block mb-1">Hero Background Image Path / URL</label>
              <input
                type="text"
                value={content.home.heroImage}
                onChange={(e) =>
                  setContent((c) => ({ ...c, home: { ...c.home, heroImage: e.target.value } }))
                }
                placeholder="/images/home/hero-main.jpeg"
                className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="glass gold p-5 rounded-xl space-y-3">
              <h2 className="text-sm font-semibold text-amber-300 uppercase tracking-wider">
                Social Media Buttons
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] muted block mb-1">Instagram 1 Label</label>
                  <input
                    type="text"
                    value={content.home.instagram1Label}
                    onChange={(e) =>
                      setContent((c) => ({
                        ...c,
                        home: { ...c.home, instagram1Label: e.target.value },
                      }))
                    }
                    className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] muted block mb-1">Instagram 1 URL</label>
                  <input
                    type="text"
                    value={content.home.instagram1Url}
                    onChange={(e) =>
                      setContent((c) => ({
                        ...c,
                        home: { ...c.home, instagram1Url: e.target.value },
                      }))
                    }
                    className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] muted block mb-1">Instagram 2 Label</label>
                  <input
                    type="text"
                    value={content.home.instagram2Label}
                    onChange={(e) =>
                      setContent((c) => ({
                        ...c,
                        home: { ...c.home, instagram2Label: e.target.value },
                      }))
                    }
                    className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] muted block mb-1">Instagram 2 URL</label>
                  <input
                    type="text"
                    value={content.home.instagram2Url}
                    onChange={(e) =>
                      setContent((c) => ({
                        ...c,
                        home: { ...c.home, instagram2Url: e.target.value },
                      }))
                    }
                    className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[11px] muted block mb-1">Facebook Label</label>
                  <input
                    type="text"
                    value={content.home.facebookLabel}
                    onChange={(e) =>
                      setContent((c) => ({
                        ...c,
                        home: { ...c.home, facebookLabel: e.target.value },
                      }))
                    }
                    className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] muted block mb-1">Facebook URL</label>
                  <input
                    type="text"
                    value={content.home.facebookUrl}
                    onChange={(e) =>
                      setContent((c) => ({
                        ...c,
                        home: { ...c.home, facebookUrl: e.target.value },
                      }))
                    }
                    className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
              </div>
            </div>

            <div className="glass gold p-5 rounded-xl space-y-3">
              <h2 className="text-sm font-semibold text-amber-300 uppercase tracking-wider">
                Bottom Call-To-Action Box
              </h2>
              <div>
                <label className="text-[11px] muted block mb-1">CTA Heading</label>
                <input
                  type="text"
                  value={content.home.finalCtaHeading}
                  onChange={(e) =>
                    setContent((c) => ({
                      ...c,
                      home: { ...c.home, finalCtaHeading: e.target.value },
                    }))
                  }
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">CTA Description</label>
                <textarea
                  rows={2}
                  value={content.home.finalCtaText}
                  onChange={(e) =>
                    setContent((c) => ({
                      ...c,
                      home: { ...c.home, finalCtaText: e.target.value },
                    }))
                  }
                  className="w-full bg-black/55 border border-white/15 rounded-lg p-2.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">Button Text</label>
                <input
                  type="text"
                  value={content.home.finalCtaButton}
                  onChange={(e) =>
                    setContent((c) => ({
                      ...c,
                      home: { ...c.home, finalCtaButton: e.target.value },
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
          TAB 2: PACKAGES MANAGER
      ==================================================================== */}
      {tab === "packages" && (
        <div className="space-y-4">
          <div className="glass gold p-4 rounded-xl grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] muted block mb-1">Section Heading</label>
              <input
                type="text"
                value={content.packagesIntro.heading}
                onChange={(e) =>
                  setContent((c) => ({
                    ...c,
                    packagesIntro: { ...c.packagesIntro, heading: e.target.value },
                  }))
                }
                className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[11px] muted block mb-1">Section Description</label>
              <input
                type="text"
                value={content.packagesIntro.description}
                onChange={(e) =>
                  setContent((c) => ({
                    ...c,
                    packagesIntro: { ...c.packagesIntro, description: e.target.value },
                  }))
                }
                className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={addPackage}
              className="flex items-center gap-1.5 rounded-lg border border-amber-400/50 text-amber-200 hover:bg-amber-500/10 px-3 py-2 text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Add New Package
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {content.packages.map((pkg, idx) => (
              <div
                key={pkg.id}
                className={`glass gold p-4 rounded-xl border space-y-3 ${
                  pkg.featured ? "border-amber-400/70" : "border-white/10"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-amber-300">
                    Package #{idx + 1} — {formatInr(pkg.price)}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => movePackage(idx, -1)}
                      className="p-1 rounded border border-white/15 disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === content.packages.length - 1}
                      onClick={() => movePackage(idx, 1)}
                      className="p-1 rounded border border-white/15 disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={content.packages.length <= 1}
                      onClick={() => removePackage(idx)}
                      className="p-1 rounded border border-red-500/30 text-red-400 disabled:opacity-30"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] muted block mb-1">Package Name</label>
                    <input
                      type="text"
                      value={pkg.name}
                      onChange={(e) => updatePackage(idx, { name: e.target.value })}
                      className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] muted block mb-1">Starting Price (INR)</label>
                    <input
                      type="number"
                      min={0}
                      value={pkg.price}
                      onChange={(e) =>
                        updatePackage(idx, { price: Number(e.target.value) || 0 })
                      }
                      className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] muted block mb-1">Tagline</label>
                  <input
                    type="text"
                    value={pkg.tagline}
                    onChange={(e) => updatePackage(idx, { tagline: e.target.value })}
                    className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="text-[11px] muted block mb-1">
                    Included Deliverables (1 item per line)
                  </label>
                  <textarea
                    rows={4}
                    value={pkg.features.join("\n")}
                    onChange={(e) =>
                      updatePackage(idx, {
                        features: e.target.value.split("\n"),
                      })
                    }
                    className="w-full bg-black/55 border border-white/15 rounded-lg p-2.5 text-xs text-white"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(pkg.featured)}
                    onChange={(e) => updatePackage(idx, { featured: e.target.checked })}
                  />
                  Highlight as "Most Popular"
                </label>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 3: ABOUT US
      ==================================================================== */}
      {tab === "about" && (
        <div className="space-y-4">
          <div className="glass gold p-4 rounded-xl grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] muted block mb-1">About Page Main Heading</label>
              <input
                type="text"
                value={content.about.pageTitle}
                onChange={(e) =>
                  setContent((c) => ({ ...c, about: { ...c.about, pageTitle: e.target.value } }))
                }
                className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[11px] muted block mb-1">Closing Callout Line</label>
              <input
                type="text"
                value={content.about.closingText}
                onChange={(e) =>
                  setContent((c) => ({ ...c, about: { ...c.about, closingText: e.target.value } }))
                }
                className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                setContent((c) => ({
                  ...c,
                  about: {
                    ...c.about,
                    cards: [
                      ...c.about.cards,
                      {
                        id: `about-${Date.now().toString(36)}`,
                        heading: "New Story Section",
                        body: "Write about your studio, gear, or photography philosophy...",
                      },
                    ],
                  },
                }))
              }
              className="flex items-center gap-1.5 rounded-lg border border-amber-400/50 text-amber-200 hover:bg-amber-500/10 px-3 py-2 text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Add Story Card
            </button>
          </div>

          <div className="space-y-3">
            {content.about.cards.map((card, idx) => (
              <div key={card.id} className="glass gold p-4 rounded-xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-amber-300">
                    Story Card #{idx + 1}
                  </span>
                  {content.about.cards.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setContent((c) => ({
                          ...c,
                          about: {
                            ...c.about,
                            cards: c.about.cards.filter((_, i) => i !== idx),
                          },
                        }))
                      }
                      className="text-red-400 hover:bg-red-500/20 p-1 rounded"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <input
                  type="text"
                  value={card.heading}
                  onChange={(e) =>
                    setContent((c) => ({
                      ...c,
                      about: {
                        ...c.about,
                        cards: c.about.cards.map((x, i) =>
                          i === idx ? { ...x, heading: e.target.value } : x
                        ),
                      },
                    }))
                  }
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white font-semibold"
                />

                <textarea
                  rows={3}
                  value={card.body}
                  onChange={(e) =>
                    setContent((c) => ({
                      ...c,
                      about: {
                        ...c.about,
                        cards: c.about.cards.map((x, i) =>
                          i === idx ? { ...x, body: e.target.value } : x
                        ),
                      },
                    }))
                  }
                  className="w-full bg-black/55 border border-white/15 rounded-lg p-2.5 text-xs text-white"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 4: CONTACT & FAQS
      ==================================================================== */}
      {tab === "contact" && (
        <div className="space-y-4">
          <div className="glass gold p-5 rounded-xl space-y-3">
            <h2 className="text-sm font-semibold text-amber-300 uppercase tracking-wider">
              Studio Contact Details
            </h2>

            <div>
              <label className="text-[11px] muted block mb-1">Contact Page Intro</label>
              <textarea
                rows={2}
                value={content.contact.intro}
                onChange={(e) =>
                  setContent((c) => ({
                    ...c,
                    contact: { ...c.contact, intro: e.target.value },
                  }))
                }
                className="w-full bg-black/55 border border-white/15 rounded-lg p-2.5 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] muted block mb-1">Primary Phone</label>
                <input
                  type="text"
                  value={content.contact.phone1}
                  onChange={(e) =>
                    setContent((c) => ({
                      ...c,
                      contact: { ...c.contact, phone1: e.target.value },
                    }))
                  }
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">Secondary Phone</label>
                <input
                  type="text"
                  value={content.contact.phone2}
                  onChange={(e) =>
                    setContent((c) => ({
                      ...c,
                      contact: { ...c.contact, phone2: e.target.value },
                    }))
                  }
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">
                  WhatsApp Number (with 91)
                </label>
                <input
                  type="text"
                  value={content.contact.whatsapp}
                  onChange={(e) =>
                    setContent((c) => ({
                      ...c,
                      contact: { ...c.contact, whatsapp: e.target.value },
                    }))
                  }
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] muted block mb-1">Studio Address</label>
                <input
                  type="text"
                  value={content.contact.address}
                  onChange={(e) =>
                    setContent((c) => ({
                      ...c,
                      contact: { ...c.contact, address: e.target.value },
                    }))
                  }
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">Google Maps Link</label>
                <input
                  type="text"
                  value={content.contact.mapsUrl}
                  onChange={(e) =>
                    setContent((c) => ({
                      ...c,
                      contact: { ...c.contact, mapsUrl: e.target.value },
                    }))
                  }
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                />
              </div>
            </div>
          </div>

          <div className="glass gold p-5 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-amber-300 uppercase tracking-wider">
                Frequently Asked Questions ({content.contact.faqs.length})
              </h2>
              <button
                type="button"
                onClick={() =>
                  setContent((c) => ({
                    ...c,
                    contact: {
                      ...c.contact,
                      faqs: [
                        ...c.contact.faqs,
                        {
                          id: `faq-${Date.now().toString(36)}`,
                          q: "New Question?",
                          a: "Write your answer here...",
                        },
                      ],
                    },
                  }))
                }
                className="flex items-center gap-1 rounded-lg border border-amber-400/50 text-amber-200 px-2.5 py-1.5 text-xs"
              >
                <Plus className="w-3.5 h-3.5" /> Add FAQ
              </button>
            </div>

            <div className="space-y-3">
              {content.contact.faqs.map((faq, idx) => (
                <div
                  key={faq.id}
                  className="rounded-xl bg-black/45 border border-white/10 p-3 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={faq.q}
                      onChange={(e) =>
                        setContent((c) => ({
                          ...c,
                          contact: {
                            ...c.contact,
                            faqs: c.contact.faqs.map((f, i) =>
                              i === idx ? { ...f, q: e.target.value } : f
                            ),
                          },
                        }))
                      }
                      className="flex-1 bg-black/55 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setContent((c) => ({
                          ...c,
                          contact: {
                            ...c.contact,
                            faqs: c.contact.faqs.filter((_, i) => i !== idx),
                          },
                        }))
                      }
                      className="p-1.5 rounded text-red-400 hover:bg-red-500/20"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={faq.a}
                    onChange={(e) =>
                      setContent((c) => ({
                        ...c,
                        contact: {
                          ...c.contact,
                          faqs: c.contact.faqs.map((f, i) =>
                            i === idx ? { ...f, a: e.target.value } : f
                          ),
                        },
                      }))
                    }
                    className="w-full bg-black/55 border border-white/15 rounded-lg p-2 text-xs text-neutral-200"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 5: CLIENT TESTIMONIALS (LIVE SUPABASE TABLE)
      ==================================================================== */}
      {tab === "reviews" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form
            onSubmit={handleAddReview}
            className="glass gold p-5 rounded-xl space-y-3 h-fit"
          >
            <h2 className="text-sm font-semibold text-amber-300 uppercase tracking-wider">
              Add Client Review
            </h2>
            <p className="text-xs muted">
              Active reviews apne-aap aapke Home Page par dikhte hain.
            </p>

            <div>
              <label className="text-[11px] muted block mb-1">Client / Couple Name *</label>
              <input
                type="text"
                required
                value={revName}
                onChange={(e) => setRevName(e.target.value)}
                placeholder="e.g. Shivam & Ragni"
                className="w-full bg-black/55 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] muted block mb-1">Event Type</label>
                <input
                  type="text"
                  value={revEvent}
                  onChange={(e) => setRevEvent(e.target.value)}
                  placeholder="Wedding / Pre-Wedding"
                  className="w-full bg-black/55 border border-white/15 rounded-lg px-2.5 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] muted block mb-1">Star Rating</label>
                <select
                  value={revRating}
                  onChange={(e) => setRevRating(Number(e.target.value))}
                  className="w-full bg-black/60 border border-white/15 rounded-lg px-2.5 py-2 text-xs text-white"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} Stars
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-[11px] muted block mb-1">Review Message *</label>
              <textarea
                rows={4}
                required
                value={revText}
                onChange={(e) => setRevText(e.target.value)}
                placeholder="Photos, album quality, aur cinematic video bahut pasand aaya..."
                className="w-full bg-black/55 border border-white/15 rounded-lg p-2.5 text-xs text-white"
              />
            </div>

            <button
              type="submit"
              disabled={addingRev}
              className="w-full rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold py-2 text-xs transition"
            >
              {addingRev ? "Adding..." : "Add Live Client Review"}
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {testimonials.length === 0 ? (
              <div className="glass gold p-10 rounded-xl text-center muted text-xs">
                Abhi koi client review add nahi hua hai. Left form se apna pehla review add karein!
              </div>
            ) : (
              testimonials.map((item) => (
                <div
                  key={item.id}
                  className={`glass gold p-4 rounded-xl border flex flex-col gap-2 ${
                    item.active ? "border-white/10" : "opacity-55 border-white/5"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-white">{item.name}</div>
                      <div className="text-[11px] muted">
                        {item.event || "Wedding Client"}
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 text-amber-400">
                      {Array.from({ length: item.rating }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                      ))}
                    </div>
                  </div>

                  <p className="text-xs text-neutral-200 leading-relaxed">
                    “{item.review}”
                  </p>

                  <div className="flex items-center justify-between pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => void toggleReviewActive(item)}
                      className="flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1 text-[11px] text-neutral-200"
                    >
                      {item.active ? (
                        <>
                          <EyeOff className="w-3 h-3" /> Hide on Home
                        </>
                      ) : (
                        <>
                          <Eye className="w-3 h-3" /> Show on Home
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => void deleteReview(item)}
                      className="p-1.5 rounded text-red-400 hover:bg-red-500/20"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
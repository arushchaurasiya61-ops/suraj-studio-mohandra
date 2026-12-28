"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  MessageCircle,
  Package,
  Palette,
  Printer,
  Search,
  Sparkles,
  Truck,
} from "lucide-react";
import {
  ORDER_STAGES,
  formatIndianShortDate,
  getStageDef,
  getStageIndex,
  normalizeWaPhone,
  type OrderStageId,
  type PublicTrackedOrder,
} from "@/lib/order-tracker";

function stageIcon(id: OrderStageId) {
  switch (id) {
    case "booked":
      return Calendar;
    case "shoot_done":
      return Camera;
    case "gallery_ready":
      return ImageIcon;
    case "selection_done":
      return CheckCircle2;
    case "designing":
      return Palette;
    case "printing":
      return Printer;
    case "ready":
      return Package;
    case "delivered":
      return Truck;
    default:
      return Sparkles;
  }
}

export function OrderTrackerClient({
  studioName,
  studioWhatsapp,
  initialQuery = "",
}: {
  studioName: string;
  studioWhatsapp: string;
  initialQuery?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<PublicTrackedOrder[]>([]);
  const [copiedCode, setCopiedCode] = useState("");

  async function runLookup(target: string) {
    const clean = target.trim();
    if (!clean) {
      setError("Please enter your Event Code or 10-digit Mobile Number.");
      setResults([]);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/track?q=${encodeURIComponent(clean)}`, {
        cache: "no-store",
      });
      const data = (await res.json().catch(() => ({}))) as {
        results?: PublicTrackedOrder[];
        error?: string;
      };
      if (!res.ok || !data.results || data.results.length === 0) {
        setResults([]);
        setError(data.error || "No matching order found.");
        return;
      }
      setResults(data.results);
    } catch {
      setResults([]);
      setError("Unable to check status right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialQuery.trim().length >= 4) {
      void runLookup(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCopyTrackLink(order: PublicTrackedOrder) {
    const shareUrl = `${window.location.origin}/track?code=${encodeURIComponent(
      order.eventCode
    )}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedCode(order.eventId);
      setTimeout(() => setCopiedCode(""), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  const waDigits = normalizeWaPhone(studioWhatsapp);

  return (
    <div style={{ display: "grid", gap: 22 }}>
      {/* Search Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runLookup(query);
        }}
        className="glass gold card"
        style={{ padding: 22, display: "grid", gap: 14 }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
            alignItems: "stretch",
          }}
        >
          <div style={{ position: "relative", flex: "1 1 260px" }}>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter Event Code (e.g. SSM-2026-2C95F4) or 10-digit Mobile"
              className="input"
              style={{ width: "100%", paddingLeft: 16, minHeight: 48 }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            style={{
              minHeight: 48,
              padding: "0 24px",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
            }}
          >
            <Search size={16} />
            {loading ? "Checking..." : "Track Order"}
          </button>
        </div>

        <p className="muted" style={{ margin: 0, fontSize: 13 }}>
          Tip: Booking confirm hone par jo Event Code mila tha ya aapka registered WhatsApp
          number daal kar apne album, photos & video ka live status dekhein.
        </p>

        {error && (
          <p className="error" style={{ margin: 0 }}>
            {error}
          </p>
        )}
      </form>

      {/* Tracked Orders Cards */}
      {results.map((order) => {
        const currentIdx = getStageIndex(order.stage);
        const currentDef = getStageDef(order.stage);
        const progressPercent = Math.round(
          (currentIdx / Math.max(1, ORDER_STAGES.length - 1)) * 100
        );

        const waHelpHref = `https://wa.me/${waDigits}?text=${encodeURIComponent(
          `Namaste ${studioName}! Mujhe apne order *${order.eventName}* (${order.eventCode}) — Status: *${currentDef.label}* ke baare mein update chahiye.`
        )}`;

        return (
          <article
            key={order.eventId}
            className="glass gold card"
            style={{ padding: 24, display: "grid", gap: 20 }}
          >
            {/* Header Summary */}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 14,
                paddingBottom: 16,
                borderBottom: "1px solid rgba(255,255,255,0.10)",
              }}
            >
              <div style={{ display: "grid", gap: 6 }}>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  <span
                    style={{
                      fontSize: 11,
                      padding: "3px 10px",
                      borderRadius: 999,
                      background: "rgba(212,175,55,0.2)",
                      border: "1px solid rgba(212,175,55,0.45)",
                      color: "#facc15",
                      fontWeight: 700,
                    }}
                  >
                    {order.eventCode || "ORDER"}
                  </span>

                  <span
                    style={{
                      fontSize: 11,
                      padding: "3px 10px",
                      borderRadius: 999,
                      background:
                        order.paymentStatus === "paid"
                          ? "rgba(16,185,129,0.2)"
                          : order.paymentStatus === "partial"
                            ? "rgba(56,189,248,0.2)"
                            : "rgba(245,158,11,0.18)",
                      color:
                        order.paymentStatus === "paid"
                          ? "#6ee7b7"
                          : order.paymentStatus === "partial"
                            ? "#7dd3fc"
                            : "#fde68a",
                      fontWeight: 600,
                    }}
                  >
                    {order.paymentStatus === "paid"
                      ? "Payment Paid"
                      : order.paymentStatus === "partial"
                        ? "Advance Received"
                        : "Payment Pending"}
                  </span>
                </div>

                <h2 style={{ margin: 0, fontSize: 24 }}>{order.eventName}</h2>

                <div className="muted" style={{ fontSize: 13 }}>
                  {[
                    order.clientName,
                    order.eventDate ? formatIndianShortDate(order.eventDate) : "",
                    order.location,
                  ]
                    .filter(Boolean)
                    .join(" \u2022 ")}
                </div>
              </div>

              <div style={{ textAlign: "right" }}>
                <small className="muted">Current Status</small>
                <div
                  className="gold-text"
                  style={{ fontSize: 18, fontWeight: 800, marginTop: 2 }}
                >
                  {currentDef.label}
                </div>
                <div className="muted" style={{ fontSize: 12 }}>
                  {currentDef.hindiLabel} ({progressPercent}%)
                </div>
              </div>
            </div>

            {/* Key Order Details Grid */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
                gap: 12,
              }}
            >
              <div className="glass" style={{ padding: 12, borderRadius: 12 }}>
                <small className="muted">Expected Delivery</small>
                <div style={{ fontWeight: 700, marginTop: 3 }}>
                  {order.expectedDeliveryDate
                    ? formatIndianShortDate(order.expectedDeliveryDate)
                    : "Will be updated soon"}
                </div>
              </div>

              <div className="glass" style={{ padding: 12, borderRadius: 12 }}>
                <small className="muted">Photos Uploaded</small>
                <div style={{ fontWeight: 700, marginTop: 3 }}>
                  {order.photoCount.toLocaleString("en-IN")} photos
                </div>
              </div>

              <div className="glass" style={{ padding: 12, borderRadius: 12 }}>
                <small className="muted">Album Selection</small>
                <div style={{ fontWeight: 700, marginTop: 3 }}>
                  {order.selectionCount > 0
                    ? `${order.selectionCount} selected`
                    : "Pending"}
                </div>
              </div>

              {order.deliveryType && (
                <div className="glass" style={{ padding: 12, borderRadius: 12 }}>
                  <small className="muted">Deliverables</small>
                  <div style={{ fontWeight: 700, marginTop: 3, fontSize: 13 }}>
                    {order.deliveryType}
                  </div>
                </div>
              )}
            </div>

            {/* Studio Live Update Note */}
            {(order.clientNote || order.balanceNote) && (
              <div
                className="glass"
                style={{
                  padding: 14,
                  borderRadius: 14,
                  border: "1px solid rgba(212,175,55,0.40)",
                  background: "rgba(212,175,55,0.08)",
                  display: "grid",
                  gap: 6,
                }}
              >
                <strong style={{ color: "#facc15", fontSize: 13 }}>
                  Studio Update Message
                </strong>
                {order.clientNote && (
                  <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55 }}>
                    {order.clientNote}
                  </p>
                )}
                {order.balanceNote && (
                  <p className="muted" style={{ margin: 0, fontSize: 12 }}>
                    Note: {order.balanceNote}
                  </p>
                )}
              </div>
            )}

            {/* Horizontal Progress Bar */}
            <div
              style={{
                height: 8,
                borderRadius: 999,
                background: "rgba(255,255,255,0.10)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${Math.max(8, progressPercent)}%`,
                  height: "100%",
                  background:
                    order.stage === "delivered"
                      ? "linear-gradient(90deg, #10b981, #34d399)"
                      : "linear-gradient(90deg, #ca8a04, #facc15)",
                  transition: "width 0.35s ease",
                }}
              />
            </div>

            {/* 8-Step Amazon-Style Vertical Timeline */}
            <div style={{ display: "grid", gap: 0 }}>
              {ORDER_STAGES.map((st, idx) => {
                const Icon = stageIcon(st.id);
                const isDone = idx < currentIdx || order.stage === "delivered";
                const isActive = idx === currentIdx && order.stage !== "delivered";
                const stageDate = order.stageDates?.[st.id];
                const isLast = idx === ORDER_STAGES.length - 1;

                return (
                  <div
                    key={st.id}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "38px 1fr auto",
                      gap: 14,
                      alignItems: "start",
                    }}
                  >
                    {/* Step Marker + Connector Line */}
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                      }}
                    >
                      <div
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: "50%",
                          display: "grid",
                          placeItems: "center",
                          border: isDone
                            ? "2px solid #34d399"
                            : isActive
                              ? "2px solid #facc15"
                              : "1px solid rgba(255,255,255,0.2)",
                          background: isDone
                            ? "rgba(16,185,129,0.20)"
                            : isActive
                              ? "rgba(250,204,21,0.22)"
                              : "rgba(255,255,255,0.04)",
                          color: isDone
                            ? "#6ee7b7"
                            : isActive
                              ? "#facc15"
                              : "rgba(255,255,255,0.4)",
                          boxShadow: isActive
                            ? "0 0 18px rgba(250,204,21,0.35)"
                            : "none",
                        }}
                      >
                        {isDone ? <Check size={16} /> : <Icon size={15} />}
                      </div>

                      {!isLast && (
                        <div
                          style={{
                            width: 2,
                            height: 28,
                            background:
                              idx < currentIdx
                                ? "#34d399"
                                : "rgba(255,255,255,0.12)",
                            margin: "3px 0",
                          }}
                        />
                      )}
                    </div>

                    {/* Step Title & Description */}
                    <div style={{ paddingTop: 4, paddingBottom: isLast ? 0 : 12 }}>
                      <div
                        style={{
                          fontWeight: isActive || isDone ? 700 : 500,
                          color: isActive
                            ? "#facc15"
                            : isDone
                              ? "#fff"
                              : "rgba(255,255,255,0.5)",
                          fontSize: 14,
                        }}
                      >
                        {st.label}
                        {isActive && (
                          <span
                            style={{
                              marginLeft: 8,
                              fontSize: 10,
                              padding: "2px 7px",
                              borderRadius: 999,
                              background: "#facc15",
                              color: "#000",
                              fontWeight: 800,
                              verticalAlign: "middle",
                            }}
                          >
                            CURRENT
                          </span>
                        )}
                      </div>
                      <div
                        className="muted"
                        style={{
                          fontSize: 12,
                          marginTop: 2,
                          opacity: isDone || isActive ? 0.9 : 0.55,
                        }}
                      >
                        {st.description}
                      </div>
                    </div>

                    {/* Date Badge */}
                    <div
                      className="muted"
                      style={{ fontSize: 11, paddingTop: 7, whiteSpace: "nowrap" }}
                    >
                      {stageDate ? formatIndianShortDate(stageDate) : ""}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Action Buttons */}
            <div
              style={{
                display: "flex",
                gap: 10,
                flexWrap: "wrap",
                paddingTop: 14,
                borderTop: "1px solid rgba(255,255,255,0.10)",
              }}
            >
              {order.gallerySlug && order.photoCount > 0 && (
                <Link
                  href={`/gallery/${order.gallerySlug}`}
                  className="btn btn-primary"
                  style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                >
                  <ImageIcon size={15} /> Open Photo Gallery
                </Link>
              )}

              {order.flipbookSlug && (
                <Link
                  href={`/flipbook/${order.flipbookSlug}`}
                  target="_blank"
                  className="btn btn-ghost"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    borderColor: "rgba(250,204,21,0.5)",
                    color: "#fde68a",
                  }}
                >
                  <BookOpen size={15} /> Open 3D E-Album <ExternalLink size={13} />
                </Link>
              )}

              <a
                href={waHelpHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-ghost"
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                <MessageCircle size={15} /> Ask on WhatsApp
              </a>

              {order.eventCode && (
                <button
                  type="button"
                  onClick={() => void handleCopyTrackLink(order)}
                  className="btn btn-ghost"
                  style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                >
                  {copiedCode === order.eventId ? (
                    <>
                      <Check size={14} /> Link Copied!
                    </>
                  ) : (
                    <>
                      <Copy size={14} /> Copy Track Link
                    </>
                  )}
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
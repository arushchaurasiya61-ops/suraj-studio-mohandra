"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { GlassCard } from "@/components/GlassCard";
import type { StudioServiceItem } from "@/lib/default-services";

export function ServicesPublicGrid({
  services,
  whatsappNumber,
}: {
  services: StudioServiceItem[];
  whatsappNumber: string;
}) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [search, setSearch] = useState("");

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const s of services) {
      if (s.category) set.add(s.category);
    }
    return ["All", ...Array.from(set)];
  }, [services]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((s) => {
      if (selectedCategory !== "All" && s.category !== selectedCategory) {
        return false;
      }
      if (q) {
        const hay = `${s.name} ${s.category} ${s.description} ${s.priceLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [services, selectedCategory, search]);

  const cleanWa = (whatsappNumber || "919752579532").replace(/\D/g, "");

  return (
    <div style={{ marginTop: 22 }}>
      {/* Filter Bar */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 10,
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 20,
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={active ? "btn btn-primary" : "btn btn-ghost"}
                style={{ padding: "7px 14px", fontSize: 13 }}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search service..."
          style={{
            minWidth: 220,
            padding: "9px 14px",
            borderRadius: 10,
            border: "1px solid rgba(234,179,8,0.3)",
            background: "rgba(0,0,0,0.45)",
            color: "#fff",
            fontSize: 13,
          }}
        />
      </div>

      {filtered.length === 0 ? (
        <GlassCard>
          <p className="muted" style={{ margin: 0 }}>
            No matching services found. Try another keyword or category.
          </p>
        </GlassCard>
      ) : (
        <div className="grid service-grid">
          {filtered.map((s) => (
            <GlassCard key={s.id}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: 8,
                }}
              >
                <span
                  style={{
                    fontSize: 11,
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    color: "#eab308",
                  }}
                >
                  {s.category}
                </span>
                {s.priceLabel && (
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: "#fde68a",
                      background: "rgba(234,179,8,0.16)",
                      border: "1px solid rgba(234,179,8,0.35)",
                      padding: "2px 8px",
                      borderRadius: 999,
                    }}
                  >
                    {s.priceLabel}
                  </span>
                )}
              </div>

              <h3 style={{ marginTop: 8 }}>{s.name}</h3>
              <p className="muted">
                {s.description ||
                  "Professional studio service with enquiry, booking and delivery support."}
              </p>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <Link className="btn btn-primary" href="/booking">
                  Book Now
                </Link>
                <a
                  className="btn btn-ghost"
                  target="_blank"
                  rel="noreferrer"
                  href={
                    `https://wa.me/${cleanWa}?text=` +
                    encodeURIComponent(
                      "Hello Suraj Studio Mohandra, I want information about " + s.name
                    )
                  }
                >
                  WhatsApp
                </a>
              </div>
            </GlassCard>
          ))}
        </div>
      )}
    </div>
  );
}
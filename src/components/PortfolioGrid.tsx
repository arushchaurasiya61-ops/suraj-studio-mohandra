"use client";

import { useMemo, useState } from "react";

import type { PortfolioItem } from "@/lib/portfolio";

function thumbnailSrc(src: string) {
  if (!src.startsWith("/api/gallery/photos/")) return src;
  return `${src}${src.includes("?") ? "&" : "?"}thumb=1`;
}

export function PortfolioGrid({ items }: { items: PortfolioItem[] }) {
  const [active, setActive] = useState("All");
  const [broken, setBroken] = useState<Record<string, boolean>>({});

  const categories = useMemo(
    () => Array.from(new Set(items.map((item) => item.category).filter(Boolean))),
    [items]
  );

  const filtered = active === "All" ? items : items.filter((item) => item.category === active);

  if (items.length === 0) {
    return (
      <div className="glass gold card" style={{ padding: 24 }}>
        <p className="muted" style={{ margin: 0 }}>
          Portfolio photos are coming soon.
        </p>
      </div>
    );
  }

  return (
    <>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 22 }}>
        {["All", ...categories].map((category) => (
          <button
            key={category}
            type="button"
            className={category === active ? "btn btn-primary" : "glass btn"}
            onClick={() => setActive(category)}
          >
            {category}
          </button>
        ))}
      </div>

      <div className="grid photo-grid">
        {filtered.map((item) => (
          <figure
            key={item.id}
            className="photo"
            style={{ margin: 0, border: "1px solid rgba(212,175,55,0.22)" }}
          >
            {broken[item.id] ? (
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  display: "grid",
                  placeItems: "center",
                  padding: 14,
                  textAlign: "center",
                  color: "#bdbdbd",
                  fontSize: 13,
                }}
              >
                {item.category}
              </div>
            ) : (
              <img
                src={thumbnailSrc(item.src)}
                alt={`${item.category} photography by Suraj Studio Mohandra`}
                loading="lazy"
                decoding="async"
                onError={() => setBroken((prev) => ({ ...prev, [item.id]: true }))}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  display: "block",
                }}
              />
            )}

            <figcaption
              style={{
                position: "absolute",
                left: 12,
                bottom: 12,
                padding: "5px 10px",
                borderRadius: 999,
                background: "rgba(0,0,0,0.55)",
                border: "1px solid rgba(212,175,55,0.35)",
                color: "#fff",
                fontSize: 12,
                letterSpacing: "0.02em",
              }}
            >
              {item.category}
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}

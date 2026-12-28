"use client";

import { useMemo } from "react";

export function GoldenDust({
  showPetals = false,
  petalColors = ["#d46a92", "#f3b3c8", "#e5b85c", "#f9d6dc"],
  sparkleCount = 26,
}: {
  showPetals?: boolean;
  petalColors?: string[];
  sparkleCount?: number;
}) {
  const sparkles = useMemo(
    () =>
      Array.from({ length: sparkleCount }).map((_, i) => ({
        id: i,
        left: `${(i * 17.3) % 96}%`,
        top: `${(i * 23.7) % 94}%`,
        size: 3 + (i % 4) * 1.4,
        delay: `${(i % 9) * 0.38}s`,
        duration: `${2.2 + (i % 5) * 0.55}s`,
      })),
    [sparkleCount]
  );

  const petals = useMemo(
    () =>
      Array.from({ length: 22 }).map((_, i) => ({
        id: i,
        left: `${(i * 4.5) % 94}%`,
        delay: `${(i % 7) * 0.3}s`,
        duration: `${4.1 + (i % 5) * 0.6}s`,
        size: 9 + (i % 4) * 3.5,
        color: petalColors[i % petalColors.length],
      })),
    [petalColors]
  );

  return (
    <>
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          zIndex: 12,
          overflow: "hidden",
        }}
      >
        {sparkles.map((s) => (
          <span
            key={s.id}
            style={{
              position: "absolute",
              left: s.left,
              top: s.top,
              width: s.size,
              height: s.size,
              borderRadius: "50%",
              background:
                "radial-gradient(circle, #fffbe6 0%, #f6d373 55%, transparent 100%)",
              boxShadow: "0 0 8px rgba(246, 211, 115, 0.9)",
              animation: `ssmSparkleTwinkle ${s.duration} ease-in-out ${s.delay} infinite`,
            }}
          />
        ))}
      </div>

      {showPetals && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            pointerEvents: "none",
            zIndex: 80,
            overflow: "hidden",
          }}
        >
          {petals.map((p) => (
            <span
              key={p.id}
              style={{
                position: "absolute",
                top: -22,
                left: p.left,
                width: p.size,
                height: p.size * 1.4,
                borderRadius: "68% 32% 68% 32%",
                background: p.color,
                boxShadow: "0 2px 6px rgba(0,0,0,0.18)",
                animation: `ssmPetalDrift ${p.duration} linear ${p.delay} infinite`,
              }}
            />
          ))}
        </div>
      )}
    </>
  );
}
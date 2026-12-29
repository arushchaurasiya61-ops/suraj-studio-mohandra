"use client";

import { useState, type CSSProperties, type ReactNode } from "react";

type ImageRatio = "16/9" | "4/3" | "3/2" | "4/5" | "1/1";
type FocalPreset = "portrait" | "center" | "top";
type RadiusPreset = "none" | "sm" | "md" | "lg" | "full";

interface StudioImageProps {
  src?: string | null;
  alt: string;
  ratio?: ImageRatio;
  focal?: FocalPreset;
  radius?: RadiusPreset;
  scrim?: boolean;
  priority?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

const FOCAL_MAP: Record<FocalPreset, string> = {
  portrait: "50% 22%",
  center: "50% 50%",
  top: "50% 10%",
};

const RADIUS_MAP: Record<RadiusPreset, string> = {
  none: "0px",
  sm: "var(--radius-sm, 8px)",
  md: "var(--radius-md, 14px)",
  lg: "var(--radius-lg, 20px)",
  full: "9999px",
};

export default function StudioImage({
  src,
  alt,
  ratio = "16/9",
  focal = "portrait",
  radius = "md",
  scrim = false,
  priority = false,
  className = "",
  style,
  children,
}: StudioImageProps) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  const showFallback = !src || failed;

  return (
    <div
      className={`studio-media-frame ${className}`.trim()}
      style={{
        position: "relative",
        width: "100%",
        aspectRatio: ratio,
        overflow: "hidden",
        borderRadius: RADIUS_MAP[radius],
        backgroundColor: "var(--bg-surface, #14110c)",
        border: "1px solid var(--border-subtle, rgba(212, 175, 55, 0.16))",
        ...style,
      }}
    >
      {showFallback ? (
        <div
          role="img"
          aria-label={alt || "Image unavailable"}
          style={{
            position: "absolute",
            inset: 0,
            display: "grid",
            placeItems: "center",
            padding: "16px",
            textAlign: "center",
            background:
              "radial-gradient(circle at top, rgba(212, 175, 55, 0.14), rgba(14, 12, 9, 0.96) 70%)",
            color: "var(--text-secondary, #b8b2a6)",
            fontSize: "13px",
          }}
        >
          <div>
            <div style={{ color: "var(--brand-gold, #facc15)", fontWeight: 700, letterSpacing: "0.08em" }}>
              SURAJ STUDIO
            </div>
            <div style={{ marginTop: "4px", opacity: 0.8 }}>Photo preview unavailable</div>
          </div>
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: FOCAL_MAP[focal],
            opacity: loaded ? 1 : 0,
            transition: "opacity 220ms ease",
            display: "block",
          }}
        />
      )}

      {scrim && (
        <div
          aria-hidden="true"
          className="studio-photo-scrim"
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
          }}
        />
      )}

      {children ? (
        <div style={{ position: "absolute", inset: 0, zIndex: 2, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
          {children}
        </div>
      ) : null}
    </div>
  );
}
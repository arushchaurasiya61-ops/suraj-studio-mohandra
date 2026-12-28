"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

export function SmartArtwork({
  src,
  alt,
  style,
  className,
  fallback,
}: {
  src: string;
  alt: string;
  style?: CSSProperties;
  className?: string;
  fallback?: ReactNode;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return <>{fallback ?? null}</>;
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      style={style}
      onError={() => setFailed(true)}
    />
  );
}
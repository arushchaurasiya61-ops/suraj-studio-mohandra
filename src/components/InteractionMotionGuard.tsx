"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export default function InteractionMotionGuard() {
  const pathname = usePathname();
  const [progress, setProgress] = useState<number>(0);
  const [visible, setVisible] = useState<boolean>(false);
  const trickleRef = useRef<number | null>(null);
  const hideRef = useRef<number | null>(null);
  const failsafeRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (trickleRef.current) window.clearInterval(trickleRef.current);
    if (hideRef.current) window.clearTimeout(hideRef.current);
    if (failsafeRef.current) window.clearTimeout(failsafeRef.current);
    trickleRef.current = null;
    hideRef.current = null;
    failsafeRef.current = null;
  };

  // Finish progress bar whenever route changes
  useEffect(() => {
    if (!visible && progress === 0) return;
    clearTimers();
    setProgress(100);
    hideRef.current = window.setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 220);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Trigger top gold bar on internal route link clicks + light haptic on primary buttons
  useEffect(() => {
    const startProgress = () => {
      clearTimers();
      setVisible(true);
      setProgress(24);
      trickleRef.current = window.setInterval(() => {
        setProgress((prev) => (prev < 84 ? prev + Math.max(2, (84 - prev) * 0.14) : prev));
      }, 180);
      failsafeRef.current = window.setTimeout(() => {
        clearTimers();
        setVisible(false);
        setProgress(0);
      }, 4500);
    };

    const onClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (!target) return;

      // Subtle haptic tick on primary button taps (Android)
      const primaryBtn = target.closest(".btn-primary, button[type='submit']");
      if (primaryBtn && typeof navigator !== "undefined" && "vibrate" in navigator) {
        try {
          navigator.vibrate(6);
        } catch {
          // Ignore unsupported environments
        }
      }

      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }

      const link = target.closest("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;

      const rawHref = link.getAttribute("href") || "";
      if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) {
        return;
      }

      try {
        const dest = new URL(link.href, window.location.origin);
        if (dest.origin !== window.location.origin) return;
        if (dest.pathname === window.location.pathname && dest.search === window.location.search) {
          return;
        }
        startProgress();
      } catch {
        // Ignore malformed URLs
      }
    };

    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      clearTimers();
    };
  }, []);

  // Subtle below-the-fold scroll reveal across all pages
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;

    const nodes = Array.from(
      document.querySelectorAll<HTMLElement>(
        "main section, main .service-card, main .studio-media-frame"
      )
    );

    const targets: HTMLElement[] = [];
    const vh = window.innerHeight || 800;

    for (const el of nodes) {
      if (el.dataset.revealDone === "1") continue;
      if (window.getComputedStyle(el).position === "fixed") continue;
      const rect = el.getBoundingClientRect();
      // Only animate elements starting below the fold so initial load never flickers
      if (rect.top > vh * 0.94) {
        el.classList.add("studio-reveal-init");
        targets.push(el);
      }
    }

    if (targets.length === 0) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const el = entry.target as HTMLElement;
            el.classList.add("studio-reveal-in");
            el.dataset.revealDone = "1";
            io.unobserve(el);
          }
        }
      },
      { threshold: 0.04, rootMargin: "0px 0px -20px 0px" }
    );

    targets.forEach((el) => io.observe(el));

    return () => {
      io.disconnect();
      // Clean up any unrevealed items on route change
      targets.forEach((el) => {
        el.classList.remove("studio-reveal-init");
        el.classList.add("studio-reveal-in");
      });
    };
  }, [pathname]);

  if (!visible && progress === 0) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: 3,
        zIndex: 9999,
        pointerEvents: "none",
        opacity: visible ? 1 : 0,
        transition: "opacity 200ms ease",
      }}
    >
      <div
        style={{
          height: "100%",
          width: `${Math.min(100, Math.max(0, progress))}%`,
          background:
            "linear-gradient(90deg, var(--brand-gold-deep, #ca8a04), var(--brand-gold, #facc15), #fef08a)",
          boxShadow: "0 0 10px rgba(250, 204, 21, 0.65)",
          transition: "width 180ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      />
    </div>
  );
}
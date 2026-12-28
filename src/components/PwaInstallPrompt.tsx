"use client";

import { useEffect, useState } from "react";
import { Download, Share, Smartphone, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "ssm_pwa_dismissed_until";

export function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showBanner, setShowBanner] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // 1. Register Service Worker silently
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    // 2. Skip install prompt if already running as installed app
    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) return;

    // 3. Respect 7-day dismissal
    try {
      const until = Number(localStorage.getItem(DISMISS_KEY) || "0");
      if (until > Date.now()) return;
    } catch {
      // ignore
    }

    // 4. Detect iOS Safari (no beforeinstallprompt event)
    const ua = window.navigator.userAgent || "";
    const iosDevice = /iPhone|iPad|iPod/i.test(ua);
    const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua);
    if (iosDevice && isSafari) {
      setIsIos(true);
      const timer = window.setTimeout(() => setShowBanner(true), 4500);
      return () => window.clearTimeout(timer);
    }

    // 5. Capture Android / Desktop Chrome install prompt
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowBanner(true);
    };

    const onInstalled = () => {
      setShowBanner(false);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  function handleDismiss() {
    setShowBanner(false);
    setShowIosGuide(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now() + 7 * 86400000));
    } catch {
      // ignore
    }
  }

  async function handleInstallClick() {
    if (isIos) {
      setShowIosGuide((v) => !v);
      return;
    }
    if (!deferredPrompt) return;
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setShowBanner(false);
      }
      setDeferredPrompt(null);
    } catch {
      setShowBanner(false);
    }
  }

  if (!showBanner) return null;

  return (
    <div
      style={{
        position: "fixed",
        left: 14,
        bottom: 16,
        zIndex: 4200,
        maxWidth: "min(340px, calc(100vw - 28px))",
      }}
    >
      <div
        style={{
          borderRadius: 16,
          padding: "11px 13px",
          background: "rgba(14, 11, 7, 0.94)",
          border: "1px solid rgba(212, 175, 55, 0.55)",
          boxShadow: "0 16px 40px rgba(0, 0, 0, 0.65)",
          backdropFilter: "blur(14px)",
          color: "#fff",
          display: "grid",
          gap: 8,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: "linear-gradient(135deg, #facc15, #a16207)",
              color: "#0b0905",
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
            } as React.CSSProperties}
          >
            <Smartphone size={18} />
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.2 }}>
              Install Suraj Studio App
            </div>
            <div style={{ fontSize: 11, color: "#b5afa4", marginTop: 2 }}>
              1-tap access to Gallery, Frames & Tracker
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleInstallClick()}
            style={{
              padding: "7px 12px",
              borderRadius: 999,
              border: 0,
              background: "linear-gradient(135deg, #facc15, #ca8a04)",
              color: "#0b0905",
              fontSize: 12,
              fontWeight: 800,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              whiteSpace: "nowrap",
            }}
          >
            {isIos ? <Share size={13} /> : <Download size={13} />}
            Install
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss install banner"
            style={{
              background: "none",
              border: 0,
              color: "#a1a1aa",
              cursor: "pointer",
              padding: 2,
              display: "grid",
              placeItems: "center",
            }}
          >
            <X size={15} />
          </button>
        </div>

        {isIos && showIosGuide && (
          <div
            style={{
              fontSize: 11,
              color: "#fde68a",
              padding: "8px 10px",
              borderRadius: 10,
              background: "rgba(250, 204, 21, 0.12)",
              lineHeight: 1.45,
            }}
          >
            iPhone / iPad par install karne ke liye Safari mein neeche{" "}
            <strong>Share</strong> button tap karein aur{" "}
            <strong>“Add to Home Screen”</strong> select karein.
          </div>
        )}
      </div>
    </div>
  );
}
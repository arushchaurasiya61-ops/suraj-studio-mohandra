"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { EyeOff, Shield } from "lucide-react";

const ADMIN_UNLOCK_KEY = "ssm_admin_mode_unlocked";
const ADMIN_UNLOCK_EVENT = "ssm-admin-unlock-change";
const REQUIRED_TAPS = 7;
const TAP_WINDOW_MS = 3500;

export function SecretAdminTapArea({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const tapCountRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const [hint, setHint] = useState("");

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  function handleTap() {
    tapCountRef.current += 1;

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }

    const current = tapCountRef.current;

    if (current >= REQUIRED_TAPS) {
      tapCountRef.current = 0;
      setHint("Opening Admin Panel...");
      try {
        localStorage.setItem(ADMIN_UNLOCK_KEY, "1");
        window.dispatchEvent(new Event(ADMIN_UNLOCK_EVENT));
      } catch {
        // ignore storage errors
      }
      window.location.href = "/admin";
      return;
    }

    // Keep first 4 taps silent so normal customers do not notice
    const remaining = REQUIRED_TAPS - current;
    if (remaining <= 2) {
      setHint(`${remaining} tap${remaining === 1 ? "" : "s"} more for Admin`);
    } else {
      setHint("");
    }

    timerRef.current = window.setTimeout(() => {
      tapCountRef.current = 0;
      setHint("");
    }, TAP_WINDOW_MS);
  }

  return (
    <>
      <div
        onClick={handleTap}
        className={className}
        style={{
          userSelect: "none",
          WebkitUserSelect: "none",
          WebkitTapHighlightColor: "transparent",
          cursor: "default",
        }}
      >
        {children}
      </div>

      {hint && (
        <div
          style={{
            position: "fixed",
            top: 18,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 9999,
            padding: "8px 16px",
            borderRadius: 999,
            background: "rgba(12, 10, 7, 0.94)",
            border: "1px solid rgba(212, 175, 55, 0.65)",
            color: "#f4d675",
            fontSize: 12,
            fontWeight: 700,
            boxShadow: "0 12px 30px rgba(0, 0, 0, 0.6)",
            pointerEvents: "none",
          }}
        >
          {hint}
        </div>
      )}
    </>
  );
}

export function SecretAdminFloatingButton() {
  const pathname = usePathname() || "/";
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    const sync = () => {
      try {
        setUnlocked(localStorage.getItem(ADMIN_UNLOCK_KEY) === "1");
      } catch {
        setUnlocked(false);
      }
    };

    sync();
    window.addEventListener(ADMIN_UNLOCK_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(ADMIN_UNLOCK_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [pathname]);

  if (!unlocked || pathname.startsWith("/admin") || pathname.startsWith("/invite")) {
    return null;
  }

  return (
    <div
      style={{
        position: "fixed",
        right: 20,
        bottom: 130,
        zIndex: 4150,
      }}
    >
      <Link
        href="/admin"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          padding: "8px 14px",
          borderRadius: 999,
          background: "linear-gradient(135deg, #21190c, #0f0c07)",
          border: "1px solid rgba(212, 175, 55, 0.8)",
          color: "#f4d675",
          fontSize: 12,
          fontWeight: 800,
          textDecoration: "none",
          boxShadow: "0 12px 30px rgba(0, 0, 0, 0.65)",
          whiteSpace: "nowrap",
        }}
      >
        <Shield size={13} style={{ flexShrink: 0 }} /> Admin Panel
      </Link>
    </div>
  );
}

export function MarkAdminUnlocked() {
  useEffect(() => {
    try {
      localStorage.setItem(ADMIN_UNLOCK_KEY, "1");
      window.dispatchEvent(new Event(ADMIN_UNLOCK_EVENT));
    } catch {
      // ignore
    }
  }, []);

  return null;
}

export function LockAdminButtonControl() {
  const [hiddenMsg, setHiddenMsg] = useState(false);

  function handleHide() {
    try {
      localStorage.removeItem(ADMIN_UNLOCK_KEY);
      window.dispatchEvent(new Event(ADMIN_UNLOCK_EVENT));
      setHiddenMsg(true);
      window.setTimeout(() => setHiddenMsg(false), 3000);
    } catch {
      // ignore
    }
  }

  return (
    <button
      type="button"
      onClick={handleHide}
      style={{
        width: "100%",
        marginTop: 12,
        padding: "9px 12px",
        borderRadius: 12,
        border: "1px solid rgba(248, 113, 113, 0.35)",
        background: "rgba(239, 68, 68, 0.1)",
        color: "#fca5a5",
        fontSize: 12,
        fontWeight: 600,
        cursor: "pointer",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
      }}
    >
      <EyeOff size={13} style={{ flexShrink: 0 }} />
      {hiddenMsg ? "Admin Btn Hidden" : "Hide Admin Button"}
    </button>
  );
}
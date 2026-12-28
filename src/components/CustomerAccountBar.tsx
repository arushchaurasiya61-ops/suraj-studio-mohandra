"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogIn, LogOut, User } from "lucide-react";

export function CustomerAccountBar() {
  const pathname = usePathname() || "/";
  const [checked, setChecked] = useState(false);
  const [customer, setCustomer] = useState<{ name: string; phone: string } | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const hidden =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/invite");

  useEffect(() => {
    if (hidden) return;
    let cancelled = false;
    fetch("/api/customer/auth", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled) return;
        if (data?.authenticated && data.customer) {
          setCustomer({
            name: String(data.customer.name || "Guest"),
            phone: String(data.customer.phone || ""),
          });
        } else {
          setCustomer(null);
        }
        setChecked(true);
      })
      .catch(() => {
        if (!cancelled) setChecked(true);
      });
    return () => {
      cancelled = true;
    };
  }, [pathname, hidden]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/customer/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });
    } finally {
      window.location.href = "/";
    }
  }

  if (hidden || !checked) return null;

  return (
    <div
      style={{
        position: "fixed",
        right: 14,
        bottom: 16,
        zIndex: 4100,
      }}
    >
      {customer ? (
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "7px 10px 7px 12px",
            borderRadius: 999,
            background: "rgba(12, 10, 7, 0.92)",
            border: "1px solid rgba(212, 175, 55, 0.45)",
            boxShadow: "0 12px 30px rgba(0, 0, 0, 0.55)",
            backdropFilter: "blur(12px)",
            color: "#f8f5ec",
            fontSize: 12,
          }}
        >
          <User size={13} color="#facc15" />
          <span
            style={{
              maxWidth: 120,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              fontWeight: 600,
            }}
          >
            {customer.name}
          </span>
          <button
            type="button"
            disabled={loggingOut}
            onClick={() => void handleLogout()}
            title="Logout"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
              padding: "4px 9px",
              borderRadius: 999,
              border: "1px solid rgba(248, 113, 113, 0.4)",
              background: "rgba(239, 68, 68, 0.16)",
              color: "#fca5a5",
              fontSize: 11,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <LogOut size={11} /> {loggingOut ? "..." : "Logout"}
          </button>
        </div>
      ) : (
        <Link
          href="/login"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "9px 14px",
            borderRadius: 999,
            background: "linear-gradient(135deg, #facc15, #ca8a04)",
            color: "#0b0905",
            fontSize: 12,
            fontWeight: 800,
            textDecoration: "none",
            boxShadow: "0 12px 30px rgba(0, 0, 0, 0.55)",
          }}
        >
          <LogIn size={13} /> Client Login
        </Link>
      )}
    </div>
  );
}
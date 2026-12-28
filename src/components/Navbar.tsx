"use client";

import Link from "next/link";
import { useState } from "react";

const LINKS = [
  { href: "/", label: "Home" }, { href: "/portfolio", label: "Portfolio" },
  { href: "/packages", label: "Packages" },
  { href: "/services", label: "Services" }, { href: "/order-prints", label: "Products" },
  { href: "/gallery", label: "Client Gallery" },
  { href: "/about", label: "About" },
  { href: "/booking", label: "Book Us" },
  { href: "/contact", label: "Contact" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <div className="nav container">
      <div className="nav-inner glass">
        <Link href="/" className="logo" onClick={() => setOpen(false)}>
          SS <b>MOHANDRA</b>
        </Link>

        <div className="nav-links mobile-hide">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <Link className="btn btn-ghost mobile-hide" href="/gallery">
            Search Event
          </Link>
          <Link className="btn btn-primary mobile-hide" href="/booking">
            Book Now
          </Link>
          <button
            type="button"
            className="nav-toggle"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>

      {open && (
        <div className="nav-drawer glass gold">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          <Link
            className="btn btn-ghost"
            href="/gallery"
            onClick={() => setOpen(false)}
          >
            Search Event
          </Link>
        </div>
      )}
    </div>
  );
}

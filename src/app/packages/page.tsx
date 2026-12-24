import type { Metadata } from "next";
import Link from "next/link";
import { GlassCard } from "@/components/GlassCard";
import { STUDIO_PACKAGES, formatRupees, packageWhatsAppUrl } from "@/lib/packages";

export const metadata: Metadata = {
  title: "Wedding Packages — Silver, Gold & Royal",
  description:
    "Wedding and pre-wedding photography packages from Suraj Studio Mohandra — Silver (traditional coverage), Gold (candid + cinematic + drone), Royal (complete wedding story) and Pre-Wedding Shoot.",
  alternates: { canonical: "/packages" },
};

export default function PackagesPage() {
  return (
    <main className="section">
      <div className="container">
        <p className="gold-text">PACKAGES</p>
        <h1 style={{ marginBottom: 8 }}>Wedding Packages</h1>
        <p className="muted" style={{ maxWidth: 760 }}>
          Simple, transparent packages for your wedding and pre-wedding shoot — from traditional
          coverage to a complete pre-wedding + wedding story. Prices below are starting rates; the
          final quote depends on your dates, location and coverage days.
        </p>

        <div className="grid" style={{ marginTop: 28, alignItems: "stretch", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))" }}>
          {STUDIO_PACKAGES.map((pkg) => (
            <GlassCard
              key={pkg.id}
              className="service-card"
              style={
                pkg.featured
                  ? { borderColor: "rgba(212,175,55,0.65)", boxShadow: "0 0 32px rgba(212,175,55,0.14)" }
                  : undefined
              }
            >
              {pkg.featured && (
                <span className="status-chip success-chip" style={{ marginBottom: 10, display: "inline-flex" }}>
                  Most Popular
                </span>
              )}
              <h2 style={{ margin: "4px 0 4px", fontSize: 26 }}>{pkg.name}</h2>
              <p className="muted" style={{ marginTop: 0 }}>{pkg.tagline}</p>

              <div style={{ margin: "16px 0" }}>
                <span className="gold-text" style={{ fontSize: 34, fontWeight: 900 }}>
                  {formatRupees(pkg.price)}
                </span>
                <div className="muted tiny">starting from</div>
              </div>

              <ul style={{ margin: "0 0 18px", paddingLeft: 18, lineHeight: 1.8 }}>
                {pkg.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: "auto" }}>
                <a
                  className="btn btn-primary"
                  href={packageWhatsAppUrl(pkg)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Enquire on WhatsApp
                </a>
                <Link className="btn btn-ghost" href="/booking">
                  Book Online
                </Link>
              </div>
            </GlassCard>
          ))}
        </div>

        <GlassCard style={{ marginTop: 28 }}>
          <h3 style={{ marginTop: 0 }}>Need a custom package?</h3>
          <p className="muted" style={{ marginBottom: 14 }}>
            Every wedding is different — extra days, additional functions, more pages or a bigger
            album can all be arranged. Share your event date, venue and functions, and we&apos;ll
            build a quote around what you need.
          </p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Link className="btn btn-primary" href="/booking">
              Get a Custom Quote
            </Link>
            <a
              className="btn btn-ghost"
              href="https://wa.me/919752579532"
              target="_blank"
              rel="noopener noreferrer"
            >
              Message on WhatsApp
            </a>
          </div>
        </GlassCard>
      </div>
    </main>
  );
}

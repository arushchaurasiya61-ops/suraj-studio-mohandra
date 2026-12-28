import type { Metadata } from "next";
import Link from "next/link";
import { GlassCard } from "@/components/GlassCard";
import { getWebsiteContent } from "@/lib/website-content";
import { buildPackageWaUrl, formatInr } from "@/lib/website-content-types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Wedding Packages & Pricing",
  description:
    "Explore Silver, Gold, Royal and Pre-Wedding photography & cinematic film packages by Suraj Studio Mohandra.",
  alternates: { canonical: "/packages" },
};

export default async function PackagesPage() {
  const content = await getWebsiteContent();

  return (
    <main className="section">
      <div className="container">
        <p className="gold-text">PACKAGES</p>
        <h1 style={{ marginTop: 0 }}>{content.packagesIntro.heading}</h1>
        <p className="muted" style={{ maxWidth: 760 }}>
          {content.packagesIntro.description}
        </p>

        <div
          className="grid"
          style={{
            marginTop: 28,
            alignItems: "stretch",
            gridTemplateColumns: "repeat(auto-fit, minmax(270px, 1fr))",
            gap: 18,
          }}
        >
          {content.packages.map((pkg) => (
            <GlassCard
              key={pkg.id}
              className="service-card"
              style={
                pkg.featured
                  ? {
                      borderColor: "rgba(212,175,55,0.68)",
                      boxShadow: "0 0 34px rgba(212,175,55,0.16)",
                    }
                  : undefined
              }
            >
              {pkg.featured && (
                <span
                  className="status-chip success-chip"
                  style={{ marginBottom: 8, display: "inline-flex" }}
                >
                  Most Popular
                </span>
              )}

              <h2 style={{ margin: "4px 0", fontSize: 24 }}>{pkg.name}</h2>
              <p className="muted" style={{ marginTop: 0 }}>
                {pkg.tagline}
              </p>

              <div style={{ margin: "12px 0 16px" }}>
                <span className="gold-text" style={{ fontSize: 34, fontWeight: 900 }}>
                  {formatInr(pkg.price)}
                </span>
                <span className="muted tiny"> starting from</span>
              </div>

              <ul
                style={{
                  listStyle: "none",
                  padding: 0,
                  margin: "0 0 20px",
                  display: "grid",
                  gap: 8,
                }}
              >
                {pkg.features
                  .filter((f) => f.trim().length > 0)
                  .map((feat, i) => (
                    <li key={i} className="muted" style={{ fontSize: 14 }}>
                      <span style={{ color: "#eab308", marginRight: 8 }}>{"\u2713"}</span>
                      {feat}
                    </li>
                  ))}
              </ul>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: "auto" }}>
                <a
                  className="btn btn-primary"
                  href={buildPackageWaUrl(pkg, content.contact.whatsapp)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  WhatsApp Enquiry
                </a>
                <Link className="btn btn-ghost" href="/booking">
                  Book Now
                </Link>
              </div>
            </GlassCard>
          ))}
        </div>
      </div>
    </main>
  );
}
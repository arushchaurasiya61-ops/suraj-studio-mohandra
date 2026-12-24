import type { Metadata } from "next";
import { PortfolioGrid } from "@/components/PortfolioGrid";
import { getPortfolioItems } from "@/lib/portfolio";

export const metadata: Metadata = {
  title: "Portfolio — Wedding & Pre-Wedding Photography",
  description:
    "Wedding, pre-wedding and celebration photography by Suraj Studio Mohandra, Mohandra, Madhya Pradesh.",
  alternates: { canonical: "/portfolio" },
};

export const dynamic = "force-dynamic";

export default async function Portfolio() {
  const items = await getPortfolioItems(60);

  return (
    <main className="section">
      <div className="container">
        <div style={{ marginBottom: 24 }}>
          <p className="gold-text">OUR WORK</p>
          <h1 style={{ marginBottom: 8 }}>Portfolio</h1>
          <p className="muted">Wedding • Pre-Wedding • Portraits • Celebrations</p>
        </div>

        <PortfolioGrid items={items} />
      </div>
    </main>
  );
}

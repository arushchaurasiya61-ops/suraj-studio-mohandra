import type { Metadata } from "next";
import Link from "next/link";
import { GlassCard } from "@/components/GlassCard";
import { getWebsiteContent } from "@/lib/website-content";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Meet Suraj Studio Mohandra \u2014 a wedding photography, filmmaking and design studio in Mohandra, Madhya Pradesh.",
  alternates: { canonical: "/about" },
};

export default async function About() {
  const content = await getWebsiteContent();
  const cards = content.about.cards;

  return (
    <main className="section">
      <div className="container" style={{ maxWidth: 900 }}>
        <h1>{content.about.pageTitle}</h1>

        {cards.map((card, idx) => {
          const isLast = idx === cards.length - 1;
          return (
            <GlassCard key={card.id}>
              <h2>{card.heading}</h2>
              <p>{card.body}</p>
              {isLast && (
                <>
                  {content.about.closingText && <p>{content.about.closingText}</p>}
                  <Link className="btn btn-primary" href="/booking">
                    Book Your Event
                  </Link>
                </>
              )}
            </GlassCard>
          );
        })}
      </div>
    </main>
  );
}
import type { Metadata } from "next";
import { GlassCard } from "@/components/GlassCard";
import { getWebsiteContent } from "@/lib/website-content";
import { cleanPhoneDigits } from "@/lib/website-content-types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact \u2014 Call, WhatsApp & Directions",
  description:
    "Contact Suraj Studio Mohandra \u2014 call, message on WhatsApp, or get directions to our studio in Mohandra, Madhya Pradesh.",
  alternates: { canonical: "/contact" },
};

export default async function Contact() {
  const content = await getWebsiteContent();
  const { phone1, phone2, whatsapp, address, mapsUrl, intro, faqs } = content.contact;
  const waDigits = cleanPhoneDigits(whatsapp);
  const p1Digits = phone1.replace(/\D/g, "");
  const p2Digits = phone2.replace(/\D/g, "");

  return (
    <main className="section">
      <div className="container">
        <h1>Contact</h1>
        <p className="muted" style={{ maxWidth: 760 }}>
          {intro}{" "}
          {phone1 && <a href={`tel:+91${p1Digits}`}>{phone1}</a>}
          {phone2 && (
            <>
              {" or "}
              <a href={`tel:+91${p2Digits}`}>{phone2}</a>
            </>
          )}
          {", or "}
          <a
            target="_blank"
            rel="noopener noreferrer"
            href={`https://wa.me/${waDigits}`}
          >
            message us on WhatsApp
          </a>
          .
        </p>

        <div className="grid service-grid">
          <GlassCard>
            <h3>Phone</h3>
            <p>
              {phone1}
              {phone2 && (
                <>
                  <br />
                  {phone2}
                </>
              )}
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {phone1 && (
                <a className="btn btn-primary" href={`tel:+91${p1Digits}`}>
                  Call {phone1}
                </a>
              )}
              {phone2 && (
                <a className="btn btn-ghost" href={`tel:+91${p2Digits}`}>
                  Call {phone2}
                </a>
              )}
            </div>
          </GlassCard>

          <GlassCard>
            <h3>WhatsApp</h3>
            <p>{whatsapp}</p>
            <a
              className="btn btn-primary"
              target="_blank"
              rel="noopener noreferrer"
              href={`https://wa.me/${waDigits}`}
            >
              Message
            </a>
          </GlassCard>

          <GlassCard>
            <h3>Location</h3>
            <p>{address}</p>
            <a
              className="btn btn-primary"
              target="_blank"
              rel="noopener noreferrer"
              href={mapsUrl}
            >
              Directions
            </a>
          </GlassCard>
        </div>

        <h2 style={{ marginTop: 48 }}>Frequently asked questions</h2>
        <div className="grid" style={{ gap: 12 }}>
          {faqs.map((faq) => (
            <details className="glass gold card" key={faq.id} style={{ padding: 18 }}>
              <summary style={{ cursor: "pointer", fontWeight: 700 }}>{faq.q}</summary>
              <p className="muted" style={{ marginBottom: 0 }}>
                {faq.a}
              </p>
            </details>
          ))}
        </div>
      </div>
    </main>
  );
}
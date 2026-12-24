import type { Metadata } from 'next';
import { GlassCard } from '@/components/GlassCard';

export const metadata: Metadata = {
  title: 'Contact — Call, WhatsApp & Directions',
  description:
    'Contact Suraj Studio Mohandra — call 9752579532 or 9131590791, message on WhatsApp, or get directions to our studio in Mohandra, Madhya Pradesh.',
  alternates: { canonical: '/contact' },
};

const faqs = [
  {
    q: 'Do you have wedding packages?',
    a: 'Yes — Silver (₹27,000), Gold (₹63,000) and Royal (₹85,000) starting prices for weddings, plus a Pre-Wedding Shoot package from ₹22,000. See the Packages page for full inclusions.',
  },
  {
    q: 'How do I book Suraj Studio Mohandra?',
    a: 'Send an enquiry through the booking form or WhatsApp with your event date, location and the services you would like. We will check availability and discuss coverage and pricing.',
  },
  {
    q: 'Do I need to pay an advance?',
    a: 'Ask us about payment terms before booking — we will share the advance and balance details for your event.',
  },
  {
    q: 'When will I receive my photos and films?',
    a: 'Ask for an estimated delivery date for each item included in your booking. We will share expected timelines for edited photos, films and printed albums.',
  },
  {
    q: 'Is a printed wedding album included?',
    a: 'We offer printed wedding albums and album design. Ask whether an album is included in your quote or can be added separately.',
  },
  {
    q: 'Do you cover weddings outside Mohandra?',
    a: 'Share your venue and event dates so we can check whether we can cover your location.',
  },
  {
    q: 'Can I add drone coverage to my booking?',
    a: 'Ask about drone photography or videography when you share your venue details. Drone coverage depends on venue rules, required permissions and weather at the time of the event.',
  },
];

export default function Contact() {
  return (
    <main className="section">
      <div className="container">
        <h1>Contact</h1>
        <p className="muted" style={{ maxWidth: 760 }}>
          Not sure what coverage you need? Tell us what you&apos;re planning. Call{' '}
          <a href="tel:+919752579532">9752579532</a> or <a href="tel:+919131590791">9131590791</a>, or{' '}
          <a target="_blank" rel="noopener noreferrer" href="https://wa.me/919752579532">
            message us on WhatsApp
          </a>
          . We&apos;re based in Mohandra, Madhya Pradesh.
        </p>

        <div className="grid service-grid">
          <GlassCard>
            <h3>Phone</h3>
            <p>
              9752579532
              <br />
              9131590791
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <a className="btn btn-primary" href="tel:+919752579532">
                Call 9752579532
              </a>
              <a className="btn btn-ghost" href="tel:+919131590791">
                Call 9131590791
              </a>
            </div>
          </GlassCard>
          <GlassCard>
            <h3>WhatsApp</h3>
            <p>9752579532</p>
            <a className="btn btn-primary" target="_blank" href="https://wa.me/919752579532">
              Message
            </a>
          </GlassCard>
          <GlassCard>
            <h3>Location</h3>
            <p>Mohandra, Madhya Pradesh, India</p>
            <a
              className="btn btn-primary"
              target="_blank"
              href="https://www.google.com/maps/search/?api=1&query=Mohandra%2C+Madhya+Pradesh"
            >
              Directions
            </a>
          </GlassCard>
        </div>

        <h2 style={{ marginTop: 48 }}>Frequently asked questions</h2>
        <div className="grid" style={{ gap: 12 }}>
          {faqs.map((faq) => (
            <details className="glass gold card" key={faq.q} style={{ padding: 18 }}>
              <summary style={{ cursor: 'pointer', fontWeight: 700 }}>{faq.q}</summary>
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

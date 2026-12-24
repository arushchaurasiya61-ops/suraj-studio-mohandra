import type { Metadata } from 'next';
import { GlassCard } from '@/components/GlassCard';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Services — Wedding Photography, Films & Albums',
  description:
    'Wedding photography, pre-wedding, candid coverage, cinematic films, drone, editing, prints and album design from Suraj Studio Mohandra, Mohandra, MP.',
  alternates: { canonical: '/services' },
};

const services = ['Wedding Photography', 'Candid Photography', 'Traditional Photography', 'Pre-Wedding Photography', 'Engagement Photography', 'Reception Photography', 'Bridal Photography', 'Groom Photography', 'Couple Photography', 'Birthday Photography', 'Baby Photography', 'Maternity Photography', 'Portrait Photography', 'Family Photography', 'Outdoor Photography', 'Studio Photography', 'Passport Photography', 'Product Photography', 'Event Photography', 'School Photography', 'College Photography', 'Corporate Photography', 'Drone Photography', 'Drone Videography', 'Wedding Videography', 'Cinematic Wedding Films', 'Traditional Wedding Videos', 'Wedding Highlight Films', 'Wedding Teasers', 'Wedding Reels', 'Instagram Reels', 'Slow Motion Videos', 'Video Editing', 'Video Mixing', 'Color Grading', 'Photo Editing', 'Professional Retouching', 'Background Removal', 'Old Photo Restoration', 'Album Designing', 'Premium Wedding Albums', 'Karizma Albums', 'Photo Frames', 'Large Photo Frames', 'Canvas Prints', 'Lamination', 'Photo Printing', 'Passport Photo Printing', 'Digital Invitation Cards', 'Wedding Invitation Videos', 'Save The Date Videos'];

export default function Services() {
  return (
    <main className="section">
      <div className="container">
        <h1>Services</h1>
        <p className="muted" style={{ maxWidth: 760 }}>
          Explore wedding and pre-wedding photography, candid coverage, cinematic films and drone
          photography, along with portraits and event coverage. We also offer photo and video editing,
          prints, album design and digital invitations, so you can choose what fits your occasion.
        </p>
        <div className="grid service-grid">
          {services.map((s) => (
            <GlassCard key={s}>
              <h3>{s}</h3>
              <p className="muted">Professional studio service with enquiry, booking and delivery support.</p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <Link className="btn btn-primary" href="/booking">
                  Book Now
                </Link>
                <a
                  className="btn btn-ghost"
                  target="_blank"
                  href={
                    'https://wa.me/919752579532?text=' +
                    encodeURIComponent('Hello Suraj Studio Mohandra, I want information about ' + s)
                  }
                >
                  WhatsApp
                </a>
              </div>
            </GlassCard>
          ))}
        </div>
      </div>
    </main>
  );
}

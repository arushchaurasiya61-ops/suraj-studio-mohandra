import type { Metadata } from 'next';
import Link from 'next/link';
import { GlassCard } from '@/components/GlassCard';

export const metadata: Metadata = {
  title: 'About Us',
  description:
    'Meet Suraj Studio Mohandra — a wedding photography, filmmaking and design studio in Mohandra, Madhya Pradesh.',
  alternates: { canonical: '/about' },
};

export default function About() {
  return (
    <main className="section">
      <div className="container" style={{ maxWidth: 900 }}>
        <h1>About Suraj Studio Mohandra</h1>

        <GlassCard>
          <h2>Based in Mohandra, focused on your story</h2>
          <p>
            Suraj Studio Mohandra is a photography, filmmaking and design studio based in Mohandra, Madhya
            Pradesh. We tell wedding stories through both the moments everyone comes to see and the smaller
            ones you might miss: a glance before the ceremony, a laugh between portraits, or your family
            together in one frame.
          </p>
        </GlassCard>

        <GlassCard>
          <h2>Room to be yourselves</h2>
          <p>
            We offer direction when it helps, whether that means easing into a pre-wedding shoot or getting
            everyone together for a family portrait. Then we step back for the candid moments, so you can
            spend more of the day with the people you came to celebrate with.
          </p>
        </GlassCard>

        <GlassCard>
          <h2>From the first frame to the finished album</h2>
          <p>
            Photography, cinematic films, editing, prints and album design are all available through one
            studio. Start with the coverage you want, then choose how you&apos;d like to revisit it, from a
            digital gallery to a printed album you can share with family.
          </p>
          <p>
            Tell us what you&apos;re celebrating and check availability for your date.
          </p>
          <Link className="btn btn-primary" href="/booking">
            Book Your Event
          </Link>
        </GlassCard>
      </div>
    </main>
  );
}

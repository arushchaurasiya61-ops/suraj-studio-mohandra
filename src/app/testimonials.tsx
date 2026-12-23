import type { Metadata } from "next";
import WhatsAppButton from "@/components/WhatsAppButton";

export const metadata: Metadata = {
  title: "Client Testimonials",
  description:
    "What couples say about their wedding photography experience with Suraj Studio Mohandra.",
  alternates: { canonical: "/testimonials" },
};

const testimonials = [
  {
    id: "1",
    name: "Ananya & Rohan",
    rating: 5,
    text:
      "Suraj Studio captured our wedding day beautifully. The photos are timeless and the team was professional yet friendly. We received our album in just 8 weeks!",
    date: "December 2024",
  },
  {
    id: "2",
    name: "Priya & Vikram",
    rating: 5,
    text:
      "From engagement shoot to wedding day, every moment was captured with such care and artistry. The cinematic film brought us to tears every time we watch it.",
    date: "November 2024",
  },
  {
    id: "3",
    name: "Sneha & Karan",
    rating: 5,
    text:
      "The drone shots were incredible - perspectives we never imagined possible. The team was respectful and unobtrusive throughout the entire day.",
    date: "October 2024",
  },
  {
    id: "4",
    name: "Neha & Arjun",
    rating: 4,
    text:
      "High-quality photos with excellent attention to detail. The pre-wedding shoot was fun and the results were stunning. Would definitely recommend Suraj Studio!",
    date: "September 2024",
  },
];

export default function TestimonialsPage() {
  return (
    <main className="section bg-gray-900/80">
      <div className="container">
        <div style={{ marginBottom: 24 }}>
          <p className="gold-text">TESTIMONIALS</p>
          <h1 style={{ marginBottom: 8 }}>What Couples Say</h1>
          <p className="muted" style={{ maxWidth: 760 }}>
            Read reviews from couples who trusted us with their special day.
          </p>
        </div>

        <div className="grid gap-6">
          {testimonials.map((t) => (
            <article
              key={t.id}
              className="glass gold card p-6 border-t border-primary/20"
              style={{
                borderColor: "rgba(212,175,55,0.2)",
              }}
            >
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center flex-shrink-0">
                  <svg
                    className="w-5 h-5 text-primary"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15.59-2.16 3.18a1 1 0 0 1-1.06-.1l-2.36-1.39.09-3.65a1 1 0 1 1 1.96 0l2.36 1.39 2.07-3.76a1 1 0 0 1 1.06-.1l-.09-3.65a1 1 0 1 1 1.96 0l-2.36-1.39-2.07 3.76a1 1 0 0 1-1.06.1l.09 3.65zm8.37-2.43l-1.24-2.37a1.73 1.73 0 0 0-.58-.38h-1.75l-.34 1.35a1.73 1.73 0 0 0 .38.58l1.75.34 1.24 2.37a1.73 1.73 0 0 0 .58.38h1.75l.34-1.35a1.73 1.73 0 0 0-.38-.58z" />
                  </svg>
                </div>
                <div className="flex-1 pt-1">
                  <h3 className="font-bold text-lg mb-1">
                    {t.name}
                  </h3>
                  <div className="flex gap-1 text-primary small">
                    {Array.from({ length: t.rating }, (_, i) => (
                      <span key={i} aria-hidden="true">
                        ★
                      </span>
                    ))}
                  </div>
                  <p className="text-muted/60 text-sm mt-1">
                    {t.text}
                  </p>
                  <div className="text-muted/50 text-xs mt-2">
                    {t.date}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-8 pt-8 border-t border-white/10 text-center">
          <WhatsAppButton
            message="Share your wedding story"
            className="bg-green-600/90 hover:bg-green-700"
          >
            Share Your Story
          </WhatsAppButton>
        </div>
      </div>
    </main>
  );
}
import WhatsAppButton from "@/components/WhatsAppButton";

const testimonials = [
  {
    id: 1,
    client: "Ananya & Rajesh",
    rating: 5,
    text: "Suraj Studio captured our wedding beautifully. The photos are timeless and the team was so professional and discreet.",
    date: "December 2025",
  },
  {
    id: 2,
    client: "Priya & Vikram",
    rating: 5,
    text: "The cinematic wedding film was absolutely breathtaking. Every emotion was captured perfectly. Highly recommended!",
    date: "November 2025",
  },
  {
    id: 3,
    client: "Sunita & Sameer",
    rating: 5,
    text: "Drone coverage gave us stunning aerial views of our venue. The quality exceeded our expectations.",
    date: "October 2025",
  },
  {
    id: 4,
    client: "Meena & Kartik",
    rating: 4.5,
    text: "Premium package was worth every penny. The album design is gorgeous and the team was very responsive.",
    date: "September 2025",
  },
];

export default function TestimonialsPage() {
  return (
    <main className="py-24 bg-gray-900/80">
      <div className="max-w-7xl mx-auto px-6">
        <h2 className="text-4xl font-bold text-center mb-12">
          Client Testimonials
        </h2>

        <div className="grid md:grid-cols-2 gap-6">
          {testimonials.map((testimonial) => (
            <div
              key={testimonial.id}
              className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 hover:transition-transform hover:scale-[1.02]"
            >
              <p className="text-muted/60 text-sm mb-4">{testimonial.text}</p>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-primary font-medium">{testimonial.client}</span>
                  <span className="text-yellow-500 text-xs">{"★".repeat(testimonial.rating)}</span>
                </div>
                <p className="text-muted/50 text-xs">{testimonial.date}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 pt-8 border-t border-white/10 text-center">
          <WhatsAppButton
            message="Book a wedding photoshoot"
            className="bg-green-600/90 hover:bg-green-700"
          >
            Ready to book?
          </WhatsAppButton>
        </div>
      </div>
    </main>
  );
}
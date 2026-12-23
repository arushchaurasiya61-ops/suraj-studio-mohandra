import WhatsAppButton from "@/components/WhatsAppButton";

export default function AboutPage() {
  return (
    <main className="py-24 bg-gray-900/80">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-4xl font-bold text-white mb-6">
              About Us
            </h2>
            <p className="text-muted/60 text-lg mb-8">
              Suraj Studio Mohandra is a premier wedding photography studio based in
              Mohandra, Madhya Pradesh. We specialize in capturing the most precious
              moments of your wedding day with artistry, elegance, and technical
              excellence.
            </p>

            <div className="space-y-4">
              <div>
                <h3 className="text-xl font-bold mb-3">Our Story</h3>
                <p className="text-muted/60 text-sm">
                  Founded in 2024, Suraj Studio Mohandra began with a simple mission:
                  to document weddings as they truly are — raw, emotional, and beautiful.
                  Over the years, we've grown from a small team of passionate
                  photographers to a full-service wedding studio.
                </p>
              </div>
              <div>
                <h3 className="text-xl font-bold mb-3">Our Philosophy</h3>
                <p className="text-muted/60 text-sm">
                  We believe every love story is unique and deserves to be told in its
                  own beautiful way. Our approach is to capture candid moments, real
                  emotions, and the authentic spirit of your celebration.
                </p>
              </div>

              <div className="mt-8 pt-8 border-t border-white/10">
                <h3 className="text-xl font-bold mb-4">Why Choose Us</h3>
                <ul className="space-y-3 text-muted/60 text-sm">
                  <li className="flex items-start gap-3">
                    <svg
                      className="w-4 h-4 text-primary flex-shrink-0 mt-1"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M9 12l2 2 4-4m6.2-2.5l2.5 2.5L15 12l-2-2L6.2 4.5" />
                    </svg>
                    <span>10+ Years of Experience</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <svg
                      className="w-4 h-4 text-primary flex-shrink-0 mt-1"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M9 12l2 2 4-4m6.2-2.5l2.5 2.5L15 12l-2-2L6.2 4.5" />
                    </svg>
                    <span>100% Client Satisfaction</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <svg
                      className="w-4 h-4 text-primary flex-shrink-0 mt-1"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M9 12l2 2 4-4m6.2-2.5l2.5 2.5L15 12l-2-2L6.2 4.5" />
                    </svg>
                    <span>Privacy Guaranteed</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="relative">
            <div
              className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-primary/20 to-primary/10"
            >
              <img
                src="/placeholder-hero.jpg"
                alt="Wedding photography studio"
                className="w-full h-[400px] object-cover"
              />
              <div
                className="absolute inset-0 bg-primary/10 backdrop-blur-xl flex items-center justify-center"
              >
                <h3 className="text-2xl font-bold text-primary">Suraj Studio</h3>
                <p className="text-muted/60 text-sm">Mohandra, Madhya Pradesh</p>
              </div>
            </div>
            <WhatsAppButton
              message="Learn about our studio"
              className="absolute bottom-6 right-6 bg-green-600/90 hover:bg-green-700"
            >
              Know More
            </WhatsAppButton>
          </div>
        </div>
      </div>
    </main>
  );
}
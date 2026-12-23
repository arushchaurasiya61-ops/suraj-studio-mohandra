import WhatsAppButton from "@/components/WhatsAppButton";

export default function ContactPage() {
  return (
    <main className="py-24 bg-gray-900/80">
      <div className="max-w-7xl mx-auto px-6">
        <h2 className="text-4xl font-bold text-center mb-12">
          Contact Us
        </h2>

        <div className="grid md:grid-cols-2 gap-8">
          <div>
            <h3 className="text-2xl font-bold mb-4">Get in Touch</h3>
            <p className="text-muted/60 text-sm mb-6">
              Have questions or ready to book your wedding date? Reach out to us
              today!
            </p>

            <div className="space-y-4">
              <div>
                <p className="font-medium text-muted/60">Location</p>
                <p className="text-lg mt-1">Mohandra, Madhya Pradesh</p>
              </div>
              <div>
                <p className="font-medium text-muted/60">Phone</p>
                <p className="text-lg mt-1 text-primary">
                  9752579532
                </p>
              </div>
              <div>
                <p className="font-medium text-muted/60">WhatsApp</p>
                <p className="text-lg mt-1">
                  <a
                    href="https://wa.me/9131590791"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    9131590791
                  </a>
                </p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-2xl font-bold mb-4">Send Message</h3>
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                // Form submission handling would go here
                alert("Message sent! We'll get back to you soon.");
              }}
            >
              <div>
                <label className="block text-sm font-medium mb-2">
                  Name
                </label>
                <input
                  type="text"
                  className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
                  placeholder="Your name"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  Email
                </label>
                <input
                  type="email"
                  className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
                  placeholder="your@email.com"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  Message
                </label>
                <textarea
                  rows={4}
                  className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 focus:outline-none focus:ring-2 focus:ring-primary transition-colors resize-none"
                  placeholder="Your message"
                  required
                ></textarea>
              </div>
              <button
                type="submit"
                className="w-full py-3 px-8 rounded-full bg-primary text-white font-medium hover:bg-primary/90 transition-colors"
              >
                Send Message
              </button>
            </form>
          </div>

          <div className="mt-8">
            <h3 className="text-xl font-medium mb-6 text-primary">Frequently Asked Questions</h3>
            <div className="space-y-4 max-w-2xl">
              <details className="glass gold card" open>
                <summary className="cursor-pointer font-bold py-3 px-4 rounded-xl text-primary transition-colors">
                  Do you have wedding packages?
                </summary>
                <p className="muted" style={{ marginBottom: 0 }}>
                  Yes — Silver (₹27,000), Gold (₹63,000) and Royal (₹85,000) starting prices for weddings, plus a Pre-Wedding Shoot package from ₹22,000. See the Packages page for full inclusions.
                </p>
              </details>

              <details className="glass gold card">
                <summary className="cursor-pointer font-bold py-3 px-4 rounded-xl text-primary transition-colors">
                  How do I book Suraj Studio Mohandra?
                </summary>
                <p className="muted" style={{ marginBottom: 0 }}>
                  Send an enquiry through the booking form or WhatsApp with your event date, location and the services you would like. We will check availability and discuss coverage and pricing.
                </p>
              </details>

              <details className="glass gold card">
                <summary className="cursor-pointer font-bold py-3 px-4 rounded-xl text-primary transition-colors">
                  Do I need to pay an advance?
                </summary>
                <p className="muted" style={{ marginBottom: 0 }}>
                  Ask us about payment terms before booking — we will share the advance and balance details for your event.
                </p>
              </details>

              <details className="glass gold card">
                <summary className="cursor-pointer font-bold py-3 px-4 rounded-xl text-primary transition-colors">
                  When will I receive my photos and films?
                </summary>
                <p className="muted" style={{ marginBottom: 0 }}>
                  Ask for an estimated delivery date for each item included in your booking. We will share expected timelines for edited photos, films and printed albums.
                </p>
              </details>

              <details className="glass gold card">
                <summary className="cursor-pointer font-bold py-3 px-4 rounded-xl text-primary transition-colors">
                  Is a printed wedding album included?
                </summary>
                <p className="muted" style={{ marginBottom: 0 }}>
                  We offer printed wedding albums and album design. Ask whether an album is included in your quote or can be added separately.
                </p>
              </details>

              <details className="glass gold card">
                <summary className="cursor-pointer font-bold py-3 px-4 rounded-xl text-primary transition-colors">
                  Do you cover weddings outside Mohandra?
                </summary>
                <p className="muted" style={{ marginBottom: 0 }}>
                  Share your venue and event dates so we can check whether we can cover your location.
                </p>
              </details>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t border-white/10 text-center">
          <p className="text-muted/50 text-sm">
            © {new Date().getFullYear()} Suraj Studio Mohandra. All rights reserved.
          </p>
        </div>
      </div>
    </main>
  );
}
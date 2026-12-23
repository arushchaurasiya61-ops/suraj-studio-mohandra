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
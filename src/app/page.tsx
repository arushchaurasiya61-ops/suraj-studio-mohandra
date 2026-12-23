import WhatsAppButton from "@/components/WhatsAppButton";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gray-900/80 relative overflow-hidden">
      {/* Hero background */}
      <div className="absolute inset-0">
        <div
          className="absolute inset-0 bg-primary-gradient opacity-20 blur-2xl"
        />
      </div>

      <div className="relative z-10 min-h-screen flex items-center justify-center px-6 py-24">
        <div className="max-w-6xl text-center">
          <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 tracking-tighter">
            Cinematic Wedding<br />
            Photography
          </h1>
          <p className="text-lg md:text-xl text-white/60 max-w-2xl mx-auto mb-10">
            Capturing your love story with artistry and elegance in Mohandra, Madhya
            Pradesh
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mx-auto">
            <WhatsAppButton
              message="Book my wedding date"
              className="bg-green-600/90 hover:bg-green-700"
            >
              BOOK YOUR EVENT
            </WhatsAppButton>

            <a
              href="/packages"
              className="bg-white/10 text-white px-8 py-4 rounded-full hover:bg-white/20 transition-colors inline-block"
            >
              VIEW PACKAGES
            </a>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <section className="py-24 relative z-10">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center mb-4">
                <svg
                  className="w-6 h-6 text-primary"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path
                    d="M12 2l3 20 -3 20h-6l-3-20h6zm7.13 11.46l-3.18-1.87a5.98 5.98 0 0 0-1.65-.85h-1.37l-.97 1.67a2.58 2.58 0 0 1-.52.35l-1.43-2.38a2.56 2.56 0 0 1-.18-.85l.58-3.08a3.5 3.5 0 0 0-2.09-2.08l-1.29.86a2.56 2.56 0 0 1-.85-.18l-3.08.58a3.5 3.5 0 0 0-2.09 2.08l.86-1.29a2.56 2.56 0 0 1-.18.85l-.58 3.08a3.5 3.5 0 0 0 2.09 2.08l1.29-.86a2.56 2.56 0 0 1 .85.18l3.08-.58a3.5 3.5 0 0 0 2.09-2.08l-1.07-1.8a2.58 2.58 0 0 1 .52-.35l.97-1.67h1.37l3.18 1.87a5.98 5.98 0 0 0 1.65.85h1.37l.97-1.67a2.58 2.58 0 0 1 .52-.35l1.43 2.38a2.56 2.56 0 0 1 .18.85l-.58 3.08a3.5 3.5 0 0 0 2.09 2.08l1.29.86a2.56 2.56 0 0 1 .85.18l3.08.58a3.5 3.5 0 0 0 2.09 2.08l-1.29.86a2.56 2.56 0 0 1-.85.18l.58-3.08a3.5 3.5 0 0 0-2.09-2.08l-1.29-.86a2.56 2.56 0 0 1-.85-.18l3.08.58a3.5 3.5 0 0 0 2.09 2.08l1.07 1.8a2.58 2.58 0 0 1-.52.35l-.97 1.67h-1.37l3.18-1.87a5.98 5.98 0 0 0-1.65-.85h-1.37l.97-1.67a2.58 2.58 0 0 1-.52.35l1.43-2.38a2.56 2.56 0 0 1 .18.85l-.58 3.08a3.5 3.5 0 0 0 2.09 2.08l1.29.86a2.56 2.56 0 0 1 .85.18l-3.08-.58a3.5 3.5 0 0 0-2.09 2.08l-1.29-.86a2.56 2.56 0 0 1 .85-.18l.58-3.08a3.5 3.5 0 0 0-2.09-2.08l-1.29.86a2.56 2.56 0 0 1 .85.18l3.08-.58a3.5 3.5 0 0 0 2.09 2.08l1.29-.86a2.56 2.56 0 0 1 .85.18"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-2">Premium Quality</h3>
              <p className="text-muted/60 text-sm">
                High-resolution images that capture every precious moment
              </p>
            </div>
            <div>
              <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center mb-4">
                <svg
                  className="w-6 h-6 text-primary"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path
                    d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15.59-2.16 3.18a1 1 0 0 1-1.06-.1l-2.36-1.39.09-3.65a1 1 0 1 1 1.96 0l2.36 1.39 2.07-3.76a1 1 0 0 1 1.06-.1l-.09-3.65a1 1 0 1 1 1.96 0l-2.36-1.39-2.07 3.76a1 1 0 0 1-1.06.1l.09 3.65zm8.37-2.43l-1.24-2.37a1.73 1.73 0 0 0-.58-.38h-1.75l-.34 1.35a1.73 1.73 0 0 0 .38.58l1.75.34 1.24 2.37a1.73 1.73 0 0 0 .58.38h1.75l.34-1.35a1.73 1.73 0 0 0-.38-.58z"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-2">Cinematic Storytelling</h3>
              <p className="text-muted/60 text-sm">
                Films that tell your unique love story
              </p>
            </div>
            <div>
              <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center mb-4">
                <svg
                  className="w-6 h-6 text-primary"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path
                    d="M12 2l3 20 -3-20h-6l-3 20h6zm0 9.22a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM2 7.06l2.18 3.19a1 1 0 0 1-.5 1.86l-2.26.73a5.18 5.18 0 0 0-1.13.68l-2.03-3.38a1 1 0 0 1 .69-1.42l2.22 1.36a5.18 5.18 0 0 0 1.13-.68l2.26-.73a1 1 0 0 1 .5-1.86l-2.18-3.19a1 1 0 0 1 1.96 0z"
                  />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-2">Drone Coverage</h3>
              <p className="text-muted/60 text-sm">
                Aerial shots for breathtaking perspectives
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

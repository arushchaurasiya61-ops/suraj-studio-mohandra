import WhatsAppButton from "@/components/WhatsAppButton";

const blogPosts = [
  {
    id: 1,
    title: "10 Tips for Perfect Wedding Photography",
    excerpt: "Capture timeless moments with these expert photographer tips",
    date: "December 2, 2025",
    readTime: "8 min read",
  },
  {
    id: 2,
    title: "How to Choose the Right Wedding Package",
    excerpt: "A comprehensive guide to selecting your perfect wedding photography package",
    date: "November 15, 2025",
    readTime: "6 min read",
  },
  {
    id: 3,
    title: "Behind the Scenes: A Wedding Photoshoot Day",
    excerpt: "What really happens during a full-day wedding photography session",
    date: "November 1, 2025",
    readTime: "7 min read",
  },
  {
    id: 4,
    title: "Drone Photography: Legal and Safety Guidelines",
    excerpt: "Everything you need to know about drone coverage for weddings",
    date: "October 20, 2025",
    readTime: "5 min read",
  },
];

export default function BlogPage() {
  return (
    <main className="py-24 bg-gray-900/80">
      <div className="max-w-7xl mx-auto px-6">
        <h2 className="text-4xl font-bold text-center mb-12">
          Photography Blog
        </h2>

        <div className="grid md:grid-cols-2 gap-6">
          {blogPosts.map((post) => (
            <div
              key={post.id}
              className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 hover:transition-transform hover:scale-[1.02]"
            >
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
                    <svg
                      className="w-6 h-6 text-primary"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                    </svg>
                  </div>
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-bold mb-1">{post.title}</h3>
                  <p className="text-muted/60 text-sm mb-2">{post.excerpt}</p>
                  <div className="flex items-center gap-2 text-muted/50 text-xs">
                    <span>{post.date}</span>
                    <span>{post.readTime}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 pt-8 border-t border-white/10 text-center">
          <WhatsAppButton
            message="Contact for wedding photography"
            className="bg-green-600/90 hover:bg-green-700"
          >
            Read more articles
          </WhatsAppButton>
        </div>
      </div>
    </main>
  );
}
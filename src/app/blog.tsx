import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Photography Blog — Tips & Stories",
  description:
    "Wedding photography tips, storytelling articles, and behind-the-scenes from Suraj Studio Mohandra.",
  alternates: { canonical: "/blog" },
};

const blogPosts = [
  {
    id: "1",
    title: "10 Tips for Planning Your Dream Wedding Photography",
    excerpt:
      "From choosing the right photographer to planning your shot list, these essential tips will help you capture every precious moment of your special day.",
    date: "December 2024",
    readTime: "8 min read",
    category: "Wedding Planning",
    slug: "wedding-photography-tips",
  },
  {
    id: "2",
    title: "The Art of Cinematic Wedding Storytelling",
    excerpt:
      "How we craft beautiful wedding films that tell your unique love story from beginning to end, with emotion and artistry.",
    date: "November 2024",
    readTime: "6 min read",
    category: "Cinematic Storytelling",
    slug: "cinematic-wedding-storytelling",
  },
  {
    id: "3",
    title: "Why Drone Photography Elevates Your Wedding Album",
    excerpt:
      "Aerial perspectives can add breathtaking views and unique angles to your wedding collection that ground-level shots simply can't match.",
    date: "October 2024",
    readTime: "4 min read",
    category: "Drone Photography",
    slug: "drone-photography-wedding",
  },
  {
    id: "4",
    title: "Pre-Wedding Shoot: Planning the Perfect Couples Session",
    excerpt:
      "Tips for planning a memorable pre-wedding shoot, including location scouting, outfit coordination, and timing for the best light.",
    date: "September 2024",
    readTime: "7 min read",
    category: "Pre-Wedding",
    slug: "pre-wedding-shoot-planning",
  },
];

export default function BlogPage() {
  return (
    <main className="section bg-gray-900/80">
      <div className="container">
        <div style={{ marginBottom: 24 }}>
          <p className="gold-text">BLOG</p>
          <h1 style={{ marginBottom: 8 }}>Photography Blog</h1>
          <p className="muted" style={{ maxWidth: 760 }}>
            Read our latest articles on wedding photography, planning, and inspiration.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {blogPosts.map((post) => (
            <article
              key={post.id}
              className="glass gold card hover:glass/20 transition-all duration-300"
              style={{
                borderColor: "rgba(212,175,55,0.2)",
              }}
            >
              <div className="p-6">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-primary/20 flex items-center justify-center flex-shrink-0">
                    <svg
                      className="w-4 h-4 text-primary"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15.59-2.16 3.18a1 1 0 0 1-1.06-.1l-2.36-1.39.09-3.65a1 1 0 1 1 1.96 0l2.36 1.39 2.07-3.76a1 1 0 0 1 1.06-.1l-.09-3.65a1 1 0 1 1 1.96 0l-2.36-1.39-2.07 3.76a1 1 0 0 1-1.06.1l.09 3.65zm8.37-2.43l-1.24-2.37a1.73 1.73 0 0 0-.58-.38h-1.75l-.34 1.35a1.73 1.73 0 0 0 .38.58l1.75.34 1.24 2.37a1.73 1.73 0 0 0 .58.38h1.75l.34-1.35a1.73 1.73 0 0 0-.38-.58z" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-lg mb-1">
                      <a href={`/blog/${post.slug}`} className="text-primary hover:no-underline">
                        {post.title}
                      </a>
                    </h3>
                    <p className="text-muted/60 text-sm mb-2">
                      {post.excerpt}
                    </p>
                    <div className="flex items-center gap-2 text-muted/50 text-xs">
                      <span>{post.date}</span>
                      <span>{post.readTime}</span>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
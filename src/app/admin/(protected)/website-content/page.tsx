import { db } from "@/lib/supabase";
import { getWebsiteContent } from "@/lib/website-content";
import { WebsiteContentAdmin } from "@/components/WebsiteContentAdmin";
import type { TestimonialItem } from "@/lib/website-content-types";

export const dynamic = "force-dynamic";

export default async function AdminWebsiteContentPage() {
  const [content, revRes] = await Promise.all([
    getWebsiteContent(),
    db()
      .from("testimonials")
      .select("id,name,event,review,rating,photo_url,active,created_at")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const testimonials: TestimonialItem[] = (
    (revRes.data || []) as Record<string, unknown>[]
  ).map((r) => ({
    id: String(r.id),
    name: String(r.name || ""),
    event: String(r.event || ""),
    review: String(r.review || ""),
    rating: Number(r.rating || 5),
    photo_url: r.photo_url ? String(r.photo_url) : null,
    active: r.active !== false,
    created_at: r.created_at ? String(r.created_at) : undefined,
  }));

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Website Content Manager</h1>
          <p className="muted">
            Edit your live Home Hero, Wedding Packages, About story, Contact details, FAQs, and
            Client Reviews directly from Supabase.
          </p>
        </div>
      </div>

      <WebsiteContentAdmin
        initialContent={content}
        initialTestimonials={testimonials}
      />
    </>
  );
}
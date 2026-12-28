import { db } from "@/lib/supabase";
import {
  DEFAULT_WEBSITE_CONTENT,
  mergeWebsiteContent,
  type TestimonialItem,
  type WebsiteContentData,
} from "@/lib/website-content-types";

export const WEBSITE_CONTENT_KEY = "website_content";

export async function getWebsiteContent(): Promise<WebsiteContentData> {
  try {
    const { data, error } = await db()
      .from("settings")
      .select("value")
      .eq("key", WEBSITE_CONTENT_KEY)
      .maybeSingle();

    if (error || !data?.value) return DEFAULT_WEBSITE_CONTENT;
    return mergeWebsiteContent(data.value as Partial<WebsiteContentData>);
  } catch {
    return DEFAULT_WEBSITE_CONTENT;
  }
}

export async function getPublicTestimonials(): Promise<TestimonialItem[]> {
  try {
    const { data, error } = await db()
      .from("testimonials")
      .select("id,name,event,review,rating,photo_url,active,created_at")
      .eq("active", true)
      .order("created_at", { ascending: false })
      .limit(12);

    if (error || !data) return [];
    return (data as Record<string, unknown>[]).map((r) => ({
      id: String(r.id),
      name: String(r.name || ""),
      event: String(r.event || ""),
      review: String(r.review || ""),
      rating: Number(r.rating || 5),
      photo_url: r.photo_url ? String(r.photo_url) : null,
      active: r.active !== false,
      created_at: r.created_at ? String(r.created_at) : undefined,
    }));
  } catch {
    return [];
  }
}
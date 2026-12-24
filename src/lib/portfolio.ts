import { db } from "@/lib/supabase";

export type PortfolioItem = {
  id: string;
  title: string;
  category: string;
  src: string;
};

function photoCategory(photo: any) {
  const raw = String(photo?.category || "").trim();
  if (raw && raw.toLowerCase() !== "gallery") {
    return raw;
  }
  return String(photo?.events?.event_type || "").trim() || "Portfolio";
}

/**
 * Portfolio items for the public website.
 *
 * 1. Curated items from the `portfolio` table (managed at /admin/portfolio).
 * 2. If nothing is curated yet, the latest photos from public events.
 */
export async function getPortfolioItems(limit = 60): Promise<PortfolioItem[]> {
  try {
    const { data, error } = await db()
      .from("portfolio")
      .select("id,title,category,image_url,drive_file_id,sort_order")
      .eq("active", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false })
      .limit(limit);

    if (!error && Array.isArray(data) && data.length > 0) {
      const items = data
        .map((row: any) => ({
          id: String(row.id),
          title: String(row.title || row.category || "Portfolio"),
          category: String(row.category || "Portfolio"),
          src: row.image_url || (row.drive_file_id ? `/api/gallery/photos/${row.drive_file_id}` : ""),
        }))
        .filter((item: PortfolioItem) => item.src);

      if (items.length > 0) {
        return items;
      }
    }
  } catch {
    // Fall through to public gallery photos.
  }

  try {
    const { data } = await db()
      .from("photos")
      .select("id,file_name,category,created_at,events!inner(event_name,event_type,visibility,password_protected,expiry_date)")
      .eq("active", true)
      .eq("events.visibility", "public")
      .eq("events.password_protected", false)
      .order("created_at", { ascending: false })
      .limit(limit);

    const now = Date.now();

    return (data || [])
      .filter((photo: any) => {
        const event = photo.events;
        if (!event) return false;
        if (event.expiry_date && new Date(event.expiry_date).getTime() < now) return false;
        return true;
      })
      .map((photo: any) => ({
        id: String(photo.id),
        title: String(photo.file_name || "Photo"),
        category: photoCategory(photo),
        src: `/api/gallery/photos/${encodeURIComponent(String(photo.id))}`,
      }));
  } catch {
    return [];
  }
}

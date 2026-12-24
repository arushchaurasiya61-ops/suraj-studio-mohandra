import { PortfolioAdmin, type AdminPortfolioItem, type GalleryPhotoOption } from "@/components/PortfolioAdmin";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";

export const dynamic = "force-dynamic";

function categoryFor(photo: any) {
  const raw = String(photo?.category || "").trim();
  if (raw && raw.toLowerCase() !== "gallery") return raw;
  return String(photo?.events?.event_type || "").trim() || "Portfolio";
}

export default async function AdminPortfolioPage() {
  await requireAdmin();

  const { data: rows } = await db()
    .from("portfolio")
    .select("id,title,category,image_url,drive_file_id,active,sort_order,created_at")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  const items: AdminPortfolioItem[] = (rows || [])
    .map((row: any) => ({
      id: String(row.id),
      title: String(row.title || ""),
      category: String(row.category || ""),
      imageUrl: String(row.image_url || (row.drive_file_id ? `/api/gallery/photos/${row.drive_file_id}` : "")),
      active: row.active !== false,
      sortOrder: Number(row.sort_order || 0),
    }))
    .filter((item: AdminPortfolioItem) => item.imageUrl);

  const { data: photos } = await db()
    .from("photos")
    .select("id,file_name,category,events!inner(event_name,event_type,visibility,password_protected,expiry_date)")
    .eq("active", true)
    .eq("events.visibility", "public")
    .eq("events.password_protected", false)
    .order("created_at", { ascending: false })
    .limit(60);

  const now = Date.now();
  const galleryPhotos: GalleryPhotoOption[] = (photos || [])
    .filter((photo: any) => {
      const event = photo.events;
      if (!event) return false;
      if (event.expiry_date && new Date(event.expiry_date).getTime() < now) return false;
      return true;
    })
    .map((photo: any) => ({
      id: String(photo.id),
      fileName: String(photo.file_name || "Photo"),
      category: categoryFor(photo),
      eventName: String(photo.events?.event_name || ""),
    }));

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Portfolio</h1>
          <p className="muted">
            Choose which photos appear on the public Portfolio page and its category filters.
          </p>
        </div>
      </div>

      <PortfolioAdmin initialItems={items} galleryPhotos={galleryPhotos} />
    </>
  );
}

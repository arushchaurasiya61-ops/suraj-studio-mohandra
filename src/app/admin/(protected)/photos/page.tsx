import Link from "next/link";

import { db } from "@/lib/supabase";
import {
  PhotosAdmin,
  type AdminEventOption,
  type AdminPhotoItem,
} from "@/components/PhotosAdmin";

export const dynamic = "force-dynamic";

export default async function AdminPhotosPage() {
  const [eventsRes, photosRes] = await Promise.all([
    db()
      .from("events")
      .select("id,event_name,event_code,slug,photo_count")
      .order("created_at", { ascending: false })
      .limit(100),
    db()
      .from("photos")
      .select(
        "id,event_id,drive_file_id,file_name,mime_type,active,watermark_enabled,created_at"
      )
      .order("created_at", { ascending: false })
      .limit(200),
  ]);

  if (eventsRes.error) throw new Error(eventsRes.error.message);
  if (photosRes.error) throw new Error(photosRes.error.message);

  const events = (eventsRes.data || []) as AdminEventOption[];
  const photos = (photosRes.data || []) as AdminPhotoItem[];

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Photos</h1>
          <p className="muted">
            Manage synced event photos, toggle visibility or watermarks, and
            clean up gallery items.
          </p>
        </div>

        <Link href="/admin/events" className="btn btn-primary">
          Sync from Events
        </Link>
      </div>

      <PhotosAdmin initialPhotos={photos} events={events} />
    </>
  );
}
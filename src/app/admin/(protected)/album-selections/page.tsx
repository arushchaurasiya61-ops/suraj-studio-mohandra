import Link from "next/link";
import { db } from "@/lib/supabase";
import {
  AlbumSelectionsPro,
  type SelectionEventInfo,
  type SelectionMeta,
  type SelectionSummary,
} from "@/components/AlbumSelectionsPro";

export const dynamic = "force-dynamic";

export default async function AlbumSelectionsPage() {
  const [selRes, metaRes] = await Promise.all([
    db()
      .from("album_selections")
      .select(
        "id,event_id,client_name,phone,photo_ids,photo_count,status,created_at,updated_at,events(id,event_name,event_code,slug,client_name,phone,whatsapp,event_date,location,photo_count,drive_folder_id)"
      )
      .order("created_at", { ascending: false })
      .limit(300),
    db()
      .from("settings")
      .select("key,value")
      .like("key", "album_selection_meta:%"),
  ]);

  if (selRes.error) throw new Error(selRes.error.message);

  const metaMap = new Map<string, SelectionMeta>();
  for (const row of (metaRes.data || []) as { key: string; value: SelectionMeta }[]) {
    const id = row.key.replace("album_selection_meta:", "");
    metaMap.set(id, row.value || {});
  }

  const selections: SelectionSummary[] = ((selRes.data || []) as Record<string, unknown>[]).map(
    (row) => {
      const rawEv = row.events;
      const ev = (Array.isArray(rawEv) ? rawEv[0] : rawEv) as SelectionEventInfo | null;
      const id = String(row.id);
      const photoIds = Array.isArray(row.photo_ids) ? (row.photo_ids as string[]) : [];
      return {
        id,
        event_id: String(row.event_id),
        client_name: String(row.client_name || ""),
        phone: String(row.phone || ""),
        photo_ids: photoIds,
        photo_count: Number(row.photo_count || photoIds.length),
        status: String(row.status || "submitted"),
        created_at: String(row.created_at || ""),
        updated_at: row.updated_at ? String(row.updated_at) : null,
        event: ev || null,
        meta: metaMap.get(id) || {},
      };
    }
  );

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Album Selections Pro</h1>
          <p className="muted">
            Visual review, Cover/Retouch tagging, Lightroom & PC Auto-Copy (.bat) export,
            quota calculator, and WhatsApp client updates.
          </p>
        </div>

        <Link href="/admin/events" className="btn btn-primary">
          View Events
        </Link>
      </div>

      <AlbumSelectionsPro initialSelections={selections} />
    </>
  );
}
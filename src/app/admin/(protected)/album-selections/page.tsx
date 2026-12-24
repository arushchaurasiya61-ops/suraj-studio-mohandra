import Link from "next/link";
import { db } from "@/lib/supabase";

export const dynamic = "force-dynamic";

function formatIst(value: string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function statusClass(status: string) {
  if (status === "completed" || status === "done") return "status-chip success-chip";
  if (status === "in_progress") return "status-chip";
  return "status-chip";
}

export default async function AlbumSelectionsPage() {
  const { data, error } = await db()
    .from("album_selections")
    .select("id,event_id,client_name,phone,photo_count,status,created_at,events(event_name,slug)")
    .order("created_at", { ascending: false })
    .limit(300);

  if (error) throw new Error(error.message);

  const selections = (data || []) as any[];

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Album Selections</h1>
          <p className="muted">
            Photo selections submitted by clients for their album, newest first.
          </p>
        </div>
      </div>

      {selections.length === 0 ? (
        <div className="glass gold card">
          <p className="muted" style={{ margin: 0 }}>
            No album selections yet.
          </p>
        </div>
      ) : (
        <div className="table-wrap glass gold">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Event</th>
                <th>Client</th>
                <th>Phone</th>
                <th>Photos</th>
                <th>Status</th>
                <th>Submitted</th>
              </tr>
            </thead>
            <tbody>
              {selections.map((selection) => (
                <tr key={selection.id}>
                  <td>
                    {selection.events?.slug ? (
                      <Link href={`/gallery/${selection.events.slug}`} target="_blank">
                        {selection.events.event_name || selection.event_id}
                      </Link>
                    ) : (
                      selection.events?.event_name || selection.event_id
                    )}
                  </td>
                  <td>{selection.client_name}</td>
                  <td>
                    <a href={`tel:${selection.phone}`}>{selection.phone}</a>
                  </td>
                  <td>
                    <span className="status-chip">{selection.photo_count} photos</span>
                  </td>
                  <td>
                    <span className={statusClass(selection.status)}>
                      {selection.status || "submitted"}
                    </span>
                  </td>
                  <td>{formatIst(selection.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

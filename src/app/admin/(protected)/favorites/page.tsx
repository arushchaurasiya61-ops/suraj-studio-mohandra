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

export default async function FavoritesPage() {
  const { data, error } = await db()
    .from("favorites")
    .select("id,event_id,photo_id,client_key,created_at,events(event_name),photos(file_name,public_photo_code)")
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) throw new Error(error.message);

  const favorites = (data || []) as any[];

  const groups = new Map<string, { eventName: string; items: any[] }>();
  for (const favorite of favorites) {
    const eventName = favorite.events?.event_name || favorite.event_id;
    const key = `${favorite.event_id}`;
    if (!groups.has(key)) groups.set(key, { eventName, items: [] });
    groups.get(key)!.items.push(favorite);
  }

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Favorites</h1>
          <p className="muted">
            Photos that clients have hearted in their galleries, newest first.
          </p>
        </div>
      </div>

      {favorites.length === 0 ? (
        <div className="glass gold card">
          <p className="muted" style={{ margin: 0 }}>
            No client favorites yet.
          </p>
        </div>
      ) : (
        Array.from(groups.entries()).map(([eventId, group]) => (
          <div key={eventId} style={{ marginBottom: 26 }}>
            <h3 style={{ marginBottom: 10 }}>
              {group.eventName}{" "}
              <span className="status-chip">{group.items.length} favorites</span>
            </h3>

            <div className="table-wrap glass gold">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Photo</th>
                    <th>Client</th>
                    <th>Saved</th>
                  </tr>
                </thead>
                <tbody>
                  {group.items.map((favorite) => (
                    <tr key={favorite.id}>
                      <td>
                        {favorite.photos?.file_name || favorite.photo_id}
                        <div className="muted tiny">
                          {favorite.photos?.public_photo_code || ""}
                        </div>
                      </td>
                      <td>
                        <span className="muted tiny">
                          {String(favorite.client_key || "").slice(0, 12)}
                        </span>
                      </td>
                      <td>{formatIst(favorite.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}
    </>
  );
}

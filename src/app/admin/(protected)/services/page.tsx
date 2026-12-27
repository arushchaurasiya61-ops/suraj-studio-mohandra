import { db } from "@/lib/supabase";
import { ServicesAdmin } from "@/components/ServicesAdmin";
import {
  DEFAULT_SERVICES_WHATSAPP,
  type ServicesMetaStore,
  type StudioServiceItem,
} from "@/lib/default-services";

export const dynamic = "force-dynamic";

export default async function AdminServicesPage() {
  const [svcRes, metaRes] = await Promise.all([
    db()
      .from("services")
      .select("id,name,slug,description,active,sort_order,created_at,updated_at")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    db()
      .from("settings")
      .select("value")
      .eq("key", "services_meta")
      .maybeSingle(),
  ]);

  if (svcRes.error) throw new Error(svcRes.error.message);

  const meta = ((metaRes.data?.value || {}) as ServicesMetaStore);
  const itemsMap = meta.items || {};

  const services: StudioServiceItem[] = (
    (svcRes.data || []) as Record<string, unknown>[]
  ).map((row) => {
    const id = String(row.id);
    const extra = itemsMap[id] || {};
    return {
      id,
      name: String(row.name || ""),
      slug: String(row.slug || ""),
      description: String(row.description || ""),
      active: row.active !== false,
      sort_order: Number(row.sort_order ?? 0),
      category: extra.category || "Wedding & Events",
      priceLabel: extra.priceLabel || "",
      featured: Boolean(extra.featured),
      created_at: row.created_at ? String(row.created_at) : undefined,
      updated_at: row.updated_at ? String(row.updated_at) : undefined,
    };
  });

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Services Manager</h1>
          <p className="muted">
            Add, edit, price, hide, or drag-and-drop reorder your studio services. Changes sync
            live to your public /services page.
          </p>
        </div>
      </div>

      <ServicesAdmin
        initialServices={services}
        initialWhatsapp={meta.whatsappNumber || DEFAULT_SERVICES_WHATSAPP}
      />
    </>
  );
}
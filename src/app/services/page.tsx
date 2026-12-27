import type { Metadata } from "next";
import { db } from "@/lib/supabase";
import { ServicesPublicGrid } from "@/components/ServicesPublicGrid";
import {
  DEFAULT_SERVICES_LIST,
  DEFAULT_SERVICES_WHATSAPP,
  type ServicesMetaStore,
  type StudioServiceItem,
} from "@/lib/default-services";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Services — Wedding Photography, Films & Albums",
  description:
    "Wedding photography, pre-wedding, candid coverage, cinematic films, drone, editing, prints and album design from Suraj Studio Mohandra, Mohandra, MP.",
  alternates: { canonical: "/services" },
};

export default async function ServicesPage() {
  let services: StudioServiceItem[] = DEFAULT_SERVICES_LIST;
  let whatsappNumber = DEFAULT_SERVICES_WHATSAPP;

  try {
    const [svcRes, metaRes] = await Promise.all([
      db()
        .from("services")
        .select("id,name,slug,description,active,sort_order")
        .eq("active", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      db()
        .from("settings")
        .select("value")
        .eq("key", "services_meta")
        .maybeSingle(),
    ]);

    const meta = (metaRes.data?.value || {}) as ServicesMetaStore;
    if (meta.whatsappNumber) whatsappNumber = meta.whatsappNumber;

    const rows = (svcRes.data || []) as Record<string, unknown>[];
    if (!svcRes.error && rows.length > 0) {
      const itemsMap = meta.items || {};
      services = rows.map((row) => {
        const id = String(row.id);
        const extra = itemsMap[id] || {};
        return {
          id,
          name: String(row.name || ""),
          slug: String(row.slug || ""),
          description: String(row.description || ""),
          active: true,
          sort_order: Number(row.sort_order ?? 0),
          category: extra.category || "Wedding & Events",
          priceLabel: extra.priceLabel || "",
          featured: Boolean(extra.featured),
        };
      });
    }
  } catch {
    // Keep default fallback list if Supabase is temporarily unreachable
  }

  return (
    <main className="section">
      <div className="container">
        <h1>Services</h1>
        <p className="muted" style={{ maxWidth: 760 }}>
          Explore wedding and pre-wedding photography, candid coverage, cinematic films and drone
          photography, along with portraits and event coverage. We also offer photo and video
          editing, prints, album design and digital invitations, so you can choose what fits your
          occasion.
        </p>

        <ServicesPublicGrid
          services={services}
          whatsappNumber={whatsappNumber}
        />
      </div>
    </main>
  );
}
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";
import {
  DEFAULT_SERVICES_LIST,
  DEFAULT_SERVICES_WHATSAPP,
  slugifyService,
  type ServicesMetaStore,
  type StudioServiceItem,
} from "@/lib/default-services";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const META_KEY = "services_meta";

async function loadMetaStore(): Promise<ServicesMetaStore> {
  const { data } = await db()
    .from("settings")
    .select("value")
    .eq("key", META_KEY)
    .maybeSingle();

  const val = (data?.value || {}) as ServicesMetaStore;
  return {
    whatsappNumber: val.whatsappNumber || DEFAULT_SERVICES_WHATSAPP,
    items: val.items || {},
  };
}

async function saveMetaStore(store: ServicesMetaStore) {
  const { error } = await db().from("settings").upsert(
    {
      key: META_KEY,
      value: store,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" }
  );
  if (error) throw new Error(error.message);
}

function hydrateServices(
  rows: Record<string, unknown>[],
  meta: ServicesMetaStore
): StudioServiceItem[] {
  const itemsMap = meta.items || {};
  return rows.map((row) => {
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
}

export async function GET() {
  try {
    await requireAdmin();
    const [svcRes, meta] = await Promise.all([
      db()
        .from("services")
        .select("id,name,slug,description,active,sort_order,created_at,updated_at")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true }),
      loadMetaStore(),
    ]);

    if (svcRes.error) throw new Error(svcRes.error.message);
    const services = hydrateServices(
      (svcRes.data || []) as Record<string, unknown>[],
      meta
    );

    return NextResponse.json({
      ok: true,
      services,
      whatsappNumber: meta.whatsappNumber || DEFAULT_SERVICES_WHATSAPP,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load services" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = (await req.json()) as {
      action?: string;
      name?: string;
      description?: string;
      category?: string;
      priceLabel?: string;
      featured?: boolean;
      active?: boolean;
    };

    // Action 1: Seed default 51 services into Supabase (skips existing slugs)
    if (body.action === "seed_defaults") {
      const [existingRes, meta] = await Promise.all([
        db().from("services").select("id,slug,sort_order"),
        loadMetaStore(),
      ]);
      if (existingRes.error) throw new Error(existingRes.error.message);

      const existingRows = (existingRes.data || []) as {
        id: string;
        slug: string;
        sort_order: number;
      }[];
      const existingSlugs = new Set(existingRows.map((r) => r.slug));
      let nextOrder =
        existingRows.reduce((m, r) => Math.max(m, Number(r.sort_order || 0)), 0) + 1;

      const toInsert = DEFAULT_SERVICES_LIST.filter(
        (d) => !existingSlugs.has(d.slug)
      ).map((d) => ({
        name: d.name,
        slug: d.slug,
        description: d.description,
        active: true,
        sort_order: nextOrder++,
      }));

      let insertedCount = 0;
      if (toInsert.length > 0) {
        const { data: inserted, error: insErr } = await db()
          .from("services")
          .insert(toInsert)
          .select("id,slug");
        if (insErr) throw new Error(insErr.message);

        const defaultBySlug = new Map(DEFAULT_SERVICES_LIST.map((d) => [d.slug, d]));
        const nextItems = { ...(meta.items || {}) };
        for (const row of (inserted || []) as { id: string; slug: string }[]) {
          const def = defaultBySlug.get(row.slug);
          if (def) {
            nextItems[row.id] = {
              category: def.category,
              priceLabel: def.priceLabel,
              featured: def.featured,
            };
          }
        }
        await saveMetaStore({ ...meta, items: nextItems });
        insertedCount = (inserted || []).length;
      }

      const [freshRes, freshMeta] = await Promise.all([
        db()
          .from("services")
          .select("id,name,slug,description,active,sort_order,created_at,updated_at")
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: true }),
        loadMetaStore(),
      ]);
      if (freshRes.error) throw new Error(freshRes.error.message);

      return NextResponse.json({
        ok: true,
        insertedCount,
        services: hydrateServices(
          (freshRes.data || []) as Record<string, unknown>[],
          freshMeta
        ),
      });
    }

    // Action 2: Create single service
    const name = (body.name || "").trim();
    if (!name) {
      return NextResponse.json(
        { error: "Service name is required." },
        { status: 400 }
      );
    }

    const [existingRes, meta] = await Promise.all([
      db().from("services").select("slug,sort_order"),
      loadMetaStore(),
    ]);
    if (existingRes.error) throw new Error(existingRes.error.message);

    const existingRows = (existingRes.data || []) as {
      slug: string;
      sort_order: number;
    }[];
    const usedSlugs = new Set(existingRows.map((r) => r.slug));
    const baseSlug = slugifyService(name);
    let finalSlug = baseSlug;
    let suffix = 2;
    while (usedSlugs.has(finalSlug)) {
      finalSlug = `${baseSlug}-${suffix++}`;
    }

    const nextOrder =
      existingRows.reduce((m, r) => Math.max(m, Number(r.sort_order || 0)), 0) + 1;

    const description =
      (body.description || "").trim() ||
      "Professional studio service with enquiry, booking and delivery support.";

    const { data: created, error: createErr } = await db()
      .from("services")
      .insert({
        name,
        slug: finalSlug,
        description,
        active: body.active !== false,
        sort_order: nextOrder,
      })
      .select("id,name,slug,description,active,sort_order,created_at,updated_at")
      .single();

    if (createErr) throw new Error(createErr.message);

    const createdId = String(created.id);
    const newMeta = {
      category: (body.category || "Wedding & Events").trim(),
      priceLabel: (body.priceLabel || "").trim(),
      featured: Boolean(body.featured),
    };
    const nextItems = {
      ...(meta.items || {}),
      [createdId]: newMeta,
    };
    await saveMetaStore({ ...meta, items: nextItems });

    const service: StudioServiceItem = {
      id: createdId,
      name: String(created.name || ""),
      slug: String(created.slug || ""),
      description: String(created.description || ""),
      active: created.active !== false,
      sort_order: Number(created.sort_order ?? nextOrder),
      category: newMeta.category,
      priceLabel: newMeta.priceLabel,
      featured: newMeta.featured,
      created_at: created.created_at,
      updated_at: created.updated_at,
    };

    return NextResponse.json({ ok: true, service }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save service" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    await requireAdmin();
    const body = (await req.json()) as {
      orderedIds?: string[];
      whatsappNumber?: string;
    };

    if (Array.isArray(body.orderedIds) && body.orderedIds.length > 0) {
      const now = new Date().toISOString();
      await Promise.all(
        body.orderedIds.map((id, idx) =>
          db()
            .from("services")
            .update({ sort_order: idx + 1, updated_at: now })
            .eq("id", id)
        )
      );
    }

    if (typeof body.whatsappNumber === "string") {
      const clean = body.whatsappNumber.replace(/\D/g, "");
      const meta = await loadMetaStore();
      await saveMetaStore({
        ...meta,
        whatsappNumber: clean || DEFAULT_SERVICES_WHATSAPP,
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed" },
      { status: 500 }
    );
  }
}
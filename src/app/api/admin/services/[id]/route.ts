import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";
import {
  DEFAULT_SERVICES_WHATSAPP,
  slugifyService,
  type ServicesMetaStore,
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

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = (await req.json()) as {
      name?: string;
      description?: string;
      active?: boolean;
      sort_order?: number;
      category?: string;
      priceLabel?: string;
      featured?: boolean;
    };

    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (typeof body.name === "string" && body.name.trim()) {
      updates.name = body.name.trim();
      const baseSlug = slugifyService(body.name);
      const { data: conflict } = await db()
        .from("services")
        .select("id")
        .eq("slug", baseSlug)
        .neq("id", id)
        .maybeSingle();
      updates.slug = conflict ? `${baseSlug}-${id.slice(0, 6)}` : baseSlug;
    }
    if (typeof body.description === "string") {
      updates.description = body.description.trim();
    }
    if (typeof body.active === "boolean") {
      updates.active = body.active;
    }
    if (typeof body.sort_order === "number") {
      updates.sort_order = body.sort_order;
    }

    if (Object.keys(updates).length > 1) {
      const { error } = await db()
        .from("services")
        .update(updates)
        .eq("id", id);
      if (error) throw new Error(error.message);
    }

    if (
      body.category !== undefined ||
      body.priceLabel !== undefined ||
      body.featured !== undefined
    ) {
      const meta = await loadMetaStore();
      const currentItem = meta.items?.[id] || {};
      const nextItems = {
        ...(meta.items || {}),
        [id]: {
          category:
            body.category !== undefined
              ? body.category.trim() || "Wedding & Events"
              : currentItem.category || "Wedding & Events",
          priceLabel:
            body.priceLabel !== undefined
              ? body.priceLabel.trim()
              : currentItem.priceLabel || "",
          featured:
            body.featured !== undefined
              ? Boolean(body.featured)
              : Boolean(currentItem.featured),
        },
      };

      const { error: metaErr } = await db().from("settings").upsert(
        {
          key: META_KEY,
          value: { ...meta, items: nextItems },
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" }
      );
      if (metaErr) throw new Error(metaErr.message);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update service" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;

    const { error } = await db().from("services").delete().eq("id", id);
    if (error) throw new Error(error.message);

    const meta = await loadMetaStore();
    if (meta.items && meta.items[id]) {
      const nextItems = { ...meta.items };
      delete nextItems[id];
      await db().from("settings").upsert(
        {
          key: META_KEY,
          value: { ...meta, items: nextItems },
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete service" },
      { status: 500 }
    );
  }
}
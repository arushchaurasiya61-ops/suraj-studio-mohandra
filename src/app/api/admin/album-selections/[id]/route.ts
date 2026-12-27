import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const META_PREFIX = "album_selection_meta:";

export interface SelectionMeta {
  locked?: boolean;
  packageLimit?: number;
  includedSheets?: number;
  extraPhotoRate?: number;
  albumType?: string;
  designerNotes?: string;
  tags?: Record<string, string[]>;
  photoNotes?: Record<string, string>;
}

const DEFAULT_META: SelectionMeta = {
  locked: false,
  packageLimit: 200,
  includedSheets: 40,
  extraPhotoRate: 50,
  albumType: "Karizma / Acrylic Album",
  designerNotes: "",
  tags: {},
  photoNotes: {},
};

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const url = new URL(req.url);
    const includeEventPhotos = url.searchParams.get("includeEventPhotos") === "1";

    const { data: selection, error } = await db()
      .from("album_selections")
      .select(
        "id,event_id,client_name,phone,photo_ids,photo_count,status,created_at,updated_at,events(id,event_name,event_code,slug,client_name,phone,whatsapp,event_date,location,photo_count,drive_folder_id)"
      )
      .eq("id", id)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!selection) {
      return NextResponse.json({ error: "Selection not found" }, { status: 404 });
    }

    const photoIds: string[] = Array.isArray(selection.photo_ids)
      ? selection.photo_ids
      : [];

    const [photosRes, metaRes, eventPhotosRes] = await Promise.all([
      photoIds.length > 0
        ? db()
            .from("photos")
            .select(
              "id,event_id,public_photo_code,drive_file_id,file_name,mime_type,category,drive_path,width,height,size,active"
            )
            .in("id", photoIds)
        : Promise.resolve({ data: [], error: null }),
      db()
        .from("settings")
        .select("value")
        .eq("key", `${META_PREFIX}${id}`)
        .maybeSingle(),
      includeEventPhotos
        ? db()
            .from("photos")
            .select(
              "id,event_id,public_photo_code,drive_file_id,file_name,category,active"
            )
            .eq("event_id", selection.event_id)
            .eq("active", true)
            .order("file_name", { ascending: true })
            .limit(1500)
        : Promise.resolve({ data: null, error: null }),
    ]);

    if (photosRes.error) throw new Error(photosRes.error.message);
    if (metaRes.error) throw new Error(metaRes.error.message);
    if (eventPhotosRes.error) throw new Error(eventPhotosRes.error.message);

    // Keep exact selection order
    const photoMap = new Map<string, Record<string, unknown>>();
    for (const p of (photosRes.data || []) as Record<string, unknown>[]) {
      photoMap.set(String(p.id), p);
    }
    const orderedPhotos = photoIds
      .map((pid) => photoMap.get(pid))
      .filter((p): p is Record<string, unknown> => Boolean(p));

    const meta: SelectionMeta = {
      ...DEFAULT_META,
      ...((metaRes.data?.value as SelectionMeta) || {}),
    };

    const rawEvent = (selection as Record<string, unknown>).events;
    const event = Array.isArray(rawEvent) ? rawEvent[0] || null : rawEvent || null;

    return NextResponse.json({
      ok: true,
      selection: {
        id: selection.id,
        event_id: selection.event_id,
        client_name: selection.client_name,
        phone: selection.phone,
        photo_ids: photoIds,
        photo_count: selection.photo_count,
        status: selection.status || "submitted",
        created_at: selection.created_at,
        updated_at: selection.updated_at,
        event,
      },
      photos: orderedPhotos,
      meta,
      eventPhotos: eventPhotosRes.data || undefined,
    });
  } catch (err) {
    console.error("GET album selection error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load selection" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = (await req.json()) as {
      status?: string;
      photoIds?: string[];
      clientName?: string;
      phone?: string;
      meta?: SelectionMeta;
    };

    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (typeof body.status === "string" && body.status.trim()) {
      updates.status = body.status.trim();
    }
    if (typeof body.clientName === "string" && body.clientName.trim()) {
      updates.client_name = body.clientName.trim();
    }
    if (typeof body.phone === "string" && body.phone.trim()) {
      updates.phone = body.phone.trim();
    }
    if (Array.isArray(body.photoIds)) {
      const uniqueIds = Array.from(
        new Set(body.photoIds.filter((x) => typeof x === "string" && x.length > 0))
      );
      updates.photo_ids = uniqueIds;
      updates.photo_count = uniqueIds.length;
    }

    if (Object.keys(updates).length > 1) {
      const { error } = await db()
        .from("album_selections")
        .update(updates)
        .eq("id", id);
      if (error) throw new Error(error.message);
    }

    if (body.meta && typeof body.meta === "object") {
      const { error: metaErr } = await db()
        .from("settings")
        .upsert(
          {
            key: `${META_PREFIX}${id}`,
            value: body.meta,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "key" }
        );
      if (metaErr) throw new Error(metaErr.message);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH album selection error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update selection" },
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

    const { error } = await db()
      .from("album_selections")
      .delete()
      .eq("id", id);
    if (error) throw new Error(error.message);

    await db()
      .from("settings")
      .delete()
      .eq("key", `${META_PREFIX}${id}`);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE album selection error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete selection" },
      { status: 500 }
    );
  }
}
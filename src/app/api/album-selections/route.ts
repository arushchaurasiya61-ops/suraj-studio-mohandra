import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/supabase";
import { hasGalleryAccess } from "@/lib/gallery-access";

const schema = z.object({
  eventId: z.string().uuid(),
  clientName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(8).max(20),
  photoIds: z.array(z.string()).min(1).max(2000),
  coverIds: z.array(z.string()).max(50).optional(),
  photoNotes: z.record(z.string(), z.string().max(300)).optional(),
  clientRemarks: z.string().max(1000).optional(),
  quotaLimit: z.number().int().positive().max(5000).optional(),
  extraPhotoRate: z.number().min(0).max(50000).optional(),
});

export async function POST(req: Request) {
  try {
    const d = schema.parse(await req.json());
    const { data: event, error: eventError } = await db()
      .from("events")
      .select("id,password_protected")
      .eq("id", d.eventId)
      .maybeSingle();

    if (eventError) throw new Error(eventError.message);
    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }
    if (!(await hasGalleryAccess(d.eventId, event.password_protected))) {
      return NextResponse.json(
        { error: "Gallery authorization required" },
        { status: 401 }
      );
    }

    const uniquePhotoIds = Array.from(new Set(d.photoIds));
    const { data, error } = await db()
      .from("album_selections")
      .insert({
        event_id: d.eventId,
        client_name: d.clientName,
        phone: d.phone,
        photo_ids: uniquePhotoIds,
        photo_count: uniquePhotoIds.length,
        status: "submitted",
      })
      .select("id")
      .single();

    if (error) throw new Error(error.message);

    // Save Cover tags, per-photo notes, client remarks & quota into album_selection_meta
    const coverIds = Array.from(new Set(d.coverIds || [])).filter((id) =>
      uniquePhotoIds.includes(id)
    );
    const cleanedNotes: Record<string, string> = {};
    for (const [pid, note] of Object.entries(d.photoNotes || {})) {
      const trimmed = (note || "").trim();
      if (trimmed && uniquePhotoIds.includes(pid)) {
        cleanedNotes[pid] = trimmed;
      }
    }

    const photoTags: Record<string, string[]> = {};
    for (const cid of coverIds) {
      photoTags[cid] = ["cover"];
    }
    for (const [pid, note] of Object.entries(cleanedNotes)) {
      const lower = note.toLowerCase();
      if (
        lower.includes("retouch") ||
        lower.includes("remove") ||
        lower.includes("clean") ||
        lower.includes("edit") ||
        lower.includes("smooth")
      ) {
        const cur = photoTags[pid] || [];
        if (!cur.includes("retouch")) photoTags[pid] = [...cur, "retouch"];
      }
    }

    const summaryLines: string[] = [];
    if (d.clientRemarks?.trim()) {
      summaryLines.push(`Client Note: ${d.clientRemarks.trim()}`);
    }
    if (coverIds.length > 0) {
      summaryLines.push(`Cover Photos Tagged: ${coverIds.length}`);
    }
    const noteEntries = Object.entries(cleanedNotes);
    if (noteEntries.length > 0) {
      summaryLines.push(`Per-Photo Notes (${noteEntries.length} photos)`);
    }

    try {
      await db().from("settings").upsert(
        {
          key: `album_selection_meta:${String(data.id)}`,
          value: {
            quota: d.quotaLimit ?? 200,
            quotaLimit: d.quotaLimit ?? 200,
            extraRate: d.extraPhotoRate ?? 50,
            extraPhotoRate: d.extraPhotoRate ?? 50,
            coverIds,
            photoNotes: cleanedNotes,
            photoTags,
            clientRemarks: (d.clientRemarks || "").trim(),
            notes: summaryLines.join(" | "),
          },
          updated_at: new Date().toISOString(),
        },
        { onConflict: "key" }
      );
    } catch {
      // Non-fatal: selection is already saved in album_selections
    }

    return NextResponse.json({ ok: true, id: data.id }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Unable to submit selection",
      },
      { status: 400 }
    );
  }
}
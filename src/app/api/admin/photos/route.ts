import { NextResponse } from "next/server";
import { z } from "zod";

import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";
import { getDriveForAdmin } from "@/lib/google-drive";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bulkSchema = z.object({
  action: z.enum(["delete", "set_active", "set_watermark"]),
  ids: z.array(z.string().min(1)).min(1),
  value: z.boolean().optional(),
  deleteDrive: z.boolean().optional(),
});

async function syncEventCounts(eventIds: string[]) {
  const uniqueIds = Array.from(new Set(eventIds.filter(Boolean)));
  for (const eventId of uniqueIds) {
    const { count } = await db()
      .from("photos")
      .select("id", { count: "exact", head: true })
      .eq("event_id", eventId)
      .eq("active", true);

    await db()
      .from("events")
      .update({ photo_count: count ?? 0 })
      .eq("id", eventId);
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdmin();
    const body = bulkSchema.parse(await req.json());

    const { data: rows, error: fetchErr } = await db()
      .from("photos")
      .select("id,event_id,drive_file_id")
      .in("id", body.ids);

    if (fetchErr) throw new Error(fetchErr.message);
    const affectedEventIds = (rows || []).map((r: { event_id?: string | null }) => r.event_id || "");

    if (body.action === "set_active") {
      const activeVal = body.value ?? true;
      const { error } = await db()
        .from("photos")
        .update({ active: activeVal })
        .in("id", body.ids);
      if (error) throw new Error(error.message);
      await syncEventCounts(affectedEventIds);
      return NextResponse.json({ ok: true, updated: body.ids.length });
    }

    if (body.action === "set_watermark") {
      const wmVal = body.value ?? true;
      const { error } = await db()
        .from("photos")
        .update({ watermark_enabled: wmVal })
        .in("id", body.ids);
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true, updated: body.ids.length });
    }

    // Bulk Delete
    const { error: delErr } = await db()
      .from("photos")
      .delete()
      .in("id", body.ids);
    if (delErr) throw new Error(delErr.message);

    await syncEventCounts(affectedEventIds);

    let driveDeletedCount = 0;
    if (body.deleteDrive && rows && rows.length > 0) {
      try {
        const drive = await getDriveForAdmin(admin.uid);
        for (const row of rows) {
          if (row.drive_file_id) {
            try {
              await drive.files.delete({ fileId: row.drive_file_id });
              driveDeletedCount++;
            } catch {
              // continue deleting remaining
            }
          }
        }
      } catch {
        // Drive client unavailable
      }
    }

    return NextResponse.json({
      ok: true,
      deleted: body.ids.length,
      driveDeletedCount,
    });
  } catch (error) {
    console.error("Bulk photo action error:", error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Bulk action failed.",
      },
      { status: 400 }
    );
  }
}
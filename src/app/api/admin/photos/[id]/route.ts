import { NextRequest, NextResponse } from "next/server";
import { Readable } from "node:stream";
import sharp from "sharp";
import { z } from "zod";

import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";
import { getDriveForAdmin, getDriveForGallery } from "@/lib/google-drive";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const patchSchema = z.object({
  active: z.boolean().optional(),
  watermark_enabled: z.boolean().optional(),
});

async function streamToBuffer(stream: Readable) {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

async function syncEventPhotoCount(eventId: string) {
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

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const thumbRequested = req.nextUrl.searchParams.get("thumb") === "1";

    const { data: photo, error } = await db()
      .from("photos")
      .select("id,drive_file_id,file_name,mime_type")
      .eq("id", id)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!photo || !photo.drive_file_id) {
      return NextResponse.json({ error: "Photo not found." }, { status: 404 });
    }

    let drive;
    try {
      drive = await getDriveForAdmin(admin.uid);
    } catch {
      drive = await getDriveForGallery();
    }

    const driveRes = await drive.files.get(
      { fileId: photo.drive_file_id, alt: "media" },
      { responseType: "stream" }
    );

    const nodeStream = driveRes.data as unknown as Readable;
    const contentType =
      photo.mime_type || driveRes.headers["content-type"] || "image/jpeg";

    if (thumbRequested && contentType.toLowerCase().startsWith("image/")) {
      const originalBuffer = await streamToBuffer(nodeStream);
      const resized = await sharp(originalBuffer, { failOn: "error" })
        .rotate()
        .resize({ width: 480, withoutEnlargement: true })
        .jpeg({ quality: 78 })
        .toBuffer();

      return new Response(new Uint8Array(resized), {
        status: 200,
        headers: {
          "Content-Type": "image/jpeg",
          "Content-Length": String(resized.length),
          "Cache-Control": "private, max-age=300",
        },
      });
    }

    const webStream = Readable.toWeb(nodeStream) as ReadableStream;
    return new Response(webStream, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch (error) {
    console.error("Admin photo preview error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Could not load photo.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = patchSchema.parse(await req.json());

    const updates: Record<string, boolean> = {};
    if (typeof body.active === "boolean") updates.active = body.active;
    if (typeof body.watermark_enabled === "boolean") {
      updates.watermark_enabled = body.watermark_enabled;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No fields to update." },
        { status: 400 }
      );
    }

    const { data, error } = await db()
      .from("photos")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw new Error(error.message);

    if (typeof body.active === "boolean" && data?.event_id) {
      await syncEventPhotoCount(data.event_id);
    }

    return NextResponse.json({ ok: true, photo: data });
  } catch (error) {
    console.error("Admin photo update error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Photo update failed.",
      },
      { status: 400 }
    );
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const url = new URL(req.url);
    const deleteDrive = url.searchParams.get("deleteDrive") === "true";

    const { data: photo, error: readErr } = await db()
      .from("photos")
      .select("id,event_id,drive_file_id")
      .eq("id", id)
      .maybeSingle();

    if (readErr) throw new Error(readErr.message);
    if (!photo) {
      return NextResponse.json({ error: "Photo not found." }, { status: 404 });
    }

    const { error: delErr } = await db().from("photos").delete().eq("id", id);
    if (delErr) throw new Error(delErr.message);

    if (photo.event_id) {
      await syncEventPhotoCount(photo.event_id);
    }

    let driveDeleted = false;
    let driveWarning: string | null = null;

    if (deleteDrive && photo.drive_file_id) {
      try {
        const drive = await getDriveForAdmin(admin.uid);
        await drive.files.delete({ fileId: photo.drive_file_id });
        driveDeleted = true;
      } catch (driveErr) {
        driveWarning =
          driveErr instanceof Error
            ? driveErr.message
            : "Drive file could not be deleted.";
      }
    }

    return NextResponse.json({
      ok: true,
      driveDeleted,
      driveWarning,
    });
  } catch (error) {
    console.error("Admin photo delete error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Photo delete failed.",
      },
      { status: 400 }
    );
  }
}
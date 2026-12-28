import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BUCKET = "gallery-uploads";

async function ensureBucket() {
  const { data: buckets } = await db().storage.listBuckets();
  const exists = ((buckets || []) as { name: string }[]).some(
    (b) => b.name === BUCKET
  );
  if (!exists) {
    await db().storage.createBucket(BUCKET, {
      public: false,
      fileSizeLimit: 25 * 1024 * 1024,
    });
  }
}

async function syncEventPhotoCount(eventId: string): Promise<number> {
  const { count } = await db()
    .from("photos")
    .select("id", { count: "exact", head: true })
    .eq("event_id", eventId)
    .eq("active", true);
  const total = Number(count || 0);
  await db().from("events").update({ photo_count: total }).eq("id", eventId);
  return total;
}

// GET ?eventId=UUID -> returns all active photo IDs for AI indexing & management
export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const eventId = (req.nextUrl.searchParams.get("eventId") || "").trim();
    if (!eventId) {
      return NextResponse.json({ error: "eventId is required." }, { status: 400 });
    }

    const allPhotos: Record<string, unknown>[] = [];
    const batchSize = 1000;
    let from = 0;

    while (true) {
      const { data: batch, error } = await db()
        .from("photos")
        .select("id,file_name,drive_file_id,created_at,watermark_enabled")
        .eq("event_id", eventId)
        .eq("active", true)
        .order("created_at", { ascending: false })
        .range(from, from + batchSize - 1);

      if (error) throw new Error(error.message);
      if (!batch || batch.length === 0) break;
      allPhotos.push(...(batch as Record<string, unknown>[]));
      if (batch.length < batchSize) break;
      from += batchSize;
    }

    return NextResponse.json({
      ok: true,
      photos: allPhotos.map((p) => ({
        id: String(p.id),
        fileName: String(p.file_name || "Photo"),
        isDirect: String(p.drive_file_id || "").startsWith("supabase:"),
        watermarkEnabled: p.watermark_enabled === true,
        createdAt: String(p.created_at || ""),
      })),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load event photos." },
      { status: 500 }
    );
  }
}

// POST FormData(eventId, file, watermark) -> Direct upload into Supabase + photos table
export async function POST(req: Request) {
  try {
    await requireAdmin();
    await ensureBucket();

    const form = await req.formData();
    const eventId = String(form.get("eventId") || "").trim();
    const file = form.get("file");
    const watermarkEnabled = String(form.get("watermark") || "0") === "1";

    if (!eventId) {
      return NextResponse.json({ error: "Select an event first." }, { status: 400 });
    }
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }
    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "Only image files are allowed." }, { status: 400 });
    }
    if (file.size > 4.4 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File exceeds 4.4MB after optimization." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const cleanOrigName = (file.name || "live-photo.jpg").replace(/[^\w.\-() ]+/g, "_");
    const ext =
      (cleanOrigName.split(".").pop() || "jpg")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "") || "jpg";

    const objectPath = `${eventId}/${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`;
    const { error: upErr } = await db()
      .storage.from(BUCKET)
      .upload(objectPath, buffer, {
        contentType: file.type || "image/jpeg",
        upsert: true,
        cacheControl: "31536000",
      });

    if (upErr) throw new Error(upErr.message);

    const publicCode = `LIVE-${Date.now().toString(36).toUpperCase()}-${randomUUID()
      .slice(0, 4)
      .toUpperCase()}`;

    const { data: inserted, error: insErr } = await db()
      .from("photos")
      .insert({
        event_id: eventId,
        drive_file_id: `supabase:${BUCKET}/${objectPath}`,
        public_photo_code: publicCode,
        file_name: cleanOrigName,
        mime_type: file.type || "image/jpeg",
        active: true,
        watermark_enabled: watermarkEnabled,
      })
      .select("id,file_name,public_photo_code,created_at")
      .single();

    if (insErr) throw new Error(insErr.message);

    const totalCount = await syncEventPhotoCount(eventId);

    return NextResponse.json(
      {
        ok: true,
        photo: {
          id: String(inserted.id),
          fileName: String(inserted.file_name || cleanOrigName),
          publicPhotoCode: String(inserted.public_photo_code || publicCode),
          isDirect: true,
          watermarkEnabled,
          createdAt: String(inserted.created_at || new Date().toISOString()),
        },
        totalCount,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Direct photo upload failed." },
      { status: 500 }
    );
  }
}

// DELETE ?photoId=UUID&eventId=UUID -> Soft delete photo & update count
export async function DELETE(req: NextRequest) {
  try {
    await requireAdmin();
    const photoId = (req.nextUrl.searchParams.get("photoId") || "").trim();
    const eventId = (req.nextUrl.searchParams.get("eventId") || "").trim();
    if (!photoId || !eventId) {
      return NextResponse.json({ error: "photoId and eventId required." }, { status: 400 });
    }

    const { error } = await db()
      .from("photos")
      .update({ active: false })
      .eq("id", photoId)
      .eq("event_id", eventId);

    if (error) throw new Error(error.message);
    const totalCount = await syncEventPhotoCount(eventId);
    return NextResponse.json({ ok: true, totalCount });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Delete failed." },
      { status: 500 }
    );
  }
}
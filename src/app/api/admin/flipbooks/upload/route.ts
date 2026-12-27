import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BUCKET = "flipbooks";

async function ensureBucket() {
  const { data: buckets } = await db().storage.listBuckets();
  const exists = ((buckets || []) as { name: string }[]).some(
    (b) => b.name === BUCKET
  );
  if (!exists) {
    const { error } = await db().storage.createBucket(BUCKET, {
      public: true,
      fileSizeLimit: 20 * 1024 * 1024,
    });
    if (error && !String(error.message || "").toLowerCase().includes("already")) {
      throw new Error(error.message);
    }
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    await ensureBucket();

    const form = await req.formData();
    const file = form.get("file");
    const flipbookId = String(form.get("flipbookId") || "draft").replace(
      /[^a-zA-Z0-9_-]/g,
      ""
    );
    const kind = String(form.get("kind") || "sheet");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const extFromName = (file.name.split(".").pop() || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const safeExt =
      kind === "music"
        ? extFromName || "mp3"
        : extFromName || (file.type.includes("webp") ? "webp" : "jpg");

    const folder = kind === "music" ? "audio" : "sheets";
    const objectPath = `${flipbookId}/${folder}/${Date.now()}-${randomUUID().slice(0, 8)}.${safeExt}`;

    const { error: uploadErr } = await db()
      .storage.from(BUCKET)
      .upload(objectPath, buffer, {
        contentType:
          file.type || (kind === "music" ? "audio/mpeg" : "image/jpeg"),
        upsert: true,
        cacheControl: "31536000",
      });

    if (uploadErr) throw new Error(uploadErr.message);

    const { data: pub } = db().storage.from(BUCKET).getPublicUrl(objectPath);
    return NextResponse.json({
      ok: true,
      url: pub.publicUrl,
      storagePath: objectPath,
      fileName: file.name,
    });
  } catch (err) {
    console.error("Flipbook upload error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 }
    );
  }
}
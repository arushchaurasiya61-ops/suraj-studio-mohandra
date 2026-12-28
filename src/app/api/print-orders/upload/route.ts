import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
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
    await db().storage.createBucket(BUCKET, {
      public: true,
      fileSizeLimit: 20 * 1024 * 1024,
    });
  }
}

export async function POST(req: Request) {
  try {
    await ensureBucket();
    const form = await req.formData();
    const file = form.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No photo file provided." }, { status: 400 });
    }
    if (!file.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "Only JPG, PNG, or WebP images are allowed." },
        { status: 400 }
      );
    }
    if (file.size > 4.4 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Image is too large (max 4.4MB after optimization)." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const ext =
      (file.name.split(".").pop() || "jpg")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "") || "jpg";
    const stamp = new Date().toISOString().slice(0, 10);
    const objectPath = `print-orders/${stamp}/${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`;

    const { error } = await db()
      .storage.from(BUCKET)
      .upload(objectPath, buffer, {
        contentType: file.type || "image/jpeg",
        upsert: true,
        cacheControl: "31536000",
      });

    if (error) throw new Error(error.message);

    const { data: pub } = db().storage.from(BUCKET).getPublicUrl(objectPath);
    return NextResponse.json({ ok: true, url: pub.publicUrl });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Photo upload failed." },
      { status: 500 }
    );
  }
}
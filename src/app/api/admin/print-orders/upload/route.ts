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
    await db().storage.createBucket(BUCKET, {
      public: true,
      fileSizeLimit: 20 * 1024 * 1024,
    });
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    await ensureBucket();

    const form = await req.formData();
    const file = form.get("file");
    const productId = String(form.get("productId") || "item").replace(
      /[^a-zA-Z0-9_-]/g,
      ""
    );

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }
    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "Only image files are allowed." }, { status: 400 });
    }
    if (file.size > 4.5 * 1024 * 1024) {
      return NextResponse.json({ error: "Image must be under 4.5MB." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const ext =
      (file.name.split(".").pop() || "webp")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "") || "webp";
    const objectPath = `print-catalog/${productId}-${Date.now()}-${randomUUID().slice(0, 6)}.${ext}`;

    const { error } = await db()
      .storage.from(BUCKET)
      .upload(objectPath, buffer, {
        contentType: file.type || "image/webp",
        upsert: true,
        cacheControl: "31536000",
      });

    if (error) throw new Error(error.message);

    const { data: pub } = db().storage.from(BUCKET).getPublicUrl(objectPath);
    return NextResponse.json({ ok: true, url: pub.publicUrl });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Catalog photo upload failed." },
      { status: 500 }
    );
  }
}
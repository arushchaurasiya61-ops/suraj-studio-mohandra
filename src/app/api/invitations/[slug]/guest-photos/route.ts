import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { db } from "@/lib/supabase";
import { requireAdmin } from "@/lib/admin-session";
import type {
  InvitationGuestPhoto,
  InvitationRecord,
} from "@/lib/invitation-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PREFIX = "invitation:";
const PHOTOS_PREFIX = "invitation_photos:";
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

async function findInvitationBySlug(slug: string): Promise<InvitationRecord | null> {
  const { data, error } = await db()
    .from("settings")
    .select("value")
    .like("key", `${PREFIX}%`);
  if (error) throw new Error(error.message);
  return (
    ((data || []) as { value?: InvitationRecord }[]).find(
      (r) => r.value?.slug === slug && r.value?.published
    )?.value || null
  );
}

async function readGuestPhotos(inviteId: string): Promise<InvitationGuestPhoto[]> {
  const { data } = await db()
    .from("settings")
    .select("value")
    .eq("key", `${PHOTOS_PREFIX}${inviteId}`)
    .maybeSingle();
  return Array.isArray(data?.value) ? (data.value as InvitationGuestPhoto[]) : [];
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const inv = await findInvitationBySlug(slug);
    if (!inv) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const photos = await readGuestPhotos(inv.id);
    return NextResponse.json({ ok: true, photos });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load guest photos" },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const inv = await findInvitationBySlug(slug);
    if (!inv) return NextResponse.json({ error: "Invitation not found" }, { status: 404 });
    if (inv.guestPhotosEnabled === false) {
      return NextResponse.json(
        { error: "Guest photo uploads are disabled for this invitation." },
        { status: 400 }
      );
    }

    await ensureBucket();
    const form = await req.formData();
    const file = form.get("file");
    const uploadedBy = String(form.get("uploadedBy") || "Wedding Guest")
      .trim()
      .slice(0, 60);

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No image provided." }, { status: 400 });
    }
    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "Only image files are allowed." }, { status: 400 });
    }
    if (file.size > 4.5 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Image is too large after compression." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const id = randomUUID();
    const objectPath = `invitations/${inv.id}/guest-photos/${Date.now()}-${id.slice(0, 8)}.webp`;

    const { error: upErr } = await db()
      .storage.from(BUCKET)
      .upload(objectPath, buffer, {
        contentType: file.type || "image/webp",
        upsert: true,
        cacheControl: "31536000",
      });
    if (upErr) throw new Error(upErr.message);

    const { data: pub } = db().storage.from(BUCKET).getPublicUrl(objectPath);
    const now = new Date().toISOString();
    const entry: InvitationGuestPhoto = {
      id,
      url: pub.publicUrl,
      uploadedBy: uploadedBy || "Wedding Guest",
      createdAt: now,
    };

    const existing = await readGuestPhotos(inv.id);
    const next = [entry, ...existing].slice(0, 200);
    const { error: saveErr } = await db().from("settings").upsert(
      {
        key: `${PHOTOS_PREFIX}${inv.id}`,
        value: next,
        updated_at: now,
      },
      { onConflict: "key" }
    );
    if (saveErr) throw new Error(saveErr.message);

    return NextResponse.json({ ok: true, photo: entry, photos: next }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    await requireAdmin();
    const { slug } = await params;
    const photoId = (req.nextUrl.searchParams.get("id") || "").trim();
    if (!photoId) return NextResponse.json({ error: "Missing photo id" }, { status: 400 });

    const { data } = await db()
      .from("settings")
      .select("value")
      .like("key", `${PREFIX}%`);
    const inv = ((data || []) as { value?: InvitationRecord }[]).find(
      (r) => r.value?.slug === slug || r.value?.id === slug
    )?.value;
    if (!inv) return NextResponse.json({ error: "Invitation not found" }, { status: 404 });

    const existing = await readGuestPhotos(inv.id);
    const next = existing.filter((p) => p.id !== photoId);
    await db().from("settings").upsert(
      {
        key: `${PHOTOS_PREFIX}${inv.id}`,
        value: next,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    );
    return NextResponse.json({ ok: true, photos: next });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Delete failed" },
      { status: 500 }
    );
  }
}
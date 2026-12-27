import { NextResponse } from "next/server";
import { db } from "@/lib/supabase";
import type { FlipbookRecord } from "@/lib/flipbook-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PREFIX = "flipbook:";

async function findBySlug(slug: string) {
  const { data, error } = await db()
    .from("settings")
    .select("key,value")
    .like("key", `${PREFIX}%`);

  if (error) throw new Error(error.message);
  const rows = (data || []) as { key: string; value: FlipbookRecord }[];
  return rows.find((r) => r.value?.slug === slug) || null;
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const body = (await req.json().catch(() => ({}))) as {
      pin?: string;
      countView?: boolean;
    };

    const row = await findBySlug(slug);
    if (!row || !row.value.published) {
      return NextResponse.json({ error: "E-Album not found." }, { status: 404 });
    }

    const album = row.value;

    if (album.pin && album.pin.trim()) {
      const provided = (body.pin || "").trim();
      if (provided !== album.pin.trim()) {
        return NextResponse.json(
          { error: "Incorrect PIN. Please check with the couple or studio." },
          { status: 401 }
        );
      }
    }

    if (body.countView) {
      const updated = { ...album, views: (album.views || 0) + 1 };
      await db()
        .from("settings")
        .update({ value: updated })
        .eq("key", row.key);
    }

    const { pin: _hiddenPin, ...safeAlbum } = album;
    return NextResponse.json({ ok: true, flipbook: safeAlbum });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not open E-Album" },
      { status: 500 }
    );
  }
}
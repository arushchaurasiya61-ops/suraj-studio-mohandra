import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";
import {
  slugifyFlipbook,
  type FlipbookFormat,
  type FlipbookRecord,
  type FlipbookTheme,
} from "@/lib/flipbook-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PREFIX = "flipbook:";

export async function GET() {
  try {
    await requireAdmin();
    const { data, error } = await db()
      .from("settings")
      .select("key,value,updated_at")
      .like("key", `${PREFIX}%`)
      .order("updated_at", { ascending: false });

    if (error) throw new Error(error.message);

    const flipbooks: FlipbookRecord[] = (
      (data || []) as { key: string; value: FlipbookRecord }[]
    )
      .map((row) => row.value)
      .filter((v): v is FlipbookRecord => Boolean(v && v.id));

    return NextResponse.json({ ok: true, flipbooks });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load flipbooks" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const body = (await req.json()) as Partial<FlipbookRecord>;

    const title = (body.title || "").trim();
    const coupleName = (body.coupleName || title || "Wedding E-Album").trim();
    if (!title) {
      return NextResponse.json(
        { error: "Album title is required." },
        { status: 400 }
      );
    }

    const baseSlug = slugifyFlipbook(body.slug || coupleName || title);

    // Ensure unique slug
    const { data: existingRows } = await db()
      .from("settings")
      .select("value")
      .like("key", `${PREFIX}%`);

    const usedSlugs = new Set(
      ((existingRows || []) as { value?: FlipbookRecord }[])
        .map((r) => r.value?.slug)
        .filter(Boolean)
    );

    let finalSlug = baseSlug;
    let counter = 2;
    while (usedSlugs.has(finalSlug)) {
      finalSlug = `${baseSlug}-${counter++}`;
    }

    const now = new Date().toISOString();
    const id = randomUUID();
    const record: FlipbookRecord = {
      id,
      slug: finalSlug,
      title,
      coupleName,
      eventDate: body.eventDate || now.slice(0, 10),
      subtitle: (body.subtitle || "Suraj Studio Mohandra").trim(),
      format: (body.format as FlipbookFormat) || "12x36",
      theme: (body.theme as FlipbookTheme) || "obsidian-gold",
      pin: (body.pin || "").trim(),
      musicUrl: (body.musicUrl || "").trim(),
      soundEnabled: body.soundEnabled ?? true,
      protectImages: body.protectImages ?? true,
      published: body.published ?? true,
      views: 0,
      sheets: Array.isArray(body.sheets) ? body.sheets : [],
      createdAt: now,
      updatedAt: now,
    };

    const { error } = await db().from("settings").upsert(
      {
        key: `${PREFIX}${id}`,
        value: record,
        updated_at: now,
      },
      { onConflict: "key" }
    );

    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true, flipbook: record }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create flipbook" },
      { status: 500 }
    );
  }
}